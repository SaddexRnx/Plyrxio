// Free OpenRouter models come and go every few weeks, so ask OpenRouter which
// ones exist instead of shipping a list that goes stale.
import { useEffect, useState } from "react";
import { FREE_ROUTER } from "./customAi";

export type FreeModel = { id: string; label: string };

const FALLBACK: FreeModel[] = [{ id: FREE_ROUTER, label: "Any free model (picked by OpenRouter)" }];
let cache: Promise<FreeModel[]> | null = null;

type ApiModel = { id?: string; name?: string; architecture?: { output_modalities?: string[] } };

export function pickFreeModels(models: ApiModel[]): FreeModel[] {
  const free = models
    .filter(
      (m) =>
        m.id?.endsWith(":free") && (m.architecture?.output_modalities ?? ["text"]).includes("text"),
    )
    .map((m) => ({ id: m.id!, label: m.name ?? m.id! }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return [...FALLBACK, ...free];
}

export function fetchFreeModels(): Promise<FreeModel[]> {
  cache ??= fetch("https://openrouter.ai/api/v1/models")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((j: { data?: ApiModel[] }) => pickFreeModels(j.data ?? []))
    .catch(() => {
      cache = null; // try again next time
      return FALLBACK;
    });
  return cache;
}

export function useFreeModels(enabled = true): FreeModel[] {
  const [models, setModels] = useState<FreeModel[]>(FALLBACK);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void fetchFreeModels().then((m) => {
      if (live) setModels(m);
    });
    return () => {
      live = false;
    };
  }, [enabled]);
  return models;
}
