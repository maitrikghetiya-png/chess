import type { GroupCode } from './player';

export type FixtureRound = 1 | 2 | 3;

export type MatchStatus =
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'postponed';

export interface FixtureParticipant {
  slotNumber: number;
  seedNumber: number;
  groupCode: GroupCode;
  playerId: string | null;
  studentId: string | null;
  displayName: string;
  photoUrl: string | null;
  isRegistered: boolean;
  isDemo: boolean;
}

export interface GroupFixture {
  id: string;
  groupCode: GroupCode;
  round: FixtureRound;
  matchNumberInRound: 1 | 2;
  boardNumber: number;
  scheduledAt: string | null;
  scheduledTimeLabel: string;
  status: MatchStatus;
  whitePlayer: FixtureParticipant;
  blackPlayer: FixtureParticipant;
}

export interface FixtureValidationResult {
  isValid: boolean;
  totalMatches: number;
  uniqueFixtureIds: number;
  matchesPerPlayer: Record<number, number>;
  errors: string[];
}
