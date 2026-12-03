import type {
  AnnouncementItem,
  ChampionRecord,
  FixtureItem,
  GroupPreview,
  LeaderboardEntry,
  MatchResultItem,
  TimelineStage,
} from '../types/tournament';

export const GROUP_PREVIEWS: GroupPreview[] = [
  { id: 'group-a', name: 'Group A', code: 'A', capacity: 4, qualifiersCount: 2, matchesCount: 6, players: [] },
  { id: 'group-b', name: 'Group B', code: 'B', capacity: 4, qualifiersCount: 2, matchesCount: 6, players: [] },
  { id: 'group-c', name: 'Group C', code: 'C', capacity: 4, qualifiersCount: 2, matchesCount: 6, players: [] },
  { id: 'group-d', name: 'Group D', code: 'D', capacity: 4, qualifiersCount: 2, matchesCount: 6, players: [] },
];

export const UPCOMING_FIXTURES: FixtureItem[] = [];

export const PUBLISHED_RESULTS: MatchResultItem[] = [];

export const LEADERBOARD_ENTRIES: LeaderboardEntry[] = [];

export const TOURNAMENT_ANNOUNCEMENTS: AnnouncementItem[] = [];

export const CHAMPIONSHIP_TIMELINE: TimelineStage[] = [
  {
    step: '01',
    title: 'Registration & Group Draw',
    description: '16 competitors confirmed and seeded across Groups A, B, C, and D.',
    dateLabel: 'To be announced',
    status: 'pending',
  },
  {
    step: '02',
    title: 'Group Stage',
    description: 'Single round-robin across 4 groups totaling 24 scheduled matches.',
    dateLabel: 'To be announced',
    status: 'pending',
  },
  {
    step: '03',
    title: 'Knockout Rounds',
    description: 'Top 2 players from each group advance to Quarterfinals and Semifinals.',
    dateLabel: 'To be announced',
    status: 'pending',
  },
  {
    step: '04',
    title: 'Championship Final',
    description: 'Finalists compete for the 2026 QUAD AI Internal Chess Championship title.',
    dateLabel: 'To be announced',
    status: 'pending',
  },
];

export const CHAMPION_RECORD: ChampionRecord | null = null;
