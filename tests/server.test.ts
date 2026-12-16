import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createAiGatewayProvider, getBuiltInAiConfig } from "@/lib/ai-gateway.server";
import { decodeEmbedToken, decryptFor, encodeEmbedToken, encryptFor } from "@/lib/crypto.server";
import { fetchPublic, isPrivateHost, isSameOrigin } from "@/lib/publicRoute.server";
import { embedHost, normalizeDomain, originAllowed } from "@/lib/quotas";
import { rateLimit } from "@/lib/usage.server";
import { readAllRows } from "@/lib/usageRows";

afterEach(() => vi.unstubAllGlobals());

describe("where an embed may play", () => {
  const allowed = ["example.com", "*.shop.dz"];
  const own = "plyrxio.test";

  it("accepts listed sites and their wildcards only", () => {
    expect(originAllowed("example.com", allowed)).toBe(true);
    expect(originAllowed("www.shop.dz", allowed)).toBe(true);
    expect(originAllowed("shop.dz", allowed)).toBe(true);
    expect(originAllowed("evilshop.dz", allowed)).toBe(false);
    expect(originAllowed("example.com.evil.io", allowed)).toBe(false);
    expect(originAllowed(null, allowed)).toBe(false);
    expect(originAllowed(null, [])).toBe(true);
  });

  it("judges the page around the iframe, not our own host", () => {
    // The player inside the iframe always calls from our host.
    expect(embedHost(own, own, "example.com")).toBe("example.com");
    expect(embedHost(null, own, "example.com")).toBe("example.com");
    // A direct call from another site can't claim to be somewhere else.
    expect(embedHost("evil.io", own, "example.com")).toBe("evil.io");
    expect(embedHost(own, own, null)).toBe(null);
  });

  it("cleans up what people type as a domain", () => {
    expect(normalizeDomain(" HTTPS://Example.com/path ")).toBe("example.com");
    expect(normalizeDomain("*.example.com")).toBe("*.example.com");
    expect(normalizeDomain("not a domain")).toBe(null);
  });
});

describe("public routes", () => {
  it("refuses addresses inside a private network", () => {
    for (const h of [
      "localhost",
      "127.0.0.1",
      "10.1.2.3",
      "172.20.0.1",
      "192.168.1.1",
      "169.254.169.254",
      "[::1]",
      "[::ffff:7f00:1]",
      "intranet",
    ]) {
      expect(isPrivateHost(h), h).toBe(true);
    }
    for (const h of ["example.com", "8.8.8.8", "[2606:4700::1111]"])
      expect(isPrivateHost(h), h).toBe(false);
  });

  it("checks every redirect", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () => new Response(null, { status: 302, headers: { location: "http://127.0.0.1/" } }),
      ),
    );
    await expect(fetchPublic(new URL("https://example.com/a.mp4"))).rejects.toThrow(
      "Host not allowed",
    );
  });

  it("knows its own pages from other sites", () => {
    const req = (h: Record<string, string>) =>
      new Request("https://plyrxio.test/api", { headers: h });
    expect(isSameOrigin(req({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOrigin(req({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(req({}))).toBe(false);
  });

  it("limits bursts and then lets people back in", () => {
    vi.useFakeTimers();
    const go = () => rateLimit("t", { limit: 2, windowMs: 1000 }).ok;
    expect([go(), go(), go()]).toEqual([true, true, false]);
    vi.advanceTimersByTime(1001);
    expect(go()).toBe(true);
    vi.useRealTimers();
  });
});

describe("secrets", () => {
  beforeAll(() => {
    process.env.AI_KEY_SECRET = "test-a";
    process.env.EMBED_KEY_SECRET = "test-b";
  });

  it("reads back an encrypted key and rejects a changed one", () => {
    const sealed = encryptFor("AI_KEY_SECRET", "sk-123");
    expect(sealed).not.toContain("sk-123");
    expect(decryptFor("AI_KEY_SECRET", sealed)).toBe("sk-123");
    expect(() => decryptFor("EMBED_KEY_SECRET", sealed)).toThrow();
  });

  it("accepts only embed tokens it made", () => {
    expect(decodeEmbedToken(encodeEmbedToken("user-1"))?.userId).toBe("user-1");
    expect(decodeEmbedToken("made-up")).toBe(null);
  });
});

describe("usage totals", () => {
  it("reads past the first 1,000 rows", async () => {
    const all = Array.from({ length: 2345 }, (_, i) => i);
    const rows = await readAllRows(async (from, to) => ({
      data: all.slice(from, to + 1),
      error: null,
    }));
    expect(rows).toEqual(all);
  });
});

describe("AI provider", () => {
  afterEach(() => {
    delete process.env.PLYRXIO_AI_PROVIDER;
    delete process.env.PLYRXIO_AI_BASE_URL;
  });

  it("uses the provider named in the settings", () => {
    process.env.PLYRXIO_AI_PROVIDER = "openai";
    expect(getBuiltInAiConfig("k").baseURL).toBe("https://api.openai.com/v1");
    process.env.PLYRXIO_AI_BASE_URL = "https://ai.example.com/v1/";
    expect(getBuiltInAiConfig("k").baseURL).toBe("https://ai.example.com/v1");
    expect(createAiGatewayProvider("k")).toBeTypeOf("function");
  });
});
