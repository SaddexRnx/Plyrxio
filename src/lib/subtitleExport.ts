import type { Cue } from "./captions";

function pad(n: number, len = 2) {
  return String(Math.floor(n)).padStart(len, "0");
}

function fmtTs(t: number, sep: "." | ",") {
  const total = Math.max(0, t);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total - Math.floor(total)) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms, 3)}`;
}

export function cuesToVtt(cues: Cue[], secondary?: (string | undefined)[]): string {
  const out: string[] = ["WEBVTT", ""];
  cues.forEach((c, i) => {
    out.push(String(i + 1));
    out.push(`${fmtTs(c.start, ".")} --> ${fmtTs(c.end, ".")}`);
    out.push(c.text);
    const sec = secondary?.[i];
    if (sec && sec !== c.text) out.push(sec);
    out.push("");
  });
  return out.join("\n");
}

export function cuesToSrt(cues: Cue[], secondary?: (string | undefined)[]): string {
  const out: string[] = [];
  cues.forEach((c, i) => {
    out.push(String(i + 1));
    out.push(`${fmtTs(c.start, ",")} --> ${fmtTs(c.end, ",")}`);
    out.push(c.text);
    const sec = secondary?.[i];
    if (sec && sec !== c.text) out.push(sec);
    out.push("");
  });
  return out.join("\n");
}

// Build a single bilingual VTT that stacks the original cue text with a
// translated line beneath it. `translated` must be aligned with `cues`.
export function cuesToBilingualVtt(
  cues: Cue[],
  translated: string[],
  opts: { sourceLang?: string; targetLang?: string } = {},
): string {
  const header = [
    "WEBVTT",
    `NOTE Bilingual: ${opts.sourceLang ?? "src"} + ${opts.targetLang ?? "tgt"}`,
    "",
  ];
  const out = [...header];
  cues.forEach((c, i) => {
    out.push(String(i + 1));
    out.push(`${fmtTs(c.start, ".")} --> ${fmtTs(c.end, ".")}`);
    out.push(c.text);
    const t = translated[i];
    if (t && t !== c.text) out.push(t);
    out.push("");
  });
  return out.join("\n");
}

export function downloadTextFile(name: string, mime: string, contents: string) {
  const blob = new Blob([contents], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
