import { Link, Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '@/components/layout/BottomNav';
import { PageTransition } from '@/components/layout/PageTransition';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { SkipLink } from '@/components/layout/SkipLink';
import { TopNav } from '@/components/layout/TopNav';
import { Toaster } from '@/components/ui/Toaster';

export function AppShell() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="min-h-screen bg-sand-50 text-ink-900 dark:bg-ink-900 dark:text-sand-50">
      <SkipLink />
      <TopNav />
      <ScrollToTop />
      <main id="main-content" className="pb-24 md:pb-0">
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </main>
      {!isHome ? (
        <footer className="border-t border-ink-900/[0.06] px-4 py-8 dark:border-white/10 md:pb-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs text-ink-700/70 dark:text-sand-100/70">
            <p>
              <span className="font-display font-bold text-ink-900 dark:text-white">WanderWise</span>{' '}
              — plan the whole trip, not just the flights.
            </p>
            <div className="flex gap-4">
              <Link to="/" className="hover:text-brand-700 dark:hover:text-brand-300">
                Plan a trip
              </Link>
              <Link to="/saved" className="hover:text-brand-700 dark:hover:text-brand-300">
                Saved trips
              </Link>
            </div>
          </div>
        </footer>
      ) : null}
      <BottomNav />
      <Toaster />
    </div>
  );
}
