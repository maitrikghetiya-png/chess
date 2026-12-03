import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
} from '../components/ui';

export function SchedulePage() {
  return (
    <Container size="narrow" className="space-y-8">
      <div className="space-y-3">
        <Badge variant="navy" icon={<Calendar className="h-3.5 w-3.5" />}>
          Schedule
        </Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          Tournament Schedule
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Round dates, pairing announcements, and match windows for the 2026 championship.
        </p>
      </div>

      <Card padding="lg" chessPattern>
        <CardHeader>
          <CardTitle>No Rounds Published Yet</CardTitle>
          <CardDescription>
            The match calendar is currently in pre-tournament setup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-ink-muted leading-relaxed">
            Once participant registration closes and the tournament format is confirmed,
            official round timings and pairings will be listed here.
          </p>
          <Link to="/">
            <Button variant="outline" size="md" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Overview
            </Button>
          </Link>
        </CardContent>
      </Card>
    </Container>
  );
}
