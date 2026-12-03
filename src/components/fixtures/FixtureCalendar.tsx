import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { FixtureRound, GroupFixture } from '../../types/fixture';
import { Badge, Card } from '../ui';
import { FixtureCard } from './FixtureCard';
import { MatchStatusBadge } from './MatchStatusBadge';

export interface FixtureCalendarProps {
  fixtures: GroupFixture[];
  viewMode: 'calendar' | 'table';
}

const ROUNDS: FixtureRound[] = [1, 2, 3];

export function FixtureCalendar({ fixtures, viewMode }: FixtureCalendarProps) {
  if (viewMode === 'table') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-muted/60 text-xs uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-3 font-semibold">Fixture ID</th>
                <th className="px-4 py-3 font-semibold">Group</th>
                <th className="px-4 py-3 font-semibold">Round</th>
                <th className="px-4 py-3 font-semibold">Board</th>
                <th className="px-4 py-3 font-semibold">White</th>
                <th className="px-4 py-3 font-semibold">Black</th>
                <th className="px-4 py-3 font-semibold">Scheduled</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {fixtures.map((fixture) => (
                <tr
                  key={fixture.id}
                  className="hover:bg-surface-muted/40 transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-ink whitespace-nowrap">
                    {fixture.id}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-ink whitespace-nowrap">
                    Group {fixture.groupCode}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted whitespace-nowrap">
                    R{fixture.round}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink whitespace-nowrap">
                    Board {fixture.boardNumber}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-ink">
                    {fixture.whitePlayer.displayName}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-ink">
                    {fixture.blackPlayer.displayName}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                    {fixture.scheduledTimeLabel}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <MatchStatusBadge status={fixture.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link
                      to={`/fixtures/${fixture.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-navy-hover dark:text-gold"
                    >
                      <span>Details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-10">
      {ROUNDS.map((round) => {
        const roundFixtures = fixtures.filter((f) => f.round === round);
        if (roundFixtures.length === 0) return null;

        const sessionLabel = roundFixtures[0]?.scheduledTimeLabel ?? 'To be scheduled';

        return (
          <section key={round} aria-labelledby={`round-${round}-heading`} className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border-hairline pb-3">
              <div className="flex items-center gap-3">
                <Badge variant="navy">Round {round}</Badge>
                <h2
                  id={`round-${round}-heading`}
                  className="font-display text-xl font-bold text-ink"
                >
                  Group Stage · Round {round}
                </h2>
              </div>

              <div className="flex items-center gap-3 text-xs text-ink-muted font-mono tabular-nums">
                <span>{roundFixtures.length} Matches</span>
                <span aria-hidden="true">·</span>
                <span>{sessionLabel}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {roundFixtures.map((fixture) => (
                <FixtureCard key={fixture.id} fixture={fixture} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
