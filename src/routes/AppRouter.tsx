import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '../components/layout';
import { ProtectedAdminRoute } from '../components/auth/ProtectedAdminRoute';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { AdminLoginPage } from '../pages/AdminLoginPage';
import { AnnouncementsPage } from '../pages/AnnouncementsPage';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { FixturesPage } from '../pages/FixturesPage';
import { GroupsPage } from '../pages/GroupsPage';
import { HomePage } from '../pages/HomePage';
import { KnockoutPage } from '../pages/KnockoutPage';
import { LeaderboardPage } from '../pages/LeaderboardPage';
import { LiveMatchesPage } from '../pages/LiveMatchesPage';
import { MatchDetailPage } from '../pages/MatchDetailPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { PlayerDetailPage } from '../pages/PlayerDetailPage';
import { PlayersPage } from '../pages/PlayersPage';
import { RulesPage } from '../pages/RulesPage';
import { SchedulePage } from '../pages/SchedulePage';
import { SpectatorDisplayPage } from '../pages/SpectatorDisplayPage';
import { StandingsPage } from '../pages/StandingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/groups" element={<GroupsPage />} />
          <Route path="/fixtures" element={<FixturesPage />} />
          <Route path="/fixtures/:fixtureId" element={<MatchDetailPage />} />
          <Route path="/live-matches" element={<LiveMatchesPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/spectator" element={<SpectatorDisplayPage />} />
          <Route path="/players" element={<PlayersPage />} />
          <Route path="/players/:playerId" element={<PlayerDetailPage />} />
          <Route path="/knockout" element={<KnockoutPage />} />
          <Route path="/announcements" element={<AnnouncementsPage />} />
          <Route path="/admin-login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminDashboardPage />
              </ProtectedAdminRoute>
            }
          />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="/design-system" element={<DesignSystemPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/standings" element={<StandingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
