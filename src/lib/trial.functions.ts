import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type TrialProfile = {
  email: string | null;
  displayName: string | null;
  trialStartedAt: string;
  trialExpiresAt: string;
  trialActive: boolean;
  embedKey: string;
};

export const getMyTrial = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<TrialProfile> => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select("email, display_name, trial_started_at, trial_expires_at")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Profile not found");
    const { encodeEmbedToken } = await import("@/lib/crypto.server");
    const now = Date.now();
    return {
      email: data.email,
      displayName: data.display_name,
      trialStartedAt: data.trial_started_at,
      trialExpiresAt: data.trial_expires_at,
      trialActive: new Date(data.trial_expires_at).getTime() > now,
      embedKey: encodeEmbedToken(context.userId),
    };
  });
