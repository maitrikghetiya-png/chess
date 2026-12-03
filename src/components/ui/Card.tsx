import type { HTMLAttributes, ReactNode } from 'react';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardSurface = 'default' | 'muted' | 'navy';
export type CardElevation = 'flat' | 'resting' | 'elevated' | 'interactive';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: CardPadding;
  surface?: CardSurface;
  elevation?: CardElevation;
  chessPattern?: boolean;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

const SURFACE_CLASSES: Record<CardSurface, string> = {
  default: 'bg-surface text-ink border border-border-hairline',
  muted: 'bg-surface-muted text-ink border border-border-hairline',
  navy: 'bg-[#14243A] text-white border border-[#253D5E]',
};

const ELEVATION_CLASSES: Record<CardElevation, string> = {
  flat: 'shadow-none',
  resting: 'shadow-card',
  elevated: 'shadow-card-elevated',
  interactive:
    'shadow-card transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:shadow-card-hover hover:border-gold/50',
};

export function Card({
  children,
  padding = 'md',
  surface = 'default',
  elevation = 'resting',
  chessPattern = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={[
        'rounded-xl',
        SURFACE_CLASSES[surface],
        ELEVATION_CLASSES[elevation],
        chessPattern ? 'chess-grid-subtle' : '',
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function CardHeader({ children, className = '', ...props }: CardHeaderProps) {
  return (
    <div className={`mb-4 space-y-1.5 ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  children: ReactNode;
  as?: 'h2' | 'h3' | 'h4';
}

export function CardTitle({
  children,
  as: Component = 'h3',
  className = '',
  ...props
}: CardTitleProps) {
  return (
    <Component
      className={`font-display text-lg font-semibold tracking-tight ${className}`.trim()}
      {...props}
    >
      {children}
    </Component>
  );
}

export interface CardDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

export function CardDescription({
  children,
  className = '',
  ...props
}: CardDescriptionProps) {
  return (
    <p
      className={`text-sm leading-relaxed text-ink-muted ${className}`.trim()}
      {...props}
    >
      {children}
    </p>
  );
}

export interface CardContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function CardContent({ children, className = '', ...props }: CardContentProps) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function CardFooter({ children, className = '', ...props }: CardFooterProps) {
  return (
    <div
      className={`mt-5 flex items-center justify-between gap-3 border-t border-border-hairline pt-4 ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
