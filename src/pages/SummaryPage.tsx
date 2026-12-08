import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Check,
  Copy,
  Download,
  MapPin,
  Pencil,
  Printer,
  Route as RouteIcon,
  Share2,
  Stamp,
  Wallet,
} from 'lucide-react';
import { getDestinationById } from '@/data';
import { useTripStore } from '@/store/tripStore';
import { useSavedTripsStore } from '@/store/savedTripsStore';
import { useTransport } from '@/hooks/useTransport';
import { useWeather } from '@/hooks/useWeather';
import { useToast } from '@/hooks/useTheme';
import { useCurrency, useDocumentTitle } from '@/hooks/useCurrency';
import { createBudgetItems } from '@/services/budgetService';
import { selectedOptions } from '@/services/transportService';
import { calculateBudget, travelersCount } from '@/utils/budget';
import { formatDate, formatDateRange, formatDateShort, tripDays } from '@/utils/date';
import { buildSnapshot } from '@/utils/snapshot';
import { buildShareUrl, copyText } from '@/utils/share';
import { exportNodeAsPdf, printPage } from '@/utils/export';
import { img } from '@/utils/image';
import { BUDGET_CATEGORY_META, STYLE_META } from '@/utils/constants';
import { Section } from '@/components/ui/Section';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { WeatherStrip } from '@/components/itinerary/WeatherStrip';
import { TRANSPORT_ICON } from '@/components/transport/modeMeta';

export function SummaryPage() {
  useDocumentTitle('Trip summary');
  const navigate = useNavigate();
  const { toast } = useToast();
  const { format } = useCurrency();
  const trip = useTripStore((state) => state.trip);
  const budgetItems = useTripStore((state) => state.budgetItems);
  const maxBudget = useTripStore((state) => state.maxBudget);
  const selectedTransport = useTripStore((state) => state.selectedTransport);
  const itinerary = useTripStore((state) => state.itinerary);
  const packing = useTripStore((state) => state.packing);
  const activeSavedTripId = useTripStore((state) => state.activeSavedTripId);
  const setActiveSavedTripId = useTripStore((state) => state.setActiveSavedTripId);
  const trips = useSavedTripsStore((state) => state.trips);
  const hydrated = useSavedTripsStore((state) => state.hydrated);
  const hydrate = useSavedTripsStore((state) => state.hydrate);
  const save = useSavedTripsStore((state) => state.save);
  const duplicate = useSavedTripsStore((state) => state.duplicate);

  const destination = getDestinationById(trip?.destinationId);
  const contentRef = useRef<HTMLDivElement>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const days = trip ? tripDays(trip) : 3;
  const travelers = trip ? travelersCount(trip) : 2;
  const planState = useTransport(
    destination,
    trip?.origin ?? '',
    trip?.style ?? 'standard',
    trip?.adults ?? 2,
    trip?.children ?? 0,
    trip?.originCoords,
  );
  const weather = useWeather(destination, trip?.startDate ?? '', days);

  const existing = activeSavedTripId
    ? trips.find((savedTrip) => savedTrip.id === activeSavedTripId)
    : undefined;

  const defaultName = destination
    ? `${destination.name} · ${formatDateShort(trip?.startDate ?? '')}`
    : 'My trip';
  const [name, setName] = useState(defaultName);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  useEffect(() => {
    setName(existing?.name ?? defaultName);
  }, [existing?.id, defaultName]);

  const snapshot = useMemo(() => {
    if (!trip) return null;
    return buildSnapshot({
      trip,
      budgetItems,
      maxBudget,
      selectedTransport,
      itinerary,
      packing,
    });
  }, [trip, budgetItems, maxBudget, selectedTransport, itinerary, packing]);

  const plan = planState.data;
  const chosen = plan ? selectedOptions(plan, selectedTransport) : null;

  const baseItems = useMemo(() => {
    if (!trip || !destination) return [];
    return createBudgetItems({ destination, form: trip, plan, selected: selectedTransport });
  }, [trip, destination, plan, selectedTransport]);

  const summary = trip
    ? calculateBudget(budgetItems ?? baseItems, {
        travelers,
        days,
        maxBudget: maxBudget > 0 ? maxBudget : null,
      })
    : null;

  const checkedPacking = packing.filter((item) => item.checked).length;
  const totalStops = itinerary.reduce((sum, day) => sum + day.stops.length, 0);

  if (!trip || !destination || !snapshot || !summary) return null;

  const persist = (targetName: string) => {
    const saved = save(targetName, snapshot, existing?.id ?? null);
    setActiveSavedTripId(saved.id);
    setSaveOpen(false);
    toast(existing ? 'Changes saved' : 'Trip saved', {
      message: 'Open it any time from Saved trips.',
    });
    return saved;
  };

  const onSaveClick = () => {
    if (existing) {
      persist(existing.name);
      return;
    }
    setName(defaultName);
    setSaveOpen(true);
  };

  const onDuplicate = () => {
    let originalId = existing?.id;
    if (!originalId) {
      const saved = persist(defaultName);
      originalId = saved.id;
    }
    const copy = duplicate(originalId);
    if (copy) {
      setActiveSavedTripId(copy.id);
      toast('Trip duplicated', { message: `${copy.name} is ready to edit.` });
    }
  };

  const onShare = async () => {
    const url = await buildShareUrl(snapshot);
    setShareUrl(url);
    setShareOpen(true);
    const copied = await copyText(url);
    if (copied) {
      toast('Share link copied', {
        message: 'Anyone with the link can open this plan. No account needed.',
      });
    }
  };

  const onExport = async () => {
    if (!contentRef.current) return;
    setExporting(true);
    try {
      await exportNodeAsPdf(contentRef.current, `wanderwise-${destination.id}-trip.pdf`);
      toast('PDF downloaded', { message: 'The whole plan is in one file.' });
    } catch {
      toast('Export failed', {
        tone: 'error',
        message: 'Try printing instead — your browser blocked the capture.',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Section
        eyebrow="Trip summary"
        title="The whole trip, on one page"
        description="Save it, share it, print it or keep editing. This page always reflects your latest choices."
        action={
          <div className="flex flex-wrap gap-2" data-export-ignore="true">
            <Button
              size="sm"
              onClick={onSaveClick}
              leftIcon={<Stamp className="h-4 w-4" aria-hidden="true" />}
            >
              {existing ? 'Save changes' : 'Save trip'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onShare}
              leftIcon={<Share2 className="h-4 w-4" aria-hidden="true" />}
            >
              Share
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void onExport()}
              loading={exporting}
              leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
            >
              PDF
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={printPage}
              leftIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
            >
              Print
            </Button>
          </div>
        }
      />

      <div ref={contentRef} className="space-y-5 rounded-3xl">
        <div className="relative overflow-hidden rounded-3xl border border-ink-900/[0.06] dark:border-white/10">
          <img
            src={img(destination.heroImage, 1600, 600)}
            alt={`${destination.name}, ${destination.state}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink-900/90 via-ink-900/70 to-ink-900/20" />
          <div className="relative flex flex-wrap items-end justify-between gap-4 p-5 text-white sm:p-7">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="sunset">{STYLE_META[trip.style].label} trip</Badge>
                <Badge tone="brand">
                  {travelers} traveller{travelers > 1 ? 's' : ''}
                </Badge>
                {existing ? <Badge tone="success">Saved</Badge> : <Badge tone="neutral">Draft</Badge>}
              </div>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                {destination.name}
              </h2>
              <p className="mt-1 text-sm text-white/90">
                {formatDateRange(trip.startDate, trip.endDate)} · from {trip.origin}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-white/90">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                {destination.state}, {destination.country}
              </p>
            </div>
            <div className="flex flex-wrap gap-2" data-export-ignore="true">
              <ButtonLink
                to="/"
                variant="secondary"
                size="sm"
                className="bg-white/15 text-white ring-white/25 hover:bg-white/25 dark:bg-white/15"
                leftIcon={<Pencil className="h-4 w-4" aria-hidden="true" />}
              >
                Edit trip
              </ButtonLink>
              <Button
                variant="secondary"
                size="sm"
                onClick={onDuplicate}
                className="bg-white/15 text-white ring-white/25 hover:bg-white/25 dark:bg-white/15"
                leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
              >
                Duplicate
              </Button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total budget"
            value={format(summary.total)}
            hint={`${format(summary.perPerson)} per person`}
            icon={Wallet}
          />
          <StatCard
            label="Per day"
            value={format(summary.perDay)}
            hint={`${days} day${days > 1 ? 's' : ''}`}
            icon={CalendarDays}
            tone="sunset"
          />
          <StatCard
            label="Planned stops"
            value={`${totalStops}`}
            hint={`${itinerary.length} day plan${itinerary.length === 1 ? '' : 's'}`}
            icon={RouteIcon}
            tone="neutral"
          />
          <StatCard
            label="Packed"
            value={`${checkedPacking}/${packing.length}`}
            hint="Checklist progress"
            icon={Check}
            tone="success"
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader
              icon={<RouteIcon className="h-5 w-5" aria-hidden="true" />}
              title="How you are getting there"
              description={plan ? `${plan.origin} ↔ ${destination.name} · ${plan.distanceKm} km` : 'Transport plan'}
              action={<ButtonLink to="/trip/transport" variant="ghost" size="sm">Edit</ButtonLink>}
            />
            {planState.loading ? (
              <div className="mt-4">
                <SkeletonRows count={2} />
              </div>
            ) : chosen ? (
              <div className="mt-4 space-y-2.5">
                {[
                  { label: 'Going', option: chosen.going },
                  { label: 'Return', option: chosen.returning },
                ].map(({ label, option }) => {
                  const Icon = TRANSPORT_ICON[option.mode];
                  return (
                    <div
                      key={label}
                      className="flex items-center gap-3 rounded-2xl border border-ink-900/[0.06] p-3 dark:border-white/10"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                          {label} · {formatDate(label === 'Going' ? trip.startDate : trip.endDate)}
                        </p>
                        <p className="text-sm font-bold text-ink-900 dark:text-white">
                          {option.label} · {Math.floor(option.durationMinutes / 60)}h{' '}
                          {option.durationMinutes % 60}m
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-bold text-ink-900 dark:text-white">
                        {format(option.priceMin)}–{format(option.priceMax)}
                      </p>
                    </div>
                  );
                })}
                <p className="rounded-xl bg-sand-50 px-3 py-2 text-[11px] text-ink-700/70 dark:bg-white/5 dark:text-sand-100/70">
                  {plan?.hubs.cityNote}
                </p>
              </div>
            ) : (
              <p className="mt-4 text-xs text-ink-700/70 dark:text-sand-100/70">
                No transport selected yet.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader
              icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
              title="Budget breakdown"
              description={`Includes a ${format(summary.bufferAmount)} emergency buffer.`}
              action={<ButtonLink to="/trip/budget" variant="ghost" size="sm">Adjust</ButtonLink>}
            />
            {summary.overBudget ? (
              <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-800 dark:border-rose-400/25 dark:bg-rose-500/10 dark:text-rose-100">
                {format(summary.overBy)} over your {format(summary.maxBudget ?? 0)} ceiling.
              </p>
            ) : null}
            <div className="mt-4 space-y-2">
              {summary.lineItems
                .filter((item) => item.amount > 0)
                .map((item) => {
                  const meta = BUDGET_CATEGORY_META[item.category];
                  const percent = Math.round((item.amount / summary.total) * 100);
                  return (
                    <div key={item.id}>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="flex items-center gap-1.5 truncate text-ink-700/70 dark:text-sand-100/70">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.color }}
                            aria-hidden="true"
                          />
                          {meta.label}
                        </span>
                        <span className="shrink-0 font-bold text-ink-900 dark:text-white">
                          {format(item.amount)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-900/[0.07] dark:bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${percent}%`, backgroundColor: meta.color }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-brand-600 px-4 py-2.5 text-white">
              <span className="text-xs font-semibold text-white/90">Total</span>
              <span className="font-display text-lg font-extrabold">{format(summary.total)}</span>
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader
            icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
            title="Day-by-day plan"
            description={`${itinerary.length} days · ${totalStops} stops`}
            action={<ButtonLink to="/trip/itinerary" variant="ghost" size="sm">Reorder</ButtonLink>}
          />
          {itinerary.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-ink-900/15 p-4 text-center dark:border-white/15">
              <p className="text-sm font-semibold text-ink-900 dark:text-white">
                No itinerary generated yet
              </p>
              <ButtonLink to="/trip/itinerary" size="sm" className="mt-2">
                Build the day plan
              </ButtonLink>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {itinerary.map((day, index) => (
                <div
                  key={day.id}
                  className="rounded-2xl border border-ink-900/[0.06] p-3.5 dark:border-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-700/70 dark:text-sand-100/70">
                      Day {index + 1} · {formatDateShort(day.date)}
                    </p>
                    {day.weather ? (
                      <span className="text-[10px] font-semibold text-ink-700/70 dark:text-sand-100/70">
                        {day.weather.highC}° / {day.weather.lowC}°
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 font-display text-sm font-bold text-ink-900 dark:text-white">
                    {day.title}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {day.stops.map((stop) => (
                      <li
                        key={stop.id}
                        className="flex items-baseline gap-2 text-[11px] text-ink-700/70 dark:text-sand-100/70"
                      >
                        <span className="w-12 shrink-0 font-bold tabular-nums text-brand-700 dark:text-brand-300">
                          {stop.timeSlot}
                        </span>
                        <span className="truncate">{stop.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card>
            <CardHeader
              icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
              title="Weather to expect"
              description={`Typical conditions in ${destination.name} for your dates.`}
            />
            <div className="mt-4">
              <WeatherStrip
                days={weather.data ?? []}
                loading={weather.loading && !weather.data}
              />
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={<Check className="h-5 w-5" aria-hidden="true" />}
              title="Packing"
              description={`${checkedPacking} of ${packing.length} items packed`}
              action={<ButtonLink to="/trip/itinerary" variant="ghost" size="sm">Open</ButtonLink>}
            />
            <ProgressBar
              className="mt-4"
              value={checkedPacking}
              max={Math.max(1, packing.length)}
              label="Packing progress"
            />
            <ul className="mt-3 space-y-1">
              {packing
                .filter((item) => !item.checked)
                .slice(0, 5)
                .map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-2 text-[11px] text-ink-700/70 dark:text-sand-100/70"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-sunset-500" aria-hidden="true" />
                    {item.label}
                  </li>
                ))}
              {packing.filter((item) => !item.checked).length === 0 && packing.length > 0 ? (
                <li className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Everything is packed. Have a great trip.
                </li>
              ) : null}
            </ul>
          </Card>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-900/[0.06] bg-white p-4 dark:border-white/10 dark:bg-ink-800/70">
          <p className="text-xs text-ink-700/70 dark:text-sand-100/70">
            Mood: {STYLE_META[trip.style].label} · {travelers} travellers · {days} days
          </p>
          <div className="flex flex-wrap gap-2" data-export-ignore="true">
            <ButtonLink to="/saved" variant="secondary" size="sm">
              Saved trips
            </ButtonLink>
            {!existing ? (
              <Button size="sm" onClick={() => setSaveOpen(true)}>
                Save this trip
              </Button>
            ) : (
              <Button size="sm" onClick={() => persist(existing.name)}>
                Save changes
              </Button>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save this trip"
        description="Give it a name you will recognise later. Everything is stored on this device."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={saving}
              onClick={() => {
                setSaving(true);
                persist(name.trim() || defaultName);
                setSaving(false);
              }}
            >
              Save trip
            </Button>
          </>
        }
      >
        <Input
          label="Trip name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={defaultName}
          autoFocus
        />
      </Modal>

      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share this trip"
        description="The link contains the full plan. Anyone who opens it gets a copy they can edit."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShareOpen(false)}>
              Close
            </Button>
            <Button
              onClick={async () => {
                const copied = await copyText(shareUrl);
                toast(copied ? 'Link copied' : 'Copy failed', {
                  tone: copied ? 'success' : 'error',
                  message: copied ? 'Paste it in your group chat.' : 'Select the link and copy it manually.',
                });
              }}
              leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
            >
              Copy link
            </Button>
          </>
        }
      >
        <div className="rounded-2xl bg-sand-50 p-3 dark:bg-white/5">
          <p className="break-all font-mono text-[11px] text-ink-700/70 dark:text-sand-100/70">
            {shareUrl}
          </p>
        </div>
        {shareUrl.length > 6000 ? (
          <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
            This plan is large, so the link is long. Many chat apps shorten it automatically.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}

