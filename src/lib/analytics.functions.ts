// Per-user analytics: player views, videos processed, translation minutes,
// popular languages, AI cost estimate over the last N days.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { readAllRows } from "@/lib/usageRows";
import { z } from "zod";

const Input = z.object({ days: z.number().int().min(1).max(90).default(30) });

export const getMyAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => Input.parse(d))
  .handler(async ({ data, context }) => {
    const since = new Date(Date.now() - data.days * 86_400_000).toISOString();
    const rows = await readAllRows((from, to) =>
      context.supabase
        .from("usage_events")
        .select("event_type, quantity, metadata, created_at, embed_project_id")
        .eq("user_id", context.userId)
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .range(from, to),
    );

    let playerViews = 0;
    let translationRequests = 0;
    let sttMinutes = 0;
    let aiChatRequests = 0;
    let credits = 0;
    const languages = new Map<string, number>();
    const fingerprints = new Set<string>();
    const byDay = new Map<string, { views: number; translations: number; credits: number }>();

    for (const r of rows) {
      const meta = (r.metadata ?? {}) as {
        target?: string;
        credits?: number;
        fingerprint?: string;
      };
      const day = String(r.created_at ?? "").slice(0, 10);
      const bucket = byDay.get(day) ?? { views: 0, translations: 0, credits: 0 };
      credits += Number(meta.credits ?? 0);
      bucket.credits += Number(meta.credits ?? 0);
      if (meta.fingerprint) fingerprints.add(meta.fingerprint);
      switch (r.event_type) {
        case "embed_load":
        case "video_play":
          playerViews += Number(r.quantity ?? 1);
          bucket.views += Number(r.quantity ?? 1);
          break;
        case "translation":
          translationRequests += Number(r.quantity ?? 1);
          bucket.translations += Number(r.quantity ?? 1);
          if (meta.target) languages.set(meta.target, (languages.get(meta.target) ?? 0) + 1);
          break;
        case "stt_minute":
          sttMinutes += Number(r.quantity ?? 0);
          break;
        case "ai_chat":
        case "ai_summary":
          aiChatRequests += Number(r.quantity ?? 1);
          break;
      }
      byDay.set(day, bucket);
    }

    return {
      windowDays: data.days,
      totals: {
        playerViews,
        videosProcessed: fingerprints.size,
        translationRequests,
        sttMinutes,
        aiChatRequests,
        credits,
      },
      topLanguages: Array.from(languages.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([lang, count]) => ({ lang, count })),
      timeline: Array.from(byDay.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, v]) => ({ date, ...v })),
    };
  });
