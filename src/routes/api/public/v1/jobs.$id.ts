// GET /api/public/v1/jobs/$id — status + result for API callers.
import { createFileRoute } from "@tanstack/react-router";
import { authenticateApiKey, apiError } from "@/lib/apiAuth.server";

export const Route = createFileRoute("/api/public/v1/jobs/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const auth = await authenticateApiKey(request);
        if (!auth.ok) return auth.response;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("jobs")
          .select("id, type, status, attempts, result, error, created_at, updated_at")
          .eq("id", params.id)
          .eq("user_id", auth.userId)
          .maybeSingle();
        if (error) return apiError(500, "read_failed", error.message);
        if (!data) return apiError(404, "not_found", "Job not found");
        return Response.json(data);
      },
    },
  },
});
