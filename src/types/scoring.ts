import type { GroupCode, PlayerDirectorySlot } from './player';
import type { GroupFixture } from './fixture';

export type MatchResultOutcome = '1-0' | '0-1' | '1/2-1/2';

export type ResultVerificationStatus = 'unverified' | 'verified' | 'rejected';

export interface SubmittedMatchResult {
  fixtureId: string;
  outcome: MatchResultOutcome;
  verificationStatus: ResultVerificationStatus;
  submittedAt?: string | null;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
}

export interface ResultValidationIssue {
  fixtureId: string;
  reason: string;
}

export type StandingQualificationState =
  | 'qualified'
  | 'playoff_required'
  | 'eliminated'
  | 'in_contention'
  | 'pending';

export interface PlayerStandingRow {
  rank: number;
  isTied: boolean;
  slotNumber: number;
  seedNumber: number;
  groupCode: GroupCode;
  playerId: string | null;
  studentId: string | null;
  displayName: string;
  photoUrl: string | null;
  isRegistered: boolean;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  headToHeadPoints: number | null;
  buchholz: number;
  sonnebornBerger: number;
  tieBreakApplied:
    | 'points'
    | 'head_to_head'
    | 'buchholz'
    | 'sonneborn_berger'
    | 'playoff_required'
    | 'none';
  qualificationStatus: StandingQualificationState;
  requiresPlayoff: boolean;
}

export interface GroupLeaderboard {
  groupCode: GroupCode;
  groupName: string;
  matchesPlayed: number;
  totalGroupMatches: number;
  isGroupComplete: boolean;
  playoffRequired: boolean;
  playoffSlots: number[];
  rows: PlayerStandingRow[];
}

export interface TournamentStandingsReport {
  groupLeaderboards: Record<GroupCode, GroupLeaderboard>;
  overallLeaderboard: PlayerStandingRow[];
  verifiedResultsCount: number;
  unverifiedResultsCount: number;
  rejectedResultsCount: number;
  validationIssues: ResultValidationIssue[];
  playoffAlerts: {
    groupCode: GroupCode;
    tiedSlotNumbers: number[];
    reason: string;
  }[];
}

export interface CalculateStandingsInput {
  slots: PlayerDirectorySlot[];
  fixtures: GroupFixture[];
  results: SubmittedMatchResult[];
  qualifiersPerGroup?: number;
}
