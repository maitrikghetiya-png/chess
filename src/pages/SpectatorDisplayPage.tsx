import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Crown,
  GitMerge,
  Maximize2,
  Megaphone,
  Minimize2,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  Trophy,
  Tv,
} from 'lucide-react';
import { TOURNAMENT_CONFIG } from '../config/tournamentConfig';
import { EMPTY_SIXTEEN_SLOTS } from '../data/demoPlayers';
import { generateGroupStageFixtures } from '../engine/fixtureGenerator';
import { buildKnockoutBracket } from '../engine/knockoutEngine';
import { calculateTournamentStandings } from '../engine/scoringEngine';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import type { GroupCode } from '../types/player';
import { BrandLogo, RealtimeStatusBar } from '../components/ui';
import { StandingStatusBadge } from '../components/leaderboard/StandingStatusBadge';

type BroadcastSlide = 'overview' | 'groups' | 'knockout';
type BroadcastMode = BroadcastSlide | 'cycle';

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];
const SLIDE_ORDER: BroadcastSlide[] = ['overview', 'groups', 'knockout'];
const CYCLE_INTERVAL_MS = 12_000;

function formatClockTime(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

function formatStageLabel(status?: string | null): string {
  switch (status) {
    case 'registration':
      return 'Registration';
    case 'group_stage':
      return 'Group Stage';
    case 'knockout_stage':
      return 'Knockout Stage';
    case 'completed':
      return 'Completed';
    default:
      return 'Championship Setup';
  }
}

export function SpectatorDisplayPage() {
  const {
    snapshot,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const [mode, setMode] = useState<BroadcastMode>('cycle');
  const [slideIndex, setSlideIndex] = useState(0);
  const [isAutoCycling, setIsAutoCycling] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockTime, setClockTime] = useState(() => new Date());

  const activeSlide: BroadcastSlide =
    mode === 'cycle' ? SLIDE_ORDER[slideIndex] : mode;

  // Live venue clock
  useEffect(() => {
    const timer = window.setInterval(() => setClockTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-cycle display slides in cycle mode (UI presentation only — zero fake data)
  useEffect(() => {
    if (mode !== 'cycle' || !isAutoCycling) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDE_ORDER.length);
    }, CYCLE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [mode, isAutoCycling]);

  // Fullscreen & operator keyboard shortcuts
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === ' ') {
        event.preventDefault();
        setIsAutoCycling((prev) => !prev);
      } else if (event.key.toLowerCase() === 'f') {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } else if (event.key.toLowerCase() === 'r') {
        void refreshNow();
      } else if (event.key === '1') {
        setMode('overview');
      } else if (event.key === '2') {
        setMode('groups');
      } else if (event.key === '3') {
        setMode('knockout');
      } else if (event.key === '0') {
        setMode('cycle');
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [refreshNow]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Fallback empty official structures if database has not been initialized yet
  const emptyFallback = useMemo(() => {
    const slots = EMPTY_SIXTEEN_SLOTS;
    const fixtures = generateGroupStageFixtures({
      slots,
      baseStartDateIso: TOURNAMENT_CONFIG.startDateIso,
    });
    const standings = calculateTournamentStandings({
      slots,
      fixtures,
      results: [],
    });
    const knockout = buildKnockoutBracket(standings, []);
    return { slots, fixtures, standings, knockout };
  }, []);

  const liveTournament = snapshot?.tournament ?? null;
  const slots = snapshot?.slots ?? emptyFallback.slots;
  const fixtures = snapshot?.fixtures ?? emptyFallback.fixtures;
  const standings = snapshot?.standings ?? emptyFallback.standings;
  const knockout = snapshot?.knockout ?? emptyFallback.knockout;
  const announcements = snapshot?.announcements ?? [];

  // Strictly verified results only — never expose unverified or rejected submissions
  const verifiedResults = useMemo(
    () =>
      (snapshot?.verifiedResults ?? []).filter(
        (r) => r.verificationStatus === 'verified',
      ),
    [snapshot?.verifiedResults],
  );

  const fixtureById = useMemo(
    () => new Map(fixtures.map((f) => [f.id, f])),
    [fixtures],
  );

  const activeBoards = useMemo(
    () => fixtures.filter((f) => f.status === 'in_progress'),
    [fixtures],
  );

  const registeredCount = useMemo(
    () => slots.filter((s) => s.isRegistered).length,
    [slots],
  );

  const groupRankBySlot = useMemo(() => {
    const map = new Map<number, number>();
    for (const code of GROUP_CODES) {
      for (const row of standings.groupLeaderboards[code].rows) {
        map.set(row.slotNumber, row.rank);
      }
    }
    return map;
  }, [standings]);

  const title = liveTournament?.title || TOURNAMENT_CONFIG.title;
  const venueLabel = liveTournament?.venue || TOURNAMENT_CONFIG.venue;
  const seasonLabel = liveTournament?.season || TOURNAMENT_CONFIG.season;

  return (
    <div className="min-h-screen flex flex-col bg-[#08101C] text-white selection:bg-[#D7A642] selection:text-[#08101C]">
      {/* Broadcast Top Header */}
      <header className="border-b border-white/12 bg-[#101D30] px-5 py-3.5 sm:px-8">
        <div className="mx-auto max-w-[1760px] flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-4 min-w-0">
            <BrandLogo tone="light" />
            <span className="hidden sm:inline-block h-6 w-px bg-white/15" aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#D7A642]">
                <Tv className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Spectator Broadcast Display · Season {seasonLabel}</span>
                {venueLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-300 truncate">{venueLabel}</span>
                  </>
                )}
              </div>
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div
              aria-label="Current local time"
              className="hidden md:inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#08101C]/80 px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-slate-200"
            >
              <span>{formatClockTime(clockTime)}</span>
            </div>

            <RealtimeStatusBar
              connectionStatus={connectionStatus}
              lastSyncedAt={lastSyncedAt}
              lastEventNotice={lastEventNotice}
              isRefreshing={isRefreshing}
              onRefresh={refreshNow}
              variant="broadcast"
            />

            <div
              role="group"
              aria-label="Spectator display screen mode"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#08101C]/90 p-1"
            >
              {(
                [
                  { id: 'cycle', label: 'Auto' },
                  { id: 'overview', label: 'Overview' },
                  { id: 'groups', label: 'Groups' },
                  { id: 'knockout', label: 'Knockout' },
                ] as const
              ).map((item) => {
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#D7A642] text-[#08101C]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {mode === 'cycle' && (
              <button
                type="button"
                onClick={() => setIsAutoCycling((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer whitespace-nowrap"
              >
                {isAutoCycling ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#D7A642]" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#D7A642]" aria-hidden="true" />
                    <span>Resume</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Windowed</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Fullscreen</span>
                </>
              )}
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D7A642] px-3 py-1.5 text-xs font-bold text-[#08101C] hover:bg-[#C4932F] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Portal</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Broadcast KPI Strip */}
      <div className="border-b border-white/10 bg-[#0D1829] px-5 py-3 sm:px-8">
        <div className="mx-auto max-w-[1760px] grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#132238] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-slate-400">Competitors</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-white">
                {registeredCount}/16
              </p>
            </div>
            <ShieldCheck className="h-6 w-6 text-[#D7A642]/80" aria-hidden="true" />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#132238] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-slate-400">Verified Matches</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-white">
                {standings.verifiedResultsCount}/24
              </p>
            </div>
            <CheckCircle2 className="h-6 w-6 text-[#D7A642]/80" aria-hidden="true" />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#132238] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-slate-400">Qualifiers Locked</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#D7A642]">
                {knockout.qualifiers.length}/8
              </p>
            </div>
            <GitMerge className="h-6 w-6 text-[#D7A642]/80" aria-hidden="true" />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#132238] px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-400">
                {knockout.champion ? '2026 Champion' : 'Active Phase'}
              </p>
              <p className="font-display text-lg sm:text-xl font-bold text-white truncate">
                {knockout.champion
                  ? knockout.champion.displayName
                  : formatStageLabel(liveTournament?.status)}
              </p>
            </div>
            <Crown className="h-6 w-6 text-[#D7A642]" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Main Broadcast Stage */}
      <main className="flex-1 px-5 py-6 sm:px-8 overflow-y-auto">
        <div className="mx-auto max-w-[1760px] h-full">
          {activeSlide === 'overview' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              {/* Overall Standings Snapshot */}
              <section className="xl:col-span-7 rounded-2xl border border-[#243B5B] bg-[#101D30] overflow-hidden flex flex-col">
                <div className="flex items-center justify-between gap-3 border-b border-white/12 px-6 py-4 bg-[#0D1829]">
                  <div className="flex items-center gap-2.5">
                    <Trophy className="h-5 w-5 text-[#D7A642]" aria-hidden="true" />
                    <h2 className="font-display text-xl font-bold text-white">
                      Championship Leaderboard
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-slate-300 tabular-nums">
                    Top 2 Per Group Qualify · Verified Only
                  </span>
                </div>

                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-sm sm:text-base">
                    <thead>
                      <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400">
                        <th className="px-5 py-3 font-semibold">Rank</th>
                        <th className="px-5 py-3 font-semibold">Player</th>
                        <th className="px-3 py-3 font-semibold">Grp</th>
                        <th className="px-3 py-3 font-semibold text-right">P</th>
                        <th className="px-3 py-3 font-semibold text-right">W-D-L</th>
                        <th className="px-4 py-3 font-semibold text-right">Pts</th>
                        <th className="px-5 py-3 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {standings.overallLeaderboard.slice(0, 12).map((row) => {
                        const groupRank = groupRankBySlot.get(row.slotNumber) ?? row.rank;
                        const isTopTwo = groupRank <= 2;
                        return (
                          <tr
                            key={`${row.groupCode}-${row.slotNumber}`}
                            className={isTopTwo ? 'bg-[#D7A642]/[0.09]' : undefined}
                          >
                            <td className="px-5 py-3 font-mono font-bold tabular-nums">
                              <span
                                className={`inline-flex h-6 min-w-8 items-center justify-center rounded px-1.5 text-xs ${
                                  isTopTwo
                                    ? 'bg-[#D7A642] text-[#08101C]'
                                    : 'bg-white/10 text-slate-300'
                                }`}
                              >
                                #{row.isTied ? `T${row.rank}` : row.rank}
                              </span>
                            </td>
                            <td className="px-5 py-3 font-semibold text-white">
                              <div className="truncate max-w-[240px]">{row.displayName}</div>
                            </td>
                            <td className="px-3 py-3 font-mono text-xs text-slate-300">
                              {row.groupCode}
                            </td>
                            <td className="px-3 py-3 font-mono tabular-nums text-right text-slate-300">
                              {row.played}
                            </td>
                            <td className="px-3 py-3 font-mono tabular-nums text-right text-slate-300">
                              {row.wins}-{row.draws}-{row.losses}
                            </td>
                            <td className="px-4 py-3 font-mono font-bold tabular-nums text-right text-[#D7A642]">
                              {row.points.toFixed(1)}
                            </td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              <StandingStatusBadge status={row.qualificationStatus} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Right Column: Active Boards, Latest Verified Outcomes, Bulletins */}
              <div className="xl:col-span-5 flex flex-col gap-6">
                <section className="rounded-2xl border border-[#243B5B] bg-[#101D30] overflow-hidden">
                  <div className="flex items-center justify-between gap-3 border-b border-white/12 px-6 py-4 bg-[#0D1829]">
                    <div className="flex items-center gap-2.5">
                      <Radio className="h-5 w-5 text-[#D7A642]" aria-hidden="true" />
                      <h2 className="font-display text-lg font-bold text-white">
                        Live Boards &amp; Verified Results
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-slate-300 tabular-nums">
                      {activeBoards.length} Active · {verifiedResults.length} Verified
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    {activeBoards.length > 0 && (
                      <div className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#D7A642]">
                          Currently In Progress
                        </p>
                        {activeBoards.slice(0, 4).map((fixture) => (
                          <div
                            key={fixture.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[#D7A642]/40 bg-[#D7A642]/10 px-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">
                                {fixture.whitePlayer.displayName} vs.{' '}
                                {fixture.blackPlayer.displayName}
                              </p>
                              <p className="font-mono text-xs text-slate-300">
                                Group {fixture.groupCode} · Round {fixture.round} · Board{' '}
                                {fixture.boardNumber}
                              </p>
                            </div>
                            <span className="font-mono text-xs font-bold text-[#E8BD61] shrink-0">
                              LIVE
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {verifiedResults.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Latest Verified Outcomes
                        </p>
                        <ul className="divide-y divide-white/10">
                          {verifiedResults.slice(0, 5).map((res) => {
                            const fixture = fixtureById.get(res.fixtureId);
                            return (
                              <li
                                key={res.fixtureId}
                                className="flex items-center justify-between gap-3 py-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-white truncate">
                                    {fixture
                                      ? `${fixture.whitePlayer.displayName} vs. ${fixture.blackPlayer.displayName}`
                                      : res.fixtureId}
                                  </p>
                                  <p className="font-mono text-xs text-slate-400">
                                    {res.fixtureId}
                                    {fixture ? ` · Group ${fixture.groupCode} R${fixture.round}` : ''}
                                  </p>
                                </div>
                                <span className="font-mono text-base font-bold tabular-nums text-[#D7A642] shrink-0">
                                  {res.outcome}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : (
                      activeBoards.length === 0 && (
                        <div className="py-6 text-center space-y-2">
                          <CalendarDays
                            className="h-6 w-6 text-slate-400 mx-auto"
                            aria-hidden="true"
                          />
                          <p className="text-sm font-semibold text-white">
                            Awaiting Active Matches
                          </p>
                          <p className="text-xs text-slate-400 max-w-sm mx-auto">
                            Verified scores and live boards appear automatically once arbiters
                            start and verify matches.
                          </p>
                        </div>
                      )
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-[#243B5B] bg-[#101D30] overflow-hidden flex-1">
                  <div className="flex items-center justify-between gap-3 border-b border-white/12 px-6 py-4 bg-[#0D1829]">
                    <div className="flex items-center gap-2.5">
                      <Megaphone className="h-5 w-5 text-[#D7A642]" aria-hidden="true" />
                      <h2 className="font-display text-lg font-bold text-white">
                        Official Bulletins
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-slate-400">
                      {announcements.length} Published
                    </span>
                  </div>
                  <div className="p-5">
                    {announcements.length > 0 ? (
                      <ul className="divide-y divide-white/10">
                        {announcements.slice(0, 3).map((item) => (
                          <li key={item.id} className="py-2.5 space-y-1">
                            <p className="text-sm font-semibold text-white">{item.title}</p>
                            <p className="text-xs text-slate-300 line-clamp-2">
                              {item.summary}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No official committee announcements published yet.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeSlide === 'groups' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {GROUP_CODES.map((groupCode) => {
                const group = standings.groupLeaderboards[groupCode];
                return (
                  <section
                    key={groupCode}
                    className="rounded-2xl border border-[#243B5B] bg-[#101D30] overflow-hidden flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-white/12 px-6 py-4 bg-[#0D1829]">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D7A642] text-[#08101C] font-mono text-sm font-bold">
                          {groupCode}
                        </span>
                        <div>
                          <h2 className="font-display text-xl font-bold text-white">
                            {group.groupName}
                          </h2>
                          <p className="font-mono text-xs text-slate-300 tabular-nums">
                            {group.matchesPlayed}/{group.totalGroupMatches} Verified · Top 2 Qualify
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
                      <table className="w-full text-left text-sm sm:text-base">
                        <thead>
                          <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400">
                            <th className="px-5 py-3 font-semibold">Rank</th>
                            <th className="px-5 py-3 font-semibold">Player</th>
                            <th className="px-3 py-3 font-semibold text-right">P</th>
                            <th className="px-3 py-3 font-semibold text-right">W</th>
                            <th className="px-3 py-3 font-semibold text-right">D</th>
                            <th className="px-3 py-3 font-semibold text-right">L</th>
                            <th className="px-4 py-3 font-semibold text-right">Pts</th>
                            <th className="px-5 py-3 font-semibold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {group.rows.map((row) => {
                            const topTwo = row.rank <= 2;
                            return (
                              <tr
                                key={row.slotNumber}
                                className={topTwo ? 'bg-[#D7A642]/[0.11]' : undefined}
                              >
                                <td className="px-5 py-3.5 font-mono font-bold tabular-nums">
                                  <span
                                    className={`inline-flex h-6 min-w-7 items-center justify-center rounded px-1.5 text-xs ${
                                      topTwo
                                        ? 'bg-[#D7A642] text-[#08101C]'
                                        : 'bg-white/10 text-slate-300'
                                    }`}
                                  >
                                    {row.isTied ? `T${row.rank}` : row.rank}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 font-semibold text-white">
                                  <div className="truncate max-w-[230px]">
                                    {row.displayName}
                                  </div>
                                </td>
                                <td className="px-3 py-3.5 font-mono tabular-nums text-right text-slate-300">
                                  {row.played}
                                </td>
                                <td className="px-3 py-3.5 font-mono tabular-nums text-right text-slate-300">
                                  {row.wins}
                                </td>
                                <td className="px-3 py-3.5 font-mono tabular-nums text-right text-slate-300">
                                  {row.draws}
                                </td>
                                <td className="px-3 py-3.5 font-mono tabular-nums text-right text-slate-300">
                                  {row.losses}
                                </td>
                                <td className="px-4 py-3.5 font-mono font-bold tabular-nums text-right text-[#D7A642]">
                                  {row.points.toFixed(1)}
                                </td>
                                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                  <StandingStatusBadge status={row.qualificationStatus} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {activeSlide === 'knockout' && (
            <div className="space-y-6">
              {knockout.champion ? (
                <div className="rounded-2xl border border-[#D7A642]/50 bg-[#13233A] px-6 py-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#D7A642] text-[#08101C]">
                      <Crown className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#D7A642]">
                        Official Championship Winner
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                        {knockout.champion.displayName}
                      </h2>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-6 font-mono text-sm">
                    {knockout.runnerUp && (
                      <div>
                        <span className="text-slate-400">2nd: </span>
                        <span className="font-semibold text-white">
                          {knockout.runnerUp.displayName}
                        </span>
                      </div>
                    )}
                    {knockout.thirdPlace && (
                      <div>
                        <span className="text-slate-400">3rd: </span>
                        <span className="font-semibold text-white">
                          {knockout.thirdPlace.displayName}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-white/12 bg-[#101D30] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm text-slate-200">
                    {knockout.isQualificationReady
                      ? 'All 8 knockout qualifiers locked across Groups A–D.'
                      : knockout.qualificationBlockReason}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#D7A642]">
                    {knockout.qualifiers.length}/8 Qualifiers Ready
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Quarter-Finals */}
                <section className="rounded-2xl border border-[#243B5B] bg-[#101D30] p-5 space-y-4">
                  <h2 className="font-display text-lg font-bold text-[#D7A642]">
                    Quarter-Finals
                  </h2>
                  <div className="space-y-3">
                    {(['QF1', 'QF2', 'QF3', 'QF4'] as const).map((code) => {
                      const match = knockout.matches[code];
                      return (
                        <div
                          key={code}
                          className="rounded-xl border border-white/10 bg-[#0D1829] p-4 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="font-bold text-[#D7A642]">{code}</span>
                            <span className="text-slate-400">
                              {match.resultDisplay || match.status}
                            </span>
                          </div>
                          <div className="space-y-1 text-sm font-semibold">
                            <p
                              className={
                                match.winner?.playerId &&
                                match.winner.playerId === match.whitePlayer?.playerId
                                  ? 'text-[#E8BD61]'
                                  : 'text-white'
                              }
                            >
                              {match.whitePlayer?.displayName ?? match.whitePlaceholder}
                            </p>
                            <p
                              className={
                                match.winner?.playerId &&
                                match.winner.playerId === match.blackPlayer?.playerId
                                  ? 'text-[#E8BD61]'
                                  : 'text-slate-300'
                              }
                            >
                              {match.blackPlayer?.displayName ?? match.blackPlaceholder}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Semi-Finals */}
                <section className="rounded-2xl border border-[#243B5B] bg-[#101D30] p-5 space-y-4">
                  <h2 className="font-display text-lg font-bold text-[#D7A642]">
                    Semi-Finals
                  </h2>
                  <div className="space-y-4">
                    {(['SF1', 'SF2'] as const).map((code) => {
                      const match = knockout.matches[code];
                      return (
                        <div
                          key={code}
                          className="rounded-xl border border-white/10 bg-[#0D1829] p-5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="font-bold text-[#D7A642]">{code}</span>
                            <span className="text-slate-400">
                              {match.resultDisplay || match.status}
                            </span>
                          </div>
                          <div className="space-y-1.5 text-base font-semibold">
                            <p
                              className={
                                match.winner?.playerId &&
                                match.winner.playerId === match.whitePlayer?.playerId
                                  ? 'text-[#E8BD61]'
                                  : 'text-white'
                              }
                            >
                              {match.whitePlayer?.displayName ?? match.whitePlaceholder}
                            </p>
                            <p
                              className={
                                match.winner?.playerId &&
                                match.winner.playerId === match.blackPlayer?.playerId
                                  ? 'text-[#E8BD61]'
                                  : 'text-slate-300'
                              }
                            >
                              {match.blackPlayer?.displayName ?? match.blackPlaceholder}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Final & Third-Place */}
                <section className="rounded-2xl border border-[#243B5B] bg-[#101D30] p-5 space-y-4">
                  <h2 className="font-display text-lg font-bold text-[#D7A642]">
                    Championship Final &amp; 3rd Place
                  </h2>
                  <div className="space-y-4">
                    {(['FINAL', '3RD'] as const).map((code) => {
                      const match = knockout.matches[code];
                      return (
                        <div
                          key={code}
                          className={`rounded-xl border p-5 space-y-2.5 ${
                            code === 'FINAL'
                              ? 'border-[#D7A642]/45 bg-[#13233A]'
                              : 'border-white/10 bg-[#0D1829]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="font-bold text-[#D7A642]">
                              {code === 'FINAL' ? 'CHAMPIONSHIP FINAL' : 'THIRD-PLACE MATCH'}
                            </span>
                            <span className="text-slate-400">
                              {match.resultDisplay || match.status}
                            </span>
                          </div>
                          <div className="space-y-1.5 text-base font-semibold">
                            <p
                              className={
                                match.winner?.playerId &&
                                match.winner.playerId === match.whitePlayer?.playerId
                                  ? 'text-[#E8BD61]'
                                  : 'text-white'
                              }
                            >
                              {match.whitePlayer?.displayName ?? match.whitePlaceholder}
                            </p>
                            <p
                              className={
                                match.winner?.playerId &&
                                match.winner.playerId === match.blackPlayer?.playerId
                                  ? 'text-[#E8BD61]'
                                  : 'text-slate-300'
                              }
                            >
                              {match.blackPlayer?.displayName ?? match.blackPlaceholder}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
