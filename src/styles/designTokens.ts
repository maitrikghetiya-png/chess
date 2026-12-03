export interface ColorTokenSpec {
  name: string;
  token: string;
  hex: string;
  usage: string;
  swatchClass: string;
}

export const CORE_COLOR_TOKENS: ColorTokenSpec[] = [
  {
    name: 'Championship Navy',
    token: '--brand-navy',
    hex: '#14243A',
    usage: 'Primary brand anchor, dark surfaces, high-authority CTAs',
    swatchClass: 'bg-[#14243A] text-white',
  },
  {
    name: 'Tournament Gold',
    token: '--brand-gold',
    hex: '#D7A642',
    usage: 'Championship accents, active route markers, focus highlights',
    swatchClass: 'bg-[#D7A642] text-[#14243A]',
  },
  {
    name: 'Pure White',
    token: '--surface-primary',
    hex: '#FFFFFF',
    usage: 'Light mode elevated cards, navigation bar, crisp content panels',
    swatchClass: 'bg-[#FFFFFF] text-[#202833] border border-[#DCE2EC]',
  },
  {
    name: 'Alabaster Canvas',
    token: '--surface-canvas',
    hex: '#F5F7FA',
    usage: 'Light mode dominant page background field',
    swatchClass: 'bg-[#F5F7FA] text-[#202833] border border-[#DCE2EC]',
  },
  {
    name: 'Charcoal Ink',
    token: '--text-primary',
    hex: '#202833',
    usage: 'Primary headings and high-contrast readable prose',
    swatchClass: 'bg-[#202833] text-white',
  },
];

export interface TypographyScaleSpec {
  level: string;
  className: string;
  specs: string;
  sample: string;
}

export const TYPOGRAPHY_SCALE: TypographyScaleSpec[] = [
  {
    level: 'Display Hero',
    className: 'text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]',
    specs: 'Manrope Bold · 36–48px · -0.025em tracking',
    sample: 'Precision Over Sixty-Four Squares',
  },
  {
    level: 'Section Heading',
    className: 'text-2xl sm:text-3xl font-semibold tracking-tight leading-[1.2]',
    specs: 'Manrope SemiBold · 24–30px · -0.02em tracking',
    sample: 'University Championship Structure',
  },
  {
    level: 'Card Heading',
    className: 'text-lg sm:text-xl font-semibold tracking-tight leading-[1.3]',
    specs: 'Manrope SemiBold · 18–20px · -0.015em tracking',
    sample: 'Swiss Pairing Regulations',
  },
  {
    level: 'Body Prose',
    className: 'text-[15px] sm:text-base font-normal leading-[1.65]',
    specs: 'Manrope Regular · 15–16px · 1.65 line-height',
    sample:
      'Designed for clean legibility across match schedules, pairing sheets, and official tournament communications.',
  },
  {
    level: 'Caption & Metadata',
    className: 'text-xs sm:text-[13px] font-medium text-ink-muted leading-normal',
    specs: 'Manrope Medium · 12–13px · Muted secondary ink',
    sample: 'Round 01 · Classical 15+10 · Main Hall',
  },
  {
    level: 'Tabular & Notation',
    className: 'font-mono text-sm tabular-nums tracking-normal',
    specs: 'JetBrains Mono · 14px · Tabular numerals',
    sample: '1. e4 c5 2. Nf3 d6 · 15:00 + 10s',
  },
];

export interface SpacingTokenSpec {
  token: string;
  rem: string;
  px: string;
  usage: string;
}

export const SPACING_SCALE: SpacingTokenSpec[] = [
  { token: 'space-2', rem: '0.5rem', px: '8px', usage: 'Tight inline icon & badge gaps' },
  { token: 'space-4', rem: '1rem', px: '16px', usage: 'Minimum container edge padding & form control spacing' },
  { token: 'space-6', rem: '1.5rem', px: '24px', usage: 'Default card padding & grid column gutters' },
  { token: 'space-8', rem: '2rem', px: '32px', usage: 'Navbar zone separation & generous card padding' },
  { token: 'space-12', rem: '3rem', px: '48px', usage: 'Major section vertical rhythm' },
  { token: 'space-16', rem: '4rem', px: '64px', usage: 'Hero & page-level breathing room' },
];
