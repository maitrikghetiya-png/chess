import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Scale, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  SectionHeader,
} from '../ui';

export function TournamentFormatRulesSection() {
  const navigate = useNavigate();

  const specRows = [
    { label: 'Stage 1 Format', value: '4 Groups · Single Round-Robin (4 players/group)' },
    { label: 'Stage 2 Format', value: '8-Player Single-Elimination Knockout' },
    { label: 'Match Scoring', value: 'Win 1.0 · Draw 0.5 · Loss 0.0' },
    { label: 'Time Control', value: 'To be confirmed prior to Round 1' },
    { label: 'Tie-Break Policy', value: 'To be confirmed in Official Handbook' },
  ];

  return (
    <section
      aria-labelledby="tournament-format-heading"
      className="pb-12 sm:pb-16"
    >
      <Container size="wide" className="space-y-8">
        <SectionHeader
          headingId="tournament-format-heading"
          indexLabel="02 · Format & Rules"
          title="Competition Regulations"
          description="Clear competition stages, scoring standards, and arbiter governance for fair over-the-board and digital play."
          action={
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/rules')}
            >
              Full Rules &amp; Format
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7" padding="lg">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="navy" icon={<Scale className="h-3.5 w-3.5" />}>
                  Official Specifications
                </Badge>
                <span className="font-mono text-xs text-ink-subtle">2026 Edition</span>
              </div>
              <CardTitle className="pt-2">Scoring &amp; Stage Progression</CardTitle>
              <CardDescription>
                Core structural parameters governing group advancement and knockout play.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border-hairline border-y border-border-hairline text-sm">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <dt className="text-ink-muted">{row.label}</dt>
                    <dd className="font-medium text-ink sm:text-right">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card
            surface="navy"
            elevation="elevated"
            padding="lg"
            className="lg:col-span-5 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D7A642]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Fair Play &amp; Conduct</span>
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Standard FIDE-Aligned Conduct
              </h3>
              <p className="text-sm leading-relaxed text-slate-300">
                All participants compete independently without external engine assistance,
                coaching, or unauthorized analysis during active games. Official arbiter
                rulings and full tie-break bylaws are documented on the rules page.
              </p>
            </div>

            <div className="mt-6 border-t border-white/15 pt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-300">Handbook Status: Pending Finalization</span>
              <Button
                variant="gold"
                size="sm"
                leftIcon={<BookOpen className="h-3.5 w-3.5" />}
                onClick={() => navigate('/rules')}
              >
                Read Regulations
              </Button>
            </div>
          </Card>
        </div>
      </Container>
    </section>
  );
}
