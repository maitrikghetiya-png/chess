import { useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar } from 'lucide-react';
import { CHAMPIONSHIP_TIMELINE } from '../../data/tournamentState';
import type { TimelineStage } from '../../types/tournament';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  SectionHeader,
} from '../ui';

export interface ChampionshipTimelineSectionProps {
  stages?: TimelineStage[];
}

export function ChampionshipTimelineSection({
  stages = CHAMPIONSHIP_TIMELINE,
}: ChampionshipTimelineSectionProps) {
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="championship-timeline-heading"
      className="border-y border-border-hairline bg-surface-muted/50 py-12 sm:py-16"
    >
      <Container size="wide" className="space-y-8">
        <SectionHeader
          headingId="championship-timeline-heading"
          indexLabel="08 · Championship Timeline"
          title="Road to the 2026 Title"
          description="Sequential progression from registration and group pairings through the single-elimination final."
          action={
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/fixtures')}
            >
              View Schedule &amp; Fixtures
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((stage) => (
            <Card key={stage.step} elevation="resting" className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-gold">
                    Stage {stage.step}
                  </span>
                  <Badge variant={stage.status === 'active' ? 'gold' : 'neutral'}>
                    {stage.status === 'completed'
                      ? 'Completed'
                      : stage.status === 'active'
                        ? 'In Progress'
                        : 'Pending'}
                  </Badge>
                </div>
                <CardTitle className="pt-2">{stage.title}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-ink-muted">
                  {stage.description}
                </p>

                <div className="border-t border-border-hairline pt-3 flex items-center gap-2 text-xs text-ink-muted">
                  <Calendar className="h-3.5 w-3.5 text-gold shrink-0" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{stage.dateLabel}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}
