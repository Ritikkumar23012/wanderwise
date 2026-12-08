import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, MapPin, Route as RouteIcon } from 'lucide-react';
import { getDestinationById } from '@/data';
import { useTripStore } from '@/store/tripStore';
import { useTransport } from '@/hooks/useTransport';
import { useToast } from '@/hooks/useTheme';
import { useDocumentTitle, useCurrency } from '@/hooks/useCurrency';
import { selectedOptions } from '@/services/transportService';
import { applyTransportSelection } from '@/services/budgetService';
import { travelersCount } from '@/utils/budget';
import type { TransportOption } from '@/types';
import { Section } from '@/components/ui/Section';
import { Tabs } from '@/components/ui/Tabs';
import { Badge } from '@/components/ui/Badge';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Card, CardHeader } from '@/components/ui/Card';
import { TransportCard } from '@/components/transport/TransportCard';
import {
  LocalTransportCard,
  SelectedTransportSummary,
} from '@/components/transport/SelectedTransportSummary';

type TabId = 'going' | 'return' | 'local';

export function TransportPage() {
  useDocumentTitle('How to reach');
  const trip = useTripStore((state) => state.trip);
  const budgetItems = useTripStore((state) => state.budgetItems);
  const selectedTransport = useTripStore((state) => state.selectedTransport);
  const setSelectedTransport = useTripStore((state) => state.setSelectedTransport);
  const setBudgetItems = useTripStore((state) => state.setBudgetItems);
  const { toast } = useToast();
  const { format } = useCurrency();
  const [tab, setTab] = useState<TabId>('going');

  const destination = getDestinationById(trip?.destinationId);
  const planState = useTransport(
    destination,
    trip?.origin ?? '',
    trip?.style ?? 'standard',
    trip?.adults ?? 2,
    trip?.children ?? 0,
    trip?.originCoords,
  );
  const plan = planState.data;
  const travelers = trip ? travelersCount(trip) : 2;

  useEffect(() => {
    if (plan && !selectedTransport) {
      setSelectedTransport({
        goingId: plan.recommendedGoingId,
        returnId: plan.recommendedReturnId,
      });
    }
  }, [plan, selectedTransport, setSelectedTransport]);

  if (!trip || !destination) return null;

  const chosen = plan ? selectedOptions(plan, selectedTransport) : null;

  const choose = (option: TransportOption) => {
    if (!plan) return;
    const next = {
      goingId: option.direction === 'going' ? option.id : chosen?.going.id ?? plan.recommendedGoingId,
      returnId: option.direction === 'return' ? option.id : chosen?.returning.id ?? plan.recommendedReturnId,
    };
    setSelectedTransport(next);
    if (budgetItems) {
      const applied = selectedOptions(plan, next);
      setBudgetItems(applyTransportSelection(budgetItems, applied.going, applied.returning, travelers));
    }
    toast(`${option.label} selected`, {
      message:
        option.direction === 'going'
          ? `Your outward journey is now ${format(option.priceMin)}–${format(option.priceMax)}. Budget updated.`
          : 'Your return journey is set. The budget has been updated to match.',
    });
  };

  const going = plan
    ? [...plan.going].sort((a, b) => Number(b.recommended) - Number(a.recommended))
    : [];
  const returning = plan
    ? [...plan.returning].sort((a, b) => Number(b.recommended) - Number(a.recommended))
    : [];

  return (
    <div className="space-y-6">
      <Section
        eyebrow={`${plan?.origin ?? trip.origin} → ${destination.name}`}
        title="How do you want to get there?"
        description="Compare every mode on time, cost and comfort. Every option includes the full door-to-door route, including the last mile."
        action={
          <Badge tone="brand" size="md" icon={<RouteIcon className="h-3.5 w-3.5" />}>
            {plan ? `≈ ${plan.distanceKm} km each way` : 'Calculating distance'}
          </Badge>
        }
      />

      {plan?.routeMeta ? (
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-700/70 dark:text-sand-100/70">
          <Badge tone="success">Live road route</Badge>
          {plan.routeMeta.distanceKm} km · about{' '}
          {Math.round(plan.routeMeta.durationMinutes / 60)} h{' '}
          {plan.routeMeta.durationMinutes % 60} min by road, updated{' '}
          {new Date(plan.routeMeta.updatedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
          .
        </p>
      ) : null}

      {planState.loading ? (
        <SkeletonRows count={5} />
      ) : planState.error ? (
        <ErrorState message={planState.error} onRetry={planState.reload} />
      ) : plan && chosen ? (
        <>
          {!plan.originKnown ? (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-100">
              <Compass className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <span className="font-bold">We could not locate “{plan.origin}” exactly.</span>{' '}
                Distances are estimated from a default. Go back and use “Pin starting point” on
                the map for real road distance, fares and timings.
              </p>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-4">
              <Tabs
                ariaLabel="Transport direction"
                value={tab}
                onChange={(id) => setTab(id as TabId)}
                items={[
                  { id: 'going', label: 'Going', icon: ArrowRight, count: going.length },
                  { id: 'return', label: 'Return', icon: ArrowLeft, count: returning.length },
                  { id: 'local', label: 'Local', icon: MapPin, count: plan.local.length },
                ]}
              />

              {tab === 'local' ? (
                <LocalTransportCard local={plan.local} cityNote={plan.hubs.cityNote} />
              ) : (
                <div className="space-y-3">
                  {(tab === 'going' ? going : returning).map((option) => (
                    <TransportCard
                      key={option.id}
                      option={option}
                      travelers={travelers}
                      selected={
                        option.id ===
                        (tab === 'going' ? chosen.going.id : chosen.returning.id)
                      }
                      onSelect={choose}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-5 lg:sticky lg:top-36 lg:self-start">
              <SelectedTransportSummary
                plan={plan}
                going={chosen.going}
                returning={chosen.returning}
                travelers={travelers}
              />
              <Card>
                <CardHeader
                  icon={<Compass className="h-5 w-5" aria-hidden="true" />}
                  title={`${destination.name} arrival notes`}
                  description={plan.hubs.cityNote}
                />
                <dl className="mt-4 space-y-3 text-xs">
                  <div>
                    <dt className="font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                      Airport
                    </dt>
                    <dd className="mt-0.5 text-ink-800 dark:text-sand-100">
                      {plan.hubs.airport}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                      Railway station
                    </dt>
                    <dd className="mt-0.5 text-ink-800 dark:text-sand-100">
                      {plan.hubs.railhead}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                      Bus stand
                    </dt>
                    <dd className="mt-0.5 text-ink-800 dark:text-sand-100">{plan.hubs.busStand}</dd>
                  </div>
                </dl>
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
