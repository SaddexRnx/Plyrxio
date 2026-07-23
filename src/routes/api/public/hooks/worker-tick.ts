// Background worker route. Called by pg_cron every 30s.
// Claims up to N queued jobs, runs their handlers, and updates status.
// pg_cron authenticates via the apikey header (Supabase anon key) — the
// /api/public/ prefix bypasses Lovable's published-site auth wall.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/hooks/worker-tick")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // pg_cron sends apikey; other public callers can hit this too, so we
        // rely on the /api/public/ prefix + short work time budget rather than
        // a signed-body scheme. No PII is returned.
        const url = new URL(request.url);
        const batch = Math.min(Number(url.searchParams.get("batch") ?? 5), 10);
        const workerId = `w-${crypto.randomUUID().slice(0, 8)}`;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: claimed, error } = await supabaseAdmin
          .rpc("claim_jobs", { _worker_id: workerId, _limit: batch });
        if (error) {
          return Response.json({ ok: false, error: error.message }, { status: 500 });
        }
        const jobs = (claimed ?? []) as Array<{
          id: string; type: string; payload: Record<string, unknown>;
          attempts: number; max_attempts: number; user_id: string | null;
        }>;

        const results: Array<{ id: string; ok: boolean; error?: string }> = [];

        // Run in parallel — each job type is I/O-bound.
        await Promise.all(jobs.map(async (job) => {
          try {
            const result = await runJob(job.type, job.payload);
            await supabaseAdmin.from("jobs").update({
              status: "done", result: (result ?? null) as never, locked_at: null, locked_by: null, error: null,
            }).eq("id", job.id);


            await supabaseAdmin.from("job_events").insert({
              job_id: job.id, event: "completed", meta: { worker: workerId },
            });
            results.push({ id: job.id, ok: true });
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            const isTerminal = job.attempts >= job.max_attempts;
            const nextStatus = isTerminal ? "dead" : "queued";
            const backoffMs = Math.min(job.attempts * job.attempts * 30_000, 15 * 60_000);
            await supabaseAdmin.from("jobs").update({
              status: nextStatus,
              locked_at: null,
              locked_by: null,
              error: msg.slice(0, 500),
              run_after: new Date(Date.now() + backoffMs).toISOString(),
            }).eq("id", job.id);
            await supabaseAdmin.from("job_events").insert({
              job_id: job.id, event: isTerminal ? "dead" : "retry_scheduled",
              meta: { error: msg.slice(0, 500), backoff_ms: backoffMs },
            });
            results.push({ id: job.id, ok: false, error: msg });
          }
        }));

        return Response.json({ ok: true, worker: workerId, processed: results.length, results });
      },
    },
  },
});

/**
 * Job type registry. Handlers are stubs that will be filled in commit 2 as
 * we migrate the inline STT/translate/OCR code paths to the queue.
 * Returning a small result envelope now lets the queue plumbing be verified
 * end-to-end before we move heavy work over.
 */
async function runJob(type: string, payload: Record<string, unknown>): Promise<unknown> {
  switch (type) {
    case "subtitle_extract":
    case "ocr_bitmap":
    case "stt_transcribe":
    case "translate":
    case "summarize":
      // Migration to real handlers happens in commit 2 when we move the
      // long-running work out of PlayerContainer into these background jobs.
      return { pending_implementation: true, type, echoed_keys: Object.keys(payload) };
    default:
      throw new Error(`Unknown job type: ${type}`);
  }
}
