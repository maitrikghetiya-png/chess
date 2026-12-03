import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, Grid2X2, Trophy } from 'lucide-react';
import {
  DEMO_SIXTEEN_SLOTS,
  EMPTY_SIXTEEN_SLOTS,
} from '../data/demoPlayers';
import { generateGroupStageFixtures } from '../engine/fixtureGenerator';
import { OFFICIAL_SUBMITTED_RESULTS } from '../data/tournamentResults';
import { calculateTournamentStandings } from '../engine/scoringEngine';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import type { GroupCode } from '../types/player';
import { Badge, Button, Container, RealtimeStatusBar } from '../components/ui';
import { LeaderboardTable } from '../components/leaderboard';

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];
const ACTIVE_SLOTS = import.meta.env.PROD
  ? EMPTY_SIXTEEN_SLOTS
  : DEMO_SIXTEEN_SLOTS;

export function GroupsPage() {
  const navigate = useNavigate();
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const fallbackReport = useMemo(() => {
    const fixtures = generateGroupStageFixtures({ slots: ACTIVE_SLOTS });
    return calculateTournamentStandings({
      slots: ACTIVE_SLOTS,
      fixtures,
      results: OFFICIAL_SUBMITTED_RESULTS,
    });
  }, []);

  const report = snapshot?.tournament ? snapshot.standings : fallbackReport;

  return (
    <Container size="wide" className="py-10 sm:py-14 space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-8">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="navy" icon={<Grid2X2 className="h-3.5 w-3.5" />}>
              4 Groups · 16 Slots
            </Badge>
            <span className="text-xs font-mono tabular-nums text-ink-muted">
              Top 2 Qualify Per Group
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Tournament Groups
          </h1>
          <p className="text-base text-ink-muted leading-relaxed">
            Group allocations and standings across Groups A, B, C, and D. Each group
            plays a 6-match single round-robin to determine the eight knockout qualifiers.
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
          <Button
            variant="outline"
            size="sm"
            leftIcon={<CalendarDays className="h-3.5 w-3.5" />}
            onClick={() => navigate('/fixtures')}
          >
            View Fixtures
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Trophy className="h-3.5 w-3.5" />}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => navigate('/leaderboard')}
          >
            Full Leaderboard
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        {GROUP_CODES.map((groupCode) => {
          const group = report.groupLeaderboards[groupCode];
          return (
            <section key={groupCode} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-navy text-white font-mono text-xs font-bold dark:bg-gold dark:text-navy-950">
                    {groupCode}
                  </span>
                  <h2 className="font-display text-xl font-bold text-ink">
                    {group.groupName}
                  </h2>
                </div>
                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  {group.matchesPlayed}/{group.totalGroupMatches} Matches Verified
                </span>
              </div>

              <LeaderboardTable
                rows={group.rows}
                showTieBreaks={false}
              />
            </section>
          );
        })}
      </div>
    </Container>
  );
}
