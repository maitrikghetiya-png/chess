export interface TournamentStats {
  players: number;
  groups: number;
  groupMatches: number;
  qualifiers: number;
}

export interface TournamentConfig {
  title: string;
  tagline: string;
  season: string;
  /**
   * Optional ISO 8601 future date string (e.g. "2026-06-15T09:00:00Z").
   * Remains null until an official championship date is announced.
   */
  startDateIso: string | null;
  /**
   * Optional confirmed venue string.
   * Remains null until an official venue is announced.
   */
  venue: string | null;
  stats: TournamentStats;
}

const envStartDate = import.meta.env?.VITE_TOURNAMENT_START_DATE?.trim() || null;
const envVenue = import.meta.env?.VITE_TOURNAMENT_VENUE?.trim() || null;

export const TOURNAMENT_CONFIG: TournamentConfig = {
  title: 'QUAD AI Internal Chess Championship 2026',
  tagline: 'THINK. PLAY. WIN.',
  season: '2026',
  startDateIso: envStartDate,
  venue: envVenue,
  stats: {
    players: 16,
    groups: 4,
    groupMatches: 24,
    qualifiers: 8,
  },
};

export function formatConfiguredDate(isoString: string | null): string | null {
  if (!isoString) return null;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}
