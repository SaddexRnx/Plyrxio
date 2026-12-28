// Per-user translation glossary: pinned phrase → preferred translation.
// Stored in localStorage, keyed by target language code so users can maintain
// separate glossaries for e.g. Spanish vs. Japanese.

export type GlossaryEntry = { source: string; target: string };
export type Glossary = Record<string, GlossaryEntry[]>; // langCode → entries

const KEY = "plyrxio:glossary:v1";

export function loadGlossary(): Glossary {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Glossary = {};
    for (const [lang, entries] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(entries)) continue;
      out[lang] = entries
        .map((e) => (e && typeof e === "object" ? (e as Partial<GlossaryEntry>) : {}))
        .filter((e) => e.source && e.target)
        .map((e) => ({
          source: String(e.source).slice(0, 120),
          target: String(e.target).slice(0, 200),
        }));
    }
    return out;
  } catch {
    return {};
  }
}

export function saveGlossary(g: Glossary): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(g));
  } catch {
    /* ignore */
  }
}

export function getEntries(g: Glossary, lang: string): GlossaryEntry[] {
  return g[lang] ?? [];
}

export function setEntries(g: Glossary, lang: string, entries: GlossaryEntry[]): Glossary {
  const next = { ...g };
  const cleaned = entries
    .map((e) => ({ source: e.source.trim(), target: e.target.trim() }))
    .filter((e) => e.source && e.target)
    .slice(0, 100);
  if (cleaned.length === 0) delete next[lang];
  else next[lang] = cleaned;
  return next;
}

// Renders a compact "SOURCE → TARGET" block for injection into prompts.
export function formatGlossaryForPrompt(entries: GlossaryEntry[]): string {
  if (entries.length === 0) return "";
  return entries.map((e) => `"${e.source}" → "${e.target}"`).join("\n");
}
