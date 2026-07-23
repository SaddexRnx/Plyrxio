// Browser-safe constants shared by dashboard + server code.
export type PlanId = "free" | "pro" | "business";

export const PLAN_LIMITS: Record<PlanId, {
  label: string;
  sttMinutesPerMonth: number;
  translationRequestsPerMonth: number;
  aiChatRequestsPerMonth: number;
  maxEmbedProjects: number;
  maxAllowedDomains: number;
}> = {
  free: {
    label: "Free",
    sttMinutesPerMonth: 120,
    translationRequestsPerMonth: 500,
    aiChatRequestsPerMonth: 500,
    maxEmbedProjects: 3,
    maxAllowedDomains: 5,
  },
  pro: {
    label: "Pro",
    sttMinutesPerMonth: 1_500,
    translationRequestsPerMonth: 10_000,
    aiChatRequestsPerMonth: 10_000,
    maxEmbedProjects: 25,
    maxAllowedDomains: 25,
  },
  business: {
    label: "Business",
    sttMinutesPerMonth: 10_000,
    translationRequestsPerMonth: 100_000,
    aiChatRequestsPerMonth: 100_000,
    maxEmbedProjects: 500,
    maxAllowedDomains: 250,
  },
};

export function normalizeDomain(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  // strip protocol + path
  const withoutProto = trimmed.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  // drop port
  const host = withoutProto.split(":")[0];
  if (!/^([a-z0-9*-]+\.)*[a-z0-9-]+(\.[a-z]{2,})?$/i.test(host)) return null;
  return host;
}

/** true when `origin` host matches one of the allowed patterns (supports `*.example.com`). */
export function originAllowed(originHost: string | null, allowed: string[]): boolean {
  if (!allowed.length) return true; // no restriction set = allow all
  if (!originHost) return false;
  const host = originHost.toLowerCase();
  return allowed.some((pattern) => {
    if (pattern.startsWith("*.")) {
      const suffix = pattern.slice(1); // ".example.com"
      return host === pattern.slice(2) || host.endsWith(suffix);
    }
    return host === pattern;
  });
}
