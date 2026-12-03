import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Info, RotateCcw, ShieldCheck, Users } from 'lucide-react';
import { downloadPlayerRegistrationPdf } from '../lib/pdfExports';
import { downloadPlayersCsv } from '../lib/csvExports';
import {
  DEMO_SIXTEEN_SLOTS,
  EMPTY_SIXTEEN_SLOTS,
  TOTAL_TOURNAMENT_SLOTS,
} from '../data/demoPlayers';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import type { SlotFilterStatus } from '../types/player';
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
  PlayerCard,
  PlayerFilters,
  type GroupFilterValue,
} from '../components/players';

type RosterPreviewMode = 'demo' | 'empty';

export function PlayersPage() {
  const [previewMode, setPreviewMode] = useState<RosterPreviewMode>('demo');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<GroupFilterValue>('ALL');
  const [slotStatus, setSlotStatus] = useState<SlotFilterStatus>('all');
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

  const activeSlots = hasLiveTournament && snapshot
    ? snapshot.slots
    : previewMode === 'demo'
      ? DEMO_SIXTEEN_SLOTS
      : EMPTY_SIXTEEN_SLOTS;

  const registeredCount = useMemo(
    () => activeSlots.filter((slot) => slot.isRegistered).length,
    [activeSlots],
  );
  const unregisteredCount = TOTAL_TOURNAMENT_SLOTS - registeredCount;
  const qualifiedCount = useMemo(
    () =>
      activeSlots.filter(
        (slot) => slot.isRegistered && slot.qualificationStatus === 'qualified',
      ).length,
    [activeSlots],
  );

  const filteredSlots = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return activeSlots.filter((slot) => {
      if (selectedGroup !== 'ALL' && slot.groupCode !== selectedGroup) {
        return false;
      }

      if (slotStatus === 'registered' && !slot.isRegistered) {
        return false;
      }
      if (slotStatus === 'unregistered' && slot.isRegistered) {
        return false;
      }

      if (!query) return true;

      if (slot.isRegistered) {
        return (
          slot.name.toLowerCase().includes(query) ||
          slot.studentId.toLowerCase().includes(query) ||
          `group ${slot.groupCode.toLowerCase()}`.includes(query)
        );
      }

      const slotLabel = `slot #${String(slot.slotNumber).padStart(2, '0')} open unregistered group ${slot.groupCode.toLowerCase()}`;
      return slotLabel.includes(query);
    });
  }, [activeSlots, searchQuery, selectedGroup, slotStatus]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedGroup('ALL');
    setSlotStatus('all');
  };

  return (
    <Container size="wide" className="py-10 sm:py-14 space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-8">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="navy" icon={<Users className="h-3.5 w-3.5" />}>
              16 Tournament Slots
            </Badge>
            <span className="text-xs font-mono tabular-nums text-ink-muted">
              4 Groups · 4 Players per Group
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Player Directory
          </h1>
          <p className="text-base text-ink-muted leading-relaxed">
            Official 16-slot competitor roster across Groups A through D, featuring public
            student IDs, group assignments, match statistics, and live qualification status.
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
            onClick={() => downloadPlayerRegistrationPdf(snapshot)}
            disabled={!hasLiveTournament}
            title={hasLiveTournament ? 'Download official Player Registration PDF' : 'Connect database to export live registration'}
          >
            Registration PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
            onClick={() => downloadPlayersCsv(snapshot)}
            disabled={!hasLiveTournament}
            title={hasLiveTournament ? 'Export player roster CSV' : 'Connect database to export live roster'}
          >
            Players CSV
          </Button>

          {!hasLiveTournament && (
            <div
              role="group"
              aria-label="Roster dataset preview mode"
              className="inline-flex items-center gap-1 rounded-xl border border-border-hairline bg-surface p-1 shadow-card"
            >
              <button
                type="button"
                onClick={() => setPreviewMode('demo')}
                className={[
                  'rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  previewMode === 'demo'
                    ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                    : 'text-ink-muted hover:text-ink',
                ].join(' ')}
              >
                Demo Data (10/16)
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('empty')}
                className={[
                  'rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  previewMode === 'empty'
                    ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                    : 'text-ink-muted hover:text-ink',
                ].join(' ')}
              >
                Empty State (0/16)
              </button>
            </div>
          )}
        </div>
      </div>

      <Card surface="muted" elevation="flat" padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info
              className="h-4 w-4 text-navy dark:text-gold shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              {hasLiveTournament ? (
                <>
                  <strong className="font-semibold text-ink">
                    Live Official Roster Active:
                  </strong>{' '}
                  Showing verified match statistics, points, and qualification updates from
                  Supabase.
                </>
              ) : previewMode === 'demo' ? (
                <>
                  <strong className="font-semibold text-ink">
                    UI Testing Demo Data Active:
                  </strong>{' '}
                  Profiles marked <span className="font-semibold text-ink">Demo</span>{' '}
                  and slots 11–16 (unregistered) are sample records for interface testing
                  only.
                </>
              ) : (
                <>
                  <strong className="font-semibold text-ink">
                    Unregistered Empty Roster Preview:
                  </strong>{' '}
                  All 16 championship slots are shown awaiting participant registration.
                </>
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted whitespace-nowrap shrink-0">
            <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>Private contact details hidden</span>
          </span>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card padding="sm" elevation="resting">
          <p className="text-xs font-medium text-ink-muted">Total Slots</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">
            {TOTAL_TOURNAMENT_SLOTS}
          </p>
        </Card>
        <Card padding="sm" elevation="resting">
          <p className="text-xs font-medium text-ink-muted">Registered</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">
            {registeredCount}
          </p>
        </Card>
        <Card padding="sm" elevation="resting">
          <p className="text-xs font-medium text-ink-muted">Open / Unregistered</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">
            {unregisteredCount}
          </p>
        </Card>
        <Card padding="sm" elevation="resting">
          <p className="text-xs font-medium text-ink-muted">Qualified</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-gold">
            {qualifiedCount}
          </p>
        </Card>
      </div>

      <PlayerFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedGroup={selectedGroup}
        onGroupChange={setSelectedGroup}
        slotStatus={slotStatus}
        onSlotStatusChange={setSlotStatus}
      />

      {filteredSlots.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>
              Showing <strong className="font-mono tabular-nums text-ink">{filteredSlots.length}</strong> of{' '}
              <span className="font-mono tabular-nums">{TOTAL_TOURNAMENT_SLOTS}</span> tournament slots
            </span>
            {(searchQuery || selectedGroup !== 'ALL' || slotStatus !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 font-semibold text-navy hover:text-navy-hover dark:text-gold cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredSlots.map((slot) => (
              <PlayerCard key={slot.id} slot={slot} />
            ))}
          </div>
        </div>
      ) : (
        <Card padding="lg">
          <CardContent>
            <EmptyState
              icon={<Users className="h-5 w-5" aria-hidden="true" />}
              title="No players or slots match your filters"
              description="Try clearing your search query, switching groups, or showing all 16 tournament slots."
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
      )}
    </Container>
  );
}
