import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  classifyPublishedRealtimeEvent,
  type PostgresChangePayloadLike,
  type RealtimeConnectionStatus,
} from '../lib/realtimeFilters';
import {
  getSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from '../lib/supabaseClient';
import {
  fetchPublicTournamentState,
  type PublicTournamentSnapshot,
} from '../services/tournamentApi';

export interface TournamentRealtimeContextValue {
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

const FALLBACK_POLL_INTERVAL_MS = 15_000;
const REALTIME_DEBOUNCE_MS = 250;

const PUBLIC_REALTIME_TABLES = [
  'match_results',
  'matches',
  'standings',
  'knockout_matches',
  'announcements',
  'players',
  'groups',
  'group_players',
  'tournaments',
] as const;

export const TournamentRealtimeContext =
  createContext<TournamentRealtimeContextValue | null>(null);

export function TournamentRealtimeProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<PublicTournamentSnapshot | null>(null);
  const [isConfigured, setIsConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<RealtimeConnectionStatus>(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return 'offline';
      }
      return isSupabaseBrowserConfigured() ? 'connecting' : 'fallback';
    });
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastEventNotice, setLastEventNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const inFlightControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  const syncPublicSnapshot = useCallback(
    async (options?: { silent?: boolean; notice?: string | null }) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (mountedRef.current) {
          setConnectionStatus('offline');
          setErrorMessage('Browser is offline. Reconnect or click Refresh to retry.');
          setIsLoading(false);
          setIsRefreshing(false);
        }
        return;
      }

      if (inFlightControllerRef.current) {
        inFlightControllerRef.current.abort();
      }
      const controller = new AbortController();
      inFlightControllerRef.current = controller;

      if (mountedRef.current) {
        if (!options?.silent) {
          setIsRefreshing(true);
        }
        setErrorMessage(null);
      }

      try {
        const res = await fetchPublicTournamentState(undefined, controller.signal);
        if (!mountedRef.current || controller.signal.aborted) return;

        setIsConfigured(Boolean(res.configured));
        setSnapshot(res.data ?? null);
        setLastSyncedAt(res.data?.updatedAt ?? new Date().toISOString());
        if (options?.notice) {
          setLastEventNotice(options.notice);
        }
      } catch (err) {
        if (!mountedRef.current || controller.signal.aborted) return;
        const offline =
          typeof navigator !== 'undefined' && navigator.onLine === false;
        setConnectionStatus(offline ? 'offline' : 'fallback');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to sync tournament updates. Use Refresh to retry.',
        );
      } finally {
        if (mountedRef.current && !controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [],
  );

  const scheduleDebouncedSync = useCallback(
    (notice: string | null) => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void syncPublicSnapshot({ silent: true, notice });
      }, REALTIME_DEBOUNCE_MS);
    },
    [syncPublicSnapshot],
  );

  const refreshNow = useCallback(async () => {
    await syncPublicSnapshot({ silent: false });
  }, [syncPublicSnapshot]);

  // Initial snapshot load
  useEffect(() => {
    mountedRef.current = true;
    void syncPublicSnapshot({ silent: true });

    return () => {
      mountedRef.current = false;
      if (inFlightControllerRef.current) {
        inFlightControllerRef.current.abort();
      }
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [syncPublicSnapshot]);

  // Supabase Realtime postgres_changes subscription for published tournament tables
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isConfigured) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setConnectionStatus('offline');
      } else {
        setConnectionStatus('fallback');
      }
      return;
    }

    setConnectionStatus('connecting');

    let channel = supabase.channel('public:tournament-updates');

    for (const table of PUBLIC_REALTIME_TABLES) {
      const filterConfig: {
        event: '*';
        schema: 'public';
        table: string;
        filter?: string;
      } = {
        event: '*',
        schema: 'public',
        table,
      };

      // Server-side Realtime filters ensure only published/verified events cross the wire
      if (table === 'match_results') {
        filterConfig.filter = 'verification_status=eq.verified';
      } else if (table === 'announcements') {
        filterConfig.filter = 'is_published=eq.true';
      }

      channel = channel.on(
        'postgres_changes',
        filterConfig,
        (payload: PostgresChangePayloadLike) => {
          const decision = classifyPublishedRealtimeEvent(table, payload);
          if (!decision.shouldRefresh) return;
          scheduleDebouncedSync(decision.reason);
        },
      );
    }

    channel.subscribe((status) => {
      if (!mountedRef.current) return;
      if (status === 'SUBSCRIBED') {
        setConnectionStatus('live');
        setErrorMessage(null);
      } else if (
        status === 'CHANNEL_ERROR' ||
        status === 'TIMED_OUT' ||
        status === 'CLOSED'
      ) {
        setConnectionStatus(
          typeof navigator !== 'undefined' && navigator.onLine === false
            ? 'offline'
            : 'fallback',
        );
      }
    });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, scheduleDebouncedSync]);

  // Periodic refresh fallback whenever Realtime is not actively live
  useEffect(() => {
    if (!isConfigured || connectionStatus === 'live' || connectionStatus === 'offline') {
      return;
    }

    const timer = window.setInterval(() => {
      void syncPublicSnapshot({ silent: true });
    }, FALLBACK_POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isConfigured, connectionStatus, syncPublicSnapshot]);

  // Network online/offline and tab visibility recovery
  useEffect(() => {
    const handleOffline = () => {
      setConnectionStatus('offline');
      setErrorMessage('Network connection lost. Waiting to reconnect.');
    };

    const handleOnline = () => {
      setConnectionStatus(
        isSupabaseBrowserConfigured() && isConfigured ? 'connecting' : 'fallback',
      );
      void syncPublicSnapshot({ silent: false });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncPublicSnapshot({ silent: true });
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isConfigured, syncPublicSnapshot]);

  return (
    <TournamentRealtimeContext.Provider
      value={{
        snapshot,
        isConfigured,
        isLoading,
        isRefreshing,
        connectionStatus,
        lastSyncedAt,
        lastEventNotice,
        errorMessage,
        refreshNow,
      }}
    >
      {children}
    </TournamentRealtimeContext.Provider>
  );
}

export function useTournamentRealtime() {
  return useContext(TournamentRealtimeContext);
}
