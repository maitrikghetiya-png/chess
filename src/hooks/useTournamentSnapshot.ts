import { useCallback, useEffect, useState } from 'react';
import { useTournamentRealtime } from '../context/TournamentRealtimeContext';
import type { RealtimeConnectionStatus } from '../lib/realtimeFilters';
import {
  fetchPublicTournamentState,
  type PublicTournamentSnapshot,
} from '../services/tournamentApi';

export interface TournamentSnapshotState {
  snapshot: PublicTournamentSnapshot | null;
  isConfigured: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  connectionStatus: RealtimeConnectionStatus;
  lastSyncedAt: string | null;
  lastEventNotice: string | null;
  errorMessage: string | null;
  refreshNow: () => Promise<void>;
}

/**
 * Consumes the shared live TournamentRealtimeProvider state when present,
 * and falls back cleanly to a standalone fetch if called for a specific slug
 * or outside the root provider.
 */
export function useTournamentSnapshot(slug?: string): TournamentSnapshotState {
  const shared = useTournamentRealtime();
  const useShared = Boolean(shared && !slug);

  const [snapshot, setSnapshot] = useState<PublicTournamentSnapshot | null>(null);
  const [isConfigured, setIsConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(!useShared);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStandalone = useCallback(
    async (signal?: AbortSignal) => {
      if (useShared) return;
      setIsRefreshing(true);
      try {
        const res = await fetchPublicTournamentState(slug, signal);
        if (signal?.aborted) return;
        setIsConfigured(Boolean(res.configured));
        setSnapshot(res.data ?? null);
        setLastSyncedAt(res.data?.updatedAt ?? new Date().toISOString());
        setErrorMessage(null);
      } catch (err) {
        if (signal?.aborted) return;
        setIsConfigured(false);
        setSnapshot(null);
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to refresh tournament state.',
        );
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [slug, useShared],
  );

  useEffect(() => {
    if (useShared) return;
    const controller = new AbortController();
    void loadStandalone(controller.signal);
    return () => controller.abort();
  }, [useShared, loadStandalone]);

  if (useShared && shared) {
    return shared;
  }

  return {
    snapshot,
    isConfigured,
    isLoading,
    isRefreshing,
    connectionStatus: 'fallback',
    lastSyncedAt,
    lastEventNotice: null,
    errorMessage,
    refreshNow: () => loadStandalone(),
  };
}
