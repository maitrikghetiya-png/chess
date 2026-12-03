import { RefreshCw, Radio, WifiOff } from 'lucide-react';
import type { RealtimeConnectionStatus } from '../../lib/realtimeFilters';

export interface RealtimeStatusBarProps {
  connectionStatus: RealtimeConnectionStatus;
  lastSyncedAt: string | null;
  lastEventNotice?: string | null;
  isRefreshing: boolean;
  onRefresh: () => void | Promise<void>;
  variant?: 'default' | 'broadcast';
  compact?: boolean;
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Pending';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return 'Pending';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(ms));
}

const STATUS_DISPLAY: Record<
  RealtimeConnectionStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  live: {
    label: 'Live Realtime',
    dotClass: 'bg-emerald-500 animate-pulse',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  connecting: {
    label: 'Connecting',
    dotClass: 'bg-amber-500 animate-pulse',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  fallback: {
    label: 'Auto-Refresh Fallback',
    dotClass: 'bg-[#D7A642]',
    textClass: 'text-ink-muted',
  },
  offline: {
    label: 'Offline',
    dotClass: 'bg-rose-500',
    textClass: 'text-rose-700 dark:text-rose-400',
  },
};

const BROADCAST_STATUS_DISPLAY: Record<
  RealtimeConnectionStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  live: {
    label: 'Live Realtime',
    dotClass: 'bg-emerald-400 animate-pulse',
    textClass: 'text-emerald-300',
  },
  connecting: {
    label: 'Connecting',
    dotClass: 'bg-amber-400 animate-pulse',
    textClass: 'text-amber-300',
  },
  fallback: {
    label: 'Auto-Refresh Fallback',
    dotClass: 'bg-[#D7A642]',
    textClass: 'text-[#E8BD61]',
  },
  offline: {
    label: 'Offline',
    dotClass: 'bg-rose-400',
    textClass: 'text-rose-300',
  },
};

export function RealtimeStatusBar({
  connectionStatus,
  lastSyncedAt,
  lastEventNotice,
  isRefreshing,
  onRefresh,
  variant = 'default',
  compact = false,
}: RealtimeStatusBarProps) {
  const isBroadcast = variant === 'broadcast';
  const meta = isBroadcast
    ? BROADCAST_STATUS_DISPLAY[connectionStatus]
    : STATUS_DISPLAY[connectionStatus];

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-1.5 text-xs',
        isBroadcast
          ? 'border-white/15 bg-[#0B1523]/75 text-slate-200'
          : 'border-border-hairline bg-surface text-ink-muted shadow-xs',
      ].join(' ')}
    >
      <span className={`inline-flex items-center gap-2 font-semibold whitespace-nowrap ${meta.textClass}`}>
        {connectionStatus === 'offline' ? (
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${meta.dotClass}`}
            aria-hidden="true"
          />
        )}
        <span>{meta.label}</span>
      </span>

      <span aria-hidden="true" className={isBroadcast ? 'text-white/25' : 'text-border-strong'}>
        ·
      </span>

      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums whitespace-nowrap">
        <Radio
          className={`h-3 w-3 shrink-0 ${isBroadcast ? 'text-[#D7A642]' : 'text-gold'}`}
          aria-hidden="true"
        />
        <span>Synced {formatSyncTime(lastSyncedAt)}</span>
      </span>

      {!compact && lastEventNotice && (
        <>
          <span aria-hidden="true" className={isBroadcast ? 'text-white/25' : 'text-border-strong'}>
            ·
          </span>
          <span
            className={`truncate max-w-[220px] font-medium ${
              isBroadcast ? 'text-slate-300' : 'text-ink'
            }`}
          >
            {lastEventNotice}
          </span>
        </>
      )}

      <button
        type="button"
        onClick={() => void onRefresh()}
        disabled={isRefreshing}
        aria-label="Refresh tournament data now"
        className={[
          'inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60',
          isBroadcast
            ? 'border border-white/20 bg-white/5 text-white hover:bg-white/15'
            : 'border border-border-hairline bg-surface-muted/60 text-ink hover:bg-surface-muted',
        ].join(' ')}
      >
        <RefreshCw
          className={`h-3 w-3 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
      </button>
    </div>
  );
}
