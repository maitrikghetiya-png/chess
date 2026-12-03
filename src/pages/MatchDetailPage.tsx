import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  Grid2X2,
  Hash,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { findFixtureById } from '../data/tournamentFixtures';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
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
import { PlayerAvatar } from '../components/players';
import { MatchStatusBadge } from '../components/fixtures';

export function MatchDetailPage() {
  const { fixtureId } = useParams<{ fixtureId: string }>();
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

  const liveFixture = snapshot?.tournament
    ? snapshot.fixtures.find((f) => f.id === fixtureId)
    : undefined;
  const fixture = liveFixture ?? findFixtureById(fixtureId);

  const verifiedResult = snapshot?.tournament
    ? snapshot.verifiedResults.find(
        (r) => r.fixtureId === fixtureId && r.verificationStatus === 'verified',
      )
    : undefined;

  if (!fixture) {
    return (
      <Container size="narrow" className="py-10 sm:py-14 space-y-6">
        <Card padding="lg">
          <CardContent>
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
              title="Match Fixture Not Found"
              description="The requested fixture ID does not exist in the 24-match group-stage schedule."
              action={
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate('/fixtures')}
                >
                  Back to Fixture Calendar
                </Button>
              }
            />
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container size="default" className="py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/fixtures"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Fixture Calendar</span>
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
          <span className="font-mono text-xs text-ink-muted">
            Fixture ID: <strong className="text-ink">{fixture.id}</strong>
          </span>
        </div>
      </div>

      <Card padding="lg" elevation="elevated">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between border-b border-border-hairline pb-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="navy">Group {fixture.groupCode}</Badge>
              <Badge variant="gold">Round {fixture.round}</Badge>
              <MatchStatusBadge status={fixture.status} />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              {fixture.whitePlayer.displayName} vs. {fixture.blackPlayer.displayName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Hash className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>Board {fixture.boardNumber}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
              <span>{fixture.scheduledTimeLabel}</span>
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-border-hairline bg-surface-muted/40 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink">
                <span className="h-3.5 w-3.5 rounded-xs border border-border-strong bg-white" />
                <span>White Pieces</span>
              </span>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                Slot #{String(fixture.whitePlayer.slotNumber).padStart(2, '0')} · Seed{' '}
                {fixture.whitePlayer.seedNumber}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <PlayerAvatar
                name={fixture.whitePlayer.displayName}
                photoUrl={fixture.whitePlayer.photoUrl}
                isRegistered={fixture.whitePlayer.isRegistered}
                size="md"
              />
              <div className="min-w-0 space-y-1">
                <p className="font-display text-lg font-bold text-ink truncate">
                  {fixture.whitePlayer.displayName}
                </p>
                <p className="font-mono text-xs text-ink-muted">
                  {fixture.whitePlayer.studentId
                    ? `Student ID: ${fixture.whitePlayer.studentId}`
                    : 'Unregistered Slot'}
                </p>
              </div>
            </div>

            {fixture.whitePlayer.playerId && (
              <Link
                to={`/players/${fixture.whitePlayer.playerId}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-navy-hover dark:text-gold"
              >
                <span>View Player Profile</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          <div className="rounded-xl border border-border-hairline bg-surface-muted/40 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink">
                <span className="h-3.5 w-3.5 rounded-xs border border-[#2A4163] bg-[#14243A]" />
                <span>Black Pieces</span>
              </span>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                Slot #{String(fixture.blackPlayer.slotNumber).padStart(2, '0')} · Seed{' '}
                {fixture.blackPlayer.seedNumber}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <PlayerAvatar
                name={fixture.blackPlayer.displayName}
                photoUrl={fixture.blackPlayer.photoUrl}
                isRegistered={fixture.blackPlayer.isRegistered}
                size="md"
              />
              <div className="min-w-0 space-y-1">
                <p className="font-display text-lg font-bold text-ink truncate">
                  {fixture.blackPlayer.displayName}
                </p>
                <p className="font-mono text-xs text-ink-muted">
                  {fixture.blackPlayer.studentId
                    ? `Student ID: ${fixture.blackPlayer.studentId}`
                    : 'Unregistered Slot'}
                </p>
              </div>
            </div>

            {fixture.blackPlayer.playerId && (
              <Link
                to={`/players/${fixture.blackPlayer.playerId}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-navy-hover dark:text-gold"
              >
                <span>View Player Profile</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </Card>

      <Card padding="lg">
        <CardHeader>
          <CardTitle>Official Result &amp; Match Notes</CardTitle>
          <CardDescription>
            Verified match status, board assignment, and official arbiter record for {fixture.id}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <dl className="divide-y divide-border-hairline border-y border-border-hairline text-sm">
            <div className="flex items-center justify-between py-3 gap-4">
              <dt className="text-ink-muted">Group &amp; Round</dt>
              <dd className="font-medium text-ink">
                Group {fixture.groupCode} · Round {fixture.round} (Match{' '}
                {fixture.matchNumberInRound} of 2)
              </dd>
            </div>
            <div className="flex items-center justify-between py-3 gap-4">
              <dt className="text-ink-muted">Assigned Board</dt>
              <dd className="font-mono font-semibold text-ink">
                Board {fixture.boardNumber}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3 gap-4">
              <dt className="text-ink-muted">Scheduled Time</dt>
              <dd className="font-medium text-ink">{fixture.scheduledTimeLabel}</dd>
            </div>
            <div className="flex items-center justify-between py-3 gap-4">
              <dt className="text-ink-muted">Official Outcome</dt>
              <dd className="font-medium text-ink">
                {verifiedResult ? (
                  <span className="inline-flex items-center gap-2 font-mono font-bold text-ink">
                    <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
                    <span>{verifiedResult.outcome} (Verified)</span>
                  </span>
                ) : (
                  'Pending Arbiter Verification'
                )}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Grid2X2 className="h-3.5 w-3.5" />}
              onClick={() => navigate('/groups')}
            >
              View Group {fixture.groupCode}
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Trophy className="h-3.5 w-3.5" />}
              onClick={() => navigate('/leaderboard')}
            >
              View Leaderboard
            </Button>
          </div>
        </CardContent>
      </Card>
    </Container>
  );
}
