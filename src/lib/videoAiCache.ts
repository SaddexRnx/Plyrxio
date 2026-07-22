import type { SummaryData } from "@/components/player/SummaryPanel";
import type { Cue } from "./captions";

// Simple localStorage-backed cache for AI-derived per-video data.
// Keys are namespaced by the source URL + a lightweight transcript
// fingerprint so re-loading the same video reuses summaries/chat while
// a new src or fresh transcript triggers regeneration.

const NS = "omniplayer:videoai:v1";

export function makeVideoKey(src: string | undefined, cues: Cue[]): string {
  if (!src) return "";
  if (cues.length === 0) return `${src}::0`;
  const first = cues[0]?.text.slice(0, 32) ?? "";
  const last = cues[cues.length - 1]?.text.slice(-32) ?? "";
  return `${src}::${cues.length}::${first}::${last}`;
}

function readAll(): Record<string, unknown> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(NS);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    // Cap size at 200 entries — evict oldest by insertion order.
    const keys = Object.keys(all);
    if (keys.length > 200) {
      for (const k of keys.slice(0, keys.length - 200)) delete all[k];
    }
    window.localStorage.setItem(NS, JSON.stringify(all));
  } catch {
    // localStorage full or unavailable — silently give up.
  }
}

export type CachedSummary = { at: number; data: SummaryData };
export type CachedChat = {
  at: number;
  messages: { role: "user" | "assistant"; text: string; seekSeconds?: number | null }[];
};

export function loadSummary(key: string): SummaryData | null {
  if (!key) return null;
  const all = readAll();
  const entry = all[`sum::${key}`] as CachedSummary | undefined;
  return entry?.data ?? null;
}

export function saveSummary(key: string, data: SummaryData) {
  if (!key) return;
  const all = readAll();
  all[`sum::${key}`] = { at: Date.now(), data } satisfies CachedSummary;
  writeAll(all);
}

export function loadChat(key: string): CachedChat["messages"] {
  if (!key) return [];
  const all = readAll();
  const entry = all[`chat::${key}`] as CachedChat | undefined;
  return entry?.messages ?? [];
}

export function saveChat(key: string, messages: CachedChat["messages"]) {
  if (!key) return;
  const all = readAll();
  if (messages.length === 0) {
    delete all[`chat::${key}`];
  } else {
    all[`chat::${key}`] = { at: Date.now(), messages } satisfies CachedChat;
  }
  writeAll(all);
}

export type SpeakerData = { speakerCount: number; labels: string[]; assignments: number[] };
export type CachedSpeakers = { at: number; data: SpeakerData };

export function loadSpeakers(key: string): SpeakerData | null {
  if (!key) return null;
  const all = readAll();
  const entry = all[`spk::${key}`] as CachedSpeakers | undefined;
  return entry?.data ?? null;
}

export function saveSpeakers(key: string, data: SpeakerData) {
  if (!key) return;
  const all = readAll();
  all[`spk::${key}`] = { at: Date.now(), data } satisfies CachedSpeakers;
  writeAll(all);
}

