import type { GroupCode } from './player';
import type { MatchResultOutcome, ResultVerificationStatus } from './scoring';

export type KnockoutStage = 'quarterfinal' | 'semifinal' | 'third_place' | 'final';

export type KnockoutMatchId =
  | 'QF1'
  | 'QF2'
  | 'QF3'
  | 'QF4'
  | 'SF1'
  | 'SF2'
  | '3RD'
  | 'FINAL';

export type KnockoutMatchStatus =
  | 'awaiting_participants'
  | 'scheduled'
  | 'playoff_required'
  | 'completed';

export interface KnockoutParticipant {
  slotNumber: number;
  playerId: string | null;
  studentId: string | null;
  displayName: string;
  photoUrl: string | null;
  groupCode: GroupCode;
  groupRank: 1 | 2;
  seedLabel: string;
  isRegistered: boolean;
}

export interface KnockoutPlayoffConfig {
  format: string;
  outcome: '1-0' | '0-1';
}

export interface KnockoutMatchSubmission {
  matchId: KnockoutMatchId;
  outcome: MatchResultOutcome;
  verificationStatus: ResultVerificationStatus;
  playoff?: KnockoutPlayoffConfig | null;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
}

export interface KnockoutValidationIssue {
  matchId: KnockoutMatchId;
  reason: string;
}

export interface KnockoutMatch {
  id: KnockoutMatchId;
  stage: KnockoutStage;
  title: string;
  whitePlaceholder: string;
  blackPlaceholder: string;
  whitePlayer: KnockoutParticipant | null;
  blackPlayer: KnockoutParticipant | null;
  status: KnockoutMatchStatus;
  outcome: MatchResultOutcome | null;
  playoff: KnockoutPlayoffConfig | null;
  resultDisplay: string | null;
  requiresPlayoff: boolean;
  winner: KnockoutParticipant | null;
  loser: KnockoutParticipant | null;
  feedsWinnerTo: KnockoutMatchId | 'CHAMPION';
  feedsLoserTo: KnockoutMatchId | 'THIRD_PLACE' | null;
}

export interface KnockoutBracketReport {
  isQualificationReady: boolean;
  qualificationBlockReason: string | null;
  qualifiers: KnockoutParticipant[];
  matches: Record<KnockoutMatchId, KnockoutMatch>;
  orderedMatches: KnockoutMatch[];
  champion: KnockoutParticipant | null;
  runnerUp: KnockoutParticipant | null;
  thirdPlace: KnockoutParticipant | null;
  playoffRequiredMatches: KnockoutMatchId[];
  validationIssues: KnockoutValidationIssue[];
  ignoredUnverifiedCount: number;
}
