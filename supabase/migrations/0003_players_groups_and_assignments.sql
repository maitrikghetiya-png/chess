-- Migration 0003: Players (16 slots), Groups (A-D), and Group Assignments
-- Depends on: 0002_profiles_and_tournaments.sql

CREATE TABLE IF NOT EXISTS public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  slot_number integer NOT NULL CHECK (slot_number BETWEEN 1 AND 16),
  student_id text NOT NULL CHECK (char_length(trim(student_id)) >= 3),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  photo_url text NULL CHECK (
    photo_url IS NULL
    OR photo_url ~ '^(https://|/)'
  ),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_players_tournament_slot UNIQUE (tournament_id, slot_number),
  CONSTRAINT uq_players_tournament_student_id UNIQUE (tournament_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_players_tournament_slot
  ON public.players(tournament_id, slot_number);

DROP TRIGGER IF EXISTS trg_players_updated_at ON public.players;
CREATE TRIGGER trg_players_updated_at
  BEFORE UPDATE ON public.players
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  code public.group_code NOT NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 1),
  max_players integer NOT NULL DEFAULT 4 CHECK (max_players = 4),
  qualifiers_count integer NOT NULL DEFAULT 2 CHECK (qualifiers_count = 2),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_groups_tournament_code UNIQUE (tournament_id, code)
);

CREATE INDEX IF NOT EXISTS idx_groups_tournament_code
  ON public.groups(tournament_id, code);

CREATE TABLE IF NOT EXISTS public.group_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  seed_number integer NOT NULL CHECK (seed_number BETWEEN 1 AND 4),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_group_players_group_seed UNIQUE (group_id, seed_number),
  CONSTRAINT uq_group_players_tournament_player UNIQUE (tournament_id, player_id),
  CONSTRAINT uq_group_players_group_player UNIQUE (group_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_group_players_group_seed
  ON public.group_players(group_id, seed_number);
CREATE INDEX IF NOT EXISTS idx_group_players_player
  ON public.group_players(player_id);

CREATE OR REPLACE FUNCTION public.validate_group_player_tournament()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_group_tournament uuid;
  v_player_tournament uuid;
BEGIN
  SELECT tournament_id INTO v_group_tournament
  FROM public.groups
  WHERE id = NEW.group_id;

  SELECT tournament_id INTO v_player_tournament
  FROM public.players
  WHERE id = NEW.player_id;

  IF v_group_tournament IS NULL OR v_player_tournament IS NULL THEN
    RAISE EXCEPTION 'Referenced group or player does not exist.';
  END IF;

  IF NEW.tournament_id <> v_group_tournament OR NEW.tournament_id <> v_player_tournament THEN
    RAISE EXCEPTION 'Group assignment must belong to the same tournament.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_group_players_validate_tournament ON public.group_players;
CREATE TRIGGER trg_group_players_validate_tournament
  BEFORE INSERT OR UPDATE ON public.group_players
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_group_player_tournament();
