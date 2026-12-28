// Server-only usage tracking + quota enforcement helpers.
// Imported lazily from route handlers to keep the client bundle clean.
import { PLAN_LIMITS, type PlanId } from "@/lib/quotas";

export type EventType =
  "embed_load" | "video_play" | "translation" | "stt_minute" | "ai_chat" | "ai_summary";

// In-memory rate limiter (per Worker instance). Not a substitute for real infra,
// but blocks trivial bursts from a single IP hitting a single embed.
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
export function rateLimit(
  key: string,
  opts: { limit: number; windowMs: number },
): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  // Forget finished windows so the map can't grow for as long as the server runs.
  if (buckets.size > 5_000) for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
    return { ok: true, retryAfter: 0 };
  }
  if (b.count >= opts.limit) return { ok: false, retryAfter: Math.max(0, b.resetAt - now) };
  b.count += 1;
  return { ok: true, retryAfter: 0 };
}

export function hostFromHeaders(h: Headers): string | null {
  const origin = h.get("origin") || h.get("referer");
  if (!origin) return null;
  try {
    return new URL(origin).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export async function logUsage(params: {
  userId: string;
  embedProjectId?: string | null;
  eventType: EventType;
  quantity?: number;
  origin?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("usage_events").insert({
      user_id: params.userId,
      embed_project_id: params.embedProjectId ?? null,
      event_type: params.eventType,
      quantity: params.quantity ?? 1,
      origin: params.origin ?? null,
      metadata: (params.metadata ?? {}) as never,
    });
    const bumps: Record<string, number> = {};
    if (params.eventType === "stt_minute") bumps._stt_minutes = params.quantity ?? 1;
    if (params.eventType === "translation") bumps._translation_requests = params.quantity ?? 1;
    if (params.eventType === "ai_chat" || params.eventType === "ai_summary")
      bumps._ai_chat_requests = params.quantity ?? 1;
    if (params.eventType === "embed_load") bumps._embed_loads = params.quantity ?? 1;
    if (Object.keys(bumps).length) {
      await supabaseAdmin.rpc("increment_quota", { _user_id: params.userId, ...bumps });
    }
  } catch (e) {
    console.warn("logUsage failed", e);
  }
}

/** Fetch the current month's quota row (nullable). */
export async function getCurrentQuota(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const period = new Date();
  period.setUTCDate(1);
  period.setUTCHours(0, 0, 0, 0);
  const { data } = await supabaseAdmin
    .from("usage_quotas")
    .select("stt_minutes, translation_requests, ai_chat_requests, embed_loads")
    .eq("user_id", userId)
    .eq("period_start", period.toISOString().slice(0, 10))
    .maybeSingle();
  return data ?? { stt_minutes: 0, translation_requests: 0, ai_chat_requests: 0, embed_loads: 0 };
}

export async function checkQuota(
  userId: string,
  plan: PlanId,
  need: Partial<Record<EventType, number>>,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const limits = PLAN_LIMITS[plan];
  const q = await getCurrentQuota(userId);
  if (
    (need.stt_minute ?? 0) > 0 &&
    Number(q.stt_minutes) + (need.stt_minute ?? 0) > limits.sttMinutesPerMonth
  )
    return { ok: false, reason: `Monthly STT limit reached (${limits.sttMinutesPerMonth} min).` };
  if (
    (need.translation ?? 0) > 0 &&
    q.translation_requests + (need.translation ?? 0) > limits.translationRequestsPerMonth
  )
    return {
      ok: false,
      reason: `Monthly translation limit reached (${limits.translationRequestsPerMonth}).`,
    };
  const chatNeed = (need.ai_chat ?? 0) + (need.ai_summary ?? 0);
  if (chatNeed > 0 && q.ai_chat_requests + chatNeed > limits.aiChatRequestsPerMonth)
    return {
      ok: false,
      reason: `Monthly AI chat/summary limit reached (${limits.aiChatRequestsPerMonth}).`,
    };
  return { ok: true };
}
