import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { TripLayout } from '@/components/layout/TripLayout';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';
import { HomePage } from '@/pages/HomePage';
import { TransportPage } from '@/pages/TransportPage';
import { BudgetPage } from '@/pages/BudgetPage';
import { PlacesPage } from '@/pages/PlacesPage';
import { PhotosPage } from '@/pages/PhotosPage';
import { ItineraryPage } from '@/pages/ItineraryPage';
import { SummaryPage } from '@/pages/SummaryPage';
import { SavedTripsPage } from '@/pages/SavedTripsPage';
import { SharedTripPage } from '@/pages/SharedTripPage';

const ExploreIndiaPage = lazy(() =>
  import('@/pages/ExploreIndiaPage').then((module) => ({ default: module.ExploreIndiaPage })),
);

function ExploreFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" role="status" aria-live="polite">
      <div className="h-8 w-48 animate-pulse rounded-full bg-ink-900/10 dark:bg-white/10" />
      <div className="mt-6 h-[380px] animate-pulse rounded-3xl bg-ink-900/5 dark:bg-white/5 sm:h-[480px]" />
      <span className="sr-only">Loading the India map</span>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <EmptyState
        icon={Compass}
        title="This path leads nowhere"
        headingLevel={1}
        description="The page you are looking for does not exist. Head back to the planner and we will get you moving."
        action={
          <ButtonLink to="/" size="lg">
            Back to the planner
          </ButtonLink>
        }
      />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route
          path="explore"
          element={
            <Suspense fallback={<ExploreFallback />}>
              <ExploreIndiaPage />
            </Suspense>
          }
        />
        <Route path="saved" element={<SavedTripsPage />} />
        <Route path="shared" element={<SharedTripPage />} />
        <Route path="trip" element={<TripLayout />}>
          <Route index element={<Navigate to="/trip/transport" replace />} />
          <Route path="transport" element={<TransportPage />} />
          <Route path="budget" element={<BudgetPage />} />
          <Route path="places" element={<PlacesPage />} />
          <Route path="photos" element={<PhotosPage />} />
          <Route path="itinerary" element={<ItineraryPage />} />
          <Route path="summary" element={<SummaryPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
