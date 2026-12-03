export type RealtimeConnectionStatus =
  | 'live'
  | 'connecting'
  | 'fallback'
  | 'offline';

export type RealtimeEventType = 'INSERT' | 'UPDATE' | 'DELETE';

export interface PostgresChangePayloadLike {
  eventType?: RealtimeEventType | string;
  new?: Record<string, unknown> | null;
  old?: Record<string, unknown> | null;
}

export interface RealtimeFilterDecision {
  shouldRefresh: boolean;
  reason: string | null;
}

/**
 * Evaluates an incoming Supabase Realtime postgres_changes payload and decides
 * whether public views should re-sync from the authoritative server snapshot.
 *
 * Strictly ignores unverified/rejected match results, draft announcements,
 * and unverified knockout outcome payloads so provisional data never triggers
 * public updates or leaks into spectator displays.
 */
export function classifyPublishedRealtimeEvent(
  table: string,
  payload: PostgresChangePayloadLike,
): RealtimeFilterDecision {
  const newRow = payload.new ?? null;
  const oldRow = payload.old ?? null;

  switch (table) {
    case 'match_results': {
      const newVerified = newRow?.verification_status === 'verified';
      const oldVerified = oldRow?.verification_status === 'verified';
      if (!newVerified && !oldVerified) {
        return { shouldRefresh: false, reason: null };
      }
      return {
        shouldRefresh: true,
        reason: 'Verified match result published',
      };
    }

    case 'announcements': {
      const newPublished = newRow?.is_published === true;
      const oldPublished = oldRow?.is_published === true;
      if (!newPublished && !oldPublished) {
        return { shouldRefresh: false, reason: null };
      }
      return {
        shouldRefresh: true,
        reason: 'Official announcement updated',
      };
    }

    case 'knockout_matches': {
      const newStatus = newRow?.verification_status;
      const oldStatus = oldRow?.verification_status;
      const hasOutcome = Boolean(newRow?.outcome);
      const isVerified = newStatus === 'verified' || oldStatus === 'verified';
      const isBracketPairingSync = !hasOutcome;

      if (!isVerified && !isBracketPairingSync) {
        return { shouldRefresh: false, reason: null };
      }
      return {
        shouldRefresh: true,
        reason: isVerified
          ? 'Knockout match result verified'
          : 'Knockout bracket pairings updated',
      };
    }

    case 'standings':
      return {
        shouldRefresh: true,
        reason: 'Standings and qualification updated',
      };

    case 'matches':
      return {
        shouldRefresh: true,
        reason: 'Match status updated',
      };

    case 'players':
    case 'groups':
    case 'group_players':
      return {
        shouldRefresh: true,
        reason: 'Tournament roster or group draw updated',
      };

    case 'tournaments':
      return {
        shouldRefresh: true,
        reason: 'Tournament configuration updated',
      };

    default:
      return { shouldRefresh: false, reason: null };
  }
}
