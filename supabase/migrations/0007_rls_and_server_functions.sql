-- Migration 0007: Row-Level Security (RLS) Policies and Server-Side Verification/Standings RPCs
-- Depends on: 0006_announcements_and_audit_logs.sql

-- 1. Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.standings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knockout_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 2. Profiles RLS (users read own profile; admins/arbiters read all; no self role escalation; admins manage roles)
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_admin
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin_or_arbiter());

DROP POLICY IF EXISTS profiles_update_own_name ON public.profiles;
CREATE POLICY profiles_update_own_name
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
    AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
  );

DROP POLICY IF EXISTS profiles_admin_manage ON public.profiles;
CREATE POLICY profiles_admin_manage
  ON public.profiles FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Public-readable tournament structure tables (mutations strictly restricted to admin)
DROP POLICY IF EXISTS tournaments_public_read ON public.tournaments;
CREATE POLICY tournaments_public_read
  ON public.tournaments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS tournaments_admin_write ON public.tournaments;
CREATE POLICY tournaments_admin_write
  ON public.tournaments FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS players_public_read ON public.players;
CREATE POLICY players_public_read
  ON public.players FOR SELECT
  USING (true);

DROP POLICY IF EXISTS players_admin_write ON public.players;
CREATE POLICY players_admin_write
  ON public.players FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS groups_public_read ON public.groups;
CREATE POLICY groups_public_read
  ON public.groups FOR SELECT
  USING (true);

DROP POLICY IF EXISTS groups_admin_write ON public.groups;
CREATE POLICY groups_admin_write
  ON public.groups FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS group_players_public_read ON public.group_players;
CREATE POLICY group_players_public_read
  ON public.group_players FOR SELECT
  USING (true);

DROP POLICY IF EXISTS group_players_admin_write ON public.group_players;
CREATE POLICY group_players_admin_write
  ON public.group_players FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS matches_public_read ON public.matches;
CREATE POLICY matches_public_read
  ON public.matches FOR SELECT
  USING (true);

DROP POLICY IF EXISTS matches_admin_write ON public.matches;
CREATE POLICY matches_admin_write
  ON public.matches FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Match results: ONLY verified results are visible publicly; unverified/rejected visible to arbiters/admins
DROP POLICY IF EXISTS match_results_verified_public_read ON public.match_results;
CREATE POLICY match_results_verified_public_read
  ON public.match_results FOR SELECT
  USING (verification_status = 'verified' OR public.is_admin_or_arbiter());

DROP POLICY IF EXISTS match_results_admin_write ON public.match_results;
CREATE POLICY match_results_admin_write
  ON public.match_results FOR ALL
  USING (public.is_admin_or_arbiter())
  WITH CHECK (public.is_admin_or_arbiter());

-- 5. Standings & Knockout: server-calculated, public-readable
DROP POLICY IF EXISTS standings_public_read ON public.standings;
CREATE POLICY standings_public_read
  ON public.standings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS standings_admin_write ON public.standings;
CREATE POLICY standings_admin_write
  ON public.standings FOR ALL
  USING (public.is_admin_or_arbiter())
  WITH CHECK (public.is_admin_or_arbiter());

DROP POLICY IF EXISTS knockout_matches_public_read ON public.knockout_matches;
CREATE POLICY knockout_matches_public_read
  ON public.knockout_matches FOR SELECT
  USING (true);

DROP POLICY IF EXISTS knockout_matches_admin_write ON public.knockout_matches;
CREATE POLICY knockout_matches_admin_write
  ON public.knockout_matches FOR ALL
  USING (public.is_admin_or_arbiter())
  WITH CHECK (public.is_admin_or_arbiter());

-- 6. Announcements: ONLY published announcements are visible publicly; mutations strictly admin
DROP POLICY IF EXISTS announcements_published_public_read ON public.announcements;
CREATE POLICY announcements_published_public_read
  ON public.announcements FOR SELECT
  USING (is_published = true OR public.is_admin_or_arbiter());

DROP POLICY IF EXISTS announcements_admin_write ON public.announcements;
CREATE POLICY announcements_admin_write
  ON public.announcements FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 7. Audit logs: strictly restricted to admin/arbiter read; append-only (no client UPDATE/DELETE)
DROP POLICY IF EXISTS audit_logs_admin_read ON public.audit_logs;
CREATE POLICY audit_logs_admin_read
  ON public.audit_logs FOR SELECT
  USING (public.is_admin_or_arbiter());

-- 8. Server-side PostgreSQL RPC to recalculate standings solely from verified match_results
CREATE OR REPLACE FUNCTION public.recalculate_tournament_standings(p_tournament_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_upserted integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_arbiter(auth.uid()) THEN
    RAISE EXCEPTION 'Only authorised admins or arbiters may recalculate standings.';
  END IF;
  WITH verified_games AS (
    SELECT
      m.tournament_id,
      m.group_id,
      m.white_player_id AS player_id,
      m.black_player_id AS opponent_id,
      mr.white_points AS score_earned,
      CASE WHEN mr.outcome = '1-0' THEN 1 ELSE 0 END AS win_flag,
      CASE WHEN mr.outcome = '1/2-1/2' THEN 1 ELSE 0 END AS draw_flag,
      CASE WHEN mr.outcome = '0-1' THEN 1 ELSE 0 END AS loss_flag
    FROM public.matches m
    JOIN public.match_results mr
      ON mr.match_id = m.id
     AND mr.verification_status = 'verified'
    WHERE m.tournament_id = p_tournament_id

    UNION ALL

    SELECT
      m.tournament_id,
      m.group_id,
      m.black_player_id AS player_id,
      m.white_player_id AS opponent_id,
      mr.black_points AS score_earned,
      CASE WHEN mr.outcome = '0-1' THEN 1 ELSE 0 END AS win_flag,
      CASE WHEN mr.outcome = '1/2-1/2' THEN 1 ELSE 0 END AS draw_flag,
      CASE WHEN mr.outcome = '1-0' THEN 1 ELSE 0 END AS loss_flag
    FROM public.matches m
    JOIN public.match_results mr
      ON mr.match_id = m.id
     AND mr.verification_status = 'verified'
    WHERE m.tournament_id = p_tournament_id
  ),
  player_totals AS (
    SELECT
      gp.tournament_id,
      gp.group_id,
      gp.player_id,
      gp.seed_number,
      COUNT(vg.opponent_id)::integer AS played,
      COALESCE(SUM(vg.win_flag), 0)::integer AS wins,
      COALESCE(SUM(vg.draw_flag), 0)::integer AS draws,
      COALESCE(SUM(vg.loss_flag), 0)::integer AS losses,
      COALESCE(SUM(vg.score_earned), 0.0)::numeric(4,1) AS points
    FROM public.group_players gp
    LEFT JOIN verified_games vg
      ON vg.player_id = gp.player_id
     AND vg.group_id = gp.group_id
    WHERE gp.tournament_id = p_tournament_id
    GROUP BY gp.tournament_id, gp.group_id, gp.player_id, gp.seed_number
  ),
  tiebreak_totals AS (
    SELECT
      pt.*,
      COALESCE(SUM(opp.points), 0.0)::numeric(5,1) AS buchholz,
      COALESCE(SUM(vg.score_earned * opp.points), 0.0)::numeric(6,2) AS sonneborn_berger
    FROM player_totals pt
    LEFT JOIN verified_games vg
      ON vg.player_id = pt.player_id
     AND vg.group_id = pt.group_id
    LEFT JOIN player_totals opp
      ON opp.player_id = vg.opponent_id
    GROUP BY
      pt.tournament_id,
      pt.group_id,
      pt.player_id,
      pt.seed_number,
      pt.played,
      pt.wins,
      pt.draws,
      pt.losses,
      pt.points
  ),
  group_completion AS (
    SELECT
      g.id AS group_id,
      COUNT(mr.id) >= 6 AS is_complete
    FROM public.groups g
    LEFT JOIN public.matches m ON m.group_id = g.id
    LEFT JOIN public.match_results mr
      ON mr.match_id = m.id
     AND mr.verification_status = 'verified'
    WHERE g.tournament_id = p_tournament_id
    GROUP BY g.id
  ),
  ranked AS (
    SELECT
      tt.*,
      gc.is_complete,
      RANK() OVER (
        PARTITION BY tt.group_id
        ORDER BY tt.points DESC, tt.buchholz DESC, tt.sonneborn_berger DESC
      )::integer AS computed_group_rank,
      COUNT(*) OVER (
        PARTITION BY tt.group_id, tt.points, tt.buchholz, tt.sonneborn_berger
      )::integer AS exact_tie_count,
      ROW_NUMBER() OVER (
        ORDER BY tt.points DESC, tt.buchholz DESC, tt.sonneborn_berger DESC, tt.seed_number ASC
      )::integer AS computed_overall_rank
    FROM tiebreak_totals tt
    JOIN group_completion gc ON gc.group_id = tt.group_id
  )
  INSERT INTO public.standings (
    tournament_id,
    group_id,
    player_id,
    played,
    wins,
    draws,
    losses,
    points,
    buchholz,
    sonneborn_berger,
    group_rank,
    overall_rank,
    tie_break_applied,
    qualification_status,
    requires_playoff,
    calculated_at
  )
  SELECT
    r.tournament_id,
    r.group_id,
    r.player_id,
    r.played,
    r.wins,
    r.draws,
    r.losses,
    r.points,
    r.buchholz,
    r.sonneborn_berger,
    r.computed_group_rank,
    r.computed_overall_rank,
    CASE
      WHEN r.played = 0 THEN 'none'
      WHEN r.exact_tie_count > 1 THEN 'playoff_required'
      ELSE 'points'
    END,
    CASE
      WHEN NOT r.is_complete THEN
        CASE WHEN r.played = 0 THEN 'pending'::public.qualification_status ELSE 'in_contention'::public.qualification_status END
      WHEN (r.computed_group_rank + r.exact_tie_count - 1) <= 2 THEN 'qualified'::public.qualification_status
      WHEN r.computed_group_rank > 2 THEN 'eliminated'::public.qualification_status
      ELSE 'playoff_required'::public.qualification_status
    END,
    (
      r.is_complete
      AND r.computed_group_rank <= 2
      AND (r.computed_group_rank + r.exact_tie_count - 1) > 2
    ),
    now()
  FROM ranked r
  ON CONFLICT (tournament_id, player_id) DO UPDATE SET
    group_id = EXCLUDED.group_id,
    played = EXCLUDED.played,
    wins = EXCLUDED.wins,
    draws = EXCLUDED.draws,
    losses = EXCLUDED.losses,
    points = EXCLUDED.points,
    buchholz = EXCLUDED.buchholz,
    sonneborn_berger = EXCLUDED.sonneborn_berger,
    group_rank = EXCLUDED.group_rank,
    overall_rank = EXCLUDED.overall_rank,
    tie_break_applied = EXCLUDED.tie_break_applied,
    qualification_status = EXCLUDED.qualification_status,
    requires_playoff = EXCLUDED.requires_playoff,
    calculated_at = now();

  GET DIAGNOSTICS v_upserted = ROW_COUNT;

  INSERT INTO public.audit_logs (
    tournament_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  VALUES (
    p_tournament_id,
    auth.uid(),
    'RECALCULATE_STANDINGS',
    'standings',
    p_tournament_id::text,
    jsonb_build_object('rows_upserted', v_upserted)
  );

  RETURN v_upserted;
END;
$$;

-- 9. Server-side RPC for arbiter result verification
CREATE OR REPLACE FUNCTION public.verify_match_result(
  p_result_id uuid,
  p_status public.result_verification_status,
  p_rejection_reason text DEFAULT NULL
)
RETURNS public.match_results
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.match_results;
  v_actor uuid := auth.uid();
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin_or_arbiter(v_actor) THEN
    RAISE EXCEPTION 'Only authenticated arbiters or admins may verify match results.';
  END IF;

  IF p_status = 'unverified' THEN
    RAISE EXCEPTION 'Verification action must set status to verified or rejected.';
  END IF;

  UPDATE public.match_results
  SET
    verification_status = p_status,
    verified_by = v_actor,
    verified_at = now(),
    rejection_reason = CASE WHEN p_status = 'rejected' THEN p_rejection_reason ELSE NULL END
  WHERE id = p_result_id
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Match result % not found.', p_result_id;
  END IF;

  IF p_status = 'verified' THEN
    UPDATE public.matches
    SET status = 'completed'
    WHERE id = v_row.match_id;
  END IF;

  PERFORM public.recalculate_tournament_standings(v_row.tournament_id);

  RETURN v_row;
END;
$$;
