import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PLAN_LIMITS } from "@/lib/quotas";

export const getMyUsage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const period = new Date(); period.setUTCDate(1); period.setUTCHours(0, 0, 0, 0);
    const [{ data: quota }, { data: recent }] = await Promise.all([
      context.supabase.from("usage_quotas")
        .select("stt_minutes, translation_requests, ai_chat_requests, embed_loads, period_start")
        .eq("user_id", context.userId).eq("period_start", period.toISOString().slice(0, 10)).maybeSingle(),
      context.supabase.from("usage_events")
        .select("event_type, quantity, origin, created_at, embed_project_id")
        .eq("user_id", context.userId).order("created_at", { ascending: false }).limit(20),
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
