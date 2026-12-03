import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'navy' | 'gold' | 'outline';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-muted text-ink border border-border-hairline',
  navy: 'bg-[#14243A] text-white border border-[#253D5E] dark:bg-[#1E3554] dark:border-[#34517A]',
  gold: 'bg-gold-soft text-[#8A6112] border border-[#D7A642]/35 dark:text-[#E8BD61] dark:border-[#D7A642]/40',
  outline: 'bg-transparent text-ink-muted border border-border-strong',
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: 'px-2.5 py-0.5 text-xs',
  md: 'px-3 py-1 text-xs',
};

export function Badge({
  children,
  variant = 'neutral',
  size = 'sm',
  icon,
  className = '',
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-md font-semibold whitespace-nowrap shrink-0',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {icon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}
