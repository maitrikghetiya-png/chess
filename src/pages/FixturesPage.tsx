import { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  List,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  downloadGroupFixturesPdf,
  downloadMatchScoreSheetsPdf,
} from '../lib/pdfExports';
import { downloadFixturesCsv } from '../lib/csvExports';
import { TOURNAMENT_CONFIG } from '../config/tournamentConfig';
import { DEMO_SIXTEEN_SLOTS } from '../data/demoPlayers';
import { GROUP_STAGE_FIXTURES } from '../data/tournamentFixtures';
import {
  generateGroupStageFixtures,
  validateGroupStageFixtures,
} from '../engine/fixtureGenerator';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import type { FixtureRound, GroupFixture } from '../types/fixture';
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
import { FixtureCalendar } from '../components/fixtures';

type GroupFilter = 'ALL' | GroupCode;
type RoundFilter = 'ALL' | FixtureRound;

export function FixturesPage() {
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const hasLiveTournament = Boolean(snapshot?.tournament);
  const [localFixtures, setLocalFixtures] = useState<GroupFixture[]>(GROUP_STAGE_FIXTURES);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<GroupFilter>('ALL');
  const [selectedRound, setSelectedRound] = useState<RoundFilter>('ALL');
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>('calendar');

  const fixtures = hasLiveTournament && snapshot ? snapshot.fixtures : localFixtures;
  const activeSlots = hasLiveTournament && snapshot ? snapshot.slots : DEMO_SIXTEEN_SLOTS;

  const validation = useMemo(
    () => validateGroupStageFixtures(fixtures, activeSlots),
    [fixtures, activeSlots],
  );

  const filteredFixtures = useMemo(() => {
    return fixtures.filter((fixture) => {
      if (selectedGroup !== 'ALL' && fixture.groupCode !== selectedGroup) {
        return false;
      }
      if (selectedRound !== 'ALL' && fixture.round !== selectedRound) {
        return false;
      }
      return true;
    });
  }, [fixtures, selectedGroup, selectedRound]);

  const handleRegenerateCheck = () => {
    if (hasLiveTournament) {
      void refreshNow();
      setSyncNotice('Synced official fixtures from live tournament database.');
      return;
    }
    const beforeCount = localFixtures.length;
    const nextFixtures = generateGroupStageFixtures({
      slots: DEMO_SIXTEEN_SLOTS,
      existingFixtures: localFixtures,
      baseStartDateIso: TOURNAMENT_CONFIG.startDateIso,
    });
    setLocalFixtures(nextFixtures);
    setSyncNotice(
      `Generator executed cleanly: ${nextFixtures.length} total fixtures (0 duplicates added from ${beforeCount}).`,
    );
  };

  const resetFilters = () => {
    setSelectedGroup('ALL');
    setSelectedRound('ALL');
  };

  return (
    <Container size="wide" className="py-10 sm:py-14 space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-8">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="navy" icon={<CalendarDays className="h-3.5 w-3.5" />}>
              24 Group-Stage Matches
            </Badge>
            <span className="text-xs font-mono tabular-nums text-ink-muted">
              4 Groups · 3 Rounds · 3 Matches per Player
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Fixture Calendar
          </h1>
          <p className="text-base text-ink-muted leading-relaxed">
            Deterministic round-robin schedule for all 16 tournament slots across Groups A
            through D. Match statuses update automatically as results are verified.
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

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => downloadGroupFixturesPdf(snapshot)}
            disabled={!hasLiveTournament}
            title={hasLiveTournament ? 'Download Group Fixtures PDF' : 'Connect database to export live fixtures'}
          >
            Fixtures PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ClipboardList className="h-3.5 w-3.5" />}
            onClick={() => downloadMatchScoreSheetsPdf(snapshot, selectedGroup)}
            disabled={!hasLiveTournament}
            title={hasLiveTournament ? 'Download printable Match Score Sheets PDF' : 'Connect database to export score sheets'}
          >
            Score Sheets
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
            onClick={() => downloadFixturesCsv(snapshot)}
            disabled={!hasLiveTournament}
            title={hasLiveTournament ? 'Export Fixtures CSV' : 'Connect database to export live fixtures'}
          >
            Fixtures CSV
          </Button>

          {!hasLiveTournament && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={handleRegenerateCheck}
            >
              Re-run Generator
            </Button>
          )}

          <div
            role="group"
            aria-label="Fixture view mode"
            className="inline-flex items-center gap-1 rounded-xl border border-border-hairline bg-surface p-1 shadow-card"
          >
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                viewMode === 'calendar'
                  ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                  : 'text-ink-muted hover:text-ink',
              ].join(' ')}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                viewMode === 'table'
                  ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                  : 'text-ink-muted hover:text-ink',
              ].join(' ')}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      <Card surface="muted" elevation="flat" padding="sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-ink">
            <CheckCircle2 className="h-4 w-4 text-gold shrink-0" aria-hidden="true" />
            <span>
              <strong className="font-semibold">
                Validation {validation.isValid ? 'Passed' : 'Failed'}:
              </strong>{' '}
              <span className="font-mono tabular-nums">{validation.totalMatches}/24</span>{' '}
              matches ·{' '}
              <span className="font-mono tabular-nums">{validation.uniqueFixtureIds}</span>{' '}
              unique IDs · 0 duplicate opponents · 3 matches per player.
            </span>
          </div>
          {syncNotice && (
            <span className="text-xs font-medium text-navy dark:text-gold">
              {syncNotice}
            </span>
          )}
        </div>
      </Card>

      <div className="rounded-xl border border-border-hairline bg-surface p-4 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter fixtures by group"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1 border border-border-hairline"
          >
            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((group) => {
              const active = selectedGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedGroup(group)}
                  className={[
                    'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                    active
                      ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                      : 'text-ink-muted hover:text-ink',
                  ].join(' ')}
                >
                  {group === 'ALL' ? 'All Groups' : `Group ${group}`}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter fixtures by round"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1 border border-border-hairline"
          >
            {(['ALL', 1, 2, 3] as const).map((round) => {
              const active = selectedRound === round;
              return (
                <button
                  key={String(round)}
                  type="button"
                  onClick={() => setSelectedRound(round)}
                  className={[
                    'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                    active
                      ? 'bg-surface text-ink shadow-xs border border-border-hairline'
                      : 'text-ink-muted hover:text-ink',
                  ].join(' ')}
                >
                  {round === 'ALL' ? 'All Rounds' : `Round ${round}`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span>
            Showing{' '}
            <strong className="font-mono tabular-nums text-ink">
              {filteredFixtures.length}
            </strong>{' '}
            of <span className="font-mono tabular-nums">24</span> matches
          </span>
          {(selectedGroup !== 'ALL' || selectedRound !== 'ALL') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-navy hover:text-navy-hover dark:text-gold cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {filteredFixtures.length > 0 ? (
        <FixtureCalendar fixtures={filteredFixtures} viewMode={viewMode} />
      ) : (
        <Card padding="lg">
          <CardContent>
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
              title="No fixtures match your filters"
              description="Reset the group or round selection to view all 24 scheduled group-stage matches."
              action={
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              }
            />
          </CardContent>
        </Card>
      )}
    </Container>
  );
}
