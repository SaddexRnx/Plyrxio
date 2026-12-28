// SPDX-License-Identifier: MIT
import { createFileRoute } from "@tanstack/react-router";
import { assertBuiltinAiAllowed, BYOK_MESSAGE } from "@/lib/aiBudget.server";
import { getBuiltInAiConfig } from "@/lib/ai-gateway.server";
import { isSameOrigin, limitByIp } from "@/lib/publicRoute.server";

// Speech-to-text proxy. Accepts multipart/form-data with a `file` field
// (audio or short video) and streams the AI provider SSE response
// straight to the client so subtitles can appear progressively.

const MAX_BYTES = 20 * 1024 * 1024; // 20 MiB — matches gateway limit safely.

export const Route = createFileRoute("/api/public/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // This spends the site owner's AI credit, so keep it to our own player.
        if (!isSameOrigin(request))
          return new Response("Not allowed from other sites", { status: 403 });
        // Long videos arrive as 2 to 5 minute pieces, so one hour is about 30 requests.
        const rl = limitByIp(request, "transcribe", { limit: 45, windowMs: 10 * 60_000 });
        if (!rl.ok) {
          return new Response(
            "Too many transcriptions. Please wait a few minutes, or add your own AI key.",
            {
              status: 429,
              headers: { "retry-after": String(Math.ceil(rl.retryAfter / 1000)) },
            },
          );
        }

        let key: string;
        try {
          key = assertBuiltinAiAllowed();
        } catch {
          return new Response(BYOK_MESSAGE, { status: 402 });
        }
        const provider = getBuiltInAiConfig(key);

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return Response.json(
            { error: "Send multipart/form-data with a 'file' field." },
            { status: 400 },
          );
        }

        const file = form.get("file");
        if (!(file instanceof File)) {
          return Response.json({ error: "Missing 'file' upload." }, { status: 400 });
        }
        if (file.size === 0) {
          return Response.json({ error: "Empty audio file." }, { status: 400 });
        }
        if (file.size > MAX_BYTES) {
          return Response.json(
            { error: `Audio must be ≤ ${Math.round(MAX_BYTES / 1024 / 1024)} MB.` },
            { status: 413 },
          );
        }

        const upstream = new FormData();
        upstream.append("model", provider.transcriptionModel);
        upstream.append("file", file, file.name || "audio.wav");
        upstream.append("stream", "true");

        const res = await (provider.fetch ?? fetch)(`${provider.baseURL}/audio/transcriptions`, {
          method: "POST",
          headers: provider.headers,
          body: upstream,
        });
        if (!res.ok || !res.body) {
          const text = await res.text().catch(() => "");
          const friendly =
            res.status === 402
              ? "Built-in AI is unavailable. Open the ✨ AI settings inside the player and add your own API key (e.g. free OpenRouter) to continue."
              : res.status === 429
                ? "AI is rate limited right now. Please wait a moment, then try again."
                : text || `Transcription failed (${res.status})`;
          return new Response(friendly, {
            status: res.status,
          });
        }
        return new Response(res.body, {
          status: 200,
          headers: {
            "content-type": "text/event-stream",
            "cache-control": "no-cache, no-transform",
            "x-accel-buffering": "no",
          },
        });
      },
    },
  },
});
