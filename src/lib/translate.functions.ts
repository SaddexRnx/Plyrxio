import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  lines: z.array(z.string().min(1)).min(1).max(200),
  targetLang: z.string().min(2).max(10),
  targetLabel: z.string().min(2).max(60),
  sourceLang: z.string().min(2).max(10).optional(),
});

export const translateLines = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const system = `You are a professional subtitle translator. Translate every line to ${data.targetLabel} (${data.targetLang}). Preserve meaning, tone, and length. Return ONLY a JSON object of the form {"lines":["...","..."]} with exactly ${data.lines.length} strings in the same order — no commentary.`;

    const user = JSON.stringify({ lines: data.lines });

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Lovable-API-Key": key,
      },
      body: JSON.stringify({
        model: "google/gemini-3.6-flash",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Response(`Translation failed: ${res.status} ${text}`, {
        status: res.status,
      });
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content ?? "{}";
    let parsed: { lines?: unknown } = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error("Model returned invalid JSON");
    }
    const out = Array.isArray(parsed.lines) ? parsed.lines.map(String) : [];
    if (out.length !== data.lines.length) {
      // Pad / trim to keep index-aligned; safer than throwing mid-playback.
      while (out.length < data.lines.length) out.push(data.lines[out.length]);
      out.length = data.lines.length;
    }
    return { lines: out };
  });
