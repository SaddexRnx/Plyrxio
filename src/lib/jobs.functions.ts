import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { PLAN_LIMITS, limitForFeature, type AppPlan, type QuotaFeature } from "@/lib/plans";

const JOB_TYPES = [
  "subtitle_extract",
  "ocr_bitmap",
  "stt_transcribe",
  "translate",
  "summarize",
] as const;
export type JobType = (typeof JOB_TYPES)[number];

const EnqueueInput = z.object({
  type: z.enum(JOB_TYPES),
  payload: z.record(z.string(), z.unknown()).default({}),
  videoFingerprint: z.string().max(200).optional(),
  embedProjectId: z.string().uuid().optional(),
  dedupeKey: z.string().max(300).optional(),
});

/**
 * Enqueue a background job. Deduplicates against existing queued/running/done
 * jobs with the same dedupeKey so identical work isn't repeated — that's the
 * real AI-cost win.
 */
export const enqueueJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => EnqueueInput.parse(data))
  .handler(async ({ data, context }) => {
    // Load plan for priority boost and concurrency gate.
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("plan")
      .eq("id", context.userId)
      .maybeSingle();
    const plan = (profile?.plan ?? "free") as AppPlan;
    const limits = PLAN_LIMITS[plan];

    // Same work already queued or done: reuse it, even when the queue is full.
    if (data.dedupeKey) {
      const { data: existing } = await context.supabase
        .from("jobs")
        .select("id, status, result")
        .eq("user_id", context.userId)
        .eq("dedupe_key", data.dedupeKey)
        .in("status", ["queued", "running", "done"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existing)
        return { id: existing.id as string, deduped: true, status: existing.status as string };
    }

    // Concurrency gate
    const { count: running } = await context.supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
      .in("status", ["queued", "running"]);
    if ((running ?? 0) >= limits.concurrentJobs) {
      throw new Error(
        `Job queue full (${limits.concurrentJobs} concurrent on ${plan}). Wait for current jobs to finish.`,
      );
    }

    const { data: inserted, error } = await context.supabase
      .from("jobs")
      .insert({
        type: data.type,
        payload: data.payload as never,
        video_fingerprint: data.videoFingerprint ?? null,
        embed_project_id: data.embedProjectId ?? null,
        dedupe_key: data.dedupeKey ?? null,
        priority: limits.priorityQueue ? 10 : 0,
        user_id: context.userId,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: inserted.id as string, deduped: false, status: "queued" };
  });

export const getJobStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: job, error } = await context.supabase
      .from("jobs")
      .select("id, type, status, attempts, max_attempts, result, error, created_at, updated_at")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return job;
  });

export const listMyJobs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) =>
    z
      .object({
        limit: z.number().int().min(1).max(100).default(20),
        offset: z.number().int().min(0).max(10_000).default(0),
        status: z.enum(["queued", "running", "done", "failed", "dead"]).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("jobs")
      .select("id, type, status, attempts, created_at, updated_at, error", { count: "exact" })
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .range(data.offset, data.offset + data.limit - 1);
    if (data.status) q = q.eq("status", data.status);
    const { data: rows, error, count } = await q;
    if (error) throw new Error(error.message);
    return { rows: rows ?? [], total: count ?? 0, offset: data.offset, limit: data.limit };
  });

// Note: `assertQuota` server helper lives in commit 2 alongside the wiring
// that decrements quotas at job completion. Keeping this file focused on the
// enqueue/status surface.
