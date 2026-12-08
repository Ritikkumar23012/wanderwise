import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  CalendarDays,
  Copy,
  ExternalLink,
  MapPin,
  Plus,
  Share2,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { getDestinationById } from '@/data';
import { useSavedTripsStore } from '@/store/savedTripsStore';
import { useTripStore } from '@/store/tripStore';
import { useToast } from '@/hooks/useTheme';
import { useDocumentTitle, useCurrency } from '@/hooks/useCurrency';
import type { SavedTrip } from '@/types';
import { formatDateRange, formatDateShort } from '@/utils/date';
import { buildShareUrl, copyText } from '@/utils/share';
import { STYLE_META } from '@/utils/constants';
import { img } from '@/utils/image';
import { Section } from '@/components/ui/Section';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';

function SavedTripCard({
  trip,
  onOpen,
  onDuplicate,
  onShare,
  onDelete,
}: {
  trip: SavedTrip;
  onOpen: () => void;
  onDuplicate: () => void;
  onShare: () => void;
  onDelete: () => void;
}) {
  const { format } = useCurrency();
  const destination = getDestinationById(trip.snapshot.form.destinationId);
  const travelers = trip.snapshot.form.adults + trip.snapshot.form.children;
  const days =
    trip.snapshot.itinerary.length > 0 ? trip.snapshot.itinerary.length : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-ink-900/[0.06] bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift dark:border-white/10 dark:bg-ink-800/85">
      <div className="relative h-40 overflow-hidden">
        <img
          src={img(destination?.heroImage ?? 'wanderwise-trip', 900, 520)}
          alt={destination ? `${destination.name}, ${destination.state}` : trip.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-ink-900/20 to-transparent" />
        <div className="absolute inset-x-3 bottom-3">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="sunset" className="bg-white/15 text-white ring-white/25 backdrop-blur">
              {STYLE_META[trip.snapshot.form.style].label}
            </Badge>
            {destination ? (
              <Badge tone="neutral" className="bg-white/15 text-white ring-white/25 backdrop-blur">
                {destination.name}
              </Badge>
            ) : null}
          </div>
          <h3 className="mt-1.5 font-display text-lg font-bold leading-tight text-white">
            {trip.name}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-700/70 dark:text-sand-100/70">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDateRange(trip.snapshot.form.startDate, trip.snapshot.form.endDate)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {travelers} traveller{travelers > 1 ? 's' : ''}
          </span>
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-sand-50 p-2.5 dark:bg-white/[0.04]">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <Wallet className="h-3 w-3" aria-hidden="true" />
              Budget
            </dt>
            <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">
              {trip.totalCost > 0 ? format(trip.totalCost) : 'Not priced'}
            </dd>
          </div>
          <div className="rounded-xl bg-sand-50 p-2.5 dark:bg-white/[0.04]">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              Plan
            </dt>
            <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">
              {days ? `${days} day${days > 1 ? 's' : ''}` : 'Mood board'}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-[11px] text-ink-700/70 dark:text-sand-100/70">
          Updated {formatDateShort(trip.updatedAt.slice(0, 10))}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={onOpen}
            leftIcon={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
          >
            Open
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onDuplicate}
            leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
          >
            Duplicate
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onShare}
            leftIcon={<Share2 className="h-4 w-4" aria-hidden="true" />}
          >
            Share
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
            aria-label={`Delete ${trip.name}`}
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </article>
  );
}

export function SavedTripsPage() {
  useDocumentTitle('Saved trips');
  const navigate = useNavigate();
  const { toast } = useToast();
  const trips = useSavedTripsStore((state) => state.trips);
  const hydrated = useSavedTripsStore((state) => state.hydrated);
  const hydrate = useSavedTripsStore((state) => state.hydrate);
  const duplicate = useSavedTripsStore((state) => state.duplicate);
  const remove = useSavedTripsStore((state) => state.remove);
  const loadSnapshot = useTripStore((state) => state.loadSnapshot);
  const [pendingDelete, setPendingDelete] = useState<SavedTrip | null>(null);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  const open = (trip: SavedTrip) => {
    loadSnapshot(trip.snapshot, trip.id);
    toast(`Opening ${trip.name}`, { message: 'Every choice is restored exactly as you left it.' });
    navigate('/trip/summary');
  };

  const onDuplicate = (trip: SavedTrip) => {
    const copy = duplicate(trip.id);
    if (!copy) return;
    toast('Trip duplicated', { message: `${copy.name} is ready to edit.` });
  };

  const onShare = async (trip: SavedTrip) => {
    const copied = await copyText(await buildShareUrl(trip.snapshot));
    toast(copied ? 'Share link copied' : 'Could not copy the link', {
      tone: copied ? 'success' : 'error',
      message: copied
        ? 'Anyone with the link can open and edit this plan.'
        : 'Open the trip and use Share from the summary page.',
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Section
        eyebrow="Your library"
        title="Saved trips"
        description="Everything is stored on this device. Open a plan to keep editing, duplicate it for another group, or share it with a link."
        action={
          <ButtonLink to="/" size="sm" leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            New trip
          </ButtonLink>
        }
      >
        {!hydrated ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="animate-pulse">
                <div className="h-36 rounded-2xl bg-sand-100 dark:bg-white/5" />
                <div className="mt-4 h-4 w-2/3 rounded bg-sand-100 dark:bg-white/5" />
                <div className="mt-2 h-3 w-1/2 rounded bg-sand-100 dark:bg-white/5" />
              </Card>
            ))}
          </div>
        ) : trips.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved trips yet"
            description="Plan a trip, tune the budget and itinerary, then hit Save on the summary page. It will show up here."
            action={
              <ButtonLink to="/" size="lg">
                Plan my first trip
              </ButtonLink>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {trips.map((trip) => (
              <SavedTripCard
                key={trip.id}
                trip={trip}
                onOpen={() => open(trip)}
                onDuplicate={() => onDuplicate(trip)}
                onShare={() => void onShare(trip)}
                onDelete={() => setPendingDelete(trip)}
              />
            ))}
          </div>
        )}
      </Section>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete this trip?"
        description={
          pendingDelete
            ? `“${pendingDelete.name}” will be removed from this device. This cannot be undone.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!pendingDelete) return;
                remove(pendingDelete.id);
                setPendingDelete(null);
                toast('Trip deleted', { message: 'The saved plan has been removed.' });
              }}
              leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
            >
              Delete trip
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-700/70 dark:text-sand-100/70">
          You can always plan it again, but the custom budget edits and itinerary order will be
          lost.
        </p>
      </Modal>
    </div>
  );
}
