import { expect, it } from "vitest";
import { parseStreams } from "@/lib/ffmpegExtract";

it("finds subtitle streams in normal and debug ffmpeg logs", () => {
  const log = `  Stream #0:0: Video: vp8, yuv420p, 480x640
  Stream #0:1(ara), 0, 1/1000: Subtitle: webvtt
    Metadata:
      title           : Arabic
  Stream #0:2[0x3](eng): Subtitle: mov_text (tx3g / 0x67337874), 0 kb/s (default)
  Stream #0:3(fre): Subtitle: hdmv_pgs_subtitle`;
  expect(parseStreams(log)).toEqual([
    { index: 1, lang: "ara", codec: "webvtt", title: "Arabic" },
    { index: 2, lang: "eng", codec: "mov_text", title: "" },
    { index: 3, lang: "fre", codec: "hdmv_pgs_subtitle", title: "" },
  ]);
});
