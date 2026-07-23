// Central plan catalog — every quota check reads from here.
export type AppPlan = "free" | "pro" | "enterprise";

export interface PlanLimits {
  sttMinutesPerMonth: number;
  translationRequestsPerMonth: number;
  aiChatRequestsPerMonth: number;
  embedLoadsPerMonth: number;
  languagesPerProject: number;         // Infinity for pro/enterprise
  customBranding: boolean;             // hide "Powered by Plyrxio"
  apiAccess: boolean;                  // /api/v1/*
  priorityQueue: boolean;              // jobs.priority boost
  concurrentJobs: number;
}

export const PLAN_LIMITS: Record<AppPlan, PlanLimits> = {
  free: {
    sttMinutesPerMonth: 30,
    translationRequestsPerMonth: 200,
    aiChatRequestsPerMonth: 50,
    embedLoadsPerMonth: 1_000,
    languagesPerProject: 2,
    customBranding: false,
    apiAccess: false,
    priorityQueue: false,
    concurrentJobs: 1,
  },
  pro: {
    sttMinutesPerMonth: 600,
    translationRequestsPerMonth: 10_000,
    aiChatRequestsPerMonth: 2_000,
    embedLoadsPerMonth: 100_000,
    languagesPerProject: Number.POSITIVE_INFINITY,
    customBranding: true,
    apiAccess: true,
    priorityQueue: true,
    concurrentJobs: 5,
  },
  enterprise: {
    sttMinutesPerMonth: Number.POSITIVE_INFINITY,
    translationRequestsPerMonth: Number.POSITIVE_INFINITY,
    aiChatRequestsPerMonth: Number.POSITIVE_INFINITY,
    embedLoadsPerMonth: Number.POSITIVE_INFINITY,
    languagesPerProject: Number.POSITIVE_INFINITY,
    customBranding: true,
    apiAccess: true,
    priorityQueue: true,
    concurrentJobs: 25,
  },
};

export const PLAN_LABELS: Record<AppPlan, string> = {
  free: "Free",
  pro: "Pro",
  enterprise: "Enterprise",
};

export type QuotaFeature = "stt_minutes" | "translation_requests" | "ai_chat_requests" | "embed_loads";

export function limitForFeature(plan: AppPlan, feature: QuotaFeature): number {
  const l = PLAN_LIMITS[plan];
  switch (feature) {
    case "stt_minutes": return l.sttMinutesPerMonth;
    case "translation_requests": return l.translationRequestsPerMonth;
    case "ai_chat_requests": return l.aiChatRequestsPerMonth;
    case "embed_loads": return l.embedLoadsPerMonth;
  }
}
