// Server-only: authenticate a request using the Authorization: Bearer plx_… key.
// Looks up SHA-256 hash in api_keys with the admin client, verifies not revoked,
// and stamps last_used_at. Returns the owning userId on success.
import { createHash } from "node:crypto";

export type AuthOk = { ok: true; userId: string; keyId: string };
export type AuthFail = { ok: false; response: Response };

export function apiError(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function authenticateApiKey(request: Request): Promise<AuthOk | AuthFail> {
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) {
    return {
      ok: false,
      response: apiError(401, "missing_token", "Provide Authorization: Bearer plx_…"),
    };
  }
  const token = header.slice(7).trim();
  if (!token.startsWith("plx_")) {
    return { ok: false, response: apiError(401, "invalid_token", "Invalid API key format") };
  }
  const keyHash = createHash("sha256").update(token).digest("hex");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .select("id, user_id, revoked_at")
    .eq("key_hash", keyHash)
    .maybeSingle();
  if (error) return { ok: false, response: apiError(500, "lookup_failed", error.message) };
  if (!data || data.revoked_at) {
    return { ok: false, response: apiError(401, "invalid_token", "API key is invalid or revoked") };
  }
  // Fire-and-forget last-used stamp.
  supabaseAdmin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id)
    .then(
      () => {},
      () => {},
    );
  return { ok: true, userId: data.user_id, keyId: data.id };
}
