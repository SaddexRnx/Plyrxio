import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { FREE_ROUTER } from "@/lib/customAi";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AiSettingsPublic = {
  enabled: boolean;
  baseUrl: string;
  hasApiKey: boolean;
  apiKeyMask: string | null;
  defaultModel: string;
  models: Record<string, string>;
  backupModels: Record<string, string>;
};

export const getMyAiSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AiSettingsPublic> => {
    const { data, error } = await context.supabase
      .from("user_ai_settings")
      .select("enabled, base_url, api_key_encrypted, default_model, models, backup_models")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw error;
    const s = data ?? {
      enabled: false,
      base_url: "https://openrouter.ai/api/v1",
      api_key_encrypted: null,
      default_model: FREE_ROUTER,
      models: {},
      backup_models: {},
    };
    let mask: string | null = null;
    if (s.api_key_encrypted) {
      try {
        const { decryptFor } = await import("@/lib/crypto.server");
        const k = decryptFor("AI_KEY_SECRET", s.api_key_encrypted);
        mask = k.length > 8 ? `${k.slice(0, 4)}…${k.slice(-4)}` : "••••";
      } catch {
        mask = "••••";
      }
    }
    return {
      enabled: s.enabled,
      baseUrl: s.base_url,
      hasApiKey: !!s.api_key_encrypted,
      apiKeyMask: mask,
      defaultModel: s.default_model,
      models: (s.models as Record<string, string>) ?? {},
      backupModels: (s.backup_models as Record<string, string>) ?? {},
    };
  });

const SaveSchema = z.object({
  enabled: z.boolean(),
  baseUrl: z.string().url().max(500),
  apiKey: z.string().max(20_000).optional(), // omit or "" to keep existing
  clearApiKey: z.boolean().optional(),
  defaultModel: z.string().min(1).max(200),
  models: z.record(z.string(), z.string()).default({}),
  backupModels: z.record(z.string(), z.string()).default({}),
});

export const saveMyAiSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => SaveSchema.parse(input))
  .handler(async ({ context, data }) => {
    let encrypted: string | null | undefined = undefined;
    if (data.clearApiKey) encrypted = null;
    else if (data.apiKey && data.apiKey.trim()) {
      const { encryptFor } = await import("@/lib/crypto.server");
      encrypted = encryptFor("AI_KEY_SECRET", data.apiKey.trim());
    }
    const base = {
      user_id: context.userId,
      enabled: data.enabled,
      base_url: data.baseUrl,
      default_model: data.defaultModel,
      models: data.models,
      backup_models: data.backupModels,
    };
    const row = encrypted === undefined ? base : { ...base, api_key_encrypted: encrypted };
    const { error } = await context.supabase
      .from("user_ai_settings")
      .upsert(row, { onConflict: "user_id" });
    if (error) throw error;
    return { ok: true };
  });
