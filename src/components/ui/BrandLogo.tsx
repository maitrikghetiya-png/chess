import { useState } from 'react';

export interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
  subtitle?: string;
  tone?: 'auto' | 'light';
}

export function BrandLogo({
  className = '',
  showWordmark = true,
  subtitle,
  tone = 'auto',
}: BrandLogoProps) {
  const [hasCustomLogo, setHasCustomLogo] = useState(false);

  const primaryTextClass = tone === 'light' ? 'text-white' : 'text-ink';
  const subtitleTextClass = tone === 'light' ? 'text-slate-300' : 'text-ink-muted';

  return (
    <span className={`inline-flex items-center gap-3 whitespace-nowrap shrink-0 ${className}`.trim()}>
      <img
        src="/brand/quad-ai-logo.svg"
        alt="QUAD AI"
        referrerPolicy="no-referrer"
        onLoad={(event) => {
          if (event.currentTarget.naturalWidth > 0) {
            setHasCustomLogo(true);
          }
        }}
        onError={() => setHasCustomLogo(false)}
        className={
          hasCustomLogo
            ? 'h-8 w-auto max-w-[148px] object-contain shrink-0'
            : 'sr-only'
        }
      />
      {(showWordmark || !hasCustomLogo) && (
        <span className="inline-flex flex-col leading-none">
          <span
            className={`font-display text-base font-bold tracking-tight whitespace-nowrap ${primaryTextClass}`}
          >
            QUAD AI Chess 2026
          </span>
          {subtitle && (
            <span
              className={`mt-1 text-[11px] font-medium whitespace-nowrap ${subtitleTextClass}`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
