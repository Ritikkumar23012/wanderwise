import { NavLink, Link } from 'react-router-dom';
import { Bookmark, Compass, MapPinned, Plus } from 'lucide-react';
import { useTripStore } from '@/store/tripStore';
import { getDestinationById } from '@/data';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { cn } from '@/utils/cn';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-full px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
    isActive
      ? 'bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-100'
      : 'text-ink-700/70 hover:bg-ink-900/5 hover:text-ink-900 dark:text-sand-100/70 dark:hover:bg-white/10 dark:hover:text-white',
  );

export function TopNav() {
  const trip = useTripStore((state) => state.trip);
  const destination = getDestinationById(trip?.destinationId);

  return (
    <header className="sticky top-0 z-50 border-b border-ink-900/[0.06] bg-sand-50/85 backdrop-blur-xl dark:border-white/[0.08] dark:bg-ink-900/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-lg shadow-brand-700/20">
            <Compass className="h-5 w-5 transition-transform duration-500 group-hover:rotate-45" aria-hidden="true" />
          </span>
          <span className="leading-none">
            <span className="block font-display text-lg font-extrabold tracking-tight text-ink-900 dark:text-white">
              WanderWise
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-700/70 dark:text-sand-100/70 sm:block">
              Plan the whole trip
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/explore" className={linkClass}>
            <span className="inline-flex items-center gap-1.5">
              <MapPinned className="h-4 w-4" aria-hidden="true" />
              Explore India
            </span>
          </NavLink>
          <NavLink to="/saved" className={linkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              Saved trips
            </span>
          </NavLink>
          {trip ? (
            <NavLink to="/trip/summary" className={linkClass}>
              Trip dashboard
            </NavLink>
          ) : null}
        </nav>

        <div className="flex items-center gap-2">
          {trip && destination ? (
            <Link
              to="/trip/summary"
              className="hidden items-center gap-2 rounded-full border border-ink-900/10 bg-white/70 px-3 py-1.5 text-xs font-semibold text-ink-800 transition hover:border-brand-400 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-sand-100 dark:hover:border-brand-400 dark:hover:text-brand-200 sm:flex"
            >
              <span className="h-2 w-2 rounded-full bg-sunset-500" aria-hidden="true" />
              {destination.name}
            </Link>
          ) : (
            <Link
              to="/#planner"
              className="hidden items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-700 sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New trip
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
