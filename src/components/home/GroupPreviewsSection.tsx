import { useNavigate } from 'react-router-dom';
import { ArrowRight, Grid2X2 } from 'lucide-react';
import { GROUP_PREVIEWS } from '../../data/tournamentState';
import type { GroupPreview } from '../../types/tournament';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Container,
  SectionHeader,
} from '../ui';

export interface GroupPreviewsSectionProps {
  groups?: GroupPreview[];
}

export function GroupPreviewsSection({
  groups = GROUP_PREVIEWS,
}: GroupPreviewsSectionProps) {
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="group-previews-heading"
      className="border-y border-border-hairline bg-surface-muted/50 py-12 sm:py-16"
    >
      <Container size="wide" className="space-y-8">
        <SectionHeader
          headingId="group-previews-heading"
          indexLabel="03 · Preliminary Pools"
          title="Four Group Preview"
          description="Sixteen entrants will be seeded into four round-robin groups. The top two finishers from each group qualify for the knockout bracket."
          action={
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/groups')}
            >
              Explore All Groups
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((group) => {
            const hasPlayers = group.players.length > 0;
            return (
              <Card
                key={group.id}
                elevation="interactive"
                className="flex flex-col justify-between"
              >
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-navy text-white font-mono text-xs font-bold dark:bg-gold dark:text-navy-950">
                        {group.code}
                      </span>
                      <Badge variant="gold">Top {group.qualifiersCount} Qualify</Badge>
                    </div>
                    <CardTitle className="pt-2">{group.name}</CardTitle>
                    <p className="text-xs text-ink-muted font-mono tabular-nums">
                      {group.capacity} Seats · {group.matchesCount} Matches
                    </p>
                  </CardHeader>

                  <CardContent>
                    {hasPlayers ? (
                      <ol className="divide-y divide-border-hairline border-y border-border-hairline text-sm">
                        {group.players.map((playerName, idx) => (
                          <li
                            key={playerName}
                            className="flex items-center justify-between py-2.5 gap-2"
                          >
                            <span className="font-medium text-ink truncate">{playerName}</span>
                            <span className="font-mono text-xs text-ink-subtle tabular-nums">
                              #{idx + 1}
                            </span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <ul
                        aria-label={`${group.name} open slots`}
                        className="divide-y divide-border-hairline border-y border-border-hairline text-xs text-ink-muted"
                      >
                        {Array.from({ length: group.capacity }, (_, slotIdx) => (
                          <li
                            key={slotIdx}
                            className="flex items-center justify-between py-2.5 gap-2"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Grid2X2 className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                              <span>Seed Slot {slotIdx + 1}</span>
                            </span>
                            <span className="font-mono text-[11px] text-ink-subtle">
                              Awaiting Draw
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </div>

                <CardFooter>
                  <span className="text-xs text-ink-muted">
                    {hasPlayers ? `${group.players.length}/${group.capacity} Filled` : 'Draw Pending'}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    onClick={() => navigate('/groups')}
                  >
                    Details
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
