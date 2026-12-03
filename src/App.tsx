/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AdminAuthProvider } from './context/AdminAuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { TournamentRealtimeProvider } from './context/TournamentRealtimeContext';
import { AppRouter } from './routes/AppRouter';

export default function App() {
  return (
    <ThemeProvider>
      <AdminAuthProvider>
        <TournamentRealtimeProvider>
          <AppRouter />
        </TournamentRealtimeProvider>
      </AdminAuthProvider>
    </ThemeProvider>
  );
}
