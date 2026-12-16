import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { readAllRows } from "@/lib/usageRows";
import { PLAN_LIMITS } from "@/lib/quotas";

export const getMyUsage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const period = new Date();
    period.setUTCDate(1);
    period.setUTCHours(0, 0, 0, 0);
    const [{ data: quota }, { data: recent }] = await Promise.all([
      context.supabase
        .from("usage_quotas")
        .select("stt_minutes, translation_requests, ai_chat_requests, embed_loads, period_start")
        .eq("user_id", context.userId)
        .eq("period_start", period.toISOString().slice(0, 10))
        .maybeSingle(),
      context.supabase
        .from("usage_events")
        .select("event_type, quantity, origin, created_at, embed_project_id, metadata")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    return {
      period: period.toISOString().slice(0, 10),
      usage: {
        sttMinutes: Number(quota?.stt_minutes ?? 0),
        translationRequests: quota?.translation_requests ?? 0,
        aiChatRequests: quota?.ai_chat_requests ?? 0,
        embedLoads: quota?.embed_loads ?? 0,
      },
      limits: PLAN_LIMITS.free,
      recent: recent ?? [],
    };
  });

/** 30-day cost + provider breakdown from usage_events.metadata. */
// Names used in usage records saved before the providers were renamed.
const RENAMED: Record<string, string> = {
  "server-lovable": "server-cloud",
  "lovable-gemini": "builtin-ai",
};

export const getMyUsageCosts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const rows = await readAllRows((from, to) =>
      context.supabase
        .from("usage_events")
        .select("event_type, quantity, metadata, created_at")
        .eq("user_id", context.userId)
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .range(from, to),
    );
    const byProvider = new Map<
      string,
      { events: number; sttMinutes: number; tokensIn: number; tokensOut: number; credits: number }
    >();
    let totalCredits = 0,
      totalSttMinutes = 0,
      totalTokensIn = 0,
      totalTokensOut = 0;
    for (const r of rows) {
      const meta = (r.metadata ?? {}) as {
        provider?: string;
        tokens_in?: number;
        tokens_out?: number;
        credits?: number;
      };
      const provider =
        RENAMED[meta.provider ?? ""] ??
        meta.provider ??
        (r.event_type === "stt_minute" ? "server-cloud" : "builtin-ai");
      const bucket = byProvider.get(provider) ?? {
        events: 0,
        sttMinutes: 0,
        tokensIn: 0,
        tokensOut: 0,
        credits: 0,
      };
      bucket.events += 1;
      bucket.credits += Number(meta.credits ?? 0);
      bucket.tokensIn += Number(meta.tokens_in ?? 0);
      bucket.tokensOut += Number(meta.tokens_out ?? 0);
      if (r.event_type === "stt_minute") bucket.sttMinutes += Number(r.quantity ?? 0);
      byProvider.set(provider, bucket);
      totalCredits += Number(meta.credits ?? 0);
      totalTokensIn += Number(meta.tokens_in ?? 0);
      totalTokensOut += Number(meta.tokens_out ?? 0);
      if (r.event_type === "stt_minute") totalSttMinutes += Number(r.quantity ?? 0);
    }
    return {
      windowDays: 30,
      totals: {
        credits: totalCredits,
        sttMinutes: totalSttMinutes,
        tokensIn: totalTokensIn,
        tokensOut: totalTokensOut,
      },
      providers: Array.from(byProvider.entries()).map(([id, v]) => ({ id, ...v })),
    };
  });
