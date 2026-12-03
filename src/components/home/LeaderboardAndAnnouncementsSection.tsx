import { useNavigate } from 'react-router-dom';
import { ArrowRight, Megaphone, Trophy } from 'lucide-react';
import {
  LEADERBOARD_ENTRIES,
  TOURNAMENT_ANNOUNCEMENTS,
} from '../../data/tournamentState';
import type { AnnouncementItem, LeaderboardEntry } from '../../types/tournament';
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

export interface LeaderboardAndAnnouncementsSectionProps {
  entries?: LeaderboardEntry[];
  announcements?: AnnouncementItem[];
}

export function LeaderboardAndAnnouncementsSection({
  entries = LEADERBOARD_ENTRIES,
  announcements = TOURNAMENT_ANNOUNCEMENTS,
}: LeaderboardAndAnnouncementsSectionProps) {
  const navigate = useNavigate();

  return (
    <section aria-labelledby="standings-bulletins-heading" className="pb-12 sm:pb-16">
      <Container size="wide" className="space-y-8">
        <SectionHeader
          headingId="standings-bulletins-heading"
          indexLabel="06 & 07 · Standings & Bulletins"
          title="Leaderboard Preview &amp; Announcements"
          description="Live championship points standing alongside official committee bulletins and schedule notices."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card padding="lg" className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="gold" icon={<Trophy className="h-3.5 w-3.5" />}>
                    06 · Top Leaderboard Preview
                  </Badge>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    Top 8 Qualify
                  </span>
                </div>
                <CardTitle className="pt-2">Championship Standings</CardTitle>
              </CardHeader>

              <CardContent>
                {entries.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border-hairline text-xs uppercase tracking-wider text-ink-muted">
                          <th className="py-2.5 pr-4 font-semibold">Rank</th>
                          <th className="py-2.5 pr-4 font-semibold">Player</th>
                          <th className="py-2.5 pr-4 font-semibold">Group</th>
                          <th className="py-2.5 pr-4 font-semibold text-right">Played</th>
                          <th className="py-2.5 font-semibold text-right">Points</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-hairline">
                        {entries.slice(0, 5).map((row) => (
                          <tr key={`${row.rank}-${row.playerName}`}>
                            <td className="py-3 pr-4 font-mono text-xs font-semibold tabular-nums text-ink">
                              #{row.rank}
                            </td>
                            <td className="py-3 pr-4 font-medium text-ink">{row.playerName}</td>
                            <td className="py-3 pr-4 font-mono text-xs text-ink-muted">
                              Group {row.groupCode}
                            </td>
                            <td className="py-3 pr-4 font-mono text-xs tabular-nums text-right text-ink-muted">
                              {row.played}
                            </td>
                            <td className="py-3 font-mono text-sm font-bold tabular-nums text-right text-ink">
                              {row.points.toFixed(1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
                    title="Leaderboard awaiting Round 1"
                    description="Rankings, match points, and group qualification spots will appear once the first official round is completed."
                  />
                )}
              </CardContent>
            </div>

            <CardFooter>
              <span className="text-xs text-ink-muted">
                {entries.length === 0 ? '0 Entries Ranked' : `Showing Top ${Math.min(entries.length, 5)}`}
              </span>
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/leaderboard')}
              >
                Full Leaderboard
              </Button>
            </CardFooter>
          </Card>

          <Card padding="lg" className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="navy" icon={<Megaphone className="h-3.5 w-3.5" />}>
                    07 · Tournament Announcements
                  </Badge>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {announcements.length} Notices
                  </span>
                </div>
                <CardTitle className="pt-2">Official Bulletins</CardTitle>
              </CardHeader>

              <CardContent>
                {announcements.length > 0 ? (
                  <ul className="divide-y divide-border-hairline border-y border-border-hairline">
                    {announcements.slice(0, 3).map((item) => (
                      <li key={item.id} className="py-3 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                          <span>{item.category}</span>
                          <span className="font-mono tabular-nums">{item.publishedAt}</span>
                        </div>
                        <p className="text-sm font-semibold text-ink">{item.title}</p>
                        <p className="text-xs text-ink-muted leading-relaxed">{item.summary}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={<Megaphone className="h-5 w-5" aria-hidden="true" />}
                    title="No announcements posted yet"
                    description="Official organizer bulletins, registration windows, and venue confirmations will be published here."
                  />
                )}
              </CardContent>
            </div>

            <CardFooter>
              <span className="text-xs text-ink-muted">
                {announcements.length === 0 ? 'Feed Up to Date' : 'Committee Notices'}
              </span>
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/announcements')}
              >
                All Announcements
              </Button>
            </CardFooter>
          </Card>
        </div>
      </Container>
    </section>
  );
}
