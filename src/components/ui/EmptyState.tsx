import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 py-2">
      <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-surface-muted text-navy dark:text-gold border border-border-hairline">
        {icon}
      </div>
      <div className="space-y-1.5">
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        <p className="text-sm leading-relaxed text-ink-muted max-w-md">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
