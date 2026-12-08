import { Link, Outlet, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  CalendarDays,
  Camera,
  ClipboardList,
  Compass,
  MapPin,
  Pencil,
  Route as RouteIcon,
  Wallet,
} from 'lucide-react';
import { getDestinationById } from '@/data';
import { useTripStore } from '@/store/tripStore';
import { TRIP_STEPS, STYLE_META } from '@/utils/constants';
import { formatDateRange } from '@/utils/date';
import { img } from '@/utils/image';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/utils/cn';

const STEP_ICONS: Record<string, LucideIcon> = {
  route: RouteIcon,
  wallet: Wallet,
  'map-pin': MapPin,
  camera: Camera,
  calendar: CalendarDays,
  clipboard: ClipboardList,
};

function TripGate() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <EmptyState
        icon={Compass}
        title="No trip planned yet"
        description="Tell us where you are starting from, where you want to go and when. WanderWise will build the transport, budget and itinerary around it."
        action={
          <ButtonLink
            to="/"
            size="lg"
            leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
          >
            Plan a trip
          </ButtonLink>
        }
      />
    </div>
  );
}

export function TripLayout() {
  const trip = useTripStore((state) => state.trip);
  const location = useLocation();
  const destination = getDestinationById(trip?.destinationId);

  if (!trip || !destination) return <TripGate />;

  const travelers = trip.adults + trip.children;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-ink-900/[0.06] dark:border-white/10">
        <img
          src={img(destination.heroImage, 1800, 700)}
          alt={`${destination.name}, ${destination.state}`}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-900/90 via-ink-900/75 to-ink-900/25" />
        <div className="relative mx-auto max-w-7xl px-4 py-7 text-white sm:px-6 sm:py-9 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="sunset">{STYLE_META[trip.style].label} trip</Badge>
                <Badge tone="brand">{travelers} traveller{travelers > 1 ? 's' : ''}</Badge>
                <Badge tone="neutral">{trip.currency}</Badge>
                {destination.live || destination.meta?.source === 'live' ? (
                  <Badge
                    tone="success"
                    title={`Live from ${destination.meta?.providers.join(', ') ?? 'public data sources'} · refreshed ${new Date(
                      destination.meta?.updatedAt ?? Date.now(),
                    ).toLocaleString()}`}
                  >
                    Live guide
                  </Badge>
                ) : null}
              </div>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                {destination.name}
                <span className="ml-2 text-lg font-medium text-white/90">{destination.state}</span>
              </h1>
              <p className="mt-1 text-sm text-white/90">
                {formatDateRange(trip.startDate, trip.endDate)} · from {trip.origin}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink
                to="/"
                variant="secondary"
                size="sm"
                leftIcon={<Pencil className="h-4 w-4" aria-hidden="true" />}
              >
                Edit trip
              </ButtonLink>
              <ButtonLink
                to="/trip/summary"
                variant="accent"
                size="sm"
                leftIcon={<ClipboardList className="h-4 w-4" aria-hidden="true" />}
              >
                Trip summary
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <div className="sticky top-16 z-40 border-b border-ink-900/[0.06] bg-sand-50/90 backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/90">
        <nav
          aria-label="Trip planning steps"
          className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8"
        >
          {TRIP_STEPS.map((step) => {
            const Icon = STEP_ICONS[step.icon] ?? Compass;
            const active = location.pathname === step.path;
            return (
              <Link
                key={step.path}
                to={step.path}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                  active
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-700/25'
                    : 'text-ink-700/70 hover:bg-ink-900/5 hover:text-ink-900 dark:text-sand-100/70 dark:hover:bg-white/10 dark:hover:text-white',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{step.label}</span>
                <span className="sm:hidden">{step.short}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </div>
    </div>
  );
}
