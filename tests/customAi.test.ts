import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  callCustomAiJson,
  DEFAULT_CUSTOM_AI,
  FREE_ROUTER,
  loadCustomAi,
  saveCustomAi,
  setEmbedAi,
} from "@/lib/customAi";
import { pickFreeModels } from "@/lib/openrouterModels";

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
  });
});
afterEach(() => {
  setEmbedAi(null);
  vi.unstubAllGlobals();
});

const mine = { ...DEFAULT_CUSTOM_AI, enabled: true, apiKey: "my-key" };
const owners = { ...DEFAULT_CUSTOM_AI, enabled: true, apiKey: "__embed_id:pub_1" };

describe("a visitor's own AI key", () => {
  it("survives watching someone else's embed", () => {
    saveCustomAi(mine);
    setEmbedAi(owners, "example.com");
    expect(loadCustomAi().apiKey).toBe("__embed_id:pub_1");
    saveCustomAi(loadCustomAi()); // pressing Save without typing a key
    setEmbedAi(null);
    expect(loadCustomAi().apiKey).toBe("my-key");
  });

  it("ignores embed keys that older versions saved", () => {
    window.localStorage.setItem("plyrxio:custom-ai:v3", JSON.stringify(owners));
    expect(loadCustomAi()).toEqual(DEFAULT_CUSTOM_AI);
  });
});

describe("calling the AI", () => {
  it("falls back to a working free model when the saved one is gone", async () => {
    const asked: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: { body: string }) => {
        const { model } = JSON.parse(init.body);
        asked.push(model);
        return Response.json(
          model === FREE_ROUTER
            ? { ok: true, content: '```json\n{"lines":["salut"]}\n```' }
            : { ok: false, error: "No such model", upstreamStatus: 404 },
        );
      }),
    );
    const out = await callCustomAiJson(
      { ...mine, model: "gone/model:free" },
      [{ role: "user", content: "x" }],
      "translate",
    );
    expect(out).toEqual({ lines: ["salut"] });
    expect(asked).toEqual(["gone/model:free", FREE_ROUTER]);
  });

  it("tells the server which site an embed is on", async () => {
    const fetcher = vi.fn(async (_url: string, _init: { body: string }) =>
      Response.json({ ok: true, content: "{}" }),
    );
    vi.stubGlobal("fetch", fetcher);
    setEmbedAi(owners, "example.com");
    await callCustomAiJson(loadCustomAi(), [{ role: "user", content: "x" }]);
    expect(JSON.parse(fetcher.mock.calls[0][1].body).parentHost).toBe("example.com");
  });
});

it("lists only free models that write text", () => {
  const ids = pickFreeModels([
    { id: "a/b:free", name: "B" },
    { id: "a/paid", name: "Paid" },
    { id: "a/img:free", name: "Image", architecture: { output_modalities: ["image"] } },
  ]).map((m) => m.id);
  expect(ids).toEqual([FREE_ROUTER, "a/b:free"]);
});
