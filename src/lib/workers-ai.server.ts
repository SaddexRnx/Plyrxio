// SPDX-License-Identifier: MIT
// The built-in AI: open models that run on Cloudflare, next to this app.
// `workersAiFetch` answers like an OpenAI-shaped server, so the rest of the
// code does not need to know where the model runs.
interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}
type Json = Record<string, unknown>;

export const TEXT_MODEL = "@cf/google/gemma-4-26b-a4b-it";
const EMBED_MODEL = "@cf/baai/bge-m3";
const SPEECH_MODEL = "@cf/openai/whisper-large-v3-turbo";
/** The size of the vector column. bge-m3 gives 1024 numbers, the rest are zeros. */
const VECTOR_SIZE = 3072;

let binding: AiBinding | undefined;
export function setAiBinding(env: unknown) {
  if (env && typeof env === "object" && "AI" in env) binding = (env as { AI: AiBinding }).AI;
}
export const hasWorkersAi = () => Boolean(binding);

const fail = (status: number, message: string) =>
  Response.json({ error: { message, type: "workers_ai" } }, { status });

function toBase64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(text);
}

async function chat(ai: AiBinding, body: Json): Promise<Response> {
  const asked = String(body.model ?? "");
  const model = asked.startsWith("@cf/") ? asked : TEXT_MODEL;
  const { model: _model, stream: _stream, stream_options: _options, ...input } = body;
  // Our json_schema wrapper is OpenAI's: { name, schema }. Cloudflare wants the schema itself.
  const format = input.response_format as { type?: string; json_schema?: Json } | undefined;
  if (format?.type === "json_schema" && format.json_schema?.schema) {
    input.response_format = { type: "json_schema", json_schema: format.json_schema.schema };
  }
  const out = (await ai.run(model, {
    max_tokens: 4096,
    chat_template_kwargs: { enable_thinking: false },
    ...input,
  })) as Json;
  if (Array.isArray(out.choices)) return Response.json(out);
  const answer = out.response ?? "";
  return Response.json({
    id: crypto.randomUUID(),
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [
      {
        index: 0,
        finish_reason: "stop",
        message: {
          role: "assistant",
          content: typeof answer === "string" ? answer : JSON.stringify(answer),
        },
      },
    ],
    usage: out.usage,
  });
}

async function embeddings(ai: AiBinding, body: Json): Promise<Response> {
  const text = Array.isArray(body.input) ? body.input : [body.input];
  const out = (await ai.run(EMBED_MODEL, { text })) as { data: number[][] };
  return Response.json({
    object: "list",
    model: EMBED_MODEL,
    data: out.data.map((vector, index) => ({
      object: "embedding",
      index,
      embedding: [...vector, ...new Array(VECTOR_SIZE - vector.length).fill(0)],
    })),
  });
}

/** Sends the finished text the way a streaming transcription ends. */
async function transcribe(ai: AiBinding, form: FormData): Promise<Response> {
  const file = form.get("file");
  if (!(file instanceof Blob)) return fail(400, "Missing audio");
  const audio = toBase64(new Uint8Array(await file.arrayBuffer()));
  const out = (await ai.run(SPEECH_MODEL, { audio })) as { text?: string };
  const event = { type: "transcript.text.done", text: out.text ?? "" };
  return new Response(`data: ${JSON.stringify(event)}\n\ndata: [DONE]\n\n`, {
    headers: { "content-type": "text/event-stream" },
  });
}

export const workersAiFetch: typeof fetch = async (target, init) => {
  if (!binding) return fail(503, "Built-in AI is not connected");
  const url = target instanceof Request ? target.url : String(target);
  try {
    if (url.endsWith("/audio/transcriptions")) {
      return await transcribe(binding, init?.body as FormData);
    }
    const body = JSON.parse(String(init?.body ?? "{}")) as Json;
    return await (url.endsWith("/embeddings") ? embeddings : chat)(binding, body);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // 4006 is "you used today's free allowance".
    return fail(/4006|allocation|rate|capacity/i.test(message) ? 429 : 502, message);
  }
};
