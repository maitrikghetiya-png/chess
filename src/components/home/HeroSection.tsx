import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Crown, MapPin, Trophy } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  formatConfiguredDate,
  TOURNAMENT_CONFIG,
  type TournamentConfig,
} from '../../config/tournamentConfig';
import { useCountdown } from '../../hooks/useCountdown';
import { BrandLogo, Button, Container } from '../ui';

const HERO_IMAGE_SRC = '/src/assets/images/chess_championship_hero_1796270039299.jpg';
const BOARD_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export interface HeroSectionProps {
  config?: TournamentConfig;
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function HeroSection({ config = TOURNAMENT_CONFIG }: HeroSectionProps) {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [imageFailed, setImageFailed] = useState(false);

  const formattedDate = formatConfiguredDate(config.startDateIso);
  const countdown = useCountdown(config.startDateIso);

  const tournamentMetrics = [
    { value: config.stats.players, label: 'Players' },
    { value: config.stats.groups, label: 'Groups' },
    { value: config.stats.groupMatches, label: 'Group Matches' },
    { value: config.stats.qualifiers, label: 'Qualifiers' },
  ];

  return (
    <section
      aria-labelledby="hero-championship-heading"
      className="relative overflow-hidden bg-[#14243A] text-white border-b border-[#243B5B]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(circle at 78% 30%, rgba(215, 166, 66, 0.16), transparent 52%), radial-gradient(circle at 14% 85%, rgba(215, 166, 66, 0.08), transparent 45%)',
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(45deg, #D7A642 25%, transparent 25%), linear-gradient(-45deg, #D7A642 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #D7A642 75%), linear-gradient(-45deg, transparent 75%, #D7A642 75%)',
          backgroundSize: '48px 48px',
          backgroundPosition: '0 0, 0 24px, 24px -24px, -24px 0',
        }}
      />

      <Container size="wide" className="relative py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-between space-y-7"
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-4">
                <BrandLogo tone="light" />
                <span className="h-4 w-px bg-white/20" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <Crown className="h-3.5 w-3.5 text-[#D7A642]" aria-hidden="true" />
                  <span>University Championship Series · {config.season}</span>
                </span>
              </div>

              <p className="text-xs sm:text-sm font-bold tracking-[0.22em] text-[#D7A642]">
                {config.tagline}
              </p>

              <h1
                id="hero-championship-heading"
                className="font-display text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-white text-balance leading-[1.08]"
              >
                {config.title}
              </h1>

              <p className="max-w-2xl text-base sm:text-[17px] leading-relaxed text-slate-300">
                Sixteen competitors across four round-robin groups competing for eight
                knockout seats and the 2026 internal championship title.
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-1 text-sm text-slate-200">
                <div className="inline-flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#D7A642] shrink-0" aria-hidden="true" />
                  <span>
                    <span className="text-slate-400">Date: </span>
                    <span className="font-medium text-white">
                      {formattedDate ?? 'To be announced'}
                    </span>
                  </span>
                </div>

                <div className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#D7A642] shrink-0" aria-hidden="true" />
                  <span>
                    <span className="text-slate-400">Venue: </span>
                    <span className="font-medium text-white">
                      {config.venue ?? 'To be announced'}
                    </span>
                  </span>
                </div>
              </div>

              {countdown.isActive && (
                <div
                  aria-label="Countdown to tournament start"
                  className="inline-flex flex-wrap items-center gap-4 rounded-xl border border-[#D7A642]/30 bg-[#0B1523]/75 px-4 py-3"
                >
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#D7A642]">
                    Starts In
                  </span>
                  <div className="flex items-center gap-4 font-mono tabular-nums">
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg font-bold text-white">{padTwo(countdown.days)}</span>
                      <span className="text-[11px] text-slate-400">d</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg font-bold text-white">{padTwo(countdown.hours)}</span>
                      <span className="text-[11px] text-slate-400">h</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg font-bold text-white">{padTwo(countdown.minutes)}</span>
                      <span className="text-[11px] text-slate-400">m</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg font-bold text-[#D7A642]">{padTwo(countdown.seconds)}</span>
                      <span className="text-[11px] text-slate-400">s</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Button
                variant="gold"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate('/groups')}
              >
                Explore Tournament
              </Button>
              <Button
                variant="outline"
                size="lg"
                leftIcon={<Trophy className="h-4 w-4 text-[#D7A642]" />}
                onClick={() => navigate('/leaderboard')}
                className="border-white/25 text-white hover:bg-white/10 hover:border-[#D7A642]/60"
              >
                View Leaderboard
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative h-full overflow-hidden rounded-2xl border border-[#D7A642]/30 bg-[#0B1523] shadow-[0_24px_48px_rgba(4,9,17,0.48)] flex flex-col">
              <div className="relative flex-1 min-h-[260px] sm:min-h-[320px] lg:min-h-full overflow-hidden">
                {!imageFailed ? (
                  <img
                    src={HERO_IMAGE_SRC}
                    alt="Brushed gold and deep navy Staunton King and Knight chess pieces positioned on a dark architectural chessboard"
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#0F1D30] p-8 text-center">
                    <div className="grid w-48 grid-cols-4 overflow-hidden rounded-lg border border-[#D7A642]/40 aspect-square mb-4">
                      {Array.from({ length: 16 }, (_, idx) => {
                        const r = Math.floor(idx / 4);
                        const c = idx % 4;
                        return (
                          <div
                            key={idx}
                            className={(r + c) % 2 === 1 ? 'bg-[#1D3352]' : 'bg-[#F5F7FA]/90'}
                          />
                        );
                      })}
                    </div>
                    <Crown className="h-8 w-8 text-[#D7A642]" aria-hidden="true" />
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1523]/90 via-[#0B1523]/15 to-transparent"
                />

                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-[#D7A642]">
                      Championship Format
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-white">
                      Group Stage &amp; 8-Player Knockout
                    </p>
                  </div>
                  <div
                    aria-hidden="true"
                    className="hidden sm:flex items-center gap-1.5 font-mono text-[11px] text-slate-300/80"
                  >
                    {BOARD_FILES.map((file) => (
                      <span key={file}>{file}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="mt-10 sm:mt-12 grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-white/12 bg-[#0B1523]/55 divide-y lg:divide-y-0 lg:divide-x divide-white/12">
          {tournamentMetrics.map((metric, idx) => (
            <div
              key={metric.label}
              className={`px-5 py-5 sm:px-6 flex items-baseline justify-between gap-3 ${
                idx % 2 === 1 ? 'border-l border-white/12 lg:border-l-0' : ''
              }`}
            >
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-white">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs sm:text-sm font-medium text-slate-300">
                  {metric.label}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-xs bg-[#D7A642]/80 shrink-0"
              />
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
