import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Hash } from 'lucide-react';
import type { GroupFixture } from '../../types/fixture';
import { Card } from '../ui';
import { MatchStatusBadge } from './MatchStatusBadge';

export interface FixtureCardProps {
  fixture: GroupFixture;
}

export function FixtureCard({ fixture }: FixtureCardProps) {
  return (
    <Card elevation="interactive" className="flex flex-col justify-between">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-ink">
            Group {fixture.groupCode} · Round {fixture.round}
          </span>
          <MatchStatusBadge status={fixture.status} />
        </div>

        <div className="space-y-2.5 rounded-lg border border-border-hairline bg-surface-muted/45 p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                title="White pieces"
                aria-label="White pieces"
                className="h-3.5 w-3.5 rounded-xs border border-border-strong bg-white shrink-0"
              />
              <span
                className={`text-sm truncate ${
                  fixture.whitePlayer.isRegistered
                    ? 'font-semibold text-ink'
                    : 'font-medium text-ink-muted'
                }`}
              >
                {fixture.whitePlayer.displayName}
              </span>
            </div>
            <span className="font-mono text-[11px] text-ink-subtle shrink-0">
              W · S{fixture.whitePlayer.seedNumber}
            </span>
          </div>

          <div className="border-t border-border-hairline" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                title="Black pieces"
                aria-label="Black pieces"
                className="h-3.5 w-3.5 rounded-xs border border-[#2A4163] bg-[#14243A] shrink-0"
              />
              <span
                className={`text-sm truncate ${
                  fixture.blackPlayer.isRegistered
                    ? 'font-semibold text-ink'
                    : 'font-medium text-ink-muted'
                }`}
              >
                {fixture.blackPlayer.displayName}
              </span>
            </div>
            <span className="font-mono text-[11px] text-ink-subtle shrink-0">
              B · S{fixture.blackPlayer.seedNumber}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <Hash className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>Board {fixture.boardNumber}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
            <span>{fixture.scheduledTimeLabel}</span>
          </span>
        </div>
      </div>

      <div className="mt-4 border-t border-border-hairline pt-3.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-ink-subtle">{fixture.id}</span>
        <Link
          to={`/fixtures/${fixture.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-navy-hover dark:text-gold dark:hover:text-gold-hover transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold rounded-sm"
        >
          <span>Match Details</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
