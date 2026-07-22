import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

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
});

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return true;
  if (/^(10\.|127\.|192\.168\.|169\.254\.)/.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h === "0.0.0.0" || h === "::1" || h.startsWith("::")) return true;
  return false;
}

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
  return fetch(completionUrl(input.baseUrl), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
      "HTTP-Referer": "https://play-fluent-ai.lovable.app",
      "X-Title": "Plyrxio",
    },
    body: JSON.stringify({
      model: input.model,
      messages: input.messages,
      temperature: 0.35,
      ...(includeJsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });
}

export const Route = createFileRoute("/api/public/custom-ai")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let input: z.infer<typeof InputSchema>;
        try {
          input = InputSchema.parse(await request.json());
          completionUrl(input.baseUrl);
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Invalid Custom AI request." },
            { status: 400 },
          );
        }

        try {
          let res = await callProvider(input, input.json !== false);
          let text = await res.text().catch(() => "");

          if (!res.ok && input.json !== false && /response_format|json_object/i.test(text)) {
            res = await callProvider(input, false);
            text = await res.text().catch(() => "");
          }

          if (!res.ok) {
            return Response.json(
              { error: `Custom AI ${res.status}: ${text.slice(0, 500) || res.statusText}` },
              { status: res.status },
            );
          }

          const json = JSON.parse(text) as { choices?: Array<{ message?: { content?: string } }> };
          const content = json.choices?.[0]?.message?.content ?? "";
          if (!content) {
            return Response.json({ error: "Custom AI returned an empty response." }, { status: 502 });
          }
          return Response.json({ content });
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Custom AI request failed." },
            { status: 502 },
          );
        }
      },
    },
  },
});