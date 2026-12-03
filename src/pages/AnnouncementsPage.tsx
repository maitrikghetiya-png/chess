import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Megaphone } from 'lucide-react';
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

export function AnnouncementsPage() {
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();
  const announcements = snapshot?.announcements ?? [];

  return (
    <Container size="narrow" className="py-10 sm:py-14 space-y-8">
      <div className="space-y-3">
        <Badge variant="neutral" icon={<Megaphone className="h-3.5 w-3.5" />}>
          Announcements
        </Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          Tournament Announcements
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Official organizer notices, schedule updates, and arbiter bulletins.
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

      {announcements.length > 0 ? (
        <div className="space-y-4">
          {announcements.map((item) => (
            <Card key={item.id} padding="lg">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <Badge variant="gold">{item.category}</Badge>
                  {item.publishedAt && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted">
                      <CalendarDays className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                      <span>
                        {new Intl.DateTimeFormat('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        }).format(new Date(item.publishedAt))}
                      </span>
                    </span>
                  )}
                </div>
                <CardTitle>{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-ink-muted leading-relaxed">{item.summary}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card padding="lg" chessPattern>
          <CardHeader>
            <CardTitle>No Bulletins Published</CardTitle>
            <CardDescription>
              Official championship notices will be posted here.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm text-ink-muted leading-relaxed">
              Check back here for registration deadlines, pairing releases, and venue updates
              from the tournament organizing committee.
            </p>
            <Link to="/">
              <Button variant="outline" size="md" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </Container>
  );
}
