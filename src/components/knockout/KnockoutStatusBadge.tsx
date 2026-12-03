import { AlertTriangle, CheckCircle2, Clock, Hourglass } from 'lucide-react';
import { Badge } from '../ui';
import type { KnockoutMatchStatus } from '../../types/knockout';

export interface KnockoutStatusBadgeProps {
  status: KnockoutMatchStatus;
}

export function KnockoutStatusBadge({ status }: KnockoutStatusBadgeProps) {
  switch (status) {
    case 'completed':
      return (
        <Badge variant="gold" icon={<CheckCircle2 className="h-3 w-3" />}>
          Verified
        </Badge>
      );
    case 'playoff_required':
      return (
        <Badge variant="navy" icon={<AlertTriangle className="h-3 w-3 text-[#D7A642]" />}>
          Playoff Required
        </Badge>
      );
    case 'scheduled':
      return (
        <Badge variant="outline" icon={<Clock className="h-3 w-3" />}>
          Ready to Play
        </Badge>
      );
    case 'awaiting_participants':
    default:
      return (
        <Badge variant="neutral" icon={<Hourglass className="h-3 w-3" />}>
          Awaiting Seed
        </Badge>
      );
  }
}
