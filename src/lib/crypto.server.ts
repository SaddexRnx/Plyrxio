import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

function keyFrom(name: "AI_KEY_SECRET" | "EMBED_KEY_SECRET"): Buffer {
  const raw = process.env[name];
  if (!raw) throw new Error(`${name} is not set`);
  return createHash("sha256").update(raw).digest();
}

export function encryptFor(name: "AI_KEY_SECRET" | "EMBED_KEY_SECRET", plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(name), iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString("base64url");
}

export function decryptFor(name: "AI_KEY_SECRET" | "EMBED_KEY_SECRET", token: string): string {
  const buf = Buffer.from(token, "base64url");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const ct = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(name), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

/** Embed token payload: `${userId}.${issuedAt}` — validated on every use. */
export function encodeEmbedToken(userId: string): string {
  return encryptFor("EMBED_KEY_SECRET", `${userId}.${Date.now()}`);
}

export function decodeEmbedToken(token: string): { userId: string; issuedAt: number } | null {
  try {
    const [userId, ts] = decryptFor("EMBED_KEY_SECRET", token).split(".");
    if (!userId || !ts) return null;
    return { userId, issuedAt: Number(ts) };
  } catch {
    return null;
  }
}
