import { useNavigate } from 'react-router-dom';
import { ArrowRight, Award, Crown, GitMerge, Trophy } from 'lucide-react';
import { CHAMPION_RECORD } from '../../data/tournamentState';
import type { ChampionRecord } from '../../types/tournament';
import { Button, Card, Container } from '../ui';

export interface WinnerShowcaseSectionProps {
  champion?: ChampionRecord | null;
}

export function WinnerShowcaseSection({
  champion = CHAMPION_RECORD,
}: WinnerShowcaseSectionProps) {
  const navigate = useNavigate();

  return (
    <section aria-labelledby="winner-showcase-heading" className="py-12 sm:py-16">
      <Container size="wide">
        <Card
          surface="navy"
          elevation="elevated"
          padding="none"
          className="overflow-hidden relative"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(circle at 85% 25%, rgba(215, 166, 66, 0.25), transparent 50%)',
            }}
          />

          <div className="relative grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#D7A642]">
                <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>09 · Winner Showcase</span>
              </div>

              <h2
                id="winner-showcase-heading"
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white text-balance"
              >
                {champion
                  ? `${champion.playerName} — 2026 Champion`
                  : '2026 Championship Title To Be Crowned'}
              </h2>

              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300">
                {champion
                  ? `Crowned champion of the ${champion.season} QUAD AI Internal Chess Championship from Group ${champion.groupCode} with a final score of ${champion.finalScore}.`
                  : 'The inaugural 2026 champion showcase is reserved for the winner of the eight-player knockout final. No titleholder has been decided yet.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  variant="gold"
                  size="md"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={() => navigate('/knockout')}
                >
                  View Knockout Bracket
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<Trophy className="h-4 w-4 text-[#D7A642]" />}
                  onClick={() => navigate('/leaderboard')}
                  className="border-white/25 text-white hover:bg-white/10 hover:border-[#D7A642]/60"
                >
                  View Leaderboard
                </Button>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-xl border border-[#D7A642]/30 bg-[#0B1523]/75 p-6 text-center space-y-3">
                <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#D7A642]/40 bg-[#D7A642]/15 text-[#D7A642]">
                  {champion ? (
                    <Award className="h-7 w-7" aria-hidden="true" />
                  ) : (
                    <GitMerge className="h-7 w-7" aria-hidden="true" />
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D7A642]">
                    {champion ? 'Titleholder' : 'Championship Trophy Slot'}
                  </p>
                  <p className="font-display text-lg font-bold text-white">
                    {champion ? champion.playerName : 'Awaiting Finalists'}
                  </p>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    {champion ? `Final · ${champion.finalScore}` : 'Season 2026 · 8-Player Knockout'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </Container>
    </section>
  );
}
