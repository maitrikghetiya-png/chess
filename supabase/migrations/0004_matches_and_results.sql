-- Migration 0004: Group-stage Matches (24 round-robin fixtures) and Match Results
-- Depends on: 0003_players_groups_and_assignments.sql

CREATE TABLE IF NOT EXISTS public.matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  fixture_code text NOT NULL CHECK (fixture_code ~ '^FIX-[A-D]-R[1-3]-M[1-2]$'),
  round_number integer NOT NULL CHECK (round_number BETWEEN 1 AND 3),
  match_in_round integer NOT NULL CHECK (match_in_round IN (1, 2)),
  board_number integer NOT NULL CHECK (board_number >= 1),
  white_player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE RESTRICT,
  black_player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE RESTRICT,
  status public.match_status NOT NULL DEFAULT 'scheduled',
  scheduled_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_matches_distinct_players CHECK (white_player_id <> black_player_id),
  CONSTRAINT uq_matches_tournament_fixture_code UNIQUE (tournament_id, fixture_code),
  CONSTRAINT uq_matches_group_round_slot UNIQUE (group_id, round_number, match_in_round),
  CONSTRAINT uq_matches_tournament_round_board UNIQUE (tournament_id, round_number, board_number)
);

-- Prevents duplicate unordered pairings inside the same group
CREATE UNIQUE INDEX IF NOT EXISTS uq_matches_group_unordered_pair
  ON public.matches (
    group_id,
    LEAST(white_player_id, black_player_id),
    GREATEST(white_player_id, black_player_id)
  );

CREATE INDEX IF NOT EXISTS idx_matches_tournament_group_round
  ON public.matches(tournament_id, group_id, round_number);
CREATE INDEX IF NOT EXISTS idx_matches_status
  ON public.matches(tournament_id, status);

DROP TRIGGER IF EXISTS trg_matches_updated_at ON public.matches;
CREATE TRIGGER trg_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.validate_match_group_membership()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_group_tournament uuid;
  v_white_in_group boolean;
  v_black_in_group boolean;
BEGIN
  SELECT tournament_id INTO v_group_tournament
  FROM public.groups
  WHERE id = NEW.group_id;

  IF v_group_tournament IS NULL OR v_group_tournament <> NEW.tournament_id THEN
    RAISE EXCEPTION 'Match group must belong to the same tournament.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.group_players
    WHERE group_id = NEW.group_id AND player_id = NEW.white_player_id
  ) INTO v_white_in_group;

  SELECT EXISTS (
    SELECT 1 FROM public.group_players
    WHERE group_id = NEW.group_id AND player_id = NEW.black_player_id
  ) INTO v_black_in_group;

  IF NOT v_white_in_group OR NOT v_black_in_group THEN
    RAISE EXCEPTION 'Both White and Black players must be assigned to the match group.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_matches_validate_group ON public.matches;
CREATE TRIGGER trg_matches_validate_group
  BEFORE INSERT OR UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_match_group_membership();

CREATE TABLE IF NOT EXISTS public.match_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  outcome public.match_outcome NOT NULL,
  white_points numeric(3,1) GENERATED ALWAYS AS (
    CASE outcome
      WHEN '1-0' THEN 1.0
      WHEN '0-1' THEN 0.0
      ELSE 0.5
    END
  ) STORED,
  black_points numeric(3,1) GENERATED ALWAYS AS (
    CASE outcome
      WHEN '1-0' THEN 0.0
      WHEN '0-1' THEN 1.0
      ELSE 0.5
    END
  ) STORED,
  verification_status public.result_verification_status NOT NULL DEFAULT 'unverified',
  submitted_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  verified_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz NULL,
  rejection_reason text NULL,
  notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_match_results_verified_fields CHECK (
    verification_status <> 'verified'
    OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)
  ),
  CONSTRAINT chk_match_results_rejected_reason CHECK (
    verification_status <> 'rejected'
    OR (rejection_reason IS NOT NULL AND char_length(trim(rejection_reason)) >= 3)
  )
);

-- Guarantees at most one verified result per match
CREATE UNIQUE INDEX IF NOT EXISTS uq_match_results_one_verified_per_match
  ON public.match_results(match_id)
  WHERE verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_match_results_tournament_status
  ON public.match_results(tournament_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_match_results_match_id
  ON public.match_results(match_id);

DROP TRIGGER IF EXISTS trg_match_results_updated_at ON public.match_results;
CREATE TRIGGER trg_match_results_updated_at
  BEFORE UPDATE ON public.match_results
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.validate_match_result_tournament()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_match_tournament uuid;
BEGIN
  SELECT tournament_id INTO v_match_tournament
  FROM public.matches
  WHERE id = NEW.match_id;

  IF v_match_tournament IS NULL OR v_match_tournament <> NEW.tournament_id THEN
    RAISE EXCEPTION 'Match result tournament_id must match the referenced match.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_match_results_validate_tournament ON public.match_results;
CREATE TRIGGER trg_match_results_validate_tournament
  BEFORE INSERT OR UPDATE ON public.match_results
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_match_result_tournament();
