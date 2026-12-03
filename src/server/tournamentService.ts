import { generateGroupStageFixtures } from '../engine/fixtureGenerator.ts';
import { buildKnockoutBracket } from '../engine/knockoutEngine.ts';
import { calculateTournamentStandings } from '../engine/scoringEngine.ts';
import type { GroupFixture, MatchStatus } from '../types/fixture.ts';
import type {
  KnockoutBracketReport,
  KnockoutMatchId,
  KnockoutMatchSubmission,
  KnockoutPlayoffConfig,
} from '../types/knockout.ts';
import type { GroupCode, PlayerDirectorySlot, PlayerProfile } from '../types/player.ts';
import type {
  MatchResultOutcome,
  ResultVerificationStatus,
  SubmittedMatchResult,
  TournamentStandingsReport,
} from '../types/scoring.ts';
import type { AnnouncementItem } from '../types/tournament.ts';
import { getSupabaseAdmin } from './supabaseAdmin.ts';

const TOTAL_SLOTS = 16;
const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface PublicTournamentSnapshot {
  tournament: {
    id: string;
    slug: string;
    title: string;
    tagline: string;
    season: string;
    status: string;
    startDate: string | null;
    venue: string | null;
  } | null;
  slots: PlayerDirectorySlot[];
  fixtures: GroupFixture[];
  verifiedResults: SubmittedMatchResult[];
  standings: TournamentStandingsReport;
  knockout: KnockoutBracketReport;
  announcements: AnnouncementItem[];
  updatedAt: string;
}

export interface AdminResultRecord {
  id: string;
  matchId: string;
  fixtureCode: string;
  groupCode: GroupCode;
  roundNumber: number;
  whiteName: string;
  blackName: string;
  outcome: MatchResultOutcome;
  verificationStatus: ResultVerificationStatus;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
}

export interface AdminAnnouncementRecord {
  id: string;
  title: string;
  summary: string;
  category: string;
  isPinned: boolean;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
}

export interface AdminAuditLogRecord {
  id: number;
  tournament_id: string | null;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminOverviewSnapshot extends PublicTournamentSnapshot {
  allMatchResults: AdminResultRecord[];
  allAnnouncements: AdminAnnouncementRecord[];
  auditLogs: AdminAuditLogRecord[];
}

interface DbPlayerRow {
  id: string;
  slot_number: number;
  student_id: string;
  full_name: string;
  photo_url: string | null;
  is_active: boolean;
}

interface DbGroupRow {
  id: string;
  code: GroupCode;
  name: string;
}

interface DbGroupPlayerRow {
  group_id: string;
  player_id: string;
  seed_number: number;
}

interface DbMatchRow {
  id: string;
  group_id: string;
  fixture_code: string;
  round_number: 1 | 2 | 3;
  match_in_round: 1 | 2;
  board_number: number;
  white_player_id: string;
  black_player_id: string;
  status: MatchStatus;
  scheduled_at: string | null;
}

interface DbMatchResultRow {
  id: string;
  match_id: string;
  outcome: MatchResultOutcome;
  verification_status: ResultVerificationStatus;
  submitted_at: string | null;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
}

interface DbKnockoutRow {
  id: string;
  match_code: KnockoutMatchId;
  outcome: MatchResultOutcome | null;
  playoff_format: string | null;
  playoff_outcome: '1-0' | '0-1' | null;
  verification_status: ResultVerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
}

function buildEmptySlots(): PlayerDirectorySlot[] {
  const slots: PlayerDirectorySlot[] = [];
  for (let slotNumber = 1; slotNumber <= TOTAL_SLOTS; slotNumber += 1) {
    const groupIndex = Math.floor((slotNumber - 1) / 4);
    const seedNumber = ((slotNumber - 1) % 4) + 1;
    slots.push({
      id: `unregistered-slot-${String(slotNumber).padStart(2, '0')}`,
      slotNumber,
      isRegistered: false,
      groupCode: GROUP_CODES[groupIndex],
      seedNumber,
    });
  }
  return slots;
}

function formatTimeLabel(iso: string | null): string {
  if (!iso) return 'To be scheduled';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return 'To be scheduled';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

async function resolveActiveTournament(slug?: string) {
  const admin = getSupabaseAdmin();
  if (!admin) return null;

  let query = admin
    .from('tournaments')
    .select('id, slug, title, tagline, season, status, start_date, venue')
    .order('created_at', { ascending: false })
    .limit(1);

  if (slug) {
    query = query.eq('slug', slug);
  }

  const { data, error } = await query.maybeSingle();
  if (error) {
    throw new Error('Failed to load tournament metadata.', { cause: error });
  }
  return data;
}

async function ensureGroupsForTournament(tournamentId: string) {
  const admin = getSupabaseAdmin();
  if (!admin) return;

  const defaultGroups = GROUP_CODES.map((code) => ({
    tournament_id: tournamentId,
    code,
    name: `Group ${code}`,
    max_players: 4,
    qualifiers_count: 2,
  }));

  await admin.from('groups').upsert(defaultGroups, {
    onConflict: 'tournament_id,code',
    ignoreDuplicates: true,
  });
}

async function writeAuditEntry(params: {
  tournamentId: string | null;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  oldData?: unknown;
  newData?: unknown;
  metadata?: Record<string, unknown>;
}) {
  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { error } = await admin.from('audit_logs').insert({
    tournament_id: params.tournamentId,
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    old_data: params.oldData ?? null,
    new_data: params.newData ?? null,
    metadata: params.metadata ?? { source: 'express_api' },
  });

  if (error) {
    console.error('Failed to record audit log:', error);
  }
}

export async function fetchPublicTournamentSnapshot(
  slug?: string,
): Promise<PublicTournamentSnapshot | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;

  const tournament = await resolveActiveTournament(slug);
  if (!tournament) {
    const emptySlots = buildEmptySlots();
    const emptyFixtures = generateGroupStageFixtures({ slots: emptySlots });
    const emptyStandings = calculateTournamentStandings({
      slots: emptySlots,
      fixtures: emptyFixtures,
      results: [],
    });
    const emptyKnockout = buildKnockoutBracket(emptyStandings, []);
    return {
      tournament: null,
      slots: emptySlots,
      fixtures: emptyFixtures,
      verifiedResults: [],
      standings: emptyStandings,
      knockout: emptyKnockout,
      announcements: [],
      updatedAt: new Date().toISOString(),
    };
  }

  const [
    playersRes,
    groupsRes,
    groupPlayersRes,
    matchesRes,
    resultsRes,
    knockoutRes,
    announcementsRes,
  ] = await Promise.all([
    admin
      .from('players')
      .select('id, slot_number, student_id, full_name, photo_url, is_active')
      .eq('tournament_id', tournament.id)
      .eq('is_active', true),
    admin
      .from('groups')
      .select('id, code, name')
      .eq('tournament_id', tournament.id),
    admin
      .from('group_players')
      .select('group_id, player_id, seed_number')
      .eq('tournament_id', tournament.id),
    admin
      .from('matches')
      .select(
        'id, group_id, fixture_code, round_number, match_in_round, board_number, white_player_id, black_player_id, status, scheduled_at',
      )
      .eq('tournament_id', tournament.id)
      .order('round_number', { ascending: true })
      .order('board_number', { ascending: true }),
    admin
      .from('match_results')
      .select('id, match_id, outcome, verification_status, submitted_at, verified_by, verified_at')
      .eq('tournament_id', tournament.id)
      .eq('verification_status', 'verified'),
    admin
      .from('knockout_matches')
      .select(
        'id, match_code, outcome, playoff_format, playoff_outcome, verification_status, verified_by, verified_at',
      )
      .eq('tournament_id', tournament.id),
    admin
      .from('announcements')
      .select('id, title, summary, category, published_at')
      .eq('tournament_id', tournament.id)
      .eq('is_published', true)
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(10),
  ]);

  const queryError =
    playersRes.error ||
    groupsRes.error ||
    groupPlayersRes.error ||
    matchesRes.error ||
    resultsRes.error ||
    knockoutRes.error ||
    announcementsRes.error;
  if (queryError) {
    throw new Error('Failed to query tournament state from Supabase.', {
      cause: queryError,
    });
  }

  const players = (playersRes.data ?? []) as DbPlayerRow[];
  const groups = (groupsRes.data ?? []) as DbGroupRow[];
  const groupPlayers = (groupPlayersRes.data ?? []) as DbGroupPlayerRow[];
  const dbMatches = (matchesRes.data ?? []) as DbMatchRow[];
  const dbResults = (resultsRes.data ?? []) as DbMatchResultRow[];
  const dbKnockout = (knockoutRes.data ?? []) as DbKnockoutRow[];

  const groupById = new Map<string, DbGroupRow>();
  for (const g of groups) {
    groupById.set(g.id, g);
  }

  const assignmentByPlayerId = new Map<string, { groupCode: GroupCode; seedNumber: number }>();
  for (const gp of groupPlayers) {
    const grp = groupById.get(gp.group_id);
    if (grp) {
      assignmentByPlayerId.set(gp.player_id, {
        groupCode: grp.code,
        seedNumber: gp.seed_number,
      });
    }
  }

  const playerById = new Map<string, DbPlayerRow>();
  const playerBySlot = new Map<number, DbPlayerRow>();
  for (const p of players) {
    playerById.set(p.id, p);
    playerBySlot.set(p.slot_number, p);
  }

  const initialSlots: PlayerDirectorySlot[] = [];
  for (let slotNumber = 1; slotNumber <= TOTAL_SLOTS; slotNumber += 1) {
    const p = playerBySlot.get(slotNumber);
    const defaultGroup = GROUP_CODES[Math.floor((slotNumber - 1) / 4)];
    const defaultSeed = ((slotNumber - 1) % 4) + 1;

    if (!p) {
      initialSlots.push({
        id: `unregistered-slot-${String(slotNumber).padStart(2, '0')}`,
        slotNumber,
        isRegistered: false,
        groupCode: defaultGroup,
        seedNumber: defaultSeed,
      });
      continue;
    }

    const assignment = assignmentByPlayerId.get(p.id);
    const profile: PlayerProfile = {
      id: p.id,
      slotNumber: p.slot_number,
      isRegistered: true,
      isDemo: false,
      name: p.full_name,
      studentId: p.student_id,
      photoUrl: p.photo_url,
      groupCode: assignment?.groupCode ?? defaultGroup,
      seedNumber: assignment?.seedNumber ?? defaultSeed,
      stats: { played: 0, wins: 0, draws: 0, losses: 0 },
      points: 0,
      qualificationStatus: 'pending',
      recentMatches: [],
    };
    initialSlots.push(profile);
  }

  const slotByPlayerId = new Map<string, PlayerDirectorySlot>();
  for (const s of initialSlots) {
    if (s.isRegistered) {
      slotByPlayerId.set(s.id, s);
    }
  }

  let fixtures: GroupFixture[];
  const fixtureCodeByMatchId = new Map<string, string>();

  if (dbMatches.length > 0) {
    fixtures = dbMatches.map((m) => {
      fixtureCodeByMatchId.set(m.id, m.fixture_code);
      const grp = groupById.get(m.group_id);
      const whiteSlot = slotByPlayerId.get(m.white_player_id);
      const blackSlot = slotByPlayerId.get(m.black_player_id);
      const groupCode = grp?.code ?? 'A';

      return {
        id: m.fixture_code,
        groupCode,
        round: m.round_number,
        matchNumberInRound: m.match_in_round,
        boardNumber: m.board_number,
        scheduledAt: m.scheduled_at,
        scheduledTimeLabel: formatTimeLabel(m.scheduled_at),
        status: m.status,
        whitePlayer: whiteSlot?.isRegistered
          ? {
              slotNumber: whiteSlot.slotNumber,
              seedNumber: whiteSlot.seedNumber,
              groupCode: whiteSlot.groupCode,
              playerId: whiteSlot.id,
              studentId: whiteSlot.studentId,
              displayName: whiteSlot.name,
              photoUrl: whiteSlot.photoUrl,
              isRegistered: true,
              isDemo: false,
            }
          : {
              slotNumber: 0,
              seedNumber: 1,
              groupCode,
              playerId: m.white_player_id,
              studentId: null,
              displayName: playerById.get(m.white_player_id)?.full_name ?? 'TBD',
              photoUrl: null,
              isRegistered: Boolean(playerById.get(m.white_player_id)),
              isDemo: false,
            },
        blackPlayer: blackSlot?.isRegistered
          ? {
              slotNumber: blackSlot.slotNumber,
              seedNumber: blackSlot.seedNumber,
              groupCode: blackSlot.groupCode,
              playerId: blackSlot.id,
              studentId: blackSlot.studentId,
              displayName: blackSlot.name,
              photoUrl: blackSlot.photoUrl ?? null,
              isRegistered: true,
              isDemo: false,
            }
          : {
              slotNumber: 0,
              seedNumber: 2,
              groupCode,
              playerId: m.black_player_id,
              studentId: null,
              displayName: playerById.get(m.black_player_id)?.full_name ?? 'TBD',
              photoUrl: null,
              isRegistered: Boolean(playerById.get(m.black_player_id)),
              isDemo: false,
            },
      };
    });
  } else {
    fixtures = generateGroupStageFixtures({
      slots: initialSlots,
      baseStartDateIso: tournament.start_date,
    });
  }

  const verifiedResults: SubmittedMatchResult[] = dbResults
    .map((r) => {
      const fixtureCode = fixtureCodeByMatchId.get(r.match_id);
      if (!fixtureCode) return null;
      return {
        fixtureId: fixtureCode,
        outcome: r.outcome,
        verificationStatus: r.verification_status,
        submittedAt: r.submitted_at,
        verifiedBy: r.verified_by,
        verifiedAt: r.verified_at,
      } as SubmittedMatchResult;
    })
    .filter((item): item is SubmittedMatchResult => item !== null);

  const standings = calculateTournamentStandings({
    slots: initialSlots,
    fixtures,
    results: verifiedResults,
  });

  const standingBySlot = new Map(
    standings.overallLeaderboard.map((row) => [row.slotNumber, row]),
  );
  const enrichedSlots: PlayerDirectorySlot[] = initialSlots.map((slot) => {
    if (!slot.isRegistered) return slot;
    const row = standingBySlot.get(slot.slotNumber);
    if (!row) return slot;
    return {
      ...slot,
      stats: {
        played: row.played,
        wins: row.wins,
        draws: row.draws,
        losses: row.losses,
      },
      points: row.points,
      qualificationStatus:
        row.qualificationStatus === 'playoff_required'
          ? 'in_contention'
          : row.qualificationStatus,
    };
  });

  const knockoutSubmissions: KnockoutMatchSubmission[] = dbKnockout
    .filter(
      (k): k is DbKnockoutRow & { outcome: MatchResultOutcome } =>
        Boolean(k.outcome) && k.verification_status === 'verified',
    )
    .map((k) => ({
      matchId: k.match_code,
      outcome: k.outcome,
      verificationStatus: k.verification_status,
      playoff:
        k.playoff_format && k.playoff_outcome
          ? { format: k.playoff_format, outcome: k.playoff_outcome }
          : null,
      verifiedBy: k.verified_by,
      verifiedAt: k.verified_at,
    }));

  const knockout = buildKnockoutBracket(standings, knockoutSubmissions);

  const announcements: AnnouncementItem[] = (announcementsRes.data ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    summary: a.summary,
    category: a.category,
    publishedAt: a.published_at ?? '',
  }));

  return {
    tournament: {
      id: tournament.id,
      slug: tournament.slug,
      title: tournament.title,
      tagline: tournament.tagline,
      season: tournament.season,
      status: tournament.status,
      startDate: tournament.start_date,
      venue: tournament.venue,
    },
    slots: enrichedSlots,
    fixtures,
    verifiedResults,
    standings,
    knockout,
    announcements,
    updatedAt: new Date().toISOString(),
  };
}

export async function fetchAdminOverviewSnapshot(): Promise<AdminOverviewSnapshot | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;

  const publicSnapshot = await fetchPublicTournamentSnapshot();
  if (!publicSnapshot) return null;

  if (!publicSnapshot.tournament) {
    return {
      ...publicSnapshot,
      allMatchResults: [],
      allAnnouncements: [],
      auditLogs: [],
    };
  }

  const tid = publicSnapshot.tournament.id;
  const [matchesRes, resultsRes, announcementsRes, logsRes] = await Promise.all([
    admin
      .from('matches')
      .select('id, fixture_code, group_id, round_number, white_player_id, black_player_id')
      .eq('tournament_id', tid),
    admin
      .from('match_results')
      .select(
        'id, match_id, outcome, verification_status, submitted_at, verified_at, rejection_reason',
      )
      .eq('tournament_id', tid)
      .order('submitted_at', { ascending: false }),
    admin
      .from('announcements')
      .select('id, title, summary, category, is_pinned, is_published, published_at, created_at')
      .eq('tournament_id', tid)
      .order('created_at', { ascending: false }),
    admin
      .from('audit_logs')
      .select('id, tournament_id, actor_id, action, entity_type, entity_id, metadata, created_at')
      .eq('tournament_id', tid)
      .order('created_at', { ascending: false })
      .limit(80),
  ]);

  const playerNameById = new Map<string, string>();
  for (const s of publicSnapshot.slots) {
    if (s.isRegistered) {
      playerNameById.set(s.id, s.name);
    }
  }

  const fixtureByMatchId = new Map<
    string,
    {
      fixtureCode: string;
      groupCode: GroupCode;
      roundNumber: number;
      whiteName: string;
      blackName: string;
    }
  >();

  for (const m of matchesRes.data ?? []) {
    const codeParts = String(m.fixture_code).split('-');
    const groupCode = (codeParts[1] as GroupCode) ?? 'A';
    fixtureByMatchId.set(m.id, {
      fixtureCode: m.fixture_code,
      groupCode,
      roundNumber: m.round_number,
      whiteName: playerNameById.get(m.white_player_id) ?? 'White',
      blackName: playerNameById.get(m.black_player_id) ?? 'Black',
    });
  }

  const allMatchResults: AdminResultRecord[] = (resultsRes.data ?? []).map((r) => {
    const meta = fixtureByMatchId.get(r.match_id);
    return {
      id: r.id,
      matchId: r.match_id,
      fixtureCode: meta?.fixtureCode ?? r.match_id,
      groupCode: meta?.groupCode ?? 'A',
      roundNumber: meta?.roundNumber ?? 1,
      whiteName: meta?.whiteName ?? 'White',
      blackName: meta?.blackName ?? 'Black',
      outcome: r.outcome as MatchResultOutcome,
      verificationStatus: r.verification_status as ResultVerificationStatus,
      submittedAt: r.submitted_at,
      verifiedAt: r.verified_at,
      rejectionReason: r.rejection_reason,
    };
  });

  const allAnnouncements: AdminAnnouncementRecord[] = (announcementsRes.data ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    summary: a.summary,
    category: a.category,
    isPinned: Boolean(a.is_pinned),
    isPublished: Boolean(a.is_published),
    publishedAt: a.published_at,
    createdAt: a.created_at,
  }));

  return {
    ...publicSnapshot,
    allMatchResults,
    allAnnouncements,
    auditLogs: (logsRes.data ?? []) as AdminAuditLogRecord[],
  };
}

export async function initializeOrUpdateTournamentSettings(params: {
  tournamentId?: string | null;
  title: string;
  tagline: string;
  season: string;
  status: 'setup' | 'registration' | 'group_stage' | 'knockout_stage' | 'completed';
  startDate: string | null;
  venue: string | null;
  actorId: string;
}) {
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  const existing = params.tournamentId
    ? await admin.from('tournaments').select('id').eq('id', params.tournamentId).maybeSingle()
    : await admin.from('tournaments').select('id').order('created_at', { ascending: false }).limit(1).maybeSingle();

  let targetId: string;

  if (!existing.data?.id) {
    const { data: created, error } = await admin
      .from('tournaments')
      .insert({
        slug: 'quad-ai-chess-2026',
        title: params.title.trim(),
        tagline: params.tagline.trim(),
        season: params.season.trim(),
        status: params.status,
        start_date: params.startDate || null,
        venue: params.venue?.trim() || null,
        created_by: params.actorId,
      })
      .select('id')
      .single();

    if (error || !created?.id) {
      throw new Error('Failed to create tournament record.', { cause: error });
    }
    targetId = String(created.id);
  } else {
    targetId = String(existing.data.id);
    const { error } = await admin
      .from('tournaments')
      .update({
        title: params.title.trim(),
        tagline: params.tagline.trim(),
        season: params.season.trim(),
        status: params.status,
        start_date: params.startDate || null,
        venue: params.venue?.trim() || null,
      })
      .eq('id', targetId);

    if (error) {
      throw new Error('Failed to update tournament settings.', { cause: error });
    }
  }

  await ensureGroupsForTournament(targetId);

  await writeAuditEntry({
    tournamentId: targetId,
    actorId: params.actorId,
    action: existing.data?.id ? 'UPDATE_TOURNAMENT_SETTINGS' : 'INITIALIZE_TOURNAMENT',
    entityType: 'tournaments',
    entityId: targetId,
    newData: {
      title: params.title.trim(),
      status: params.status,
      startDate: params.startDate,
      venue: params.venue,
    },
  });

  return { tournamentId: targetId };
}

export async function upsertPlayerInSlot(params: {
  tournamentId: string;
  slotNumber: number;
  studentId: string;
  fullName: string;
  photoUrl?: string | null;
  groupCode: GroupCode;
  seedNumber: number;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.tournamentId)) throw new Error('Invalid tournament ID.');
  if (params.slotNumber < 1 || params.slotNumber > 16) throw new Error('Slot number must be 1–16.');
  if (params.seedNumber < 1 || params.seedNumber > 4) throw new Error('Seed number must be 1–4.');

  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  await ensureGroupsForTournament(params.tournamentId);

  const safePhoto =
    params.photoUrl && /^(https:\/\/|\/)/.test(params.photoUrl.trim())
      ? params.photoUrl.trim()
      : null;

  const { data: playerRow, error: playerErr } = await admin
    .from('players')
    .upsert(
      {
        tournament_id: params.tournamentId,
        slot_number: params.slotNumber,
        student_id: params.studentId.trim(),
        full_name: params.fullName.trim(),
        photo_url: safePhoto,
        is_active: true,
        created_by: params.actorId,
      },
      { onConflict: 'tournament_id,slot_number' },
    )
    .select('id, slot_number, student_id, full_name')
    .single();

  if (playerErr || !playerRow) {
    throw new Error('Failed to save player record (ensure Student ID is unique).', {
      cause: playerErr,
    });
  }

  const { data: groupRow } = await admin
    .from('groups')
    .select('id')
    .eq('tournament_id', params.tournamentId)
    .eq('code', params.groupCode)
    .single();

  if (!groupRow) {
    throw new Error(`Group ${params.groupCode} not found.`);
  }

  // Remove prior assignment for this player before inserting updated group/seed
  await admin
    .from('group_players')
    .delete()
    .eq('tournament_id', params.tournamentId)
    .eq('player_id', playerRow.id);

  const { error: gpErr } = await admin.from('group_players').insert({
    tournament_id: params.tournamentId,
    group_id: groupRow.id,
    player_id: playerRow.id,
    seed_number: params.seedNumber,
  });

  if (gpErr) {
    throw new Error(
      `Seed #${params.seedNumber} in Group ${params.groupCode} is already occupied.`,
      { cause: gpErr },
    );
  }

  await writeAuditEntry({
    tournamentId: params.tournamentId,
    actorId: params.actorId,
    action: 'UPSERT_PLAYER',
    entityType: 'players',
    entityId: playerRow.id,
    newData: {
      slotNumber: params.slotNumber,
      studentId: params.studentId.trim(),
      fullName: params.fullName.trim(),
      groupCode: params.groupCode,
      seedNumber: params.seedNumber,
    },
  });

  return playerRow;
}

export async function removePlayerFromSlot(params: {
  tournamentId: string;
  playerId: string;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.tournamentId) || !UUID_REGEX.test(params.playerId)) {
    throw new Error('Invalid tournament or player ID.');
  }
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  const { error } = await admin
    .from('players')
    .delete()
    .eq('tournament_id', params.tournamentId)
    .eq('id', params.playerId);

  if (error) {
    throw new Error('Cannot remove player who already has recorded matches.', { cause: error });
  }

  await writeAuditEntry({
    tournamentId: params.tournamentId,
    actorId: params.actorId,
    action: 'REMOVE_PLAYER',
    entityType: 'players',
    entityId: params.playerId,
  });

  return { deleted: true };
}

export async function assignPlayerGroupInDb(params: {
  tournamentId: string;
  playerId: string;
  groupCode: GroupCode;
  seedNumber: number;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.tournamentId) || !UUID_REGEX.test(params.playerId)) {
    throw new Error('Invalid tournament or player ID.');
  }
  if (params.seedNumber < 1 || params.seedNumber > 4) {
    throw new Error('Seed number must be 1–4.');
  }

  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  const { data: groupRow } = await admin
    .from('groups')
    .select('id')
    .eq('tournament_id', params.tournamentId)
    .eq('code', params.groupCode)
    .single();

  if (!groupRow) {
    throw new Error(`Group ${params.groupCode} not found.`);
  }

  // Ensure target seed slot isn't held by another player
  const { data: occupant } = await admin
    .from('group_players')
    .select('player_id')
    .eq('group_id', groupRow.id)
    .eq('seed_number', params.seedNumber)
    .maybeSingle();

  if (occupant && occupant.player_id !== params.playerId) {
    throw new Error(
      `Group ${params.groupCode} Seed #${params.seedNumber} is already assigned to another player.`,
    );
  }

  await admin
    .from('group_players')
    .delete()
    .eq('tournament_id', params.tournamentId)
    .eq('player_id', params.playerId);

  const { error } = await admin.from('group_players').insert({
    tournament_id: params.tournamentId,
    group_id: groupRow.id,
    player_id: params.playerId,
    seed_number: params.seedNumber,
  });

  if (error) {
    throw new Error('Failed to assign player to group.', { cause: error });
  }

  await writeAuditEntry({
    tournamentId: params.tournamentId,
    actorId: params.actorId,
    action: 'ASSIGN_PLAYER_GROUP',
    entityType: 'group_players',
    entityId: params.playerId,
    newData: { groupCode: params.groupCode, seedNumber: params.seedNumber },
  });

  return { assigned: true };
}

export async function updateMatchStatusInDb(params: {
  tournamentId: string;
  fixtureCode: string;
  status: MatchStatus;
  scheduledAt?: string | null;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.tournamentId)) throw new Error('Invalid tournament ID.');
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  const patch: Record<string, unknown> = { status: params.status };
  if (params.scheduledAt !== undefined) {
    patch.scheduled_at = params.scheduledAt || null;
  }

  const { data, error } = await admin
    .from('matches')
    .update(patch)
    .eq('tournament_id', params.tournamentId)
    .eq('fixture_code', params.fixtureCode)
    .select('id, fixture_code, status')
    .single();

  if (error || !data) {
    throw new Error(`Fixture ${params.fixtureCode} not found in database.`);
  }

  await writeAuditEntry({
    tournamentId: params.tournamentId,
    actorId: params.actorId,
    action: 'UPDATE_MATCH_STATUS',
    entityType: 'matches',
    entityId: data.id,
    newData: { fixtureCode: params.fixtureCode, status: params.status },
  });

  return data;
}

export async function syncStandingsAndKnockoutInDb(
  tournamentId: string,
  actorId: string,
): Promise<{
  standings: TournamentStandingsReport;
  knockout: KnockoutBracketReport;
}> {
  if (!UUID_REGEX.test(tournamentId)) {
    throw new Error('Invalid tournament ID.');
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const snapshot = await fetchPublicTournamentSnapshot();
  if (!snapshot || !snapshot.tournament || snapshot.tournament.id !== tournamentId) {
    throw new Error('Tournament not found.');
  }

  const { data: groups } = await admin
    .from('groups')
    .select('id, code')
    .eq('tournament_id', tournamentId);

  const groupIdByCode = new Map<GroupCode, string>();
  for (const g of groups ?? []) {
    groupIdByCode.set(g.code as GroupCode, g.id);
  }

  const overallRankBySlot = new Map<number, number>();
  snapshot.standings.overallLeaderboard.forEach((row, idx) => {
    overallRankBySlot.set(row.slotNumber, idx + 1);
  });

  const standingsRows = GROUP_CODES.flatMap((groupCode) => {
    const groupId = groupIdByCode.get(groupCode);
    if (!groupId) return [];

    return snapshot.standings.groupLeaderboards[groupCode].rows
      .filter((row) => row.playerId !== null)
      .map((row) => ({
        tournament_id: tournamentId,
        group_id: groupId,
        player_id: row.playerId!,
        played: row.played,
        wins: row.wins,
        draws: row.draws,
        losses: row.losses,
        points: row.points,
        head_to_head_points: row.headToHeadPoints,
        buchholz: row.buchholz,
        sonneborn_berger: row.sonnebornBerger,
        group_rank: row.rank,
        overall_rank: overallRankBySlot.get(row.slotNumber) ?? null,
        tie_break_applied: row.tieBreakApplied,
        qualification_status: row.qualificationStatus,
        requires_playoff: row.requiresPlayoff,
        calculated_at: new Date().toISOString(),
      }));
  });

  if (standingsRows.length > 0) {
    const { error: upsertStandingsError } = await admin
      .from('standings')
      .upsert(standingsRows, { onConflict: 'tournament_id,player_id' });

    if (upsertStandingsError) {
      throw new Error('Failed to persist recalculated standings.', {
        cause: upsertStandingsError,
      });
    }
  }

  const knockoutRows = snapshot.knockout.orderedMatches.map((m) => ({
    tournament_id: tournamentId,
    match_code: m.id,
    stage: m.stage,
    title: m.title,
    white_player_id: m.whitePlayer?.playerId ?? null,
    black_player_id: m.blackPlayer?.playerId ?? null,
    white_seed_label: m.whitePlayer?.seedLabel ?? m.whitePlaceholder,
    black_seed_label: m.blackPlayer?.seedLabel ?? m.blackPlaceholder,
    status:
      m.status === 'playoff_required'
        ? 'playoff_required'
        : m.status === 'completed'
          ? 'completed'
          : 'scheduled',
  }));

  if (knockoutRows.length > 0) {
    const { error: upsertKoError } = await admin
      .from('knockout_matches')
      .upsert(knockoutRows, { onConflict: 'tournament_id,match_code' });

    if (upsertKoError) {
      throw new Error('Failed to synchronize knockout pairings.', {
        cause: upsertKoError,
      });
    }
  }

  await writeAuditEntry({
    tournamentId,
    actorId,
    action: 'SERVER_RECALCULATE_STANDINGS',
    entityType: 'standings',
    entityId: tournamentId,
    metadata: {
      source: 'server_scoring_engine',
      standingsCount: standingsRows.length,
      qualificationReady: snapshot.knockout.isQualificationReady,
    },
  });

  return {
    standings: snapshot.standings,
    knockout: snapshot.knockout,
  };
}

export async function verifyAndSaveGroupMatchResult(params: {
  tournamentId: string;
  fixtureCode: string;
  outcome: MatchResultOutcome;
  verificationStatus: ResultVerificationStatus;
  rejectionReason?: string | null;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.tournamentId)) {
    throw new Error('Invalid tournament ID.');
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const { data: matchRow, error: matchErr } = await admin
    .from('matches')
    .select('id, tournament_id, fixture_code')
    .eq('tournament_id', params.tournamentId)
    .eq('fixture_code', params.fixtureCode)
    .maybeSingle();

  if (matchErr || !matchRow) {
    throw new Error(`Fixture ${params.fixtureCode} not found for this tournament.`);
  }

  if (params.verificationStatus === 'verified') {
    const { data: existingVerified } = await admin
      .from('match_results')
      .select('id')
      .eq('match_id', matchRow.id)
      .eq('verification_status', 'verified')
      .maybeSingle();

    if (existingVerified) {
      throw new Error(`Fixture ${params.fixtureCode} already has a verified result.`);
    }
  }

  const nowIso = new Date().toISOString();
  const insertPayload = {
    tournament_id: params.tournamentId,
    match_id: matchRow.id,
    outcome: params.outcome,
    verification_status: params.verificationStatus,
    submitted_by: params.actorId,
    submitted_at: nowIso,
    verified_by: params.verificationStatus === 'unverified' ? null : params.actorId,
    verified_at: params.verificationStatus === 'unverified' ? null : nowIso,
    rejection_reason:
      params.verificationStatus === 'rejected'
        ? params.rejectionReason?.trim() || 'Rejected by arbiter'
        : null,
  };

  const { data: savedResult, error: saveErr } = await admin
    .from('match_results')
    .insert(insertPayload)
    .select()
    .single();

  if (saveErr) {
    throw new Error('Failed to save match result.', { cause: saveErr });
  }

  if (params.verificationStatus === 'verified') {
    await admin
      .from('matches')
      .update({ status: 'completed' })
      .eq('id', matchRow.id);
  }

  await writeAuditEntry({
    tournamentId: params.tournamentId,
    actorId: params.actorId,
    action: `MATCH_RESULT_${params.verificationStatus.toUpperCase()}`,
    entityType: 'match_results',
    entityId: savedResult.id,
    newData: insertPayload,
  });

  const recalculated = await syncStandingsAndKnockoutInDb(
    params.tournamentId,
    params.actorId,
  );

  return { savedResult, ...recalculated };
}

export async function reviewMatchResultById(params: {
  resultId: string;
  verificationStatus: 'verified' | 'rejected';
  rejectionReason?: string | null;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.resultId)) {
    throw new Error('Invalid result ID.');
  }

  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  const { data: existing, error: fetchErr } = await admin
    .from('match_results')
    .select('id, tournament_id, match_id, verification_status')
    .eq('id', params.resultId)
    .maybeSingle();

  if (fetchErr || !existing) {
    throw new Error('Match result record not found.');
  }

  if (params.verificationStatus === 'verified') {
    const { data: dup } = await admin
      .from('match_results')
      .select('id')
      .eq('match_id', existing.match_id)
      .eq('verification_status', 'verified')
      .neq('id', params.resultId)
      .maybeSingle();

    if (dup) {
      throw new Error('Another verified result already exists for this match.');
    }
  }

  const nowIso = new Date().toISOString();
  const { data: updated, error: updateErr } = await admin
    .from('match_results')
    .update({
      verification_status: params.verificationStatus,
      verified_by: params.actorId,
      verified_at: nowIso,
      rejection_reason:
        params.verificationStatus === 'rejected'
          ? params.rejectionReason?.trim() || 'Rejected during arbiter verification'
          : null,
    })
    .eq('id', params.resultId)
    .select()
    .single();

  if (updateErr) {
    throw new Error('Failed to verify match result.', { cause: updateErr });
  }

  if (params.verificationStatus === 'verified') {
    await admin
      .from('matches')
      .update({ status: 'completed' })
      .eq('id', existing.match_id);
  }

  await writeAuditEntry({
    tournamentId: existing.tournament_id,
    actorId: params.actorId,
    action: `REVIEW_RESULT_${params.verificationStatus.toUpperCase()}`,
    entityType: 'match_results',
    entityId: existing.id,
    newData: updated,
  });

  const recalculated = await syncStandingsAndKnockoutInDb(
    existing.tournament_id,
    params.actorId,
  );

  return { updated, ...recalculated };
}

export async function verifyAndSaveKnockoutMatch(params: {
  tournamentId: string;
  matchCode: KnockoutMatchId;
  outcome: MatchResultOutcome;
  playoff?: KnockoutPlayoffConfig | null;
  verificationStatus: ResultVerificationStatus;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.tournamentId)) {
    throw new Error('Invalid tournament ID.');
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const snapshot = await fetchPublicTournamentSnapshot();
  if (!snapshot || !snapshot.tournament || snapshot.tournament.id !== params.tournamentId.trim()) {
    throw new Error('Tournament not found.');
  }

  const currentMatch = snapshot.knockout.matches[params.matchCode];
  if (!currentMatch || !currentMatch.whitePlayer || !currentMatch.blackPlayer) {
    throw new Error(
      `Cannot record knockout result for ${params.matchCode} before both qualified participants are determined.`,
    );
  }

  if (currentMatch.status === 'completed' && params.verificationStatus === 'verified') {
    throw new Error(
      `Knockout match ${params.matchCode} already has a verified outcome; duplicate advancement prevented.`,
    );
  }

  if (params.outcome === '1/2-1/2') {
    const validPlayoff =
      params.playoff &&
      params.playoff.format.trim().length > 0 &&
      (params.playoff.outcome === '1-0' || params.playoff.outcome === '0-1');

    if (!validPlayoff) {
      throw new Error(
        `Drawn knockout match ${params.matchCode} requires a configured playoff format and decisive outcome (1-0 or 0-1).`,
      );
    }
  }

  let winnerPlayerId: string | null = null;
  let loserPlayerId: string | null = null;
  if (params.verificationStatus === 'verified') {
    const effectiveOutcome =
      params.outcome === '1/2-1/2' ? params.playoff!.outcome : params.outcome;
    winnerPlayerId =
      effectiveOutcome === '1-0'
        ? currentMatch.whitePlayer.playerId
        : currentMatch.blackPlayer.playerId;
    loserPlayerId =
      effectiveOutcome === '1-0'
        ? currentMatch.blackPlayer.playerId
        : currentMatch.whitePlayer.playerId;
  }

  const isVerified = params.verificationStatus === 'verified';
  const nowIso = new Date().toISOString();
  const { data: updatedRow, error: koError } = await admin
    .from('knockout_matches')
    .upsert(
      {
        tournament_id: params.tournamentId,
        match_code: params.matchCode,
        stage: currentMatch.stage,
        title: currentMatch.title,
        white_player_id: currentMatch.whitePlayer.playerId,
        black_player_id: currentMatch.blackPlayer.playerId,
        white_seed_label: currentMatch.whitePlayer.seedLabel,
        black_seed_label: currentMatch.blackPlayer.seedLabel,
        status: isVerified ? 'completed' : 'scheduled',
        outcome: isVerified ? params.outcome : null,
        playoff_format: isVerified ? (params.playoff?.format?.trim() ?? null) : null,
        playoff_outcome: isVerified ? (params.playoff?.outcome ?? null) : null,
        winner_player_id: winnerPlayerId,
        loser_player_id: loserPlayerId,
        verification_status: params.verificationStatus,
        verified_by: isVerified ? params.actorId : null,
        verified_at: isVerified ? nowIso : null,
      },
      { onConflict: 'tournament_id,match_code' },
    )
    .select()
    .single();

  if (koError) {
    throw new Error('Failed to update knockout match.', { cause: koError });
  }

  await writeAuditEntry({
    tournamentId: params.tournamentId,
    actorId: params.actorId,
    action: `KNOCKOUT_RESULT_${params.verificationStatus.toUpperCase()}`,
    entityType: 'knockout_matches',
    entityId: updatedRow.id,
    newData: updatedRow,
  });

  const synced = await syncStandingsAndKnockoutInDb(
    params.tournamentId,
    params.actorId,
  );

  return { updatedRow, ...synced };
}

export async function generateFixturesInDb(params: {
  tournamentId: string;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.tournamentId)) {
    throw new Error('Invalid tournament ID.');
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const snapshot = await fetchPublicTournamentSnapshot();
  if (!snapshot || !snapshot.tournament || snapshot.tournament.id !== params.tournamentId) {
    throw new Error('Tournament not found.');
  }

  const unregisteredCount = snapshot.slots.filter((s) => !s.isRegistered).length;
  if (unregisteredCount > 0) {
    throw new Error(
      `All 16 player slots must be registered before generating official fixtures (${16 - unregisteredCount}/16 registered).`,
    );
  }

  const { data: groups } = await admin
    .from('groups')
    .select('id, code')
    .eq('tournament_id', params.tournamentId);

  const groupIdByCode = new Map<GroupCode, string>();
  for (const g of groups ?? []) {
    groupIdByCode.set(g.code as GroupCode, g.id);
  }

  const generated = generateGroupStageFixtures({
    slots: snapshot.slots,
    baseStartDateIso: snapshot.tournament.startDate,
  });

  const rowsToUpsert = generated.map((fixture) => {
    const groupId = groupIdByCode.get(fixture.groupCode);
    if (!groupId || !fixture.whitePlayer.playerId || !fixture.blackPlayer.playerId) {
      throw new Error(`Missing group or player UUID for fixture ${fixture.id}.`);
    }

    return {
      tournament_id: params.tournamentId,
      group_id: groupId,
      fixture_code: fixture.id,
      round_number: fixture.round,
      match_in_round: fixture.matchNumberInRound,
      board_number: fixture.boardNumber,
      white_player_id: fixture.whitePlayer.playerId,
      black_player_id: fixture.blackPlayer.playerId,
      status: 'scheduled' as const,
      scheduled_at: fixture.scheduledAt,
    };
  });

  const { error } = await admin.from('matches').upsert(rowsToUpsert, {
    onConflict: 'tournament_id,fixture_code',
    ignoreDuplicates: true,
  });

  if (error) {
    throw new Error('Failed to persist generated fixtures.', { cause: error });
  }

  await writeAuditEntry({
    tournamentId: params.tournamentId,
    actorId: params.actorId,
    action: 'GENERATE_GROUP_FIXTURES',
    entityType: 'matches',
    entityId: params.tournamentId,
    metadata: { count: rowsToUpsert.length },
  });

  return { count: rowsToUpsert.length };
}

export async function createAnnouncementInDb(params: {
  tournamentId: string;
  title: string;
  summary: string;
  category: string;
  isPinned: boolean;
  isPublished: boolean;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.tournamentId)) throw new Error('Invalid tournament ID.');
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  const { data, error } = await admin
    .from('announcements')
    .insert({
      tournament_id: params.tournamentId,
      title: params.title.trim(),
      summary: params.summary.trim(),
      category: params.category.trim() || 'Notice',
      is_pinned: params.isPinned,
      is_published: params.isPublished,
      published_at: params.isPublished ? new Date().toISOString() : null,
      author_id: params.actorId,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error('Failed to create announcement.', { cause: error });
  }

  await writeAuditEntry({
    tournamentId: params.tournamentId,
    actorId: params.actorId,
    action: 'CREATE_ANNOUNCEMENT',
    entityType: 'announcements',
    entityId: data.id,
    newData: data,
  });

  return data;
}

export async function updateAnnouncementInDb(params: {
  announcementId: string;
  isPublished?: boolean;
  isPinned?: boolean;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.announcementId)) throw new Error('Invalid announcement ID.');
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  const patch: Record<string, unknown> = {};
  if (typeof params.isPublished === 'boolean') {
    patch.is_published = params.isPublished;
    patch.published_at = params.isPublished ? new Date().toISOString() : null;
  }
  if (typeof params.isPinned === 'boolean') {
    patch.is_pinned = params.isPinned;
  }

  const { data, error } = await admin
    .from('announcements')
    .update(patch)
    .eq('id', params.announcementId)
    .select()
    .single();

  if (error || !data) {
    throw new Error('Failed to update announcement.', { cause: error });
  }

  await writeAuditEntry({
    tournamentId: data.tournament_id,
    actorId: params.actorId,
    action: 'UPDATE_ANNOUNCEMENT',
    entityType: 'announcements',
    entityId: data.id,
    newData: patch,
  });

  return data;
}

export async function deleteAnnouncementInDb(params: {
  announcementId: string;
  actorId: string;
}) {
  if (!UUID_REGEX.test(params.announcementId)) throw new Error('Invalid announcement ID.');
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase admin client unavailable.');

  const { data: existing } = await admin
    .from('announcements')
    .select('id, tournament_id, title')
    .eq('id', params.announcementId)
    .maybeSingle();

  const { error } = await admin
    .from('announcements')
    .delete()
    .eq('id', params.announcementId);

  if (error) {
    throw new Error('Failed to delete announcement.', { cause: error });
  }

  if (existing) {
    await writeAuditEntry({
      tournamentId: existing.tournament_id,
      actorId: params.actorId,
      action: 'DELETE_ANNOUNCEMENT',
      entityType: 'announcements',
      entityId: existing.id,
      oldData: existing,
    });
  }

  return { deleted: true };
}

export async function fetchAuditLogsFromDb(tournamentId?: string, limit = 50) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  let query = admin
    .from('audit_logs')
    .select('id, tournament_id, actor_id, action, entity_type, entity_id, metadata, created_at')
    .order('created_at', { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 200));

  if (tournamentId && UUID_REGEX.test(tournamentId)) {
    query = query.eq('tournament_id', tournamentId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error('Failed to load audit logs.', { cause: error });
  }

  return data ?? [];
}
