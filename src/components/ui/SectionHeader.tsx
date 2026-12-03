import type { ReactNode } from 'react';

export interface SectionHeaderProps {
  indexLabel?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  headingId?: string;
}

export function SectionHeader({
  indexLabel,
  title,
  description,
  action,
  headingId,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border-hairline pb-5">
      <div className="space-y-1.5 max-w-2xl">
        {indexLabel && (
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-gold">
            {indexLabel}
          </p>
        )}
        <h2
          id={headingId}
          className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink text-balance"
        >
          {title}
        </h2>
        {description && (
          <p className="text-sm sm:text-[15px] leading-relaxed text-ink-muted">
            {description}
          </p>
        )}
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
