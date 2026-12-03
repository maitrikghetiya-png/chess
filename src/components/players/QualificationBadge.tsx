import { CheckCircle2, Clock, MinusCircle, TrendingUp } from 'lucide-react';
import type { QualificationStatus } from '../../types/player';
import { Badge, type BadgeVariant } from '../ui';

export interface QualificationBadgeProps {
  status: QualificationStatus;
  size?: 'sm' | 'md';
}

const STATUS_CONFIG: Record<
  QualificationStatus,
  { label: string; variant: BadgeVariant; icon: typeof CheckCircle2 }
> = {
  qualified: {
    label: 'Qualified',
    variant: 'gold',
    icon: CheckCircle2,
  },
  in_contention: {
    label: 'In Contention',
    variant: 'navy',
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

export function QualificationBadge({ status, size = 'sm' }: QualificationBadgeProps) {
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
