import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, CheckCircle2, Radio } from 'lucide-react';
import { PUBLISHED_RESULTS, UPCOMING_FIXTURES } from '../../data/tournamentState';
import type { FixtureItem, MatchResultItem } from '../../types/tournament';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Container,
  EmptyState,
  SectionHeader,
} from '../ui';

export interface FixturesAndResultsSectionProps {
  fixtures?: FixtureItem[];
  results?: MatchResultItem[];
}

export function FixturesAndResultsSection({
  fixtures = UPCOMING_FIXTURES,
  results = PUBLISHED_RESULTS,
}: FixturesAndResultsSectionProps) {
  const navigate = useNavigate();

  return (
    <section aria-labelledby="fixtures-results-heading" className="py-12 sm:py-16">
      <Container size="wide" className="space-y-8">
        <SectionHeader
          headingId="fixtures-results-heading"
          indexLabel="04 & 05 · Match Activity"
          title="Upcoming Fixtures &amp; Latest Results"
          description="Official scheduled pairings and verified match outcomes as rounds are completed."
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Radio className="h-3.5 w-3.5 text-gold" />}
                onClick={() => navigate('/live-matches')}
              >
                Live Matches
              </Button>
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/fixtures')}
              >
                All Fixtures
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card padding="lg" className="flex flex-col justify-between">
            <div>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="navy">04 · Upcoming Fixtures</Badge>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {fixtures.length} Scheduled
                  </span>
                </div>
                <CardTitle className="pt-2">Scheduled Pairings</CardTitle>
              </CardHeader>

              <CardContent>
                {fixtures.length > 0 ? (
                  <ul className="divide-y divide-border-hairline border-y border-border-hairline">
                    {fixtures.slice(0, 4).map((fixture) => (
                      <li
                        key={fixture.id}
                        className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            {fixture.whitePlayer} vs. {fixture.blackPlayer}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {fixture.round} · {fixture.groupOrStage}
                          </p>
                        </div>
                        <span className="font-mono text-xs text-ink-muted tabular-nums">
                          {fixture.scheduledAt ?? 'Time TBD'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
                    title="No upcoming fixtures scheduled"
                    description="Match pairings and board assignments will appear here once the tournament draw is published."
                  />
                )}
              </CardContent>
            </div>

            <CardFooter>
              <span className="text-xs text-ink-muted">
                {fixtures.length === 0 ? 'Awaiting Round 1 Draw' : 'Official Pairing Sheet'}
              </span>
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/fixtures')}
              >
                View Fixtures
              </Button>
            </CardFooter>
          </Card>

          <Card padding="lg" className="flex flex-col justify-between">
            <div>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="gold">05 · Latest Published Results</Badge>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {results.length} Recorded
                  </span>
                </div>
                <CardTitle className="pt-2">Verified Match Outcomes</CardTitle>
              </CardHeader>

              <CardContent>
                {results.length > 0 ? (
                  <ul className="divide-y divide-border-hairline border-y border-border-hairline">
                    {results.slice(0, 4).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {item.whitePlayer} vs. {item.blackPlayer}
                          </p>
                          <p className="text-xs text-ink-muted">{item.round}</p>
                        </div>
                        <span className="font-mono text-sm font-bold tabular-nums text-ink shrink-0">
                          {item.result}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
                    title="No published results yet"
                    description="Completed match scores are only displayed after official arbiter verification. No provisional results exist."
                  />
                )}
              </CardContent>
            </div>

            <CardFooter>
              <span className="text-xs text-ink-muted">
                {results.length === 0 ? 'No Matches Completed' : 'Arbiter Verified'}
              </span>
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/live-matches')}
              >
                Live Matches
              </Button>
            </CardFooter>
          </Card>
        </div>
      </Container>
    </section>
  );
}
