import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { isPrivateHost, limitByIp } from "@/lib/publicRoute.server";
import { SITE_URL } from "@/lib/site";

const MessageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string().min(1).max(200_000),
});

const InputSchema = z.object({
  baseUrl: z.string().min(8).max(500),
  apiKey: z.string().min(1).max(20_000),
  model: z.string().min(1).max(200),
  messages: z.array(MessageSchema).min(1).max(40),
  json: z.boolean().optional(),
  parentHost: z.string().max(253).optional(),
});

function completionUrl(baseUrl: string) {
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  const url = new URL(
    trimmed.endsWith("/chat/completions") ? trimmed : `${trimmed}/chat/completions`,
  );
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Custom AI base URL must start with http:// or https://.");
  }
  if (isPrivateHost(url.hostname)) {
    throw new Error("Custom AI base URL cannot point to a private or local network host.");
  }
  return url.toString();
}

async function callProvider(input: z.infer<typeof InputSchema>, includeJsonMode: boolean) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    return await fetch(completionUrl(input.baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.apiKey}`,
        "HTTP-Referer": SITE_URL,
        "X-Title": "Plyrxio",
      },
      body: JSON.stringify({
        model: input.model,
        messages: input.messages,
        temperature: 0.35,
        ...(includeJsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
      redirect: "error",
    });
  } finally {
    clearTimeout(timeout);
  }
}

export const Route = createFileRoute("/api/public/custom-ai")({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
          },
        }),
      POST: async ({ request }) => {
        const cors = {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        };
        const json = (body: unknown, status = 200) =>
          Response.json(body, { status, headers: cors });
        const handledError = (message: string, upstreamStatus?: number) =>
          json({ ok: false, error: message, upstreamStatus });

        const ipLimit = limitByIp(request, "custom-ai", { limit: 40, windowMs: 60_000 });
        if (!ipLimit.ok) return handledError("Rate limit exceeded, try again shortly.", 429);

        let input: z.infer<typeof InputSchema>;
        // usageMeta placeholder removed — logging happens inline.
        try {
          input = InputSchema.parse(await request.json());
          // Two proxied modes:
          //   __embed:<token>       — legacy trial token (backwards compat)
          //   __embed_id:<pub_xxxx> — new domain-locked embed project id
          if (input.apiKey.startsWith("__embed_id:") || input.apiKey.startsWith("__embed:")) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            let userId: string | null = null;
            let embedProjectId: string | null = null;
            let allowedDomains: string[] = [];
            let status = "active";
            let plan: "free" | "pro" | "business" = "free";

            if (input.apiKey.startsWith("__embed_id:")) {
              const pubId = input.apiKey.slice("__embed_id:".length);
              const { data } = await supabaseAdmin
                .from("embed_projects")
                .select("id, user_id, allowed_domains, status, plan")
                .eq("public_embed_id", pubId)
                .maybeSingle();
              if (!data) return handledError("Unknown embed id.", 404);
              userId = data.user_id;
              embedProjectId = data.id;
              allowedDomains = (data.allowed_domains as string[]) ?? [];
              status = data.status;
              plan = data.plan as "free" | "pro" | "business";
            } else {
              const token = input.apiKey.slice("__embed:".length);
              const { decodeEmbedToken } = await import("@/lib/crypto.server");
              const decoded = decodeEmbedToken(token);
              if (!decoded) return handledError("Invalid embed key.", 401);
              userId = decoded.userId;
            }
            if (status !== "active") return handledError("Embed disabled.", 403);

            // Domain check
            const { hostFromHeaders, rateLimit, checkQuota, logUsage } =
              await import("@/lib/usage.server");
            const { embedHost, originAllowed } = await import("@/lib/quotas");
            const ownHost = new URL(request.url).hostname;
            const originHost = embedHost(
              hostFromHeaders(request.headers),
              ownHost,
              input.parentHost ?? null,
            );
            if (
              allowedDomains.length > 0 &&
              originHost !== ownHost &&
              !originAllowed(originHost, allowedDomains)
            ) {
              return handledError(`Origin ${originHost ?? "unknown"} not allowed.`, 403);
            }
            // Per-user AI rate limit (30 req / minute)
            const rl = rateLimit(`ai:${userId}`, { limit: 30, windowMs: 60_000 });
            if (!rl.ok) return handledError("Rate limit exceeded — try again shortly.", 429);
            // Quota check (assume 1 chat unit)
            const q = await checkQuota(userId, plan, { ai_chat: 1 });
            if (!q.ok) return handledError(q.reason, 429);

            const [{ data: profile }, { data: settings }] = await Promise.all([
              supabaseAdmin
                .from("profiles")
                .select("trial_expires_at")
                .eq("id", userId)
                .maybeSingle(),
              supabaseAdmin
                .from("user_ai_settings")
                .select("api_key_encrypted, base_url")
                .eq("user_id", userId)
                .maybeSingle(),
            ]);
            if (!profile || new Date(profile.trial_expires_at).getTime() <= Date.now())
              return handledError("Trial expired.", 403);
            // The owner's key only ever goes to the address the owner saved with it.
            if (!settings?.api_key_encrypted || !settings.base_url)
              return handledError("Owner has not set an AI key.", 424);
            const { decryptFor } = await import("@/lib/crypto.server");
            try {
              input = {
                ...input,
                apiKey: decryptFor("AI_KEY_SECRET", settings.api_key_encrypted),
                baseUrl: settings.base_url,
              };
            } catch {
              return handledError("Failed to unlock AI key.", 500);
            }

            void embedProjectId;
            void plan;
            void logUsage({ userId, embedProjectId, eventType: "ai_chat", origin: originHost });
          }
          completionUrl(input.baseUrl);
        } catch (error) {
          return handledError(
            error instanceof Error ? error.message : "Invalid Custom AI request.",
            400,
          );
        }

        try {
          let res = await callProvider(input, input.json !== false);
          let text = await res.text().catch(() => "");

          const jsonModeUnsupported =
            !res.ok &&
            input.json !== false &&
            (res.status === 400 ||
              res.status === 404 ||
              res.status === 422 ||
              /response_format|json_object|json.?mode|not.?support/i.test(text));

          if (jsonModeUnsupported) {
            res = await callProvider(input, false);
            text = await res.text().catch(() => "");
          }

          if (!res.ok) {
            return handledError(
              `Custom AI ${res.status}: ${text.slice(0, 500) || res.statusText}`,
              res.status,
            );
          }

          let parsed: { choices?: Array<{ message?: { content?: string } }> };
          try {
            parsed = JSON.parse(text);
          } catch {
            return handledError(`Custom AI returned non-JSON response: ${text.slice(0, 300)}`, 502);
          }
          const content = parsed.choices?.[0]?.message?.content ?? "";
          if (!content) {
            return handledError("Custom AI returned an empty response.", 502);
          }
          return json({ ok: true, content });
        } catch (error) {
          console.error("custom-ai fetch failed", error);
          const msg =
            error instanceof Error
              ? `${error.name}: ${error.message}`
              : "Custom AI request failed.";
          return handledError(msg, 502);
        }
      },
    },
  },
});
