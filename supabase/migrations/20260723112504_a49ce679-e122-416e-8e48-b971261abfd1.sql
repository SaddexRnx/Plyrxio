-- ============ EMBED PROJECTS ============
CREATE TABLE public.embed_projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'My Embed',
  public_embed_id TEXT NOT NULL UNIQUE,
  secret_key_hash TEXT NOT NULL,
  allowed_domains TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro','business')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX embed_projects_user_id_idx ON public.embed_projects(user_id);
CREATE INDEX embed_projects_public_id_idx ON public.embed_projects(public_embed_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.embed_projects TO authenticated;
GRANT ALL ON public.embed_projects TO service_role;

ALTER TABLE public.embed_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own embed projects" ON public.embed_projects
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER embed_projects_updated_at BEFORE UPDATE ON public.embed_projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ USAGE EVENTS (raw log) ============
CREATE TABLE public.usage_events (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  embed_project_id UUID REFERENCES public.embed_projects(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('embed_load','video_play','translation','stt_minute','ai_chat','ai_summary')),
  quantity NUMERIC NOT NULL DEFAULT 1,
  origin TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX usage_events_user_created_idx ON public.usage_events(user_id, created_at DESC);
CREATE INDEX usage_events_project_created_idx ON public.usage_events(embed_project_id, created_at DESC);

GRANT SELECT ON public.usage_events TO authenticated;
GRANT ALL ON public.usage_events TO service_role;

ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own usage events" ON public.usage_events
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ============ USAGE QUOTAS (monthly rollup) ============
CREATE TABLE public.usage_quotas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  stt_minutes NUMERIC NOT NULL DEFAULT 0,
  translation_requests INTEGER NOT NULL DEFAULT 0,
  ai_chat_requests INTEGER NOT NULL DEFAULT 0,
  embed_loads INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, period_start)
);
CREATE INDEX usage_quotas_user_period_idx ON public.usage_quotas(user_id, period_start DESC);

GRANT SELECT ON public.usage_quotas TO authenticated;
GRANT ALL ON public.usage_quotas TO service_role;

ALTER TABLE public.usage_quotas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own quotas" ON public.usage_quotas
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER usage_quotas_updated_at BEFORE UPDATE ON public.usage_quotas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ HELPERS ============
-- Atomically increment (or create) the current-month quota row.
CREATE OR REPLACE FUNCTION public.increment_quota(
  _user_id UUID,
  _stt_minutes NUMERIC DEFAULT 0,
  _translation_requests INTEGER DEFAULT 0,
  _ai_chat_requests INTEGER DEFAULT 0,
  _embed_loads INTEGER DEFAULT 0
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _p DATE := date_trunc('month', now())::date;
BEGIN
  INSERT INTO public.usage_quotas (user_id, period_start, stt_minutes, translation_requests, ai_chat_requests, embed_loads)
  VALUES (_user_id, _p, _stt_minutes, _translation_requests, _ai_chat_requests, _embed_loads)
  ON CONFLICT (user_id, period_start) DO UPDATE SET
    stt_minutes = public.usage_quotas.stt_minutes + EXCLUDED.stt_minutes,
    translation_requests = public.usage_quotas.translation_requests + EXCLUDED.translation_requests,
    ai_chat_requests = public.usage_quotas.ai_chat_requests + EXCLUDED.ai_chat_requests,
    embed_loads = public.usage_quotas.embed_loads + EXCLUDED.embed_loads,
    updated_at = now();
END; $$;

-- Auto-create a default embed project on signup (extends handle_new_user).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_ai_settings (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
  INSERT INTO public.embed_projects (user_id, name, public_embed_id, secret_key_hash, allowed_domains)
  VALUES (
    NEW.id,
    'Default',
    'pub_' || encode(gen_random_bytes(12), 'hex'),
    encode(gen_random_bytes(32), 'hex'),
    '{}'::text[]
  );
  RETURN NEW;
END; $$;

-- Backfill: give every existing user a default embed project.
INSERT INTO public.embed_projects (user_id, name, public_embed_id, secret_key_hash, allowed_domains)
SELECT p.id, 'Default', 'pub_' || encode(gen_random_bytes(12), 'hex'), encode(gen_random_bytes(32), 'hex'), '{}'::text[]
FROM public.profiles p
WHERE NOT EXISTS (SELECT 1 FROM public.embed_projects ep WHERE ep.user_id = p.id);
