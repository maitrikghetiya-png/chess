-- Migration 0001: Extensions, domain enums, and shared trigger helpers
-- Execute first before any table definitions.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'arbiter', 'viewer');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.tournament_status AS ENUM (
    'setup',
    'registration',
    'group_stage',
    'knockout_stage',
    'completed'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.group_code AS ENUM ('A', 'B', 'C', 'D');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.match_status AS ENUM (
    'scheduled',
    'in_progress',
    'completed',
    'postponed',
    'playoff_required'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.match_outcome AS ENUM ('1-0', '0-1', '1/2-1/2');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.result_verification_status AS ENUM (
    'unverified',
    'verified',
    'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.qualification_status AS ENUM (
    'pending',
    'in_contention',
    'qualified',
    'playoff_required',
    'eliminated'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.knockout_match_code AS ENUM (
    'QF1',
    'QF2',
    'QF3',
    'QF4',
    'SF1',
    'SF2',
    '3RD',
    'FINAL'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.knockout_stage AS ENUM (
    'quarterfinal',
    'semifinal',
    'third_place',
    'final'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
