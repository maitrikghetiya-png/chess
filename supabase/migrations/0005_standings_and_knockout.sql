-- Migration 0005: Standings and Knockout Bracket Matches
-- Depends on: 0004_matches_and_results.sql

CREATE TABLE IF NOT EXISTS public.standings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  played integer NOT NULL DEFAULT 0 CHECK (played BETWEEN 0 AND 3),
  wins integer NOT NULL DEFAULT 0 CHECK (wins >= 0),
  draws integer NOT NULL DEFAULT 0 CHECK (draws >= 0),
  losses integer NOT NULL DEFAULT 0 CHECK (losses >= 0),
  points numeric(4,1) NOT NULL DEFAULT 0.0 CHECK (points >= 0.0 AND points <= 3.0),
  head_to_head_points numeric(4,1) NULL,
  buchholz numeric(5,1) NOT NULL DEFAULT 0.0,
  sonneborn_berger numeric(6,2) NOT NULL DEFAULT 0.0,
  group_rank integer NOT NULL CHECK (group_rank BETWEEN 1 AND 4),
  overall_rank integer NULL CHECK (overall_rank IS NULL OR overall_rank BETWEEN 1 AND 16),
  tie_break_applied text NOT NULL DEFAULT 'none' CHECK (
    tie_break_applied IN (
      'points',
      'head_to_head',
      'buchholz',
      'sonneborn_berger',
      'playoff_required',
      'none'
    )
  ),
  qualification_status public.qualification_status NOT NULL DEFAULT 'pending',
  requires_playoff boolean NOT NULL DEFAULT false,
  calculated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_standings_wdl_sum CHECK (played = wins + draws + losses),
  CONSTRAINT chk_standings_points_formula CHECK (points = wins * 1.0 + draws * 0.5),
  CONSTRAINT uq_standings_tournament_player UNIQUE (tournament_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_standings_group_rank
  ON public.standings(group_id, group_rank, points DESC);
CREATE INDEX IF NOT EXISTS idx_standings_tournament_overall
  ON public.standings(tournament_id, overall_rank);

CREATE TABLE IF NOT EXISTS public.knockout_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  match_code public.knockout_match_code NOT NULL,
  stage public.knockout_stage NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  white_player_id uuid NULL REFERENCES public.players(id) ON DELETE RESTRICT,
  black_player_id uuid NULL REFERENCES public.players(id) ON DELETE RESTRICT,
  white_seed_label text NULL,
  black_seed_label text NULL,
  status public.match_status NOT NULL DEFAULT 'scheduled',
  outcome public.match_outcome NULL,
  playoff_format text NULL,
  playoff_outcome text NULL CHECK (
    playoff_outcome IS NULL OR playoff_outcome IN ('1-0', '0-1')
  ),
  winner_player_id uuid NULL REFERENCES public.players(id) ON DELETE RESTRICT,
  loser_player_id uuid NULL REFERENCES public.players(id) ON DELETE RESTRICT,
  verification_status public.result_verification_status NOT NULL DEFAULT 'unverified',
  verified_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz NULL,
  scheduled_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_knockout_matches_tournament_code UNIQUE (tournament_id, match_code),
  CONSTRAINT chk_knockout_distinct_players CHECK (
    white_player_id IS NULL
    OR black_player_id IS NULL
    OR white_player_id <> black_player_id
  ),
  CONSTRAINT chk_knockout_winner_in_match CHECK (
    winner_player_id IS NULL
    OR winner_player_id = white_player_id
    OR winner_player_id = black_player_id
  ),
  CONSTRAINT chk_knockout_loser_in_match CHECK (
    loser_player_id IS NULL
    OR loser_player_id = white_player_id
    OR loser_player_id = black_player_id
  ),
  CONSTRAINT chk_knockout_winner_ne_loser CHECK (
    winner_player_id IS NULL
    OR loser_player_id IS NULL
    OR winner_player_id <> loser_player_id
  ),
  -- Drawn knockout match MUST have a configured playoff before advancing winner/loser
  CONSTRAINT chk_knockout_draw_requires_playoff CHECK (
    outcome IS DISTINCT FROM '1/2-1/2'
    OR (winner_player_id IS NULL AND loser_player_id IS NULL)
    OR (
      playoff_format IS NOT NULL
      AND char_length(trim(playoff_format)) > 0
      AND playoff_outcome IN ('1-0', '0-1')
    )
  ),
  CONSTRAINT chk_knockout_verified_fields CHECK (
    verification_status <> 'verified'
    OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_knockout_matches_tournament_stage
  ON public.knockout_matches(tournament_id, stage, match_code);

DROP TRIGGER IF EXISTS trg_knockout_matches_updated_at ON public.knockout_matches;
CREATE TRIGGER trg_knockout_matches_updated_at
  BEFORE UPDATE ON public.knockout_matches
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
