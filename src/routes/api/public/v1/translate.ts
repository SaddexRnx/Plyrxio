// Public developer API v1 — authenticated with a Plyrxio API key.
// POST /api/public/v1/translate  → enqueues a translate job, returns job id.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateApiKey, apiError } from "@/lib/apiAuth.server";

const CueSchema = z.object({ start: z.number(), end: z.number(), text: z.string().min(1) });
const Body = z.object({
  cues: z.array(CueSchema).min(1).max(4000),
  targetLang: z.string().min(2).max(10),
  targetLabel: z.string().min(2).max(60),
  sourceLang: z.string().min(2).max(10).optional(),
  glossary: z
    .array(z.object({ source: z.string(), target: z.string() }))
    .max(100)
    .optional(),
  dedupeKey: z.string().max(300).optional(),
});

export const Route = createFileRoute("/api/public/v1/translate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authenticateApiKey(request);
        if (!auth.ok) return auth.response;
        let body: z.infer<typeof Body>;
        try {
          body = Body.parse(await request.json());
        } catch (err) {
          return apiError(
            400,
            "invalid_input",
            err instanceof Error ? err.message : "Invalid input",
          );
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        if (body.dedupeKey) {
          const { data: existing } = await supabaseAdmin
            .from("jobs")
            .select("id, status")
            .eq("user_id", auth.userId)
            .eq("dedupe_key", body.dedupeKey)
            .in("status", ["queued", "running", "done"])
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (existing)
            return Response.json({ id: existing.id, status: existing.status, deduped: true });
        }

        // Concurrency: 5 max in-flight per user via API.
        const { count: running } = await supabaseAdmin
          .from("jobs")
          .select("id", { count: "exact", head: true })
          .eq("user_id", auth.userId)
          .in("status", ["queued", "running"]);
        if ((running ?? 0) >= 5)
          return apiError(429, "too_many_jobs", "Too many active jobs (5). Wait or poll status.");

        const { data: inserted, error } = await supabaseAdmin
          .from("jobs")
          .insert({
            type: "translate",
            payload: body as never,
            user_id: auth.userId,
            dedupe_key: body.dedupeKey ?? null,
            priority: 5,
          })
          .select("id")
          .single();
        if (error) return apiError(500, "insert_failed", error.message);

        return Response.json(
          { id: inserted.id, status: "queued", deduped: false },
          { status: 202 },
        );
      },
    },
  },
});
