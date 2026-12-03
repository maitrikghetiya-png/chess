import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  GitMerge,
  Radio,
  ShieldCheck,
  Tv,
} from 'lucide-react';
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
  RealtimeStatusBar,
} from '../components/ui';
import { FixtureCard } from '../components/fixtures';

export function LiveMatchesPage() {
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const liveTournament = snapshot?.tournament ?? null;

  const activeFixtures = useMemo(() => {
    if (!snapshot || !liveTournament) return [];
    return snapshot.fixtures.filter((f) => f.status === 'in_progress');
  }, [snapshot, liveTournament]);

  const upcomingFixtures = useMemo(() => {
    if (!snapshot || !liveTournament) return [];
    return snapshot.fixtures.filter((f) => f.status === 'scheduled').slice(0, 4);
  }, [snapshot, liveTournament]);

  const activeKnockoutMatches = useMemo(() => {
    if (!snapshot || !liveTournament) return [];
    return snapshot.knockout.orderedMatches.filter(
      (m) => m.status !== 'completed' && m.whitePlayer && m.blackPlayer,
    );
  }, [snapshot, liveTournament]);

  const verifiedResults = useMemo(() => {
    if (!snapshot || !liveTournament) return [];
    const fixtureById = new Map(snapshot.fixtures.map((f) => [f.id, f]));
    return snapshot.verifiedResults
      .filter((r) => r.verificationStatus === 'verified')
      .map((r) => ({
        result: r,
        fixture: fixtureById.get(r.fixtureId),
      }))
      .slice(0, 6);
  }, [snapshot, liveTournament]);

  const hasAnyActivity =
    activeFixtures.length > 0 ||
    activeKnockoutMatches.length > 0 ||
    verifiedResults.length > 0 ||
    upcomingFixtures.length > 0;

  return (
    <Container size="wide" className="py-10 sm:py-14 space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-8">
        <div className="space-y-3 max-w-2xl">
          <Badge variant="gold" icon={<Radio className="h-3.5 w-3.5" />}>
            Live Tournament Boards
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Live Matches
          </h1>
          <p className="text-base text-ink-muted leading-relaxed">
            Real-time active boards, upcoming pairings, and arbiter-verified match outcomes.
            Unverified or draft results are never displayed publicly.
          </p>
          {isConfigured && (
            <div className="pt-1">
              <RealtimeStatusBar
                connectionStatus={connectionStatus}
                lastSyncedAt={lastSyncedAt}
                lastEventNotice={lastEventNotice}
                isRefreshing={isRefreshing}
                onRefresh={refreshNow}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          <Link to="/spectator">
            <Button variant="primary" size="md" leftIcon={<Tv className="h-4 w-4" />}>
              Spectator TV Display
            </Button>
          </Link>
          <Link to="/leaderboard">
            <Button variant="outline" size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Leaderboard
            </Button>
          </Link>
        </div>
      </div>

      {!liveTournament || !hasAnyActivity ? (
        <Card padding="lg" chessPattern>
          <CardHeader>
            <CardTitle>No Active Matches Right Now</CardTitle>
            <CardDescription>
              Live board tracking begins when Round 1 starts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm text-ink-muted leading-relaxed">
              When tournament play is underway, active board pairings, live match status
              updates, and verified results will stream here automatically.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/">
                <Button variant="outline" size="md" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back to Home
                </Button>
              </Link>
              <Link to="/spectator">
                <Button variant="gold" size="md" leftIcon={<Tv className="h-4 w-4" />}>
                  Open Spectator TV Display
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-10">
          <section aria-labelledby="active-boards-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="active-boards-heading" className="font-display text-xl font-bold text-ink">
                Active Boards In Progress
              </h2>
              <span className="font-mono text-xs tabular-nums text-ink-muted">
                {activeFixtures.length} Group · {activeKnockoutMatches.length} Knockout
              </span>
            </div>

            {activeFixtures.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {activeFixtures.map((fixture) => (
                  <FixtureCard key={fixture.id} fixture={fixture} />
                ))}
              </div>
            ) : (
              <Card surface="muted" elevation="flat" padding="md">
                <p className="text-sm text-ink-muted">
                  No group-stage boards are currently marked in progress.
                </p>
              </Card>
            )}

            {activeKnockoutMatches.length > 0 && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeKnockoutMatches.map((match) => (
                  <Card key={match.id} padding="md" elevation="resting">
                    <div className="flex items-center justify-between gap-2 pb-2">
                      <span className="inline-flex items-center gap-2 font-mono text-xs font-bold text-ink">
                        <GitMerge className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                        <span>
                          {match.id} · {match.title}
                        </span>
                      </span>
                      <Badge variant={match.status === 'playoff_required' ? 'gold' : 'navy'}>
                        {match.status === 'playoff_required' ? 'Playoff Required' : 'Ready'}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-ink">
                      {match.whitePlayer?.displayName} vs. {match.blackPlayer?.displayName}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <section aria-labelledby="latest-verified-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="latest-verified-heading"
                  className="font-display text-xl font-bold text-ink flex items-center gap-2"
                >
                  <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
                  <span>Latest Verified Outcomes</span>
                </h2>
                <span className="font-mono text-xs tabular-nums text-ink-muted">
                  {verifiedResults.length} Verified
                </span>
              </div>

              <Card padding="md">
                {verifiedResults.length > 0 ? (
                  <ul className="divide-y divide-border-hairline">
                    {verifiedResults.map(({ result, fixture }) => (
                      <li
                        key={result.fixtureId}
                        className="flex items-center justify-between gap-4 py-3"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/fixtures/${result.fixtureId}`}
                            className="text-sm font-semibold text-ink hover:text-gold transition-colors truncate block"
                          >
                            {fixture
                              ? `${fixture.whitePlayer.displayName} vs. ${fixture.blackPlayer.displayName}`
                              : result.fixtureId}
                          </Link>
                          <p className="text-xs text-ink-muted font-mono">
                            {result.fixtureId}
                            {fixture ? ` · Group ${fixture.groupCode} · Round ${fixture.round}` : ''}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums text-ink shrink-0">
                          <CheckCircle2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                          <span>{result.outcome}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-muted py-2">
                    No verified results have been published yet.
                  </p>
                )}
              </Card>
            </section>

            <section aria-labelledby="upcoming-boards-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="upcoming-boards-heading"
                  className="font-display text-xl font-bold text-ink flex items-center gap-2"
                >
                  <CalendarDays className="h-5 w-5 text-navy dark:text-gold" aria-hidden="true" />
                  <span>Upcoming Group Pairings</span>
                </h2>
                <Link
                  to="/fixtures"
                  className="text-xs font-semibold text-navy hover:text-navy-hover dark:text-gold"
                >
                  All 24 Fixtures
                </Link>
              </div>

              <Card padding="md">
                {upcomingFixtures.length > 0 ? (
                  <ul className="divide-y divide-border-hairline">
                    {upcomingFixtures.map((fixture) => (
                      <li
                        key={fixture.id}
                        className="flex items-center justify-between gap-4 py-3"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/fixtures/${fixture.id}`}
                            className="text-sm font-semibold text-ink hover:text-gold transition-colors truncate block"
                          >
                            {fixture.whitePlayer.displayName} vs. {fixture.blackPlayer.displayName}
                          </Link>
                          <p className="text-xs text-ink-muted font-mono">
                            Group {fixture.groupCode} · Round {fixture.round} · Board{' '}
                            {fixture.boardNumber}
                          </p>
                        </div>
                        <span className="font-mono text-xs text-ink-muted shrink-0">
                          {fixture.scheduledTimeLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-muted py-2">
                    All group-stage pairings have started or completed.
                  </p>
                )}
              </Card>
            </section>
          </div>
        </div>
      )}
    </Container>
  );
}
