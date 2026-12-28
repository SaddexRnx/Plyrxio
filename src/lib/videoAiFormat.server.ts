export type CueLike = { start: number; end: number; text: string };

export function formatTranscript(cues: CueLike[], maxChars = 60_000) {
  const lines: string[] = [];
  let total = 0;
  for (const c of cues) {
    const m = Math.floor(c.start / 60);
    const s = Math.floor(c.start % 60);
    const line = `[${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}] ${c.text.replace(/\s+/g, " ").trim()}`;
    if (total + line.length + 1 > maxChars) {
      lines.push("[transcript truncated]");
      break;
    }
    lines.push(line);
    total += line.length + 1;
  }
  return lines.join("\n");
}
