// Client-side device capability detection for STT provider routing.
// Cached per session; safe on SSR (returns "unknown" tier).
export type DeviceTier = "strong" | "medium" | "weak" | "unknown";

export type DeviceProfile = {
  cores: number;
  memoryGB: number;
  hasWebGPU: boolean;
  isMobile: boolean;
  tier: DeviceTier;
};

let cached: DeviceProfile | null = null;
let probing: Promise<DeviceProfile> | null = null;

export async function getDeviceProfile(): Promise<DeviceProfile> {
  if (cached) return cached;
  if (probing) return probing;
  probing = probe();
  cached = await probing;
  probing = null;
  return cached;
}

async function probe(): Promise<DeviceProfile> {
  if (typeof navigator === "undefined") {
    return { cores: 0, memoryGB: 0, hasWebGPU: false, isMobile: false, tier: "unknown" };
  }
  const cores = navigator.hardwareConcurrency || 0;
  const memoryGB = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 0;
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  let hasWebGPU = false;
  try {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
    if (gpu) {
      const adapter = await gpu.requestAdapter().catch(() => null);
      hasWebGPU = !!adapter;
    }
  } catch {
    /* noop */
  }

  let tier: DeviceTier = "weak";
  if (hasWebGPU && memoryGB >= 8 && cores >= 8 && !isMobile) tier = "strong";
  else if (memoryGB >= 4 && cores >= 4 && !isMobile) tier = "medium";
  else if (cores === 0 || memoryGB === 0) tier = "unknown";

  return { cores, memoryGB, hasWebGPU, isMobile, tier };
}

export function resetDeviceProfile() {
  cached = null;
  probing = null;
}
