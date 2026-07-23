import { createFileRoute } from "@tanstack/react-router";
import { originAllowed } from "@/lib/quotas";
import { hostFromHeaders, logUsage, rateLimit } from "@/lib/usage.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const Route = createFileRoute("/api/public/embed-resolve")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const k = url.searchParams.get("k");
        const id = url.searchParams.get("id");
        const originHost = hostFromHeaders(request.headers);

        // Rate limit per source IP/origin to blunt trivial abuse (10 req / 10s).
        const rlKey = `resolve:${originHost ?? "unknown"}:${id ?? k ?? "none"}`;
        const rl = rateLimit(rlKey, { limit: 10, windowMs: 10_000 });
        if (!rl.ok) return Response.json({ ok: false, error: "Too many requests" }, { status: 429, headers: { ...CORS, "Retry-After": String(Math.ceil(rl.retryAfter / 1000)) } });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        let userId: string | null = null;
        let embedProjectId: string | null = null;
        let allowedDomains: string[] = [];
        let status: string = "active";

        if (id) {
          const { data } = await supabaseAdmin
            .from("embed_projects")
            .select("id, user_id, allowed_domains, status")
            .eq("public_embed_id", id).maybeSingle();
          if (!data) return Response.json({ ok: false, error: "Unknown embed id." }, { status: 404, headers: CORS });
          userId = data.user_id;
          embedProjectId = data.id;
          allowedDomains = (data.allowed_domains as string[]) ?? [];
          status = data.status;
        } else if (k) {
          const { decodeEmbedToken } = await import("@/lib/crypto.server");
          const decoded = decodeEmbedToken(k);
          if (!decoded) return Response.json({ ok: false, error: "Invalid embed key." }, { status: 401, headers: CORS });
          userId = decoded.userId;
        } else {
          return Response.json({ ok: false, error: "Missing embed id." }, { status: 400, headers: CORS });
        }

        if (status !== "active") return Response.json({ ok: false, error: "Embed disabled by owner." }, { status: 403, headers: CORS });

        // Domain protection — only when project has domains configured. Direct
        // page loads (no Referer/Origin, i.e. same-origin iframe address bar)
        // are allowed so owners can test in their dashboard.
        if (allowedDomains.length > 0 && originHost && !originAllowed(originHost, allowedDomains)) {
          return Response.json({ ok: false, error: `Origin ${originHost} not allowed for this embed.` }, { status: 403, headers: CORS });
        }

        const [{ data: profile }, { data: settings }] = await Promise.all([
          supabaseAdmin.from("profiles").select("trial_expires_at").eq("id", userId!).maybeSingle(),
          supabaseAdmin.from("user_ai_settings").select("enabled, default_model, models, backup_models, api_key_encrypted, base_url").eq("user_id", userId!).maybeSingle(),
        ]);
        if (!profile) return Response.json({ ok: false, error: "Trial not found." }, { status: 404, headers: CORS });
        if (new Date(profile.trial_expires_at).getTime() <= Date.now())
          return Response.json({ ok: false, error: "Trial expired." }, { status: 403, headers: CORS });

        // Fire-and-forget usage log
        void logUsage({ userId: userId!, embedProjectId, eventType: "embed_load", origin: originHost });

        return Response.json({
          ok: true,
          trialExpiresAt: profile.trial_expires_at,
          // Give the client a bound token to send with subsequent AI calls
          // so custom-ai can attribute usage to this exact embed project.
          embedProjectId,
          ai: {
            enabled: !!(settings?.enabled && settings?.api_key_encrypted),
            baseUrl: settings?.base_url ?? "https://openrouter.ai/api/v1",
            defaultModel: settings?.default_model ?? "google/gemini-2.0-flash-exp:free",
            models: (settings?.models as Record<string, string>) ?? {},
            backupModels: (settings?.backup_models as Record<string, string>) ?? {},
          },
        }, { headers: CORS });
      },
    },
  },
});
