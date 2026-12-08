import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  CalendarDays,
  MapPin,
  MapPinned,
  Route,
  Sparkles,
  Sunrise,
  Wallet,
  Wand2,
} from 'lucide-react';
import type { Destination } from '@/types';
import { destinations as allDestinations, places, photoSpots } from '@/data';
import { indiaPlaceCount, indiaStates } from '@/data/indiaStates';
import { useDestinations } from '@/hooks/useDestinations';
import { useTripStore } from '@/store/tripStore';
import { useDocumentTitle } from '@/hooks/useCurrency';
import { useToast } from '@/hooks/useTheme';
import { TripPlannerForm } from '@/components/trip/TripPlannerForm';
import { PopularDestinations } from '@/components/trip/PopularDestinations';
import { Section } from '@/components/ui/Section';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Badge } from '@/components/ui/Badge';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { img } from '@/utils/image';

const FEATURES = [
  {
    icon: Route,
    title: 'Every way to get there',
    body: 'Flight, train, bus, cab or bike — with step-by-step directions, last-mile costs and a recommended option.',
  },
  {
    icon: Wallet,
    title: 'A budget that adds up',
    body: 'Live sliders and charts for stay, food, transport, activities and a 10% emergency buffer.',
  },
  {
    icon: MapPin,
    title: 'Places worth the detour',
    body: 'Nearby attractions filtered by distance, category, entry fee and whether they work for families.',
  },
  {
    icon: Camera,
    title: 'Photo spots, mapped',
    body: 'Golden-hour timings, crowd levels, tripod rules and pro tips for the angle that actually works.',
  },
  {
    icon: CalendarDays,
    title: 'A day-by-day plan',
    body: 'Drag stops into a sensible order, flag overpacked days and pack with a destination-aware checklist.',
  },
  {
    icon: Sparkles,
    title: 'One shareable dashboard',
    body: 'Save, duplicate, print or share the complete plan with everyone in the group.',
  },
];

const HOW_IT_WORKS = [
  {
    title: 'Tell us the basics',
    body: 'Starting city, destination, dates, travellers, style and what you love doing.',
  },
  {
    title: 'Compare and tune',
    body: 'Pick how to reach, then adjust the budget until it feels right. Everything recalculates live.',
  },
  {
    title: 'Save and share',
    body: 'Reorder the itinerary, check the weather and send the whole plan in one link.',
  },
];

function scrollToPlanner() {
  const node = document.getElementById('planner');
  node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function HomePage() {
  useDocumentTitle('Plan the whole trip');
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: destinations, loading } = useDestinations();
  const draft = useTripStore((state) => state.draft);
  const trip = useTripStore((state) => state.trip);
  const setDraft = useTripStore((state) => state.setDraft);

  const available = destinations ?? allDestinations;
  const formDestinations = draft.destination
    ? [draft.destination, ...available.filter((item) => item.id !== draft.destination?.id)]
    : available;

  const onSelectDestination = (destination: Destination) => {
    setDraft({
      destinationId: destination.id,
      destination: undefined,
      destinationCoords: destination.coords,
    });
    toast(`${destination.name} selected`, {
      message: 'Now add your dates and travel style.',
    });
    scrollToPlanner();
  };

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-sand-100 via-sand-50 to-sand-50 dark:from-ink-800 dark:via-ink-900 dark:to-ink-900" />
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-300/25 blur-3xl dark:bg-brand-500/10" />
        <div className="absolute -right-20 top-32 h-80 w-80 rounded-full bg-sunset-300/25 blur-3xl dark:bg-sunset-500/10" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:px-8 lg:pt-20">
          <div>
            <Badge tone="sunset" size="md" icon={<Wand2 className="h-3.5 w-3.5" />}>
              AI-style tour guide · no sign-up
            </Badge>
            <h1 className="mt-5 max-w-2xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink-900 dark:text-white sm:text-5xl lg:text-6xl">
              The whole trip,
              <span className="block bg-gradient-to-r from-brand-700 via-brand-500 to-sunset-500 bg-clip-text text-transparent dark:from-brand-300 dark:via-brand-400 dark:to-sunset-400">
                planned in one place.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-700/70 dark:text-sand-100/70 sm:text-lg">
              Pin any place on the map — or use your current location — and WanderWise works out
              how to get there, what it will cost, what to see nearby and where to take the best
              photos, then turns it into a day-by-day itinerary you can actually follow.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                onClick={scrollToPlanner}
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                {draft.destinationId ? 'Continue planning' : 'Plan my trip'}
              </Button>
              {trip ? (
                <ButtonLink to="/trip/summary" variant="secondary" size="lg">
                  Open trip dashboard
                </ButtonLink>
              ) : (
                <Button
                  variant="ghost"
                  size="lg"
                  onClick={() =>
                    document.getElementById('popular')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  Browse destinations
                </Button>
              )}
            </div>
            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-3 border-t border-ink-900/10 pt-5 dark:border-white/10">
              {[
                { label: 'Destinations', value: `${allDestinations.length}` },
                { label: 'Nearby places', value: `${places.length}` },
                { label: 'Photo spots', value: `${photoSpots.length}` },
              ].map((stat) => (
                <div key={stat.label}>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-700/70 dark:text-sand-100/70">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-extrabold text-ink-900 dark:text-white">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="grid grid-cols-5 grid-rows-6 gap-3">
              <div className="relative col-span-3 row-span-4 overflow-hidden rounded-4xl shadow-lift">
                <img
                  src={img('ww-hero-hawa', 900, 1200)}
                  alt="Jaipur's Hawa Mahal glowing in the morning light"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-900/45 to-transparent" />
                <div className="absolute bottom-3 left-3 rounded-2xl bg-white/90 px-3 py-2 backdrop-blur dark:bg-ink-900/85">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                    Golden hour
                  </p>
                  <p className="font-display text-sm font-bold text-ink-900 dark:text-white">
                    Hawa Mahal · 6:14 AM
                  </p>
                </div>
              </div>
              <div className="col-span-2 row-span-3 overflow-hidden rounded-4xl shadow-card">
                <img
                  src={img('ww-hero-goa', 700, 900)}
                  alt="A quiet beach in Goa at sunset"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="relative col-span-2 row-span-3 overflow-hidden rounded-4xl shadow-card">
                <img
                  src={img('ww-hero-manali', 700, 900)}
                  alt="Cedar forests and snow peaks around Manali"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-900/50 to-transparent" />
                <p className="absolute bottom-3 left-3 text-xs font-bold text-white">
                  Manali · 4 days
                </p>
              </div>
            </div>
            <div className="absolute -left-3 top-8 hidden rounded-2xl border border-ink-900/[0.06] bg-white/95 p-3 shadow-lift backdrop-blur dark:border-white/10 dark:bg-ink-800/95 sm:block">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                <Wallet className="h-3 w-3" aria-hidden="true" />
                Trip budget
              </p>
              <p className="mt-1 font-display text-lg font-extrabold text-ink-900 dark:text-white">
                ₹42,800
              </p>
              <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                ₹14,267 per person
              </p>
            </div>
            <div className="absolute -right-2 bottom-10 hidden rounded-2xl border border-ink-900/[0.06] bg-white/95 p-3 shadow-lift backdrop-blur dark:border-white/10 dark:bg-ink-800/95 sm:block">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                <Sunrise className="h-3 w-3" aria-hidden="true" />
                Best photo window
              </p>
              <p className="mt-1 text-sm font-bold text-ink-900 dark:text-white">
                Sunrise · low crowd
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="planner" className="relative z-10 -mt-4 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <TripPlannerForm destinations={formDestinations} />
        </div>
      </section>

      <section className="px-4 pb-4 sm:px-6 lg:px-8" aria-labelledby="explore-india-teaser">
        <div className="mx-auto max-w-7xl">
          <Link
            to="/explore"
            className="group flex w-full items-center justify-between gap-4 rounded-3xl border border-brand-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-brand-500/25 dark:bg-ink-800/70 sm:p-5"
          >
            <span className="flex min-w-0 items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md shadow-brand-700/20">
                <MapPinned className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span
                  id="explore-india-teaser"
                  className="block font-display text-base font-extrabold text-ink-900 dark:text-white sm:text-lg"
                >
                  Explore India, state by state
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-ink-700/70 dark:text-sand-100/70 sm:text-sm">
                  {indiaStates.length} states and union territories, {indiaPlaceCount} handpicked
                  places, and a live trip from any gateway city.
                </span>
              </span>
            </span>
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-4 py-2 text-xs font-bold text-brand-700 transition group-hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-200 sm:inline-flex">
              Open the map
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>

      <div id="popular" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Section
          eyebrow="Start with a place"
          title="Popular right now"
          description="Three very different trips, all within reach. Pick one to prefill the planner."
          action={
            <span className="hidden text-xs font-medium text-ink-700/70 dark:text-sand-100/70 sm:block">
              Swipe or use the arrows
            </span>
          }
        >
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : (
            <PopularDestinations destinations={available} onSelect={onSelectDestination} />
          )}
        </Section>
      </div>

      <section className="bg-white/70 py-16 dark:bg-white/[0.02]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Section
            eyebrow="How it works"
            title="From a blank page to a saved itinerary"
            description="Three passes, each one replaces a dozen browser tabs."
          >
            <ol className="grid gap-5 md:grid-cols-3">
              {HOW_IT_WORKS.map((step, index) => (
                <li
                  key={step.title}
                  className="relative rounded-3xl border border-ink-900/[0.06] bg-sand-50/80 p-5 dark:border-white/10 dark:bg-ink-800/60"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 font-display text-sm font-extrabold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-ink-900 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm text-ink-700/70 dark:text-sand-100/70">{step.body}</p>
                </li>
              ))}
            </ol>
          </Section>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Section
          eyebrow="Everything included"
          title="One guide for the parts that usually get lost"
          description="Transport, money, places, photos and the day plan share the same trip state. Change one input and the rest follows."
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-3xl border border-ink-900/[0.06] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card dark:border-white/10 dark:bg-ink-800/70"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-ink-900 dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-1 text-sm text-ink-700/70 dark:text-sand-100/70">{feature.body}</p>
                </div>
              );
            })}
          </div>
        </Section>
      </div>

      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-4xl bg-gradient-to-br from-brand-800 via-brand-700 to-ink-900 px-6 py-12 text-white shadow-lift sm:px-10">
          <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-sunset-500/25 blur-3xl" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-sunset-300">
              Ready when you are
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Your next trip is three inputs away.
            </h2>
            <p className="mt-3 text-sm text-white/90 sm:text-base">
              No accounts, no ads. Just a planner that does the boring parts so you can argue
              about which sunset to catch.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="accent" size="lg" onClick={scrollToPlanner}>
                Start planning
              </Button>
              <ButtonLink
                to="/saved"
                variant="secondary"
                size="lg"
                className="bg-white/10 text-white ring-white/20 hover:bg-white/20 dark:bg-white/10"
              >
                View saved trips
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-900/[0.06] px-4 py-8 dark:border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 text-xs text-ink-700/70 dark:text-sand-100/70">
          <p>
            <span className="font-display font-bold text-ink-900 dark:text-white">WanderWise</span>{' '}
            — plan around any point on the map with live places, photos, weather and road distances.
            Map data © OpenStreetMap contributors.
          </p>
          <button
            type="button"
            onClick={() => navigate('/saved')}
            className="hover:text-brand-700 dark:hover:text-brand-300"
          >
            Saved trips
          </button>
        </div>
      </footer>
    </div>
  );
}
