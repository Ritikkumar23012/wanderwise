import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Compass } from 'lucide-react';
import { useTripStore } from '@/store/tripStore';
import { useToast } from '@/hooks/useTheme';
import { useDocumentTitle } from '@/hooks/useCurrency';
import { decodeSnapshot } from '@/utils/share';
import type { TripSnapshot } from '@/types';
import { getDestinationById } from '@/data';
import { registerDestination } from '@/data/liveDestinations';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/Card';

type Status = 'loading' | 'ready' | 'invalid';

export function SharedTripPage() {
  useDocumentTitle('Shared trip');
  const [params] = useSearchParams();
  const { toast } = useToast();
  const loadSnapshot = useTripStore((state) => state.loadSnapshot);
  const token = params.get('trip') ?? '';
  const [snapshot, setSnapshot] = useState<TripSnapshot | null>(null);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    let cancelled = false;
    decodeSnapshot(token).then((decoded) => {
      if (cancelled) return;
      if (!decoded) {
        setStatus('invalid');
        return;
      }
      setSnapshot(decoded);
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!snapshot) return;
    if (snapshot.form.destination) registerDestination(snapshot.form.destination);
    const destination =
      getDestinationById(snapshot.form.destinationId) ?? snapshot.form.destination;
    if (!destination) {
      setStatus('invalid');
      return;
    }
    loadSnapshot(snapshot, null);
    setStatus('ready');
    toast('Shared trip loaded', {
      message: `${destination.name} is ready. Save a copy to keep your edits.`,
    });
    // The snapshot is decoded from the URL and only applied once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot]);

  if (status === 'ready') return <Navigate to="/trip/summary" replace />;

  if (status === 'loading') {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-24 text-center">
        <span className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="mt-4 font-display text-lg font-bold text-ink-900 dark:text-white">
          Unpacking the shared plan…
        </p>
        <p className="mt-1 text-sm text-ink-700/70 dark:text-sand-100/70">
          Restoring the transport, budget and itinerary from the link.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <Card className="border-amber-200 bg-amber-50/60 dark:border-amber-400/25 dark:bg-amber-400/10">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300"
            aria-hidden="true"
          />
          <div>
            <h1 className="font-display text-lg font-bold text-amber-900 dark:text-amber-100">
              This share link is not valid
            </h1>
            <p className="mt-1 text-sm text-amber-900 dark:text-amber-100/90">
              The link may be incomplete, from an older version of WanderWise, or trimmed by the
              app you received it in. Ask the sender for a fresh link, or start your own trip.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink to="/" size="sm">
                Plan a trip
              </ButtonLink>
              <Link
                to="/saved"
                className="inline-flex h-9 items-center rounded-xl px-3 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 dark:text-amber-100 dark:hover:bg-white/10"
              >
                Saved trips
              </Link>
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-6">
        <EmptyState
          icon={Compass}
          title="Prefer to start fresh?"
          headingLevel={2}
          description="You can build the same trip in about two minutes: origin, destination, dates, then compare transport and tune the budget."
          action={
            <ButtonLink to="/" size="lg">
              Open the planner
            </ButtonLink>
          }
        />
      </div>
    </div>
  );
}
