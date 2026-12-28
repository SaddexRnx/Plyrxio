// Background worker. pg_cron calls this every minute (batch=5, parallel).
// Claims queued jobs via claim_jobs() (SKIP LOCKED), runs handlers, records
// results + usage_events, retries with exponential backoff, dead-letters
// after max_attempts.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { translateBatch } from "@/lib/translate.server";
import { summarizeVideo } from "@/lib/videoAi.functions";

const CueSchema = z.object({ start: z.number(), end: z.number(), text: z.string() });

const TranslatePayload = z.object({
  cues: z.array(CueSchema).min(1).max(4000),
  targetLang: z.string().min(2).max(10),
  targetLabel: z.string().min(2).max(60),
  sourceLang: z.string().min(2).max(10).optional(),
  glossary: z
    .array(z.object({ source: z.string(), target: z.string() }))
    .max(100)
    .optional(),
});

const SummarizePayload = z.object({
  cues: z.array(CueSchema).min(1).max(4000),
  title: z.string().optional(),
  duration: z.number().optional(),
});

const BATCH = 40;

export const Route = createFileRoute("/api/public/hooks/worker-tick")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Only our scheduler may run jobs. Set WORKER_SECRET on the server and
        // send it as "Authorization: Bearer <secret>" from pg_cron.
        const secret = process.env.WORKER_SECRET;
        if (!secret)
          return Response.json({ ok: false, error: "WORKER_SECRET is not set" }, { status: 503 });
        const { createHash, timingSafeEqual } = await import("node:crypto");
        const digest = (v: string) => createHash("sha256").update(v).digest();
        if (
          !timingSafeEqual(
            digest(request.headers.get("authorization") ?? ""),
            digest(`Bearer ${secret}`),
          )
        ) {
          return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
        }
        const url = new URL(request.url);
        const batchSize = Math.min(Math.max(1, Number(url.searchParams.get("batch")) || 5), 10);
        const workerId = `w-${crypto.randomUUID().slice(0, 8)}`;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // A worker that died mid-job leaves it "running" forever. Put it back in line.
        await supabaseAdmin
          .from("jobs")
          .update({ status: "queued", locked_at: null, locked_by: null })
          .eq("status", "running")
          .lt("locked_at", new Date(Date.now() - 15 * 60_000).toISOString());

        const { data: claimed, error } = await supabaseAdmin.rpc("claim_jobs", {
          _worker_id: workerId,
          _limit: batchSize,
        });
        if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

        const jobs = (claimed ?? []) as Array<{
          id: string;
          type: string;
          payload: Record<string, unknown>;
          attempts: number;
          max_attempts: number;
          user_id: string | null;
        }>;

        const results: Array<{ id: string; ok: boolean; error?: string }> = [];

        await Promise.all(
          jobs.map(async (job) => {
            try {
              const result = await runJob(job.type, job.payload, job.user_id, supabaseAdmin);
              await supabaseAdmin
                .from("jobs")
                .update({
                  status: "done",
                  result: (result ?? null) as never,
                  locked_at: null,
                  locked_by: null,
                  error: null,
                })
                .eq("id", job.id);
              await supabaseAdmin.from("job_events").insert({
                job_id: job.id,
                event: "completed",
                meta: { worker: workerId },
              });
              results.push({ id: job.id, ok: true });
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              const isTerminal = job.attempts >= job.max_attempts;
              const backoffMs = Math.min(job.attempts * job.attempts * 30_000, 15 * 60_000);
              await supabaseAdmin
                .from("jobs")
                .update({
                  status: isTerminal ? "dead" : "queued",
                  locked_at: null,
                  locked_by: null,
                  error: msg.slice(0, 500),
                  run_after: new Date(Date.now() + backoffMs).toISOString(),
                })
                .eq("id", job.id);
              await supabaseAdmin.from("job_events").insert({
                job_id: job.id,
                event: isTerminal ? "dead" : "retry_scheduled",
                meta: { error: msg.slice(0, 500), backoff_ms: backoffMs },
              });
              results.push({ id: job.id, ok: false, error: msg });
            }
          }),
        );

        return Response.json({ ok: true, worker: workerId, processed: results.length, results });
      },
    },
  },
});

type Admin =
  Awaited<
    ReturnType<(typeof import("@/integrations/supabase/client.server").supabaseAdmin)["from"]>
  > extends unknown
    ? (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"]
    : never;

async function runJob(
  type: string,
  payload: Record<string, unknown>,
  userId: string | null,
  admin: Admin,
): Promise<unknown> {
  switch (type) {
    case "translate": {
      const input = TranslatePayload.parse(payload);
      const outCues: Array<{ start: number; end: number; text: string }> = [];
      let tokensIn = 0,
        tokensOut = 0;

      for (let i = 0; i < input.cues.length; i += BATCH) {
        const slice = input.cues.slice(i, i + BATCH);
        const texts = slice.map((c) => c.text);
        const res = await translateBatch({
          lines: texts,
          targetLang: input.targetLang,
          targetLabel: input.targetLabel,
          sourceLang: input.sourceLang,
          glossary: input.glossary,
        });
        if (res.error) throw new Error(res.error);
        const translated = res.lines ?? texts;
        slice.forEach((c, k) =>
          outCues.push({ start: c.start, end: c.end, text: translated[k] ?? c.text }),
        );
        tokensIn += Math.ceil(texts.join("\n").length / 4);
        tokensOut += Math.ceil(translated.join("\n").length / 4);
      }

      const credits = (tokensIn / 1000) * 0.0000075 + (tokensOut / 1000) * 0.00003;
      if (userId) {
        await Promise.all([
          admin.rpc("increment_quota", { _user_id: userId, _translation_requests: 1 }),
          admin.from("usage_events").insert({
            user_id: userId,
            event_type: "translation",
            quantity: 1,
            origin: "worker",
            metadata: {
              provider: "builtin-ai",
              tokens_in: tokensIn,
              tokens_out: tokensOut,
              credits,
              target: input.targetLang,
            },
          }),
        ]);
      }
      return { cues: outCues, tokensIn, tokensOut, credits, provider: "builtin-ai" };
    }

    case "summarize": {
      const input = SummarizePayload.parse(payload);
      const res = await summarizeVideo({ data: input });
      const tokensIn = Math.ceil(input.cues.map((c) => c.text).join(" ").length / 4);
      const tokensOut = Math.ceil(
        ((res.tldr ?? "") + JSON.stringify(res.chapters ?? [])).length / 4,
      );
      const credits = (tokensIn / 1000) * 0.0000075 + (tokensOut / 1000) * 0.00003;
      if (userId) {
        await admin.from("usage_events").insert({
          user_id: userId,
          event_type: "ai_summary",
          quantity: 1,
          origin: "worker",
          metadata: {
            provider: "builtin-ai",
            kind: "summary",
            tokens_in: tokensIn,
            tokens_out: tokensOut,
            credits,
          },
        });
      }
      return { ...res, tokensIn, tokensOut, credits };
    }

    case "subtitle_extract":
    case "ocr_bitmap":
    case "stt_transcribe":
      // Browser-only pipelines (ffmpeg.wasm / tesseract / MediaRecorder streaming
      // via /api/public/transcribe). Enqueued for observability only; the
      // PlayerContainer runs them locally and posts results back.
      return { runsInBrowser: true, type };

    default:
      throw new Error(`Unknown job type: ${type}`);
  }
}
