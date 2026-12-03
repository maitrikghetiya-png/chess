-- Migration 0008: Enable Supabase Realtime Publication & Safeguard Unverified Knockout Drafts
-- Depends on: 0007_rls_and_server_functions.sql

-- Safely add public tournament tables to Supabase's built-in supabase_realtime publication.
-- Row-Level Security (from 0007) still governs which rows anon/authenticated subscribers receive:
--   * match_results: ONLY rows with verification_status = 'verified' are visible to public subscribers.
--   * announcements: ONLY rows with is_published = true are visible to public subscribers.
--   * audit_logs & profiles: intentionally EXCLUDED from realtime broadcast to protect privacy.
DO $$
DECLARE
  v_table text;
  v_tables text[] := ARRAY[
    'tournaments',
    'players',
    'groups',
    'group_players',
    'matches',
    'match_results',
    'standings',
    'knockout_matches',
    'announcements'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH v_table IN ARRAY v_tables LOOP
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
      EXCEPTION
        WHEN duplicate_object THEN
          NULL;
      END;
    END LOOP;
  END IF;
END
$$;

-- Ensure REPLICA IDENTITY FULL on tables where RLS/filters inspect old/new column states
ALTER TABLE public.match_results REPLICA IDENTITY FULL;
ALTER TABLE public.knockout_matches REPLICA IDENTITY FULL;
ALTER TABLE public.announcements REPLICA IDENTITY FULL;

-- Prevent unverified draft knockout outcomes from ever leaking via public SELECT / Realtime.
-- Public callers only see scheduled knockout pairings (outcome IS NULL) or verified outcomes.
CREATE OR REPLACE FUNCTION public.sanitize_unverified_knockout_outcome()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.verification_status <> 'verified' THEN
    NEW.outcome := NULL;
    NEW.playoff_format := NULL;
    NEW.playoff_outcome := NULL;
    NEW.winner_player_id := NULL;
    NEW.loser_player_id := NULL;
    NEW.verified_by := NULL;
    NEW.verified_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_knockout_sanitize_unverified ON public.knockout_matches;
CREATE TRIGGER trg_knockout_sanitize_unverified
  BEFORE INSERT OR UPDATE ON public.knockout_matches
  FOR EACH ROW
  EXECUTE FUNCTION public.sanitize_unverified_knockout_outcome();
