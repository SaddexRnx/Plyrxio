import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PLAN_LIMITS, normalizeDomain, type PlanId } from "@/lib/quotas";

export type EmbedProject = {
  id: string;
  name: string;
  publicEmbedId: string;
  allowedDomains: string[];
  status: "active" | "disabled";
  plan: PlanId;
  secretKeyMask: string;
  createdAt: string;
  updatedAt: string;
};

function mask(hash: string): string {
  return hash.length > 8 ? `${hash.slice(0, 4)}…${hash.slice(-4)}` : "••••";
}

async function randomHex(bytes: number): Promise<string> {
  const { randomBytes } = await import("node:crypto");
  return randomBytes(bytes).toString("hex");
}

export const listMyEmbedProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<EmbedProject[]> => {
    const { data, error } = await context.supabase
      .from("embed_projects")
      .select(
        "id, name, public_embed_id, allowed_domains, status, plan, secret_key_hash, created_at, updated_at",
      )
      .eq("user_id", context.userId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      publicEmbedId: r.public_embed_id,
      allowedDomains: (r.allowed_domains as string[]) ?? [],
      status: r.status as "active" | "disabled",
      plan: r.plan as PlanId,
      secretKeyMask: mask(r.secret_key_hash),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  });

export const createEmbedProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        name: z.string().trim().min(1).max(60),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { count } = await context.supabase
      .from("embed_projects")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId);
    const max = PLAN_LIMITS.free.maxEmbedProjects; // plan is per-project; use free as ceiling for creation
    if ((count ?? 0) >= max)
      throw new Error(
        `You've reached your embed-project limit (${max}). Delete one to add another.`,
      );
    const publicEmbedId = `pub_${await randomHex(12)}`;
    const secretKeyHash = await randomHex(32);
    const { data: row, error } = await context.supabase
      .from("embed_projects")
      .insert({
        user_id: context.userId,
        name: data.name,
        public_embed_id: publicEmbedId,
        secret_key_hash: secretKeyHash,
      })
      .select("id")
      .single();
    if (error) throw error;
    return { id: row.id, publicEmbedId };
  });

const UpdateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(60).optional(),
  allowedDomains: z.array(z.string().max(253)).max(50).optional(),
  status: z.enum(["active", "disabled"]).optional(),
});

export const updateEmbedProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => UpdateSchema.parse(input))
  .handler(async ({ context, data }) => {
    const patch: { name?: string; status?: "active" | "disabled"; allowed_domains?: string[] } = {};
    if (data.name !== undefined) patch.name = data.name;
    if (data.status !== undefined) patch.status = data.status;
    if (data.allowedDomains !== undefined) {
      const cleaned = Array.from(
        new Set(data.allowedDomains.map(normalizeDomain).filter((d): d is string => !!d)),
      );
      if (cleaned.length > PLAN_LIMITS.free.maxAllowedDomains) {
        throw new Error(`Too many domains (max ${PLAN_LIMITS.free.maxAllowedDomains}).`);
      }
      patch.allowed_domains = cleaned;
    }
    if (Object.keys(patch).length === 0) return { ok: true };
    const { error } = await context.supabase
      .from("embed_projects")
      .update(patch)
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw error;
    return { ok: true };
  });

export const regenerateEmbedSecret = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const secretKeyHash = await randomHex(32);
    const { error } = await context.supabase
      .from("embed_projects")
      .update({ secret_key_hash: secretKeyHash })
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw error;
    return { ok: true };
  });

export const deleteEmbedProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("embed_projects")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw error;
    return { ok: true };
  });
