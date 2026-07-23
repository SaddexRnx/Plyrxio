CREATE TABLE public.user_embed_tracks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_key text NOT NULL,
  tracks jsonb NOT NULL DEFAULT '[]'::jsonb,
  bitmap_tracks jsonb NOT NULL DEFAULT '[]'::jsonb,
  byte_size integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, source_key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_embed_tracks TO authenticated;
GRANT ALL ON public.user_embed_tracks TO service_role;

ALTER TABLE public.user_embed_tracks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own embed tracks"
  ON public.user_embed_tracks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own embed tracks"
  ON public.user_embed_tracks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own embed tracks"
  ON public.user_embed_tracks FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own embed tracks"
  ON public.user_embed_tracks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX idx_user_embed_tracks_user ON public.user_embed_tracks (user_id, updated_at DESC);

CREATE TRIGGER trg_user_embed_tracks_updated_at
  BEFORE UPDATE ON public.user_embed_tracks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();