import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  Download,
  FileSpreadsheet,
  Info,
  Monitor,
  RotateCcw,
  Search,
  ShieldCheck,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import { TOURNAMENT_CONFIG } from '../config/tournamentConfig';
import {
  DEMO_SIXTEEN_SLOTS,
  EMPTY_SIXTEEN_SLOTS,
} from '../data/demoPlayers';
import {
  OFFICIAL_SUBMITTED_RESULTS,
  SIMULATION_SCORING_RESULTS,
} from '../data/tournamentResults';
import { generateGroupStageFixtures } from '../engine/fixtureGenerator';
import { calculateTournamentStandings } from '../engine/scoringEngine';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import {
  downloadGroupLeaderboardsPdf,
  downloadOverallLeaderboardPdf,
} from '../lib/pdfExports';
import { downloadResultsCsv } from '../lib/csvExports';
import type { GroupCode } from '../types/player';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Container,
  EmptyState,
  RealtimeStatusBar,
} from '../components/ui';
import {
  LeaderboardTable,
  TvLeaderboardOverlay,
} from '../components/leaderboard';

type GroupFilterValue = 'ALL' | GroupCode;
type DatasetMode = 'official' | 'simulation';

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];
const IS_PRODUCTION = import.meta.env.PROD;

function formatSnapshotTimestamp(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function LeaderboardPage() {
  const [groupFilter, setGroupFilter] = useState<GroupFilterValue>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [tvModeOpen, setTvModeOpen] = useState(false);
  const [datasetMode, setDatasetMode] = useState<DatasetMode>('official');
  const [fallbackDate] = useState<Date>(() => new Date());
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const isSimulationActive = !IS_PRODUCTION && datasetMode === 'simulation';

  const activeSlots = useMemo(
    () => (isSimulationActive ? DEMO_SIXTEEN_SLOTS : EMPTY_SIXTEEN_SLOTS),
    [isSimulationActive],
  );

  const activeFixtures = useMemo(
    () =>
      generateGroupStageFixtures({
        slots: activeSlots,
        baseStartDateIso: TOURNAMENT_CONFIG.startDateIso,
      }),
    [activeSlots],
  );

  const activeResults = isSimulationActive
    ? SIMULATION_SCORING_RESULTS
    : OFFICIAL_SUBMITTED_RESULTS;

  const computedReport = useMemo(
    () =>
      calculateTournamentStandings({
        slots: activeSlots,
        fixtures: activeFixtures,
        results: activeResults,
      }),
    [activeSlots, activeFixtures, activeResults],
  );

  const report =
    !isSimulationActive && snapshot?.tournament
      ? snapshot.standings
      : computedReport;

  // Maps each slotNumber to its within-group rank (1..4) so Top 2 in every group are highlighted accurately
  const groupRankBySlot = useMemo(() => {
    const map = new Map<number, number>();
    for (const code of GROUP_CODES) {
      for (const row of report.groupLeaderboards[code].rows) {
        map.set(row.slotNumber, row.rank);
      }
    }
    return map;
  }, [report]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleGroupCodes = useMemo(
    () => (groupFilter === 'ALL' ? GROUP_CODES : [groupFilter]),
    [groupFilter],
  );

  const filteredOverallRows = useMemo(() => {
    return report.overallLeaderboard.filter((row) => {
      if (groupFilter !== 'ALL' && row.groupCode !== groupFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        row.displayName.toLowerCase().includes(normalizedQuery) ||
        (row.studentId?.toLowerCase().includes(normalizedQuery) ?? false) ||
        `group ${row.groupCode.toLowerCase()}`.includes(normalizedQuery)
      );
    });
  }, [report.overallLeaderboard, groupFilter, normalizedQuery]);

  const filteredGroupSections = useMemo(() => {
    return visibleGroupCodes
      .map((code) => {
        const group = report.groupLeaderboards[code];
        const rows = group.rows.filter((row) => {
          if (!normalizedQuery) return true;
          return (
            row.displayName.toLowerCase().includes(normalizedQuery) ||
            (row.studentId?.toLowerCase().includes(normalizedQuery) ?? false)
          );
        });
        return { group, rows };
      })
      .filter((section) => section.rows.length > 0);
  }, [visibleGroupCodes, report.groupLeaderboards, normalizedQuery]);

  const lastUpdatedLabel = useMemo(() => {
    const sourceDate = lastSyncedAt ? new Date(lastSyncedAt) : fallbackDate;
    return formatSnapshotTimestamp(
      Number.isNaN(sourceDate.getTime()) ? fallbackDate : sourceDate,
    );
  }, [lastSyncedAt, fallbackDate]);

  const resetFilters = () => {
    setGroupFilter('ALL');
    setSearchQuery('');
  };

  return (
    <>
      <Container size="wide" className="py-10 sm:py-14 space-y-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-8">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="gold" icon={<Trophy className="h-3.5 w-3.5" />}>
                Official Leaderboard
              </Badge>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-ink-muted">
                <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                <span>Updated: {lastUpdatedLabel}</span>
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Championship Leaderboard
            </h1>
            <p className="text-base text-ink-muted leading-relaxed">
              Verified standings across Groups A through D. The top two competitors in
              each group advance to the eight-player knockout bracket.
            </p>
            {isConfigured && (
              <div className="pt-1">
                <RealtimeStatusBar
                  connectionStatus={connectionStatus}
                  lastSyncedAt={lastSyncedAt}
                  lastEventNotice={lastEventNotice}
                  isRefreshing={isRefreshing}
                  onRefresh={refreshNow}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            {!IS_PRODUCTION && (
              <div
                role="group"
                aria-label="Development leaderboard dataset mode"
                className="inline-flex items-center gap-1 rounded-xl border border-border-hairline bg-surface p-1 shadow-card"
              >
                <button
                  type="button"
                  onClick={() => setDatasetMode('official')}
                  className={[
                    'rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                    datasetMode === 'official'
                      ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                      : 'text-ink-muted hover:text-ink',
                  ].join(' ')}
                >
                  Live Official State
                </button>
                <button
                  type="button"
                  onClick={() => setDatasetMode('simulation')}
                  className={[
                    'rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                    datasetMode === 'simulation'
                      ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                      : 'text-ink-muted hover:text-ink',
                  ].join(' ')}
                >
                  Dev Test Simulation
                </button>
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={() => downloadGroupLeaderboardsPdf(snapshot)}
              disabled={!snapshot?.tournament}
              title={snapshot?.tournament ? 'Download Group Leaderboards PDF' : 'Connect database to export live standings'}
            >
              Groups PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={() => downloadOverallLeaderboardPdf(snapshot)}
              disabled={!snapshot?.tournament}
              title={snapshot?.tournament ? 'Download Overall Leaderboard PDF' : 'Connect database to export live standings'}
            >
              Overall PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
              onClick={() => downloadResultsCsv(snapshot)}
              disabled={!snapshot?.tournament}
              title={snapshot?.tournament ? 'Export Verified Results CSV' : 'Connect database to export live results'}
            >
              Results CSV
            </Button>

            <Link to="/spectator">
              <Button variant="outline" size="md" leftIcon={<Monitor className="h-4 w-4" />}>
                Spectator Display
              </Button>
            </Link>

            <Button
              variant="primary"
              size="md"
              leftIcon={<Tv className="h-4 w-4" />}
              onClick={() => setTvModeOpen(true)}
            >
              TV Leaderboard Mode
            </Button>
          </div>
        </div>

        <Card surface="muted" elevation="flat" padding="sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-muted">
              <Info
                className="h-4 w-4 text-navy dark:text-gold shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                {isSimulationActive ? (
                  <>
                    <strong className="font-semibold text-ink">
                      Development Engine Simulation:
                    </strong>{' '}
                    Showing sample verified results and tie-breaks in dev mode only.
                  </>
                ) : (
                  <>
                    <strong className="font-semibold text-ink">
                      Official Standings Ready:
                    </strong>{' '}
                    {report.verifiedResultsCount === 0
                      ? 'No verified match results have been recorded yet. Top-two qualification slots are highlighted in gold.'
                      : `Showing ${report.verifiedResultsCount} arbiter-verified match results.`}
                  </>
                )}
              </span>
            </div>

            <div className="inline-flex items-center gap-3 text-xs font-mono tabular-nums text-ink-muted whitespace-nowrap shrink-0">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                <span>{report.verifiedResultsCount} Verified</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{report.unverifiedResultsCount} Unverified Excluded</span>
            </div>
          </div>
        </Card>

        {report.playoffAlerts.length > 0 && (
          <Card surface="navy" elevation="elevated" padding="sm">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="h-5 w-5 text-[#D7A642] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">
                  Qualification Playoff Required
                </p>
                {report.playoffAlerts.map((alert) => (
                  <p key={alert.groupCode} className="text-xs text-slate-300 leading-relaxed">
                    {alert.reason}
                  </p>
                ))}
              </div>
            </div>
          </Card>
        )}

        <div className="rounded-xl border border-border-hairline bg-surface p-4 sm:p-5 shadow-card flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search player or Student ID..."
              aria-label="Search player on leaderboard"
              className="h-10 w-full rounded-lg border border-border-hairline bg-canvas pl-10 pr-9 text-sm text-ink placeholder:text-ink-subtle focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear leaderboard search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter leaderboard by group"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1 border border-border-hairline"
          >
            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((option) => {
              const active = groupFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setGroupFilter(option)}
                  className={[
                    'rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                    active
                      ? 'bg-navy text-white dark:bg-gold dark:text-navy-950 shadow-xs'
                      : 'text-ink-muted hover:text-ink',
                  ].join(' ')}
                >
                  {option === 'ALL' ? 'All Groups' : `Group ${option}`}
                </button>
              );
            })}
          </div>
        </div>

        {filteredOverallRows.length === 0 ? (
          <Card padding="lg">
            <CardContent>
              <EmptyState
                icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
                title="No leaderboard entries match your search"
                description="Clear the search field or switch back to All Groups to view the complete 16-player standings."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={resetFilters}
                  >
                    Reset Filters
                  </Button>
                }
              />
            </CardContent>
          </Card>
        ) : groupFilter === 'ALL' ? (
          <div className="space-y-10">
            <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
              {filteredGroupSections.map(({ group, rows }) => (
                <section key={group.groupCode} className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-navy text-white font-mono text-xs font-bold dark:bg-gold dark:text-navy-950">
                        {group.groupCode}
                      </span>
                      <h2 className="font-display text-xl font-bold text-ink">
                        {group.groupName}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-ink-muted">
                      <span>
                        {group.matchesPlayed}/{group.totalGroupMatches} Verified
                      </span>
                      {group.playoffRequired && (
                        <Badge variant="navy">Playoff Needed</Badge>
                      )}
                    </div>
                  </div>

                  <LeaderboardTable rows={rows} groupRankBySlot={groupRankBySlot} />
                </section>
              ))}
            </div>

            <section className="space-y-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-border-hairline pb-3">
                <h2 className="font-display text-xl font-bold text-ink">
                  Overall 16-Player Championship Standings
                </h2>
                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  Top 2 in each group highlighted
                </span>
              </div>
              <LeaderboardTable
                rows={filteredOverallRows}
                showTieBreaks
                groupRankBySlot={groupRankBySlot}
              />
            </section>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredGroupSections.map(({ group, rows }) => (
              <section key={group.groupCode} className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-navy text-white font-mono text-xs font-bold dark:bg-gold dark:text-navy-950">
                      {group.groupCode}
                    </span>
                    <h2 className="font-display text-xl font-bold text-ink">
                      {group.groupName} Standings
                    </h2>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-ink-muted">
                    {group.matchesPlayed}/{group.totalGroupMatches} Verified · Top 2 Qualify
                  </span>
                </div>

                <LeaderboardTable
                  rows={rows}
                  showTieBreaks
                  groupRankBySlot={groupRankBySlot}
                />
              </section>
            ))}
          </div>
        )}
      </Container>

      {tvModeOpen && (
        <TvLeaderboardOverlay
          report={report}
          lastUpdatedLabel={lastUpdatedLabel}
          connectionStatus={connectionStatus}
          lastSyncedAt={lastSyncedAt}
          isRefreshing={isRefreshing}
          onRefresh={refreshNow}
          onClose={() => setTvModeOpen(false)}
        />
      )}
    </>
  );
}
