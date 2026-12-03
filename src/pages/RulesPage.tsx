import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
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

export function RulesPage() {
  return (
    <Container size="narrow" className="space-y-8">
      <div className="space-y-3">
        <Badge variant="gold" icon={<BookOpen className="h-3.5 w-3.5" />}>
          Regulations
        </Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          Rules & Tournament Format
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Governance, time controls, and fair-play guidelines for QUAD AI Internal Chess Championship 2026.
        </p>
      </div>

      <Card padding="lg">
        <CardHeader>
          <CardTitle>Official Handbook Pending Finalization</CardTitle>
          <CardDescription>
            Tournament format and time control parameters will be published prior to Round 1.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <dl className="divide-y divide-border-hairline border-y border-border-hairline text-sm">
            <div className="flex items-center justify-between py-3 gap-4">
              <dt className="text-ink-muted">Pairing System</dt>
              <dd className="font-medium text-ink">To be confirmed</dd>
            </div>
            <div className="flex items-center justify-between py-3 gap-4">
              <dt className="text-ink-muted">Time Control</dt>
              <dd className="font-medium text-ink">To be confirmed</dd>
            </div>
            <div className="flex items-center justify-between py-3 gap-4">
              <dt className="text-ink-muted">Tie-Break Criteria</dt>
              <dd className="font-medium text-ink">To be confirmed</dd>
            </div>
          </dl>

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
