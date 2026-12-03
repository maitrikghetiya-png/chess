import { useNavigate } from 'react-router-dom';
import { ArrowRight, GitMerge, Grid2X2, Swords, Users } from 'lucide-react';
import { TOURNAMENT_CONFIG } from '../../config/tournamentConfig';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  SectionHeader,
} from '../ui';

export function TournamentOverviewSection() {
  const navigate = useNavigate();
  const { stats } = TOURNAMENT_CONFIG;

  const pillars = [
    {
      icon: Users,
      metric: `${stats.players} Competitors`,
      title: 'Internal Player Field',
      detail: 'Sixteen QUAD AI participants competing across four balanced preliminary pools.',
    },
    {
      icon: Grid2X2,
      metric: `${stats.groups} Round-Robin Groups`,
      title: 'Structured Group Play',
      detail: 'Groups A through D, each featuring four competitors playing every opponent once.',
    },
    {
      icon: Swords,
      metric: `${stats.groupMatches} Group Matches`,
      title: 'Six Matches Per Group',
      detail: 'Every group stage game awards points toward qualification and tie-break standings.',
    },
    {
      icon: GitMerge,
      metric: `${stats.qualifiers} Knockout Qualifiers`,
      title: 'Elimination Stage',
      detail: 'The top two performers from each group advance directly to the quarterfinals.',
    },
  ];

  return (
    <section aria-labelledby="tournament-overview-heading" className="py-12 sm:py-16">
      <Container size="wide" className="space-y-8">
        <SectionHeader
          headingId="tournament-overview-heading"
          indexLabel="01 · Tournament Overview"
          title="Championship Architecture"
          description="An organized two-stage internal chess championship combining round-robin group depth with single-elimination knockout drama."
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/players')}
              >
                Player Roster
              </Button>
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/groups')}
              >
                View Groups
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} elevation="resting" className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-surface-muted text-navy dark:text-gold border border-border-hairline">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-gold">
                      {item.metric}
                    </span>
                  </div>
                  <CardTitle className="pt-3">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{item.detail}</CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
