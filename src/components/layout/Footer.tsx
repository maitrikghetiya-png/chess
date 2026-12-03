import { Link, NavLink } from 'react-router-dom';
import { Moon, Shield, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { BrandLogo, Button, Container } from '../ui';
import { MAIN_NAV_ITEMS } from './Navbar';

const SECONDARY_LINKS = [
  { label: 'Spectator TV Display', to: '/spectator' },
  { label: 'Rules & Format', to: '/rules' },
  { label: 'Design System', to: '/design-system' },
];

export function Footer() {
  const { theme, toggleTheme } = useTheme();

  return (
    <footer className="border-t border-border-hairline bg-surface py-12 text-sm text-ink-muted transition-colors duration-200">
      <Container size="wide">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-3">
            <Link
              to="/"
              className="inline-flex items-center text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold rounded-sm"
            >
              <BrandLogo />
            </Link>
            <p className="text-sm font-semibold text-ink">
              QUAD AI Internal Chess Championship 2026
            </p>
            <p className="max-w-md text-xs leading-relaxed text-ink-muted">
              Official university internal chess championship portal for groups, fixtures,
              live matches, standings, knockout brackets, and tournament announcements.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                Tournament
              </p>
              <nav aria-label="Tournament footer links" className="flex flex-col gap-2">
                {MAIN_NAV_ITEMS.slice(0, 4).map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `text-xs transition-colors whitespace-nowrap ${
                        isActive
                          ? 'font-semibold text-ink underline decoration-gold underline-offset-4'
                          : 'font-medium text-ink-muted hover:text-ink'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                Competition
              </p>
              <nav aria-label="Competition footer links" className="flex flex-col gap-2">
                {MAIN_NAV_ITEMS.slice(4).map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) =>
                      `text-xs transition-colors whitespace-nowrap ${
                        isActive
                          ? 'font-semibold text-ink underline decoration-gold underline-offset-4'
                          : 'font-medium text-ink-muted hover:text-ink'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="space-y-3 col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                Portal & Access
              </p>
              <nav aria-label="Portal footer links" className="flex flex-col gap-2">
                {SECONDARY_LINKS.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) =>
                      `text-xs transition-colors whitespace-nowrap ${
                        isActive
                          ? 'font-semibold text-ink underline decoration-gold underline-offset-4'
                          : 'font-medium text-ink-muted hover:text-ink'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
                <NavLink
                  to="/admin-login"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
                      isActive
                        ? 'font-semibold text-ink underline decoration-gold underline-offset-4'
                        : 'font-semibold text-navy hover:text-navy-hover dark:text-gold dark:hover:text-gold-hover'
                    }`
                  }
                >
                  <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Admin Login</span>
                </NavLink>
              </nav>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-border-hairline pt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p>© 2026 QUAD AI. All rights reserved.</p>
            <span aria-hidden="true">·</span>
            <p className="font-mono tabular-nums">Season 2026</p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            leftIcon={
              theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-gold" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )
            }
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? 'Light Surface' : 'Dark Surface'}
          </Button>
        </div>
      </Container>
    </footer>
  );
}
