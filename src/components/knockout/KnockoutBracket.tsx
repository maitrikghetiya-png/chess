import type { KnockoutBracketReport, KnockoutMatch, KnockoutMatchId } from '../../types/knockout';
import { KnockoutMatchCard } from './KnockoutMatchCard';

export interface KnockoutBracketProps {
  bracket: KnockoutBracketReport;
  selectedMatchId: KnockoutMatchId;
  onSelectMatch: (match: KnockoutMatch) => void;
}

function StageHeading({
  label,
  subtitle,
}: {
  label: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-border-hairline pb-2.5">
      <h2 className="font-display text-base font-bold tracking-tight text-ink">
        {label}
      </h2>
      <span className="text-[11px] font-mono text-ink-subtle uppercase tracking-wider shrink-0">
        {subtitle}
      </span>
    </div>
  );
}

export function KnockoutBracket({
  bracket,
  selectedMatchId,
  onSelectMatch,
}: KnockoutBracketProps) {
  const { matches } = bracket;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
      {/* Column 1: Quarter-Finals */}
      <section aria-label="Quarter-Finals" className="space-y-4">
        <StageHeading label="Quarter-Finals" subtitle="8 Qualifiers · 4 Matches" />
        <div className="space-y-3.5">
          {(['QF1', 'QF2', 'QF3', 'QF4'] as const).map((id) => (
            <KnockoutMatchCard
              key={id}
              match={matches[id]}
              isSelected={selectedMatchId === id}
              onSelect={onSelectMatch}
            />
          ))}
        </div>
      </section>

      {/* Column 2: Semi-Finals */}
      <section aria-label="Semi-Finals" className="space-y-4 flex flex-col">
        <StageHeading label="Semi-Finals" subtitle="Top 4 · 2 Matches" />
        <div className="flex-1 flex flex-col justify-around gap-6 py-1">
          <div className="space-y-1.5">
            <p className="text-[11px] font-mono text-ink-subtle px-1">
              Winner QF1 vs Winner QF3
            </p>
            <KnockoutMatchCard
              match={matches.SF1}
              isSelected={selectedMatchId === 'SF1'}
              onSelect={onSelectMatch}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-mono text-ink-subtle px-1">
              Winner QF2 vs Winner QF4
            </p>
            <KnockoutMatchCard
              match={matches.SF2}
              isSelected={selectedMatchId === 'SF2'}
              onSelect={onSelectMatch}
            />
          </div>
        </div>
      </section>

      {/* Column 3: Final & Third-Place Match */}
      <section aria-label="Finals and Podium" className="space-y-4 flex flex-col">
        <StageHeading label="Finals & Podium" subtitle="Championship & 3rd" />
        <div className="flex-1 flex flex-col justify-center gap-6 py-1">
          <div className="space-y-1.5">
            <p className="text-[11px] font-mono font-semibold text-[#8A6112] dark:text-[#E8BD61] px-1">
              Championship Final · Winner SF1 vs Winner SF2
            </p>
            <KnockoutMatchCard
              match={matches.FINAL}
              isSelected={selectedMatchId === 'FINAL'}
              onSelect={onSelectMatch}
            />
          </div>

          <div className="space-y-1.5 border-t border-border-hairline pt-4">
            <p className="text-[11px] font-mono text-ink-subtle px-1">
              Third-Place Match · Loser SF1 vs Loser SF2
            </p>
            <KnockoutMatchCard
              match={matches['3RD']}
              isSelected={selectedMatchId === '3RD'}
              onSelect={onSelectMatch}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
