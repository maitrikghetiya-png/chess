import { Link } from 'react-router-dom';
import type { PlayerStandingRow } from '../../types/scoring';
import { PlayerAvatar } from '../players';
import { Card } from '../ui';
import { StandingStatusBadge } from './StandingStatusBadge';

export interface LeaderboardTableProps {
  rows: PlayerStandingRow[];
  showTieBreaks?: boolean;
  groupRankBySlot?: Map<number, number>;
}

export function LeaderboardTable({
  rows,
  showTieBreaks = false,
  groupRankBySlot,
}: LeaderboardTableProps) {
  const isTopTwoInGroup = (row: PlayerStandingRow): boolean => {
    const gRank = groupRankBySlot?.get(row.slotNumber) ?? row.rank;
    return gRank <= 2;
  };

  return (
    <div className="space-y-3">
      {/* Desktop & Tablet Table View */}
      <Card padding="none" className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-muted/65 text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-3 font-semibold">Rank</th>
                <th className="px-4 py-3 font-semibold">Player</th>
                <th className="px-3 py-3 font-semibold">Group</th>
                <th className="px-3 py-3 font-semibold text-right">Played</th>
                <th className="px-3 py-3 font-semibold text-right">Wins</th>
                <th className="px-3 py-3 font-semibold text-right">Draws</th>
                <th className="px-3 py-3 font-semibold text-right">Losses</th>
                <th className="px-3 py-3 font-semibold text-right">Points</th>
                {showTieBreaks && (
                  <>
                    <th className="px-3 py-3 font-semibold text-right" title="Buchholz">
                      BH
                    </th>
                    <th
                      className="px-3 py-3 font-semibold text-right"
                      title="Sonneborn-Berger"
                    >
                      SB
                    </th>
                  </>
                )}
                <th className="px-4 py-3 font-semibold text-right">Qualification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {rows.map((row) => {
                const topTwo = isTopTwoInGroup(row);
                return (
                  <tr
                    key={`${row.groupCode}-${row.slotNumber}`}
                    className={[
                      'transition-colors',
                      topTwo
                        ? 'bg-[#D7A642]/[0.08] hover:bg-[#D7A642]/[0.13]'
                        : 'hover:bg-surface-muted/35',
                    ].join(' ')}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span
                          className={[
                            'inline-flex h-6 min-w-7 items-center justify-center rounded-md px-1.5 font-mono text-xs font-bold tabular-nums',
                            topTwo
                              ? 'bg-[#14243A] text-[#D7A642] dark:bg-[#D7A642] dark:text-[#0B1523]'
                              : 'bg-surface-muted text-ink-muted',
                          ].join(' ')}
                        >
                          {row.isTied ? `T${row.rank}` : row.rank}
                        </span>
                        {topTwo && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8A6112] dark:text-[#E8BD61]">
                            Top 2
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-[180px]">
                        <PlayerAvatar
                          name={row.displayName}
                          photoUrl={row.photoUrl}
                          isRegistered={row.isRegistered}
                          size="sm"
                        />
                        <div className="min-w-0">
                          {row.playerId ? (
                            <Link
                              to={`/players/${row.playerId}`}
                              className="font-semibold text-ink hover:text-navy dark:hover:text-gold transition-colors block truncate"
                            >
                              {row.displayName}
                            </Link>
                          ) : (
                            <span className="font-medium text-ink-muted block truncate">
                              {row.displayName}
                            </span>
                          )}
                          <span className="font-mono text-[11px] text-ink-subtle">
                            {row.studentId ??
                              `Slot #${String(row.slotNumber).padStart(2, '0')}`}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3 font-mono text-xs font-semibold text-ink whitespace-nowrap">
                      Group {row.groupCode}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums text-right text-ink-muted">
                      {row.played}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums text-right text-ink-muted">
                      {row.wins}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums text-right text-ink-muted">
                      {row.draws}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums text-right text-ink-muted">
                      {row.losses}
                    </td>
                    <td className="px-3 py-3 font-mono text-sm font-bold tabular-nums text-right text-ink">
                      {row.points.toFixed(1)}
                    </td>

                    {showTieBreaks && (
                      <>
                        <td className="px-3 py-3 font-mono text-xs tabular-nums text-right text-ink-muted">
                          {row.buchholz.toFixed(1)}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs tabular-nums text-right text-ink-muted">
                          {row.sonnebornBerger.toFixed(2)}
                        </td>
                      </>
                    )}

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <StandingStatusBadge status={row.qualificationStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobile Card View */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {rows.map((row) => {
          const topTwo = isTopTwoInGroup(row);
          return (
            <Card
              key={`${row.groupCode}-${row.slotNumber}-mobile`}
              padding="sm"
              className={
                topTwo ? 'bg-[#D7A642]/[0.08] border-[#D7A642]/40' : undefined
              }
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={[
                        'inline-flex h-6 min-w-7 items-center justify-center rounded-md px-1.5 font-mono text-xs font-bold tabular-nums',
                        topTwo
                          ? 'bg-[#14243A] text-[#D7A642] dark:bg-[#D7A642] dark:text-[#0B1523]'
                          : 'bg-surface-muted text-ink-muted',
                      ].join(' ')}
                    >
                      #{row.isTied ? `T${row.rank}` : row.rank}
                    </span>
                    <span className="font-mono text-xs font-semibold text-ink-muted">
                      Group {row.groupCode}
                    </span>
                    {topTwo && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8A6112] dark:text-[#E8BD61]">
                        Top 2
                      </span>
                    )}
                  </div>
                  <StandingStatusBadge status={row.qualificationStatus} />
                </div>

                <div className="flex items-center gap-3">
                  <PlayerAvatar
                    name={row.displayName}
                    photoUrl={row.photoUrl}
                    isRegistered={row.isRegistered}
                    size="sm"
                  />
                  <div className="min-w-0">
                    {row.playerId ? (
                      <Link
                        to={`/players/${row.playerId}`}
                        className="font-semibold text-sm text-ink hover:text-navy dark:hover:text-gold block truncate"
                      >
                        {row.displayName}
                      </Link>
                    ) : (
                      <span className="font-medium text-sm text-ink-muted block truncate">
                        {row.displayName}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-ink-subtle">
                      {row.studentId ??
                        `Slot #${String(row.slotNumber).padStart(2, '0')}`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-5 divide-x divide-border-hairline rounded-lg border border-border-hairline bg-surface/80 py-2 text-center">
                  <div>
                    <p className="text-[10px] text-ink-muted">Played</p>
                    <p className="font-mono text-xs font-semibold tabular-nums text-ink">
                      {row.played}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-ink-muted">Wins</p>
                    <p className="font-mono text-xs font-semibold tabular-nums text-ink">
                      {row.wins}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-ink-muted">Draws</p>
                    <p className="font-mono text-xs font-semibold tabular-nums text-ink">
                      {row.draws}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-ink-muted">Losses</p>
                    <p className="font-mono text-xs font-semibold tabular-nums text-ink">
                      {row.losses}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-[#8A6112] dark:text-[#E8BD61]">
                      Points
                    </p>
                    <p className="font-mono text-xs font-bold tabular-nums text-ink">
                      {row.points.toFixed(1)}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
