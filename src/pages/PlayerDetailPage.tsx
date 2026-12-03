import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Grid2X2,
  Info,
  ShieldCheck,
  Trophy,
  UserX,
} from 'lucide-react';
import { findDemoPlayerById } from '../data/demoPlayers';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import type { PlayerMatchRecord, PlayerProfile } from '../types/player';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  EmptyState,
  RealtimeStatusBar,
} from '../components/ui';
import {
  PlayerAvatar,
  PlayerStatsGrid,
  QualificationBadge,
} from '../components/players';

export function PlayerDetailPage() {
  const { playerId } = useParams<{ playerId: string }>();
  const navigate = useNavigate();
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const livePlayer: PlayerProfile | undefined = useMemo(() => {
    if (!snapshot?.tournament || !playerId) return undefined;
    const found = snapshot.slots.find(
      (slot): slot is PlayerProfile => slot.isRegistered && slot.id === playerId,
    );
    if (!found) return undefined;

    const verifiedByFixtureId = new Map(
      snapshot.verifiedResults
        .filter((r) => r.verificationStatus === 'verified')
        .map((r) => [r.fixtureId, r]),
    );

    const recentMatches: PlayerMatchRecord[] = snapshot.fixtures
      .filter(
        (f) =>
          f.whitePlayer.playerId === found.id || f.blackPlayer.playerId === found.id,
      )
      .map((f): PlayerMatchRecord | null => {
        const res = verifiedByFixtureId.get(f.id);
        if (!res) return null;
        const isWhite = f.whitePlayer.playerId === found.id;
        const resultLabel: 'Win' | 'Draw' | 'Loss' =
          res.outcome === '1/2-1/2'
            ? 'Draw'
            : (isWhite && res.outcome === '1-0') || (!isWhite && res.outcome === '0-1')
              ? 'Win'
              : 'Loss';
        return {
          id: f.id,
          round: `Group ${f.groupCode} · Round ${f.round}`,
          opponentName: isWhite ? f.blackPlayer.displayName : f.whitePlayer.displayName,
          color: isWhite ? 'White' : 'Black',
          result: resultLabel,
          scoreNotation: res.outcome,
        };
      })
      .filter((item): item is PlayerMatchRecord => item !== null);

    return {
      ...found,
      recentMatches,
    };
  }, [snapshot, playerId]);

  const player = livePlayer ?? findDemoPlayerById(playerId);

  if (!player) {
    return (
      <Container size="narrow" className="py-10 sm:py-14 space-y-6">
        <Card padding="lg">
          <CardContent>
            <EmptyState
              icon={<UserX className="h-5 w-5" aria-hidden="true" />}
              title="Player Profile Not Found"
              description="This tournament slot is either unregistered or does not match an active participant profile."
              action={
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate('/players')}
                >
                  Back to Player Directory
                </Button>
              }
            />
          </CardContent>
        </Card>
      </Container>
    );
  }

  const paddedSlot = String(player.slotNumber).padStart(2, '0');

  return (
    <Container size="default" className="py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/players"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Player Directory</span>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          {isConfigured && (
            <RealtimeStatusBar
              connectionStatus={connectionStatus}
              lastSyncedAt={lastSyncedAt}
              lastEventNotice={lastEventNotice}
              isRefreshing={isRefreshing}
              onRefresh={refreshNow}
              compact
            />
          )}
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>Public Profile Only · Private Contacts Excluded</span>
          </span>
        </div>
      </div>

      {player.isDemo && (
        <Card surface="muted" elevation="flat" padding="sm">
          <div className="flex items-start gap-3">
            <Info
              className="h-4 w-4 text-navy dark:text-gold shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              <strong className="font-semibold text-ink">UI Test Demo Profile:</strong>{' '}
              This sample record is provided solely for interface testing and is replaced by
              live participant data when a tournament is active.
            </p>
          </div>
        </Card>
      )}

      <Card padding="lg" elevation="elevated">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <PlayerAvatar
              name={player.name}
              photoUrl={player.photoUrl}
              isRegistered
              size="xl"
            />

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <QualificationBadge status={player.qualificationStatus} size="md" />
                {player.isDemo && <Badge variant="outline">Demo Profile</Badge>}
              </div>

              <div className="space-y-1">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                  {player.name}
                </h1>
                <p className="font-mono text-sm text-ink-muted">
                  Student ID: <span className="font-semibold text-ink">{player.studentId}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <Grid2X2 className="h-4 w-4 text-gold" aria-hidden="true" />
                  <span>Group {player.groupCode}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Seed #{player.seedNumber}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Slot #{paddedSlot} of 16</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-center">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Grid2X2 className="h-3.5 w-3.5" />}
              onClick={() => navigate('/groups')}
            >
              Group {player.groupCode}
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Trophy className="h-3.5 w-3.5" />}
              onClick={() => navigate('/leaderboard')}
            >
              Leaderboard
            </Button>
          </div>
        </div>
      </Card>

      <section aria-labelledby="player-stats-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="player-stats-heading"
            className="font-display text-xl font-semibold text-ink"
          >
            Match Statistics &amp; Tournament Points
          </h2>
          <p className="text-sm text-ink-muted">
            Group stage performance summary across verified official rounds.
          </p>
        </div>

        <PlayerStatsGrid
          stats={player.stats}
          points={player.points}
          variant="detailed"
        />
      </section>

      <Card padding="lg">
        <CardHeader>
          <CardTitle>Match Record</CardTitle>
          <CardDescription>
            Verified championship games for {player.name}.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {player.recentMatches.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-hairline text-xs uppercase tracking-wider text-ink-muted">
                    <th className="py-2.5 pr-4 font-semibold">Round</th>
                    <th className="py-2.5 pr-4 font-semibold">Opponent</th>
                    <th className="py-2.5 pr-4 font-semibold">Pieces</th>
                    <th className="py-2.5 pr-4 font-semibold">Outcome</th>
                    <th className="py-2.5 font-semibold text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-hairline">
                  {player.recentMatches.map((match) => (
                    <tr key={match.id}>
                      <td className="py-3 pr-4 text-xs font-medium text-ink-muted">
                        {match.round}
                      </td>
                      <td className="py-3 pr-4 font-medium text-ink">
                        {match.opponentName}
                      </td>
                      <td className="py-3 pr-4 text-xs text-ink-muted">{match.color}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            match.result === 'Win'
                              ? 'gold'
                              : match.result === 'Draw'
                                ? 'navy'
                                : 'outline'
                          }
                        >
                          {match.result}
                        </Badge>
                      </td>
                      <td className="py-3 font-mono text-sm font-bold tabular-nums text-right text-ink">
                        {match.scoreNotation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
              title="No verified matches yet"
              description="Individual round-by-round results will appear here once fixtures are played and verified."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/fixtures')}
                >
                  View Match Fixtures
                </Button>
              }
            />
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
