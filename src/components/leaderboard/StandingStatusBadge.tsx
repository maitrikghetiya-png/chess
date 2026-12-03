import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MinusCircle,
  TrendingUp,
} from 'lucide-react';
import type { StandingQualificationState } from '../../types/scoring';
import { Badge, type BadgeVariant } from '../ui';

export interface StandingStatusBadgeProps {
  status: StandingQualificationState;
  size?: 'sm' | 'md';
}

const STATUS_CONFIG: Record<
  StandingQualificationState,
  { label: string; variant: BadgeVariant; icon: typeof CheckCircle2 }
> = {
  qualified: {
    label: 'Qualified',
    variant: 'gold',
    icon: CheckCircle2,
  },
  playoff_required: {
    label: 'Playoff Required',
    variant: 'navy',
    icon: AlertTriangle,
  },
  in_contention: {
    label: 'In Contention',
    variant: 'neutral',
    icon: TrendingUp,
  },
  eliminated: {
    label: 'Eliminated',
    variant: 'outline',
    icon: MinusCircle,
  },
  pending: {
    label: 'Pending',
    variant: 'neutral',
    icon: Clock,
  },
};

export function StandingStatusBadge({
  status,
  size = 'sm',
}: StandingStatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <Badge
      variant={config.variant}
      size={size}
      icon={<Icon className="h-3.5 w-3.5" />}
    >
      {config.label}
    </Badge>
  );
}
