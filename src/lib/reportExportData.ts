import { TOURNAMENT_CONFIG } from '../config/tournamentConfig.ts';
import type { PublicTournamentSnapshot } from '../services/tournamentApi.ts';
import type { GroupFixture } from '../types/fixture.ts';
import type { KnockoutMatch, KnockoutParticipant } from '../types/knockout.ts';
import type { GroupCode, PlayerDirectorySlot, PlayerProfile } from '../types/player.ts';
import type {
  GroupLeaderboard,
  MatchResultOutcome,
  PlayerStandingRow,
  SubmittedMatchResult,
} from '../types/scoring.ts';

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];

export interface TournamentReportMetadata {
  tournamentId: string;
  tournamentTitle: string;
  tagline: string;
  season: string;
  status: string;
  venue: string;
  eventDateLabel: string;
  generatedAtIso: string;
  generatedAtLabel: string;
  registeredPlayersCount: number;
  totalSlots: number;
  verifiedGroupResultsCount: number;
  totalGroupMatches: number;
}

export interface PlayerRegistrationExportRow {
  slotNumber: number;
  groupCode: GroupCode;
  seedNumber: number;
  registrationState: 'Registered' | 'Open Slot';
  studentId: string;
  fullName: string;
  qualificationStatus: string;
}

export interface FixtureExportRow {
  fixtureId: string;
  groupCode: GroupCode;
  round: number;
  boardNumber: number;
  scheduledTimeLabel: string;
  whiteName: string;
  whiteStudentId: string;
  blackName: string;
  blackStudentId: string;
  matchStatus: string;
  verifiedOutcome: string;
}

export interface VerifiedResultExportRow {
  stage: 'Group Stage' | 'Knockout';
  matchCode: string;
  groupOrRound: string;
  whiteName: string;
  whiteStudentId: string;
  blackName: string;
  blackStudentId: string;
  outcome: string;
  winnerName: string;
  verifiedAtLabel: string;
  note: string;
}

export interface MatchScoreSheetRecord {
  fixtureId: string;
  groupCode: GroupCode;
  round: number;
  boardNumber: number;
  scheduledTimeLabel: string;
  whiteName: string;
  whiteStudentId: string;
  blackName: string;
  blackStudentId: string;
  verifiedOutcome: MatchResultOutcome | null;
}

export interface ChampionCertificateData {
  isEligible: boolean;
  ineligibilityReason: string | null;
  tournamentName: string;
  tagline: string;
  season: string;
  venue: string;
  championName: string | null;
  championStudentId: string | null;
  championGroupCode: GroupCode | null;
  runnerUpName: string | null;
  thirdPlaceName: string | null;
  awardedDateLabel: string;
  certificateNumber: string | null;
}

function formatReadableDate(iso: string | null | undefined): string {
  if (!iso) return 'To be announced';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return 'To be announced';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(parsed));
}

function formatReadableDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(parsed));
}

function formatQualificationLabel(status: string): string {
  switch (status) {
    case 'qualified':
      return 'Qualified';
    case 'playoff_required':
      return 'Playoff Required';
    case 'eliminated':
      return 'Eliminated';
    case 'in_contention':
      return 'In Contention';
    default:
      return 'Pending';
  }
}

function computeShortChecksum(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6);
}

/**
 * Generates a deterministic, verifiable certificate serial derived strictly
 * from persisted tournament and champion database attributes.
 */
export function buildDeterministicCertificateNumber(params: {
  season: string;
  tournamentId: string;
  champion: KnockoutParticipant;
}): string {
  const cleanSeason = params.season.replace(/[^0-9A-Za-z]/g, '').slice(0, 4) || '2026';
  const slotPart = String(params.champion.slotNumber).padStart(2, '0');
  const seedSeed = [
    params.tournamentId,
    params.champion.playerId ?? '',
    params.champion.studentId ?? '',
    params.champion.displayName,
    cleanSeason,
  ].join('|');
  const checksum = computeShortChecksum(seedSeed);
  return `QAI-${cleanSeason}-S${slotPart}-${checksum}`;
}

export function extractReportMetadata(
  snapshot: PublicTournamentSnapshot | null,
  generatedAt: Date = new Date(),
): TournamentReportMetadata {
  const t = snapshot?.tournament;
  const slots = snapshot?.slots ?? [];
  const registeredPlayersCount = slots.filter((s) => s.isRegistered).length;
  const verifiedResults = (snapshot?.verifiedResults ?? []).filter(
    (r) => r.verificationStatus === 'verified',
  );

  return {
    tournamentId: t?.id ?? 'uninitialized',
    tournamentTitle: t?.title || TOURNAMENT_CONFIG.title,
    tagline: t?.tagline || TOURNAMENT_CONFIG.tagline,
    season: t?.season || TOURNAMENT_CONFIG.season,
    status: t?.status || 'setup',
    venue: t?.venue || TOURNAMENT_CONFIG.venue || 'To be announced',
    eventDateLabel: formatReadableDate(
      t?.startDate ?? TOURNAMENT_CONFIG.startDateIso,
    ),
    generatedAtIso: generatedAt.toISOString(),
    generatedAtLabel: formatReadableDateTime(generatedAt.toISOString()),
    registeredPlayersCount,
    totalSlots: slots.length || 16,
    verifiedGroupResultsCount: verifiedResults.length,
    totalGroupMatches: snapshot?.fixtures.length || 24,
  };
}

/**
 * Public-safe player registration list (strictly excludes email, phone, and private fields).
 */
export function buildPlayerRegistrationRows(
  snapshot: PublicTournamentSnapshot | null,
): PlayerRegistrationExportRow[] {
  const slots: PlayerDirectorySlot[] = snapshot?.slots ?? [];
  return [...slots]
    .sort((a, b) => a.slotNumber - b.slotNumber)
    .map((slot) => {
      if (!slot.isRegistered) {
        return {
          slotNumber: slot.slotNumber,
          groupCode: slot.groupCode,
          seedNumber: slot.seedNumber,
          registrationState: 'Open Slot',
          studentId: '—',
          fullName: `Open Slot #${String(slot.slotNumber).padStart(2, '0')}`,
          qualificationStatus: 'Pending',
        };
      }
      const p: PlayerProfile = slot;
      return {
        slotNumber: p.slotNumber,
        groupCode: p.groupCode,
        seedNumber: p.seedNumber,
        registrationState: 'Registered',
        studentId: p.studentId,
        fullName: p.name,
        qualificationStatus: formatQualificationLabel(p.qualificationStatus),
      };
    });
}

function mapVerifiedResultsByFixture(
  results: SubmittedMatchResult[] | undefined,
): Map<string, SubmittedMatchResult> {
  const map = new Map<string, SubmittedMatchResult>();
  for (const r of results ?? []) {
    if (r.verificationStatus === 'verified') {
      map.set(r.fixtureId, r);
    }
  }
  return map;
}

export function buildGroupFixturesRows(
  snapshot: PublicTournamentSnapshot | null,
): FixtureExportRow[] {
  const fixtures: GroupFixture[] = snapshot?.fixtures ?? [];
  const verifiedMap = mapVerifiedResultsByFixture(snapshot?.verifiedResults);

  return [...fixtures]
    .sort((a, b) => {
      if (a.groupCode !== b.groupCode) {
        return a.groupCode.localeCompare(b.groupCode);
      }
      if (a.round !== b.round) return a.round - b.round;
      return a.boardNumber - b.boardNumber;
    })
    .map((fixture) => {
      const verified = verifiedMap.get(fixture.id);
      return {
        fixtureId: fixture.id,
        groupCode: fixture.groupCode,
        round: fixture.round,
        boardNumber: fixture.boardNumber,
        scheduledTimeLabel: fixture.scheduledTimeLabel,
        whiteName: fixture.whitePlayer.displayName,
        whiteStudentId: fixture.whitePlayer.studentId ?? '—',
        blackName: fixture.blackPlayer.displayName,
        blackStudentId: fixture.blackPlayer.studentId ?? '—',
        matchStatus:
          fixture.status === 'in_progress'
            ? 'In Progress'
            : fixture.status === 'completed'
              ? 'Completed'
              : fixture.status === 'postponed'
                ? 'Postponed'
                : 'Scheduled',
        verifiedOutcome: verified ? verified.outcome : 'Pending',
      };
    });
}

export function buildMatchScoreSheets(
  snapshot: PublicTournamentSnapshot | null,
  filterGroup?: GroupCode | 'ALL',
): MatchScoreSheetRecord[] {
  const fixtures: GroupFixture[] = snapshot?.fixtures ?? [];
  const verifiedMap = mapVerifiedResultsByFixture(snapshot?.verifiedResults);

  return [...fixtures]
    .filter((f) => (!filterGroup || filterGroup === 'ALL' ? true : f.groupCode === filterGroup))
    .sort((a, b) => {
      if (a.round !== b.round) return a.round - b.round;
      if (a.groupCode !== b.groupCode) return a.groupCode.localeCompare(b.groupCode);
      return a.boardNumber - b.boardNumber;
    })
    .map((f) => ({
      fixtureId: f.id,
      groupCode: f.groupCode,
      round: f.round,
      boardNumber: f.boardNumber,
      scheduledTimeLabel: f.scheduledTimeLabel,
      whiteName: f.whitePlayer.displayName,
      whiteStudentId: f.whitePlayer.studentId ?? 'Unregistered',
      blackName: f.blackPlayer.displayName,
      blackStudentId: f.blackPlayer.studentId ?? 'Unregistered',
      verifiedOutcome: verifiedMap.get(f.id)?.outcome ?? null,
    }));
}

export function buildGroupLeaderboardList(
  snapshot: PublicTournamentSnapshot | null,
): GroupLeaderboard[] {
  if (!snapshot?.standings) return [];
  return GROUP_CODES.map((code) => snapshot.standings.groupLeaderboards[code]);
}

export function buildOverallLeaderboardRows(
  snapshot: PublicTournamentSnapshot | null,
): PlayerStandingRow[] {
  return snapshot?.standings?.overallLeaderboard ?? [];
}

/**
 * Returns strictly verified match results across Group Stage and Knockout Stage.
 * Never outputs unverified, draft, or rejected entries.
 */
export function buildVerifiedTournamentResults(
  snapshot: PublicTournamentSnapshot | null,
): VerifiedResultExportRow[] {
  if (!snapshot) return [];
  const fixtureMap = new Map(snapshot.fixtures.map((f) => [f.id, f]));
  const rows: VerifiedResultExportRow[] = [];

  for (const res of snapshot.verifiedResults) {
    if (res.verificationStatus !== 'verified') continue;
    const fixture = fixtureMap.get(res.fixtureId);
    if (!fixture) continue;

    const winnerName =
      res.outcome === '1-0'
        ? fixture.whitePlayer.displayName
        : res.outcome === '0-1'
          ? fixture.blackPlayer.displayName
          : 'Draw';

    rows.push({
      stage: 'Group Stage',
      matchCode: fixture.id,
      groupOrRound: `Group ${fixture.groupCode} · Round ${fixture.round}`,
      whiteName: fixture.whitePlayer.displayName,
      whiteStudentId: fixture.whitePlayer.studentId ?? '—',
      blackName: fixture.blackPlayer.displayName,
      blackStudentId: fixture.blackPlayer.studentId ?? '—',
      outcome: res.outcome,
      winnerName,
      verifiedAtLabel: formatReadableDateTime(res.verifiedAt ?? res.submittedAt),
      note: `Board ${fixture.boardNumber}`,
    });
  }

  for (const ko of snapshot.knockout.orderedMatches) {
    if (ko.status !== 'completed' || !ko.outcome || !ko.whitePlayer || !ko.blackPlayer) {
      continue;
    }
    rows.push({
      stage: 'Knockout',
      matchCode: ko.id,
      groupOrRound: ko.title,
      whiteName: ko.whitePlayer.displayName,
      whiteStudentId: ko.whitePlayer.studentId ?? '—',
      blackName: ko.blackPlayer.displayName,
      blackStudentId: ko.blackPlayer.studentId ?? '—',
      outcome: ko.outcome,
      winnerName: ko.winner ? ko.winner.displayName : 'Pending Playoff',
      verifiedAtLabel: 'Verified Knockout',
      note: ko.playoff
        ? `Playoff (${ko.playoff.format}): ${ko.playoff.outcome}`
        : 'Regulation',
    });
  }

  return rows;
}

export function buildKnockoutBracketExportRows(
  snapshot: PublicTournamentSnapshot | null,
): KnockoutMatch[] {
  return snapshot?.knockout.orderedMatches ?? [];
}

export function buildChampionCertificateData(
  snapshot: PublicTournamentSnapshot | null,
  issuedAt: Date = new Date(),
): ChampionCertificateData {
  const meta = extractReportMetadata(snapshot, issuedAt);
  const knockout = snapshot?.knockout;
  const champion = knockout?.champion ?? null;
  const finalMatch = knockout?.matches.FINAL;

  if (!snapshot || !snapshot.tournament) {
    return {
      isEligible: false,
      ineligibilityReason:
        'Connect and initialize the tournament database to issue an official certificate.',
      tournamentName: meta.tournamentTitle,
      tagline: meta.tagline,
      season: meta.season,
      venue: meta.venue,
      championName: null,
      championStudentId: null,
      championGroupCode: null,
      runnerUpName: null,
      thirdPlaceName: null,
      awardedDateLabel: meta.eventDateLabel,
      certificateNumber: null,
    };
  }

  if (!champion || !champion.isRegistered || finalMatch?.status !== 'completed') {
    return {
      isEligible: false,
      ineligibilityReason:
        'Official Champion Certificate unlocks once the Final match is verified and the Champion is crowned in the database.',
      tournamentName: meta.tournamentTitle,
      tagline: meta.tagline,
      season: meta.season,
      venue: meta.venue,
      championName: null,
      championStudentId: null,
      championGroupCode: null,
      runnerUpName: knockout?.runnerUp?.displayName ?? null,
      thirdPlaceName: knockout?.thirdPlace?.displayName ?? null,
      awardedDateLabel: meta.eventDateLabel,
      certificateNumber: null,
    };
  }

  const certificateNumber = buildDeterministicCertificateNumber({
    season: meta.season,
    tournamentId: meta.tournamentId,
    champion,
  });

  const awardedDateLabel =
    snapshot.tournament.startDate
      ? formatReadableDate(snapshot.tournament.startDate)
      : formatReadableDate(issuedAt.toISOString());

  return {
    isEligible: true,
    ineligibilityReason: null,
    tournamentName: meta.tournamentTitle,
    tagline: meta.tagline,
    season: meta.season,
    venue: meta.venue,
    championName: champion.displayName,
    championStudentId: champion.studentId,
    championGroupCode: champion.groupCode,
    runnerUpName: knockout?.runnerUp?.displayName ?? null,
    thirdPlaceName: knockout?.thirdPlace?.displayName ?? null,
    awardedDateLabel,
    certificateNumber,
  };
}
