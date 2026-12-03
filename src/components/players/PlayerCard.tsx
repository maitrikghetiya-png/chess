import { Link } from 'react-router-dom';
import { ArrowRight, UserPlus } from 'lucide-react';
import type { PlayerDirectorySlot } from '../../types/player';
import { Badge, Card } from '../ui';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerStatsGrid } from './PlayerStatsGrid';
import { QualificationBadge } from './QualificationBadge';

export interface PlayerCardProps {
  slot: PlayerDirectorySlot;
}

export function PlayerCard({ slot }: PlayerCardProps) {
  const paddedSlot = String(slot.slotNumber).padStart(2, '0');

  if (!slot.isRegistered) {
    return (
      <Card
        surface="muted"
        elevation="flat"
        className="flex flex-col justify-between border-dashed border-border-strong"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <span className="font-mono tabular-nums font-semibold">
              Slot #{paddedSlot}
            </span>
            <span>Group {slot.groupCode} · Seed {slot.seedNumber}</span>
          </div>

          <div className="flex items-center gap-3.5">
            <PlayerAvatar isRegistered={false} size="md" />
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-ink">Open Player Slot</p>
              <p className="font-mono text-xs text-ink-subtle">Unregistered</p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-ink-muted">
            Reserved tournament seat in Group {slot.groupCode}. Awaiting official
            participant assignment.
          </p>
        </div>

        <div className="mt-5 border-t border-border-hairline pt-3.5 flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <UserPlus className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
            <span>Registration Pending</span>
          </span>
          <span className="font-mono tabular-nums text-ink-subtle">-- pts</span>
        </div>
      </Card>
    );
  }

  return (
    <Card elevation="interactive" className="flex flex-col justify-between">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="font-mono tabular-nums font-semibold text-ink">
            Slot #{paddedSlot} · Group {slot.groupCode}
          </span>
          {slot.isDemo && <Badge variant="outline">Demo</Badge>}
        </div>

        <div className="flex items-center gap-3.5">
          <PlayerAvatar
            name={slot.name}
            photoUrl={slot.photoUrl}
            isRegistered
            size="md"
          />
          <div className="min-w-0 space-y-1">
            <h3 className="font-display text-base font-bold tracking-tight text-ink truncate">
              {slot.name}
            </h3>
            <p className="font-mono text-xs text-ink-muted truncate">
              ID: {slot.studentId}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <QualificationBadge status={slot.qualificationStatus} />
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            Seed {slot.seedNumber}
          </span>
        </div>

        <PlayerStatsGrid stats={slot.stats} points={slot.points} variant="compact" />
      </div>

      <div className="mt-5 border-t border-border-hairline pt-3.5 flex items-center justify-between gap-2">
        <span className="text-xs text-ink-muted">Public Profile</span>
        <Link
          to={`/players/${slot.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-navy-hover dark:text-gold dark:hover:text-gold-hover transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold rounded-sm"
        >
          <span>View Profile</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
