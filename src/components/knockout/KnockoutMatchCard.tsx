import { Crown, Scale, User } from 'lucide-react';
import type { KnockoutMatch, KnockoutParticipant } from '../../types/knockout';
import { PlayerAvatar } from '../players';
import { KnockoutStatusBadge } from './KnockoutStatusBadge';

export interface KnockoutMatchCardProps {
  match: KnockoutMatch;
  isSelected: boolean;
  onSelect: (match: KnockoutMatch) => void;
}

interface ParticipantRowProps {
  pieceLabel: 'W' | 'B';
  participant: KnockoutParticipant | null;
  placeholder: string;
  isWinner: boolean;
  scoreLabel: string;
}

function ParticipantRow({
  pieceLabel,
  participant,
  placeholder,
  isWinner,
  scoreLabel,
}: ParticipantRowProps) {
  return (
    <div
      className={[
        'flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 transition-colors',
        isWinner
          ? 'bg-gold-soft/75 border border-[#D7A642]/45'
          : 'bg-surface-muted/70 border border-transparent',
      ].join(' ')}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          aria-label={pieceLabel === 'W' ? 'White pieces' : 'Black pieces'}
          className={[
            'inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-mono font-bold shrink-0 border',
            pieceLabel === 'W'
              ? 'bg-white text-[#14243A] border-slate-300'
              : 'bg-[#14243A] text-white border-[#2A4263]',
          ].join(' ')}
        >
          {pieceLabel}
        </span>

        {participant ? (
          <PlayerAvatar
            name={participant.displayName}
            photoUrl={participant.photoUrl}
            isRegistered={participant.isRegistered}
            size="sm"
            className="!h-7 !w-7 !rounded-md !text-[10px]"
          />
        ) : (
          <div className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-dashed border-border-strong bg-surface text-ink-subtle shrink-0">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0">
          {participant ? (
            <>
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={[
                    'truncate text-xs sm:text-sm',
                    isWinner ? 'font-bold text-ink' : 'font-medium text-ink',
                  ].join(' ')}
                >
                  {participant.displayName}
                </span>
                {isWinner && (
                  <Crown
                    className="h-3.5 w-3.5 text-[#D7A642] shrink-0"
                    aria-label="Match winner"
                  />
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-ink-subtle">
                <span>{participant.seedLabel}</span>
                {participant.studentId && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{participant.studentId}</span>
                  </>
                )}
              </div>
            </>
          ) : (
            <span className="block truncate text-xs text-ink-subtle font-medium">
              {placeholder}
            </span>
          )}
        </div>
      </div>

      <span
        className={[
          'font-mono text-xs tabular-nums shrink-0 pl-1',
          isWinner ? 'font-bold text-[#8A6112] dark:text-[#E8BD61]' : 'font-semibold text-ink-muted',
        ].join(' ')}
      >
        {scoreLabel}
      </span>
    </div>
  );
}

function getParticipantScoreLabel(
  match: KnockoutMatch,
  side: 'white' | 'black',
): string {
  if (match.status === 'playoff_required') {
    return '½';
  }
  if (match.status !== 'completed' || !match.outcome) {
    return '—';
  }
  if (match.outcome === '1-0') {
    return side === 'white' ? '1' : '0';
  }
  if (match.outcome === '0-1') {
    return side === 'white' ? '0' : '1';
  }
  if (match.playoff) {
    const wonPlayoff =
      (side === 'white' && match.playoff.outcome === '1-0') ||
      (side === 'black' && match.playoff.outcome === '0-1');
    return wonPlayoff ? '½ + P' : '½';
  }
  return '½';
}

export function KnockoutMatchCard({
  match,
  isSelected,
  onSelect,
}: KnockoutMatchCardProps) {
  const isFinal = match.id === 'FINAL';
  const whiteWon =
    Boolean(match.winner) &&
    Boolean(match.whitePlayer) &&
    match.winner?.slotNumber === match.whitePlayer?.slotNumber;
  const blackWon =
    Boolean(match.winner) &&
    Boolean(match.blackPlayer) &&
    match.winner?.slotNumber === match.blackPlayer?.slotNumber;

  return (
    <button
      type="button"
      onClick={() => onSelect(match)}
      aria-pressed={isSelected}
      aria-label={`${match.title} (${match.id})`}
      className={[
        'w-full text-left rounded-xl border transition-all duration-150 p-3.5 space-y-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
        isSelected
          ? 'bg-surface border-[#D7A642] ring-2 ring-[#D7A642]/30 shadow-elevated'
          : isFinal
            ? 'bg-surface border-[#D7A642]/45 shadow-card hover:border-[#D7A642]'
            : 'bg-surface border-border-hairline shadow-card hover:border-border-strong',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={[
              'inline-flex items-center justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold shrink-0',
              isFinal
                ? 'bg-[#D7A642] text-[#14243A]'
                : 'bg-[#14243A] text-white dark:bg-[#1E3554]',
            ].join(' ')}
          >
            {match.id}
          </span>
          <span className="truncate text-xs font-semibold text-ink">
            {match.title}
          </span>
        </div>

        <KnockoutStatusBadge status={match.status} />
      </div>

      <div className="space-y-1.5">
        <ParticipantRow
          pieceLabel="W"
          participant={match.whitePlayer}
          placeholder={match.whitePlaceholder}
          isWinner={whiteWon}
          scoreLabel={getParticipantScoreLabel(match, 'white')}
        />
        <ParticipantRow
          pieceLabel="B"
          participant={match.blackPlayer}
          placeholder={match.blackPlaceholder}
          isWinner={blackWon}
          scoreLabel={getParticipantScoreLabel(match, 'black')}
        />
      </div>

      {match.requiresPlayoff && (
        <div className="flex items-center gap-1.5 rounded-lg bg-[#14243A] px-2.5 py-1.5 text-[11px] font-medium text-white">
          <Scale className="h-3.5 w-3.5 text-[#D7A642] shrink-0" aria-hidden="true" />
          <span>Draw recorded — configured playoff required to advance</span>
        </div>
      )}

      {!match.requiresPlayoff && match.playoff && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-gold-soft/50 px-2.5 py-1 text-[11px] font-mono text-[#8A6112] dark:text-[#E8BD61]">
          <span className="truncate">{match.playoff.format}</span>
          <span className="font-bold shrink-0">{match.playoff.outcome}</span>
        </div>
      )}
    </button>
  );
}
