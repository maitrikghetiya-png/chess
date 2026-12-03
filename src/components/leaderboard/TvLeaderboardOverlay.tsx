import { useEffect, useState } from 'react';
import { Clock, Maximize2, Minimize2, Pause, Play, Tv, X } from 'lucide-react';
import type { RealtimeConnectionStatus } from '../../lib/realtimeFilters';
import type { GroupCode } from '../../types/player';
import type { TournamentStandingsReport } from '../../types/scoring';
import { BrandLogo, Button, RealtimeStatusBar } from '../ui';
import { StandingStatusBadge } from './StandingStatusBadge';

export interface TvLeaderboardOverlayProps {
  report: TournamentStandingsReport;
  lastUpdatedLabel: string;
  connectionStatus?: RealtimeConnectionStatus;
  lastSyncedAt?: string | null;
  isRefreshing?: boolean;
  onRefresh?: () => void | Promise<void>;
  onClose: () => void;
}

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];

export function TvLeaderboardOverlay({
  report,
  lastUpdatedLabel,
  connectionStatus = 'fallback',
  lastSyncedAt = null,
  isRefreshing = false,
  onRefresh,
  onClose,
}: TvLeaderboardOverlayProps) {
  const [tvView, setTvView] = useState<'grid' | 'cycle' | 'overall'>('grid');
  const [cycleGroupIndex, setCycleGroupIndex] = useState(0);
  const [isAutoCycling, setIsAutoCycling] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    // Attempt native browser fullscreen; overlay works cleanly even if blocked by iframe policy
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        // Fallback to full-viewport fixed overlay seamlessly
      });
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [onClose]);

  useEffect(() => {
    if (tvView !== 'cycle' || !isAutoCycling) return;

    const timer = window.setInterval(() => {
      setCycleGroupIndex((prev) => (prev + 1) % GROUP_CODES.length);
    }, 8000);

    return () => window.clearInterval(timer);
  }, [tvView, isAutoCycling]);

  const toggleBrowserFullscreen = () => {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const renderGroupBoard = (groupCode: GroupCode, large = false) => {
    const group = report.groupLeaderboards[groupCode];

    return (
      <div
        key={groupCode}
        className="rounded-2xl border border-[#284062] bg-[#14243A] shadow-[0_16px_40px_rgba(4,9,17,0.45)] overflow-hidden flex flex-col"
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/12 px-5 py-4 bg-[#101E31]">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D7A642] text-[#0B1523] font-mono text-sm font-bold">
              {groupCode}
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {group.groupName}
              </h2>
              <p className="text-xs text-slate-300 font-mono tabular-nums">
                Top 2 Qualify · {group.matchesPlayed}/{group.totalGroupMatches} Verified
              </p>
            </div>
          </div>

          {group.playoffRequired && (
            <span className="rounded-md border border-[#D7A642]/50 bg-[#D7A642]/15 px-2.5 py-1 text-xs font-semibold text-[#E8BD61]">
              Playoff Required
            </span>
          )}
        </div>

        <div className="overflow-x-auto flex-1">
          <table className={`w-full text-left ${large ? 'text-base' : 'text-sm'}`}>
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-4 py-2.5 font-semibold">Rank</th>
                <th className="px-4 py-2.5 font-semibold">Player</th>
                <th className="px-3 py-2.5 font-semibold text-right">P</th>
                <th className="px-3 py-2.5 font-semibold text-right">W</th>
                <th className="px-3 py-2.5 font-semibold text-right">D</th>
                <th className="px-3 py-2.5 font-semibold text-right">L</th>
                <th className="px-4 py-2.5 font-semibold text-right">Pts</th>
                <th className="px-4 py-2.5 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {group.rows.map((row) => {
                const topTwo = row.rank <= 2;
                return (
                  <tr
                    key={row.slotNumber}
                    className={
                      topTwo ? 'bg-[#D7A642]/[0.11]' : 'bg-transparent'
                    }
                  >
                    <td className="px-4 py-3 font-mono font-bold tabular-nums whitespace-nowrap">
                      <span
                        className={[
                          'inline-flex h-6 min-w-7 items-center justify-center rounded px-1.5 text-xs',
                          topTwo
                            ? 'bg-[#D7A642] text-[#0B1523]'
                            : 'bg-white/10 text-slate-300',
                        ].join(' ')}
                      >
                        {row.isTied ? `T${row.rank}` : row.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">
                      <div className="truncate max-w-[220px]">{row.displayName}</div>
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-right text-slate-300">
                      {row.played}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-right text-slate-300">
                      {row.wins}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-right text-slate-300">
                      {row.draws}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-right text-slate-300">
                      {row.losses}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold tabular-nums text-right text-[#D7A642]">
                      {row.points.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <StandingStatusBadge status={row.qualificationStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen TV Leaderboard Mode"
      className="fixed inset-0 z-50 flex flex-col bg-[#0B1523] text-white overflow-y-auto"
    >
      <header className="border-b border-white/12 bg-[#14243A] px-5 py-4 sm:px-8">
        <div className="mx-auto max-w-[1600px] flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <BrandLogo tone="light" />
            <span className="h-5 w-px bg-white/20 hidden sm:inline-block" aria-hidden="true" />
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#D7A642]">
              <Tv className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>TV Broadcast Leaderboard</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onRefresh ? (
              <RealtimeStatusBar
                connectionStatus={connectionStatus}
                lastSyncedAt={lastSyncedAt}
                isRefreshing={isRefreshing}
                onRefresh={onRefresh}
                variant="broadcast"
                compact
              />
            ) : (
              <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B1523]/70 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-300">
                <Clock className="h-3.5 w-3.5 text-[#D7A642]" aria-hidden="true" />
                <span>Updated: {lastUpdatedLabel}</span>
              </div>
            )}

            <div
              role="group"
              aria-label="TV display layout"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1523]/80 p-1"
            >
              <button
                type="button"
                onClick={() => setTvView('grid')}
                className={`rounded px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                  tvView === 'grid'
                    ? 'bg-[#D7A642] text-[#0B1523]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                All 4 Groups
              </button>
              <button
                type="button"
                onClick={() => setTvView('cycle')}
                className={`rounded px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                  tvView === 'cycle'
                    ? 'bg-[#D7A642] text-[#0B1523]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Group Cycle
              </button>
              <button
                type="button"
                onClick={() => setTvView('overall')}
                className={`rounded px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                  tvView === 'overall'
                    ? 'bg-[#D7A642] text-[#0B1523]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Overall 16
              </button>
            </div>

            {tvView === 'cycle' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAutoCycling((prev) => !prev)}
                leftIcon={
                  isAutoCycling ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )
                }
                className="border-white/25 text-white hover:bg-white/10"
              >
                {isAutoCycling ? 'Pause Cycle' : 'Resume Cycle'}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={toggleBrowserFullscreen}
              leftIcon={
                isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )
              }
              className="border-white/25 text-white hover:bg-white/10 hidden sm:inline-flex"
            >
              {isFullscreen ? 'Windowed' : 'Fullscreen'}
            </Button>

            <Button
              variant="gold"
              size="sm"
              leftIcon={<X className="h-3.5 w-3.5" />}
              onClick={onClose}
            >
              Exit TV Mode
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-[1600px]">
          {tvView === 'grid' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {GROUP_CODES.map((code) => renderGroupBoard(code, false))}
            </div>
          )}

          {tvView === 'cycle' && (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2">
                {GROUP_CODES.map((code, idx) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCycleGroupIndex(idx)}
                    className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-bold cursor-pointer transition-colors ${
                      cycleGroupIndex === idx
                        ? 'bg-[#D7A642] text-[#0B1523]'
                        : 'bg-[#14243A] text-slate-300 border border-white/15 hover:text-white'
                    }`}
                  >
                    Group {code}
                  </button>
                ))}
              </div>
              {renderGroupBoard(GROUP_CODES[cycleGroupIndex], true)}
            </div>
          )}

          {tvView === 'overall' && (
            <div className="rounded-2xl border border-[#284062] bg-[#14243A] shadow-[0_16px_40px_rgba(4,9,17,0.45)] overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/12 bg-[#101E31]">
                <h2 className="font-display text-xl font-bold text-white">
                  Overall 16-Player Standings
                </h2>
                <span className="font-mono text-xs text-[#D7A642]">
                  {report.verifiedResultsCount} Verified Matches
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3 font-semibold">Rank</th>
                      <th className="px-5 py-3 font-semibold">Player</th>
                      <th className="px-4 py-3 font-semibold">Group</th>
                      <th className="px-4 py-3 font-semibold text-right">Played</th>
                      <th className="px-4 py-3 font-semibold text-right">Wins</th>
                      <th className="px-4 py-3 font-semibold text-right">Draws</th>
                      <th className="px-4 py-3 font-semibold text-right">Losses</th>
                      <th className="px-5 py-3 font-semibold text-right">Points</th>
                      <th className="px-5 py-3 font-semibold text-right">Qualification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {report.overallLeaderboard.map((row) => (
                      <tr
                        key={`${row.groupCode}-${row.slotNumber}`}
                        className={
                          row.rank <= 8 ? 'bg-[#D7A642]/[0.07]' : undefined
                        }
                      >
                        <td className="px-5 py-3 font-mono font-bold tabular-nums text-white">
                          #{row.isTied ? `T${row.rank}` : row.rank}
                        </td>
                        <td className="px-5 py-3 font-semibold text-white">
                          {row.displayName}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-300">
                          Group {row.groupCode}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-right text-slate-300">
                          {row.played}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-right text-slate-300">
                          {row.wins}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-right text-slate-300">
                          {row.draws}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-right text-slate-300">
                          {row.losses}
                        </td>
                        <td className="px-5 py-3 font-mono font-bold tabular-nums text-right text-[#D7A642]">
                          {row.points.toFixed(1)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <StandingStatusBadge status={row.qualificationStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
