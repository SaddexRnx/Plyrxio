
DO $$ BEGIN
  CREATE TYPE public.app_plan AS ENUM ('free', 'pro', 'enterprise');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan public.app_plan NOT NULL DEFAULT 'free';

CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('subtitle_extract','ocr_bitmap','stt_transcribe','translate','summarize')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','done','failed','dead')),
  priority SMALLINT NOT NULL DEFAULT 0,
  attempts SMALLINT NOT NULL DEFAULT 0,
  max_attempts SMALLINT NOT NULL DEFAULT 3,
  run_after TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_at TIMESTAMPTZ,
  locked_by TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  result JSONB,
  error TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  embed_project_id UUID REFERENCES public.embed_projects(id) ON DELETE SET NULL,
  video_fingerprint TEXT,
  dedupe_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO authenticated;
GRANT ALL ON public.jobs TO service_role;

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users select own jobs" ON public.jobs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "users insert own jobs" ON public.jobs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX jobs_queue_idx ON public.jobs (status, run_after, priority DESC) WHERE status = 'queued';
CREATE INDEX jobs_dedupe_idx ON public.jobs (dedupe_key) WHERE dedupe_key IS NOT NULL;
CREATE INDEX jobs_user_created_idx ON public.jobs (user_id, created_at DESC);
CREATE INDEX jobs_fingerprint_idx ON public.jobs (video_fingerprint, type);

CREATE TRIGGER jobs_set_updated_at BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.job_events (
  id BIGSERIAL PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  event TEXT NOT NULL,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.job_events TO authenticated;
GRANT ALL ON public.job_events TO service_role;

ALTER TABLE public.job_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users read events on own jobs" ON public.job_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_events.job_id AND j.user_id = auth.uid()));

CREATE INDEX job_events_job_idx ON public.job_events (job_id, at DESC);

CREATE INDEX IF NOT EXISTS usage_events_user_created_idx ON public.usage_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS usage_events_project_created_idx ON public.usage_events (embed_project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS user_embed_tracks_source_idx ON public.user_embed_tracks (user_id, source_key);

CREATE OR REPLACE FUNCTION public.claim_jobs(_worker_id TEXT, _limit INT DEFAULT 5)
RETURNS SETOF public.jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  UPDATE public.jobs j
  SET status = 'running', locked_at = now(), locked_by = _worker_id, attempts = j.attempts + 1
  WHERE j.id IN (
    SELECT id FROM public.jobs
    WHERE status = 'queued' AND run_after <= now()
    ORDER BY priority DESC, run_after
    LIMIT _limit
    FOR UPDATE SKIP LOCKED
  )
  RETURNING j.*;
END; $$;

REVOKE ALL ON FUNCTION public.claim_jobs(TEXT, INT) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_jobs(TEXT, INT) TO service_role;
