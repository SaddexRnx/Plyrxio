export type AudioChunk = { blob: Blob; start: number; duration: number };

const TARGET_RATE = 16_000;
// Smaller chunks = faster first-cue feedback and safer under the 20 MB
// server cap. 2 min mono/16 kHz/16-bit ≈ 3.8 MB per chunk.
const DEFAULT_CHUNK_SECONDS = 2 * 60;

function writeAscii(view: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
}

function encodeMonoWav(samples: Float32Array, sampleRate: number) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export async function splitMediaIntoAudioChunks(
  blob: Blob,
  chunkSeconds: number = DEFAULT_CHUNK_SECONDS,
): Promise<AudioChunk[]> {
  const context = new AudioContext();
  try {
    const source = await context.decodeAudioData(await blob.arrayBuffer());
    const frames = Math.ceil(source.duration * TARGET_RATE);
    const offline = new OfflineAudioContext(1, frames, TARGET_RATE);
    const node = offline.createBufferSource();
    node.buffer = source;
    node.connect(offline.destination);
    node.start();
    const rendered = await offline.startRendering();
    const data = rendered.getChannelData(0);
    // For very long media, grow chunks so we don't spawn hundreds of requests.
    const dynamic = source.duration > 60 * 60 ? 5 * 60 : chunkSeconds;
    const chunkFrames = dynamic * TARGET_RATE;
    const chunks: AudioChunk[] = [];
    for (let offset = 0; offset < data.length; offset += chunkFrames) {
      const samples = data.slice(offset, Math.min(offset + chunkFrames, data.length));
      chunks.push({
        blob: encodeMonoWav(samples, TARGET_RATE),
        start: offset / TARGET_RATE,
        duration: samples.length / TARGET_RATE,
      });
    }
    return chunks;
  } finally {
    void context.close();
  }
}
