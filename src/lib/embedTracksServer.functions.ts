// Per-user server-side cache for extracted embedded subtitle tracks. Signed-in
// users get their detection results synced across devices; blob:/data: URLs
// are still skipped by the caller (per-session only).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { EmbeddedTrack, BitmapTrack } from "./ffmpegExtract";

const KeyInput = z.object({ sourceKey: z.string().min(1).max(2048) });

const SaveInput = z.object({
  sourceKey: z.string().min(1).max(2048),
  tracks: z.array(z.any()).max(50),
  bitmap: z.array(z.any()).max(50),
});

export const getMyEmbedTracks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => KeyInput.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("user_embed_tracks")
      .select("tracks, bitmap_tracks, updated_at")
      .eq("user_id", userId)
      .eq("source_key", data.sourceKey)
      .maybeSingle();
    if (error) return { hit: false as const, error: error.message };
    if (!row) return { hit: false as const };
    return {
      hit: true as const,
      tracks: (row.tracks ?? []) as EmbeddedTrack[],
      bitmap: (row.bitmap_tracks ?? []) as BitmapTrack[],
      updatedAt: row.updated_at as string,
    };
  });

export const saveMyEmbedTracks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => SaveInput.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const payload = {
      user_id: userId,
      source_key: data.sourceKey,
      tracks: data.tracks,
      bitmap_tracks: data.bitmap,
      byte_size: JSON.stringify(data.tracks).length + JSON.stringify(data.bitmap).length,
    };
    const { error } = await supabase
      .from("user_embed_tracks")
      .upsert(payload, { onConflict: "user_id,source_key" });
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });
