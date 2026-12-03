import type { PlayerMatchStats } from '../../types/player';

export interface PlayerStatsGridProps {
  stats: PlayerMatchStats;
  points: number;
  variant?: 'compact' | 'detailed';
}

export function PlayerStatsGrid({
  stats,
  points,
  variant = 'compact',
}: PlayerStatsGridProps) {
  if (variant === 'detailed') {
    const items = [
      { label: 'Matches Played', value: String(stats.played), highlight: false },
      { label: 'Wins', value: String(stats.wins), highlight: false },
      { label: 'Draws', value: String(stats.draws), highlight: false },
      { label: 'Losses', value: String(stats.losses), highlight: false },
      { label: 'Tournament Points', value: points.toFixed(1), highlight: true },
    ];

    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {items.map((item) => (
          <div
            key={item.label}
            className={[
              'rounded-xl border p-4',
              item.highlight
                ? 'border-[#D7A642]/45 bg-[#14243A] text-white'
                : 'border-border-hairline bg-surface-muted/60 text-ink',
            ].join(' ')}
          >
            <p
              className={`text-xs font-medium ${
                item.highlight ? 'text-slate-300' : 'text-ink-muted'
              }`}
            >
              {item.label}
            </p>
            <p
              className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                item.highlight ? 'text-[#D7A642]' : 'text-ink'
              }`}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-5 divide-x divide-border-hairline rounded-lg border border-border-hairline bg-surface-muted/50 py-2.5 text-center">
      <div>
        <p className="text-[11px] font-medium text-ink-muted">P</p>
        <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-ink">
          {stats.played}
        </p>
      </div>
      <div>
        <p className="text-[11px] font-medium text-ink-muted">W</p>
        <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-ink">
          {stats.wins}
        </p>
      </div>
      <div>
        <p className="text-[11px] font-medium text-ink-muted">D</p>
        <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-ink">
          {stats.draws}
        </p>
      </div>
      <div>
        <p className="text-[11px] font-medium text-ink-muted">L</p>
        <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-ink">
          {stats.losses}
        </p>
      </div>
      <div>
        <p className="text-[11px] font-semibold text-[#8A6112] dark:text-[#E8BD61]">Pts</p>
        <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-ink">
          {points.toFixed(1)}
        </p>
      </div>
    </div>
  );
}
