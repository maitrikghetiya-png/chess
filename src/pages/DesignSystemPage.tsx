import { useState } from 'react';
import { ArrowRight, Check, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  CORE_COLOR_TOKENS,
  SPACING_SCALE,
  TYPOGRAPHY_SCALE,
} from '../styles/designTokens';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Container,
} from '../components/ui';

export function DesignSystemPage() {
  const { theme, setTheme } = useTheme();
  const [loadingDemo, setLoadingDemo] = useState(false);

  const triggerLoadingDemo = () => {
    setLoadingDemo(true);
    window.setTimeout(() => setLoadingDemo(false), 900);
  };

  return (
    <Container className="py-10 sm:py-14 space-y-14">
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-8">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="gold">Design System</Badge>
            <span className="text-xs font-mono tabular-nums text-ink-muted">
              Manrope · Navy #14243A · Gold #D7A642
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink text-balance">
            Championship Visual System & Surface Architecture
          </h1>
          <p className="text-base text-ink-muted leading-relaxed">
            Foundational colour tokens, typographic scale, button states, card elevations,
            spacing rhythm, and light/dark surface variants for the QUAD AI Internal Chess
            Championship 2026.
          </p>
        </div>

        <div
          role="group"
          aria-label="Preview surface mode"
          className="inline-flex items-center gap-1 rounded-xl border border-border-hairline bg-surface p-1 shadow-card self-start lg:self-auto"
        >
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={[
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
              theme === 'light'
                ? 'bg-navy text-white'
                : 'text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Light Mode</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={[
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
              theme === 'dark'
                ? 'bg-gold text-navy-950'
                : 'text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dark Mode</span>
          </button>
        </div>
      </section>

      <section aria-labelledby="ds-colors-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="ds-colors-heading" className="text-2xl font-semibold text-ink">
            01. Global Colour Palette
          </h2>
          <p className="text-sm text-ink-muted">
            CSS custom properties shared across light and dark surface themes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {CORE_COLOR_TOKENS.map((item) => (
            <Card key={item.token} padding="none" elevation="interactive" className="overflow-hidden">
              <div
                className={`h-24 p-4 flex items-end justify-between ${item.swatchClass}`}
              >
                <span className="font-mono text-xs font-semibold">{item.hex}</span>
              </div>
              <div className="p-4 space-y-1.5">
                <h3 className="text-sm font-semibold text-ink">{item.name}</h3>
                <p className="font-mono text-xs text-ink-subtle">{item.token}</p>
                <p className="text-xs text-ink-muted leading-relaxed">{item.usage}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="ds-typography-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="ds-typography-heading" className="text-2xl font-semibold text-ink">
            02. Typography Scale
          </h2>
          <p className="text-sm text-ink-muted">
            Manrope geometric sans-serif paired with JetBrains Mono for tabular notation and clocks.
          </p>
        </div>

        <Card padding="none">
          <div className="divide-y divide-border-hairline">
            {TYPOGRAPHY_SCALE.map((row) => (
              <div
                key={row.level}
                className="grid grid-cols-1 gap-3 p-6 lg:grid-cols-12 lg:items-baseline"
              >
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-sm font-semibold text-ink">{row.level}</p>
                  <p className="font-mono text-xs text-ink-muted">{row.specs}</p>
                </div>
                <div className="lg:col-span-8">
                  <p className={`${row.className} text-ink`}>{row.sample}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section aria-labelledby="ds-controls-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="ds-controls-heading" className="text-2xl font-semibold text-ink">
            03. Buttons, Hover States & Badges
          </h2>
          <p className="text-sm text-ink-muted">
            Tactile compositor transitions, calibrated focus rings, and crisp rectangular badges.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7" padding="lg">
            <CardHeader>
              <CardTitle>Button Variants & Sizes</CardTitle>
              <CardDescription>
                Hover or focus any button to inspect elevation, border, and colour transitions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Primary Action
                </Button>
                <Button variant="gold">Gold Accent</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost Link</Button>
              </div>

              <div className="border-t border-border-hairline pt-5 flex flex-wrap items-center gap-3">
                <Button variant="primary" size="sm">
                  Small (36px)
                </Button>
                <Button variant="primary" size="md">
                  Medium (40px)
                </Button>
                <Button variant="primary" size="lg">
                  Large (44px)
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  isLoading={loadingDemo}
                  onClick={triggerLoadingDemo}
                >
                  {loadingDemo ? 'Checking State' : 'Test Loading State'}
                </Button>
                <Button variant="secondary" size="md" disabled>
                  Disabled
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5" padding="lg">
            <CardHeader>
              <CardTitle>Editorial Badges & Logo Slot</CardTitle>
              <CardDescription>
                Status indicators and prepared brand asset path.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="navy">Championship Navy</Badge>
                <Badge variant="gold" icon={<Sparkles className="h-3 w-3" />}>
                  Gold Distinction
                </Badge>
                <Badge variant="neutral">Neutral</Badge>
                <Badge variant="outline" icon={<Check className="h-3 w-3" />}>
                  Verified Format
                </Badge>
              </div>

              <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted/60 p-4 space-y-1.5">
                <p className="text-xs font-semibold text-ink">
                  Reserved Logo Asset Location
                </p>
                <p className="font-mono text-xs text-ink-muted break-all">
                  public/brand/quad-ai-logo.svg
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Prepared for the genuine QUAD AI logo SVG. Until supplied, the navigation
                  renders a clean typographic wordmark with zero invented branding.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section aria-labelledby="ds-surfaces-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="ds-surfaces-heading" className="text-2xl font-semibold text-ink">
            04. Cards, Shadows & Light / Dark Surface Variants
          </h2>
          <p className="text-sm text-ink-muted">
            Side-by-side comparison of light, elevated, and deep university navy surfaces with subtle chess board geometry.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Card surface="default" elevation="resting" className="flex flex-col justify-between">
            <div>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="neutral">Resting Surface</Badge>
                  <span className="font-mono text-xs text-ink-subtle">a1</span>
                </div>
                <CardTitle className="pt-2">Standard Content Card</CardTitle>
                <CardDescription>
                  Crisp surface token with 1px hairline border and subtle ambient shadow.
                </CardDescription>
              </CardHeader>
            </div>
            <CardFooter>
              <span className="font-mono text-xs text-ink-muted">--surface-primary</span>
              <span className="text-xs font-medium text-ink">1px border</span>
            </CardFooter>
          </Card>

          <Card
            surface="default"
            elevation="interactive"
            chessPattern
            className="flex flex-col justify-between"
          >
            <div>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="gold">Interactive Elevation</Badge>
                  <span className="font-mono text-xs text-ink-subtle">e4</span>
                </div>
                <CardTitle className="pt-2">Hover-Responsive Card</CardTitle>
                <CardDescription>
                  Subtle chess-board geometric backdrop with smooth upward lift on hover.
                </CardDescription>
              </CardHeader>
            </div>
            <CardFooter>
              <span className="font-mono text-xs text-ink-muted">shadow-card-hover</span>
              <span className="text-xs font-medium text-ink">200ms ease</span>
            </CardFooter>
          </Card>

          <Card surface="navy" elevation="elevated" className="flex flex-col justify-between">
            <div>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D7A642]/40 bg-[#D7A642]/15 px-2.5 py-0.5 text-xs font-semibold text-[#E9C16A]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dark Navy Surface</span>
                  </span>
                  <span className="font-mono text-xs text-slate-300">h8</span>
                </div>
                <CardTitle className="pt-2 text-white">Championship Navy Panel</CardTitle>
                <p className="text-sm leading-relaxed text-slate-300">
                  Dedicated dark surface built on #14243A with #D7A642 gold accents for
                  featured calls to action and dark mode parity.
                </p>
              </CardHeader>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
              <span className="font-mono text-xs text-slate-300">#14243A</span>
              <Button variant="gold" size="sm">
                Gold Action
              </Button>
            </div>
          </Card>
        </div>
      </section>

      <section aria-labelledby="ds-spacing-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="ds-spacing-heading" className="text-2xl font-semibold text-ink">
            05. Consistent Spacing & Responsive Grid Scale
          </h2>
          <p className="text-sm text-ink-muted">
            4px/8px spatial progression used across containers, cards, and section rhythms.
          </p>
        </div>

        <Card padding="lg">
          <div className="space-y-4">
            {SPACING_SCALE.map((item) => (
              <div
                key={item.token}
                className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center border-b border-border-hairline pb-3 last:border-b-0 last:pb-0"
              >
                <div className="sm:col-span-3 flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-ink w-20">
                    {item.token}
                  </span>
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    {item.px} ({item.rem})
                  </span>
                </div>
                <div className="sm:col-span-3">
                  <div
                    className="h-2.5 rounded-sm bg-navy dark:bg-gold transition-all"
                    style={{ width: item.px }}
                    aria-hidden="true"
                  />
                </div>
                <p className="sm:col-span-6 text-xs text-ink-muted">{item.usage}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </Container>
  );
}
