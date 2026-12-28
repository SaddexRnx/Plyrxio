
-- Prevent non-service-role users from escalating plan/trial via direct table updates.
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' THEN
    IF NEW.plan IS DISTINCT FROM OLD.plan THEN
      NEW.plan := OLD.plan;
    END IF;
    IF NEW.trial_expires_at IS DISTINCT FROM OLD.trial_expires_at THEN
      NEW.trial_expires_at := OLD.trial_expires_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_privileged_columns ON public.profiles;
CREATE TRIGGER protect_profile_privileged_columns
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();

CREATE OR REPLACE FUNCTION public.protect_embed_project_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' THEN
    IF NEW.plan IS DISTINCT FROM OLD.plan THEN
      NEW.plan := OLD.plan;
    END IF;
    IF NEW.public_embed_id IS DISTINCT FROM OLD.public_embed_id THEN
      NEW.public_embed_id := OLD.public_embed_id;
    END IF;
    IF NEW.secret_key_hash IS DISTINCT FROM OLD.secret_key_hash THEN
      NEW.secret_key_hash := OLD.secret_key_hash;
    END IF;
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      NEW.user_id := OLD.user_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_embed_project_privileged_columns ON public.embed_projects;
CREATE TRIGGER protect_embed_project_privileged_columns
BEFORE UPDATE ON public.embed_projects
FOR EACH ROW EXECUTE FUNCTION public.protect_embed_project_privileged_columns();
