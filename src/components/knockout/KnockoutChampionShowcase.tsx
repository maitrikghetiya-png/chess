import { Link } from 'react-router-dom';
import { Award, Crown, Medal, Trophy } from 'lucide-react';
import type { KnockoutParticipant } from '../../types/knockout';
import { Badge, Button, Card } from '../ui';
import { PlayerAvatar } from '../players';

export interface KnockoutChampionShowcaseProps {
  champion: KnockoutParticipant | null;
  runnerUp: KnockoutParticipant | null;
  thirdPlace: KnockoutParticipant | null;
}

function PodiumSlot({
  placeLabel,
  participant,
  accent,
}: {
  placeLabel: string;
  participant: KnockoutParticipant | null;
  accent: 'silver' | 'bronze';
}) {
  return (
    <div className="rounded-xl border border-white/15 bg-white/5 p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {participant ? (
          <PlayerAvatar
            name={participant.displayName}
            photoUrl={participant.photoUrl}
            isRegistered={participant.isRegistered}
            size="sm"
          />
        ) : (
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-white/25 bg-white/5 text-slate-300 shrink-0">
            <Medal className="h-5 w-5" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#E8BD61]">
            <Award
              className={`h-3.5 w-3.5 shrink-0 ${
                accent === 'silver' ? 'text-slate-200' : 'text-[#D7A642]'
              }`}
              aria-hidden="true"
            />
            <span>{placeLabel}</span>
          </div>
          <p className="truncate text-sm font-bold text-white mt-0.5">
            {participant ? participant.displayName : 'To Be Decided'}
          </p>
          <p className="text-xs font-mono text-slate-300">
            {participant
              ? `Seed ${participant.seedLabel}${
                  participant.studentId ? ` · ${participant.studentId}` : ''
                }`
              : 'Awaiting knockout completion'}
          </p>
        </div>
      </div>

      {participant?.playerId && (
        <Link to={`/players/${participant.playerId}`} className="shrink-0">
          <Button
            variant="outline"
            size="sm"
            className="border-white/25 text-white hover:bg-white/10"
          >
            Profile
          </Button>
        </Link>
      )}
    </div>
  );
}

export function KnockoutChampionShowcase({
  champion,
  runnerUp,
  thirdPlace,
}: KnockoutChampionShowcaseProps) {
  return (
    <Card surface="navy" elevation="elevated" padding="lg" chessPattern>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7 space-y-4">
          <Badge
            variant="gold"
            icon={<Crown className="h-3.5 w-3.5" />}
            className="bg-[#D7A642]/15 border-[#D7A642]/45 text-[#E8BD61]"
          >
            Championship Honours
          </Badge>

          {champion ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 pt-1">
              <div className="relative shrink-0">
                <PlayerAvatar
                  name={champion.displayName}
                  photoUrl={champion.photoUrl}
                  isRegistered={champion.isRegistered}
                  size="lg"
                  className="border-2 border-[#D7A642]"
                />
                <span className="absolute -bottom-2 -right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#D7A642] text-[#14243A] shadow-card">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="space-y-2 min-w-0">
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#E8BD61]">
                  2026 Internal Chess Champion
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {champion.displayName}
                </h2>
                <p className="text-xs sm:text-sm font-mono text-slate-300">
                  Group {champion.groupCode} Qualifier ({champion.seedLabel})
                  {champion.studentId ? ` · ID ${champion.studentId}` : ''}
                </p>
                {champion.playerId && (
                  <div className="pt-1">
                    <Link to={`/players/${champion.playerId}`}>
                      <Button variant="primary" size="sm">
                        View Champion Profile
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                2026 Champion Pending
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                The QUAD AI Internal Chess Championship trophy remains unclaimed until all
                eight knockout qualifiers complete the Quarter-Finals, Semi-Finals, and Final
                under verified arbiter confirmation.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-3">
          <PodiumSlot
            placeLabel="2nd Place · Finalist"
            participant={runnerUp}
            accent="silver"
          />
          <PodiumSlot
            placeLabel="3rd Place · Third-Place Winner"
            participant={thirdPlace}
            accent="bronze"
          />
        </div>
      </div>
    </Card>
  );
}
