import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Crown,
  GitMerge,
  Scale,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { KnockoutMatch, KnockoutParticipant } from '../../types/knockout';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../ui';
import { PlayerAvatar } from '../players';
import { KnockoutStatusBadge } from './KnockoutStatusBadge';

export interface KnockoutMatchInspectorProps {
  match: KnockoutMatch;
  isQualificationReady: boolean;
}

function PlayerDetailSlot({
  pieceSide,
  participant,
  placeholder,
  isWinner,
}: {
  pieceSide: 'White' | 'Black';
  participant: KnockoutParticipant | null;
  placeholder: string;
  isWinner: boolean;
}) {
  return (
    <div
      className={[
        'rounded-xl border p-4 space-y-3',
        isWinner
          ? 'border-[#D7A642]/60 bg-gold-soft/45'
          : 'border-border-hairline bg-surface-muted/50',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-ink-subtle font-semibold">
          {pieceSide} Pieces
        </span>
        {isWinner && (
          <Badge variant="gold" icon={<Crown className="h-3 w-3" />}>
            Advances
          </Badge>
        )}
      </div>

      {participant ? (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <PlayerAvatar
              name={participant.displayName}
              photoUrl={participant.photoUrl}
              isRegistered={participant.isRegistered}
              size="sm"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">
                {participant.displayName}
              </p>
              <p className="text-xs font-mono text-ink-muted">
                Seed {participant.seedLabel} · Group {participant.groupCode} #{participant.groupRank}
                {participant.studentId ? ` · ${participant.studentId}` : ''}
              </p>
            </div>
          </div>

          {participant.playerId && (
            <Link to={`/players/${participant.playerId}`} className="shrink-0">
              <Button variant="ghost" size="sm">
                Profile
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 text-ink-subtle">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface shrink-0">
            <User className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">{placeholder}</p>
            <p className="text-xs text-ink-muted">
              Awaiting verified prerequisite outcome
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function formatProgressionTarget(
  target: KnockoutMatch['feedsWinnerTo'] | KnockoutMatch['feedsLoserTo'],
): string {
  if (!target) return 'Eliminated';
  if (target === 'CHAMPION') return 'Championship Title / Podium';
  if (target === 'THIRD_PLACE') return 'Third-Place Podium';
  if (target === '3RD') return 'Third-Place Match (3RD)';
  if (target === 'FINAL') return 'Championship Final (FINAL)';
  return `Match ${target}`;
}

export function KnockoutMatchInspector({
  match,
  isQualificationReady,
}: KnockoutMatchInspectorProps) {
  const whiteWon =
    Boolean(match.winner) &&
    Boolean(match.whitePlayer) &&
    match.winner?.slotNumber === match.whitePlayer?.slotNumber;
  const blackWon =
    Boolean(match.winner) &&
    Boolean(match.blackPlayer) &&
    match.winner?.slotNumber === match.blackPlayer?.slotNumber;

  return (
    <Card padding="lg" elevation="elevated">
      <CardHeader className="border-b border-border-hairline pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center rounded-md bg-[#14243A] px-2.5 py-1 font-mono text-xs font-bold text-[#D7A642]">
              {match.id}
            </span>
            <CardTitle>{match.title}</CardTitle>
          </div>
          <KnockoutStatusBadge status={match.status} />
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PlayerDetailSlot
            pieceSide="White"
            participant={match.whitePlayer}
            placeholder={match.whitePlaceholder}
            isWinner={whiteWon}
          />
          <PlayerDetailSlot
            pieceSide="Black"
            participant={match.blackPlayer}
            placeholder={match.blackPlaceholder}
            isWinner={blackWon}
          />
        </div>

        {match.requiresPlayoff && (
          <div className="rounded-xl bg-[#14243A] p-4 text-white flex items-start gap-3">
            <AlertTriangle
              className="h-5 w-5 text-[#D7A642] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                Playoff Configuration Required Before Advancement
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                This knockout pairing finished drawn (<span className="font-mono">1/2-1/2</span>).
                Tournament rules strictly forbid random advancement; an arbiter must record a
                configured tiebreak playoff format and decisive outcome (<span className="font-mono">1-0</span> or{' '}
                <span className="font-mono">0-1</span>) before the winner progresses to{' '}
                {formatProgressionTarget(match.feedsWinnerTo)}.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-border-hairline bg-surface-muted/40 p-4 text-xs">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-ink-subtle">
              <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              Official Result
            </span>
            <p className="font-mono text-sm font-bold text-ink tabular-nums">
              {match.resultDisplay ?? (isQualificationReady ? 'Pending Result' : 'Locked')}
            </p>
          </div>

          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-ink-subtle">
              <GitMerge className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              Winner Path
            </span>
            <p className="font-semibold text-ink inline-flex items-center gap-1">
              <ArrowRight className="h-3.5 w-3.5 text-ink-subtle shrink-0" aria-hidden="true" />
              <span>
                {match.id === '3RD'
                  ? '3rd-Place Podium'
                  : formatProgressionTarget(match.feedsWinnerTo)}
              </span>
            </p>
          </div>

          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-ink-subtle">
              <Scale className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {match.playoff ? 'Playoff Tiebreak' : 'Loser Outcome'}
            </span>
            <p className="font-semibold text-ink">
              {match.playoff
                ? `${match.playoff.format} (${match.playoff.outcome})`
                : formatProgressionTarget(match.feedsLoserTo)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
