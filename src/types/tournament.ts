export type TournamentPhase = 'setup' | 'registration' | 'active' | 'completed';

export interface NavItem {
  label: string;
  to: string;
}

export interface TournamentSpecification {
  id: string;
  label: string;
  value: string;
  note: string;
}

export interface GroupPreview {
  id: string;
  name: string;
  code: 'A' | 'B' | 'C' | 'D';
  capacity: number;
  qualifiersCount: number;
  matchesCount: number;
  players: string[];
}

export interface FixtureItem {
  id: string;
  round: string;
  groupOrStage: string;
  whitePlayer: string;
  blackPlayer: string;
  scheduledAt: string | null;
  boardNumber?: number;
}

export interface MatchResultItem {
  id: string;
  round: string;
  whitePlayer: string;
  blackPlayer: string;
  result: '1-0' | '0-1' | '1/2-1/2';
  publishedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  playerName: string;
  groupCode: 'A' | 'B' | 'C' | 'D';
  played: number;
  points: number;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  category: string;
}

export interface TimelineStage {
  step: string;
  title: string;
  description: string;
  dateLabel: string;
  status: 'pending' | 'active' | 'completed';
}

export interface ChampionRecord {
  playerName: string;
  groupCode: 'A' | 'B' | 'C' | 'D';
  finalScore: string;
  season: string;
}
