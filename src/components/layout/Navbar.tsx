import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, Shield, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { BrandLogo, Container } from '../ui';
import type { NavItem } from '../../types/tournament';

export const MAIN_NAV_ITEMS: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Groups', to: '/groups' },
  { label: 'Fixtures', to: '/fixtures' },
  { label: 'Live Matches', to: '/live-matches' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'Players', to: '/players' },
  { label: 'Knockout', to: '/knockout' },
  { label: 'Announcements', to: '/announcements' },
];

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const { isAuthorizedAdmin } = useAdminAuth();
  const adminLinkTarget = isAuthorizedAdmin ? '/admin' : '/admin-login';
  const adminLinkLabel = isAuthorizedAdmin ? 'Admin Panel' : 'Admin Login';

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border-hairline bg-surface/95 backdrop-blur-md shadow-[0_1px_2px_rgba(20,36,58,0.04)] transition-colors duration-200">
      <Container size="wide">
        <div className="flex h-16 items-center justify-between gap-4 xl:gap-8">
          <NavLink
            to="/"
            end
            onClick={closeMenu}
            aria-label="QUAD AI Internal Chess Championship 2026 Home"
            className="inline-flex items-center text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold rounded-sm"
          >
            <BrandLogo />
          </NavLink>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-2.5 xl:gap-4 2xl:gap-5"
          >
            {MAIN_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  [
                    'relative py-1.5 text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150',
                    'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold rounded-sm',
                    isActive
                      ? 'text-ink font-semibold after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold'
                      : 'text-ink-muted hover:text-ink',
                  ].join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center shrink-0">
            <NavLink
              to={adminLinkTarget}
              className={({ isActive }) =>
                [
                  'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs xl:text-[13px] font-semibold whitespace-nowrap shrink-0',
                  'transition-[background-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  'hover:-translate-y-[1px] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                  isActive
                    ? 'bg-navy text-white ring-2 ring-gold ring-offset-2 ring-offset-surface dark:bg-gold dark:text-navy-950'
                    : 'bg-gold text-navy-950 shadow-card hover:bg-gold-hover hover:shadow-card-hover',
                ].join(' ')
              }
            >
              <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{adminLinkLabel}</span>
            </NavLink>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-surface-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </Container>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              aria-hidden="true"
              onClick={closeMenu}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden fixed inset-x-0 top-16 bottom-0 z-30 bg-[#0B1523]/40 backdrop-blur-[2px]"
            />

            <motion.nav
              key="mobile-drawer"
              id="mobile-navigation"
              aria-label="Mobile navigation"
              initial={
                prefersReducedMotion
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: -10 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, y: 0 }
                  : { opacity: 0, y: -10 }
              }
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden absolute inset-x-0 top-full z-40 border-b border-border-hairline bg-surface shadow-card-elevated"
            >
              <Container size="wide" className="py-4">
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {MAIN_NAV_ITEMS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={closeMenu}
                      className={({ isActive }) =>
                        [
                          'flex min-h-11 items-center justify-between rounded-lg px-3.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-surface-muted text-ink font-semibold'
                            : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
                        ].join(' ')
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span>{item.label}</span>
                          {isActive && (
                            <span
                              className="h-2 w-2 rounded-full bg-gold"
                              aria-hidden="true"
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>

                <div className="mt-4 border-t border-border-hairline pt-4">
                  <NavLink
                    to={adminLinkTarget}
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      [
                        'flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors',
                        isActive
                          ? 'bg-navy text-white ring-2 ring-gold dark:bg-gold dark:text-navy-950'
                          : 'bg-gold text-navy-950 hover:bg-gold-hover',
                      ].join(' ')
                    }
                  >
                    <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{adminLinkLabel}</span>
                  </NavLink>
                </div>
              </Container>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
