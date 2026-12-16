import { describe, expect, it } from "vitest";
import {
  distributeTextAsCues,
  findActiveCueIdx,
  fitCues,
  fixCueTiming,
  isRtlText,
  parseSubtitleFile,
  type Cue,
} from "@/lib/captions";
import { cuesToBilingualVtt, cuesToSrt, cuesToVtt } from "@/lib/subtitleExport";
import { cueFingerprint, makeVideoKey } from "@/lib/videoAiCache";

const two: Cue[] = [
  { start: 1, end: 2.5, text: "Hello" },
  { start: 3, end: 4, text: "World" },
];

describe("reading subtitle files", () => {
  it("reads SRT", () => {
    const srt =
      "1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>Hello</i>\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nWorld\r\n";
    expect(parseSubtitleFile(srt, "a.srt")).toEqual(two);
  });

  it("reads WebVTT with short timestamps", () => {
    const vtt = "WEBVTT\n\n00:01.000 --> 00:02.500\nHello\n\n00:03.000 --> 00:04.000\nWorld";
    expect(parseSubtitleFile(vtt, "a.vtt")).toEqual(two);
  });

  it("reads ASS, including commas in the text", () => {
    const ass =
      "[Events]\nFormat: Layer, Start, End, Style, Text\nDialogue: 0,0:00:01.00,0:00:02.50,Default,{\\i1}Yes, really\\Nit works";
    expect(parseSubtitleFile(ass, "a.ass")).toEqual([
      { start: 1, end: 2.5, text: "Yes, really it works" },
    ]);
  });

  it("reads TTML", () => {
    const ttml =
      '<tt><body><div><p begin="00:00:01.000" end="2.5s">Tom &amp; Jerry<br/>again</p></div></body></tt>';
    expect(parseSubtitleFile(ttml, "a.ttml")).toEqual([
      { start: 1, end: 2.5, text: "Tom & Jerry again" },
    ]);
  });
});

describe("cues", () => {
  it("finds the line for a moment, and nothing in a gap", () => {
    expect(findActiveCueIdx(two, 1.2)).toBe(0);
    expect(findActiveCueIdx(two, 2.7)).toBe(-1);
  });

  it("sorts, removes overlaps and gives every cue a length", () => {
    const fixed = fixCueTiming([
      { start: 5, end: 5, text: "c" },
      { start: 1, end: 4, text: "a" },
      { start: 2, end: 3, text: "b" },
    ]);
    expect(fixed.map((c) => c.text)).toEqual(["a", "b", "c"]);
    expect(fixed[0].end).toBe(2);
    expect(fixed.every((c) => c.end > c.start)).toBe(true);
  });

  it("spreads a plain transcript over the whole video", () => {
    const cues = distributeTextAsCues("One sentence here. ".repeat(30), 60);
    expect(cues[0].start).toBe(0);
    expect(cues.at(-1)!.end).toBeCloseTo(60);
  });

  it("joins neighbours so a long video still fits in one request", () => {
    const long = Array.from({ length: 4500 }, (_, i) => ({ start: i, end: i + 1, text: `w${i}` }));
    const fitted = fitCues(long, 2000);
    expect(fitted.length).toBeLessThanOrEqual(2000);
    expect(fitted.at(-1)!.end).toBe(4500);
    expect(fitted.map((c) => c.text).join(" ")).toBe(long.map((c) => c.text).join(" "));
  });

  it("gives different captions different keys, even with the same first and last line", () => {
    const other = [two[0], { start: 2.6, end: 2.9, text: "middle" }, two[1]];
    const edited = [two[0], { start: 2.6, end: 2.9, text: "changed" }, two[1]];
    expect(cueFingerprint(other)).not.toBe(cueFingerprint(edited));
    expect(makeVideoKey(undefined, two)).toBe("");
  });

  it("spots right-to-left text", () => {
    expect(isRtlText("مرحبا")).toBe(true);
    expect(isRtlText("Hello")).toBe(false);
  });
});

describe("saving subtitles", () => {
  it("reads back what it writes", () => {
    expect(parseSubtitleFile(cuesToSrt(two), "x.srt")).toEqual(two);
    expect(parseSubtitleFile(cuesToVtt(two), "x.vtt")).toEqual(two);
  });

  it("stacks both languages in a bilingual file", () => {
    const back = parseSubtitleFile(cuesToBilingualVtt(two, ["Bonjour", "Monde"]), "x.vtt");
    expect(back[0].text).toBe("Hello Bonjour");
  });
});
