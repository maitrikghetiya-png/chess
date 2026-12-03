export type GroupCode = 'A' | 'B' | 'C' | 'D';

export type QualificationStatus =
  | 'qualified'
  | 'in_contention'
  | 'eliminated'
  | 'pending';

export type SlotFilterStatus = 'all' | 'registered' | 'unregistered';

export interface PlayerMatchStats {
  played: number;
  wins: number;
  draws: number;
  losses: number;
}

export interface PlayerMatchRecord {
  id: string;
  round: string;
  opponentName: string;
  color: 'White' | 'Black';
  result: 'Win' | 'Draw' | 'Loss';
  scoreNotation: '1-0' | '0-1' | '1/2-1/2';
}

/**
 * Public tournament player profile.
 * Intentionally excludes private personal fields (phone numbers, emails, addresses).
 */
export interface PlayerProfile {
  id: string;
  slotNumber: number;
  isRegistered: true;
  isDemo: boolean;
  name: string;
  studentId: string;
  photoUrl: string | null;
  groupCode: GroupCode;
  seedNumber: number;
  stats: PlayerMatchStats;
  points: number;
  qualificationStatus: QualificationStatus;
  recentMatches: PlayerMatchRecord[];
}

export interface UnregisteredPlayerSlot {
  id: string;
  slotNumber: number;
  isRegistered: false;
  groupCode: GroupCode;
  seedNumber: number;
}

export type PlayerDirectorySlot = PlayerProfile | UnregisteredPlayerSlot;
