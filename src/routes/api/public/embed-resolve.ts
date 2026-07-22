import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/embed-resolve")({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
          },
        }),
      GET: async ({ request }) => {
        const cors = { "Access-Control-Allow-Origin": "*" };
        const url = new URL(request.url);
        const k = url.searchParams.get("k") ?? "";
        const { decodeEmbedToken } = await import("@/lib/crypto.server");
        const decoded = decodeEmbedToken(k);
        if (!decoded) return Response.json({ ok: false, error: "Invalid embed key." }, { status: 401, headers: cors });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const [{ data: profile }, { data: settings }] = await Promise.all([
          supabaseAdmin.from("profiles").select("trial_expires_at").eq("id", decoded.userId).maybeSingle(),
          supabaseAdmin.from("user_ai_settings").select("enabled, default_model, models, backup_models, api_key_encrypted, base_url").eq("user_id", decoded.userId).maybeSingle(),
        ]);
        if (!profile) return Response.json({ ok: false, error: "Trial not found." }, { status: 404, headers: cors });
        const trialActive = new Date(profile.trial_expires_at).getTime() > Date.now();
        if (!trialActive) return Response.json({ ok: false, error: "Trial expired." }, { status: 403, headers: cors });

        return Response.json({
          ok: true,
          trialExpiresAt: profile.trial_expires_at,
          ai: {
            enabled: !!(settings?.enabled && settings?.api_key_encrypted),
            baseUrl: settings?.base_url ?? "https://openrouter.ai/api/v1",
            defaultModel: settings?.default_model ?? "google/gemini-2.0-flash-exp:free",
            models: (settings?.models as Record<string, string>) ?? {},
            backupModels: (settings?.backup_models as Record<string, string>) ?? {},
          },
        }, { headers: cors });
      },
    },
  },
});
