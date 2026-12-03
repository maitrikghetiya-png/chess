import { CalendarClock, CheckCircle2, PauseCircle, Radio } from 'lucide-react';
import type { MatchStatus } from '../../types/fixture';
import { Badge, type BadgeVariant } from '../ui';

export interface MatchStatusBadgeProps {
  status: MatchStatus;
  size?: 'sm' | 'md';
}

const STATUS_META: Record<
  MatchStatus,
  { label: string; variant: BadgeVariant; icon: typeof CalendarClock }
> = {
  scheduled: {
    label: 'Scheduled',
    variant: 'neutral',
    icon: CalendarClock,
  },
  in_progress: {
    label: 'In Progress',
    variant: 'gold',
    icon: Radio,
  },
  completed: {
    label: 'Completed',
    variant: 'navy',
    icon: CheckCircle2,
  },
  postponed: {
    label: 'Postponed',
    variant: 'outline',
    icon: PauseCircle,
  },
};

export function MatchStatusBadge({ status, size = 'sm' }: MatchStatusBadgeProps) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <Badge
      variant={meta.variant}
      size={size}
      icon={<Icon className="h-3.5 w-3.5" />}
    >
      {meta.label}
    </Badge>
  );
}
