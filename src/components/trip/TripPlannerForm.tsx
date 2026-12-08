import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Compass,
  MapPin,
  MapPinned,
  Navigation,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Destination, GeocodeResult, Interest, TravelStyle } from '@/types';
import { INTEREST_META, STYLE_META } from '@/utils/constants';
import { addDaysISO, formatDateRange, nightsBetween, todayISO, tripDays } from '@/utils/date';
import { useTripStore, makeTrip } from '@/store/tripStore';
import { useToast } from '@/hooks/useTheme';
import { getLiveDestination } from '@/services/destinationService';
import { buildEstimatedDestination } from '@/services/liveFallback';
import { isLiveDestination, registerDestination } from '@/data/liveDestinations';
import { MapPicker, type PickerRole } from '@/components/map/MapPicker';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Stepper } from '@/components/ui/Stepper';
import { ChipGroup } from '@/components/ui/ChipGroup';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { DestinationAutocomplete } from '@/components/trip/DestinationAutocomplete';
import { CURRENCY_OPTIONS } from '@/utils/constants';

interface TripPlannerFormProps {
  destinations: Destination[];
}

type FieldErrors = Partial<
  Record<'origin' | 'destinationId' | 'startDate' | 'endDate' | 'travelers', string>
>;

export function TripPlannerForm({ destinations }: TripPlannerFormProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const draft = useTripStore((state) => state.draft);
  const trip = useTripStore((state) => state.trip);
  const setDraft = useTripStore((state) => state.setDraft);
  const setInterests = useTripStore((state) => state.setInterests);
  const startTrip = useTripStore((state) => state.startTrip);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pickerRole, setPickerRole] = useState<PickerRole | null>(null);
  const [picking, setPicking] = useState(false);
  const today = todayISO();
  const days = tripDays(draft);
  const nights = nightsBetween(draft);
  const travelers = draft.adults + draft.children;

  const validate = (): boolean => {
    const next: FieldErrors = {};
    if (!draft.origin.trim()) next.origin = 'Tell us where you are starting from.';
    if (!draft.destinationId) next.destinationId = 'Choose a destination from the list.';
    if (!draft.startDate) next.startDate = 'Pick a start date.';
    if (!draft.endDate) next.endDate = 'Pick an end date.';
    if (draft.startDate && draft.startDate < today) {
      next.startDate = 'The start date cannot be in the past.';
    }
    if (draft.startDate && draft.endDate && draft.endDate < draft.startDate) {
      next.endDate = 'The return date must be after the start date.';
    }
    if (draft.adults < 1) next.travelers = 'At least one adult is required.';
    if (draft.adults + draft.children > 12) next.travelers = 'For 12+ travellers, contact the hotel directly.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    const destination =
      destinations.find((item) => item.id === draft.destinationId) ?? draft.destination;
    if (destination && isLiveDestination(destination)) registerDestination(destination);
    startTrip(makeTrip(draft));
    toast('Trip drafted', {
      message: destination
        ? `Now compare ways to reach ${destination.name}, then tune the budget.`
        : 'Next: compare the ways to get there.',
    });
    navigate('/trip/transport');
  };

  const handleMapPick = async (result: GeocodeResult) => {
    const coords = { lat: result.lat, lng: result.lng };
    if (pickerRole === 'origin') {
      setDraft({
        origin: result.name || result.label.split(',')[0] || 'My location',
        originCoords: coords,
      });
      toast('Starting point pinned', {
        message: `${result.name || 'That point'} will be used for live road distance.`,
      });
      setPickerRole(null);
      return;
    }

    setPicking(true);
    try {
      const live = await getLiveDestination({
        lat: result.lat,
        lng: result.lng,
        name: result.name || undefined,
      });
      setDraft({
        destinationId: live.id,
        destination: live,
        destinationCoords: live.coords,
      });
      setErrors((previous) => ({ ...previous, destinationId: undefined }));
      toast('Live destination ready', {
        message: `${live.name}: places, photos and weather will load from live sources.`,
      });
    } catch {
      const fallback = buildEstimatedDestination(result);
      registerDestination(fallback);
      setDraft({
        destinationId: fallback.id,
        destination: fallback,
        destinationCoords: fallback.coords,
      });
      setErrors((previous) => ({ ...previous, destinationId: undefined }));
      toast('Offline estimate ready', {
        message: `Start the live API to load real places and photos for ${fallback.name}.`,
        tone: 'info',
      });
    } finally {
      setPicking(false);
      setPickerRole(null);
    }
  };

  return (
    <Card className="relative scroll-mt-24 p-5 sm:p-7 lg:p-8" id="planner-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sunset-700 dark:text-sunset-400">
            Trip planner
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink-900 dark:text-white sm:text-3xl">
            Build your whole trip
          </h2>
          <p className="mt-1.5 max-w-lg text-sm text-ink-700/70 dark:text-sand-100/70">
            Start with the basics. Every screen after this adapts to your dates, group and style.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-800 dark:bg-brand-500/15 dark:text-brand-100">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          60-second setup
        </span>
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Starting city"
            placeholder="e.g. Raipur, Delhi, Mumbai"
            value={draft.origin}
            error={errors.origin}
            leftIcon={<Navigation className="h-4 w-4" aria-hidden="true" />}
            onChange={(event) =>
              setDraft({ origin: event.target.value, originCoords: undefined })
            }
            autoComplete="address-level2"
          />
          <DestinationAutocomplete
            destinations={destinations}
            value={draft.destinationId}
            error={errors.destinationId}
            onChange={(id) => {
              const chosen = destinations.find((item) => item.id === id);
              setDraft({
                destinationId: id,
                destination: chosen && isLiveDestination(chosen) ? chosen : undefined,
                destinationCoords: chosen?.coords,
              });
              setErrors((previous) => ({ ...previous, destinationId: undefined }));
            }}
          />
        </div>

        <div className="-mt-2 flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setPickerRole('origin')}
          >
            Pin starting point
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<MapPinned className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setPickerRole('destination')}
          >
            Pick destination on the map
          </Button>
          {isLiveDestination(draft.destination) ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-800 dark:bg-brand-500/15 dark:text-brand-100">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Live guide · {draft.destination?.meta?.providers.length ?? 'public'} sources
            </span>
          ) : null}
        </div>
        {draft.originCoords ? (
          <p className="-mt-2 text-xs font-medium text-brand-700 dark:text-brand-300">
            Start pinned at {draft.originCoords.lat.toFixed(3)}, {draft.originCoords.lng.toFixed(3)}.
            Edit the city name to clear it.
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            type="date"
            label="Start date"
            min={today}
            value={draft.startDate}
            error={errors.startDate}
            leftIcon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
            onChange={(event) => {
              const startDate = event.target.value;
              const endDate =
                draft.endDate && draft.endDate < startDate ? addDaysISO(startDate, 2) : draft.endDate;
              setDraft({ startDate, endDate });
            }}
          />
          <Input
            type="date"
            label="End date"
            min={draft.startDate || today}
            value={draft.endDate}
            error={errors.endDate}
            leftIcon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
            onChange={(event) => setDraft({ endDate: event.target.value })}
          />
        </div>

        <div className="rounded-2xl border border-ink-900/[0.07] bg-sand-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Who is travelling
            </p>
            <span className="text-[11px] font-medium text-ink-700/70 dark:text-sand-100/70">
              {travelers} traveller{travelers > 1 ? 's' : ''} · {nights} night{nights > 1 ? 's' : ''}
            </span>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Stepper
              label="Adults"
              description="Age 13 and above"
              value={draft.adults}
              min={1}
              max={10}
              onChange={(adults) => setDraft({ adults })}
            />
            <Stepper
              label="Children"
              description="Age 2–12"
              value={draft.children}
              min={0}
              max={8}
              onChange={(children) => setDraft({ children })}
            />
          </div>
          {errors.travelers ? (
            <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-300">
              {errors.travelers}
            </p>
          ) : null}
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-700/75 dark:text-sand-100/70">
            Travel style
          </p>
          <SegmentedControl
            ariaLabel="Travel style"
            value={draft.style}
            onChange={(style: TravelStyle) => setDraft({ style })}
            options={(Object.keys(STYLE_META) as TravelStyle[]).map((style) => ({
              value: style,
              label: STYLE_META[style].label,
              description: STYLE_META[style].description,
            }))}
          />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-700/75 dark:text-sand-100/70">
            Interests
          </p>
          <ChipGroup<Interest>
            ariaLabel="Trip interests"
            options={(Object.keys(INTEREST_META) as Interest[]).map((interest) => ({
              value: interest,
              label: INTEREST_META[interest].label,
              description: INTEREST_META[interest].description,
            }))}
            value={draft.interests}
            onChange={(interests) => setInterests(interests)}
            size="sm"
          />
        </div>

        <div className="flex flex-col gap-4 border-t border-ink-900/[0.07] pt-5 dark:border-white/10 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap items-end gap-4">
            <Select
              label="Currency"
              value={draft.currency}
              onChange={(event) =>
                setDraft({ currency: event.target.value as typeof draft.currency })
              }
              wrapperClassName="w-44"
            >
              {CURRENCY_OPTIONS.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.label}
                </option>
              ))}
            </Select>
            <div className="pb-1 text-xs text-ink-700/70 dark:text-sand-100/70">
              <p className="flex items-center gap-1.5 font-semibold text-ink-800 dark:text-sand-100">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDateRange(draft.startDate, draft.endDate)}
              </p>
              <p className="mt-0.5">
                {days} day{days > 1 ? 's' : ''} · {nights} night{nights > 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <Button
            type="submit"
            size="lg"
            className="w-full sm:w-auto"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            {trip ? 'Update my trip' : 'Plan my trip'}
          </Button>
        </div>
        {trip ? (
          <p className="text-xs text-ink-700/70 dark:text-sand-100/70">
            Updating resets the generated budget and itinerary so they match your new dates and group.
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-ink-700/70 dark:text-sand-100/70">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            No account needed. Your trip is stored locally on this device.
          </p>
        )}
      </form>

      <MapPicker
        open={pickerRole !== null}
        role={pickerRole ?? 'destination'}
        onClose={() => setPickerRole(null)}
        onPick={(result) => void handleMapPick(result)}
        picking={picking}
        initialCenter={
          pickerRole === 'origin' ? draft.originCoords : draft.destinationCoords
        }
      />
    </Card>
  );
}
