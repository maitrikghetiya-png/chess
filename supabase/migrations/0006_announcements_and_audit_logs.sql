-- Migration 0006: Announcements and Immutable Audit Logs
-- Depends on: 0005_standings_and_knockout.sql

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  summary text NOT NULL CHECK (char_length(trim(summary)) >= 3),
  category text NOT NULL DEFAULT 'Notice' CHECK (char_length(trim(category)) >= 2),
  is_pinned boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz NULL,
  author_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_published
  ON public.announcements(tournament_id, is_published, is_pinned DESC, published_at DESC);

DROP TRIGGER IF EXISTS trg_announcements_updated_at ON public.announcements;
CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tournament_id uuid NULL REFERENCES public.tournaments(id) ON DELETE SET NULL,
  actor_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (char_length(trim(action)) >= 2),
  entity_type text NOT NULL CHECK (char_length(trim(entity_type)) >= 2),
  entity_id text NOT NULL,
  old_data jsonb NULL,
  new_data jsonb NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tournament_created
  ON public.audit_logs(tournament_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON public.audit_logs(entity_type, entity_id);

CREATE OR REPLACE FUNCTION public.record_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tournament_id uuid;
  v_entity_id text;
  v_old_json jsonb;
  v_new_json jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old_json := to_jsonb(OLD);
    v_new_json := NULL;
    v_entity_id := COALESCE(v_old_json ->> 'id', '');
    v_tournament_id := COALESCE(
      NULLIF(v_old_json ->> 'tournament_id', '')::uuid,
      CASE WHEN TG_TABLE_NAME = 'tournaments' THEN NULLIF(v_old_json ->> 'id', '')::uuid ELSE NULL END
    );
  ELSIF TG_OP = 'UPDATE' THEN
    v_old_json := to_jsonb(OLD);
    v_new_json := to_jsonb(NEW);
    v_entity_id := COALESCE(v_new_json ->> 'id', '');
    v_tournament_id := COALESCE(
      NULLIF(v_new_json ->> 'tournament_id', '')::uuid,
      CASE WHEN TG_TABLE_NAME = 'tournaments' THEN NULLIF(v_new_json ->> 'id', '')::uuid ELSE NULL END
    );
  ELSE
    v_old_json := NULL;
    v_new_json := to_jsonb(NEW);
    v_entity_id := COALESCE(v_new_json ->> 'id', '');
    v_tournament_id := COALESCE(
      NULLIF(v_new_json ->> 'tournament_id', '')::uuid,
      CASE WHEN TG_TABLE_NAME = 'tournaments' THEN NULLIF(v_new_json ->> 'id', '')::uuid ELSE NULL END
    );
  END IF;

  INSERT INTO public.audit_logs (
    tournament_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    old_data,
    new_data,
    metadata
  )
  VALUES (
    v_tournament_id,
    auth.uid(),
    TG_OP,
    TG_TABLE_NAME,
    v_entity_id,
    v_old_json,
    v_new_json,
    jsonb_build_object('source', 'db_trigger')
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_tournaments ON public.tournaments;
CREATE TRIGGER trg_audit_tournaments
  AFTER INSERT OR UPDATE OR DELETE ON public.tournaments
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

DROP TRIGGER IF EXISTS trg_audit_players ON public.players;
CREATE TRIGGER trg_audit_players
  AFTER INSERT OR UPDATE OR DELETE ON public.players
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

DROP TRIGGER IF EXISTS trg_audit_match_results ON public.match_results;
CREATE TRIGGER trg_audit_match_results
  AFTER INSERT OR UPDATE OR DELETE ON public.match_results
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

DROP TRIGGER IF EXISTS trg_audit_knockout_matches ON public.knockout_matches;
CREATE TRIGGER trg_audit_knockout_matches
  AFTER INSERT OR UPDATE OR DELETE ON public.knockout_matches
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

DROP TRIGGER IF EXISTS trg_audit_announcements ON public.announcements;
CREATE TRIGGER trg_audit_announcements
  AFTER INSERT OR UPDATE OR DELETE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();
