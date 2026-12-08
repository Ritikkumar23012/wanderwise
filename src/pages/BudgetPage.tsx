import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Download,
  FileText,
  Image as ImageIcon,
  Printer,
  RotateCcw,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { getDestinationById } from '@/data';
import { useTripStore } from '@/store/tripStore';
import { useTransport } from '@/hooks/useTransport';
import { useToast } from '@/hooks/useTheme';
import { useCurrency, useDocumentTitle } from '@/hooks/useCurrency';
import {
  createBudgetItems,
  savingsSuggestions,
  styleComparisons,
} from '@/services/budgetService';
import { calculateBudget, travelersCount } from '@/utils/budget';
import { tripDays } from '@/utils/date';
import { printPage, exportNodeAsPdf, exportNodeAsPng } from '@/utils/export';
import { Section } from '@/components/ui/Section';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { StatCard } from '@/components/ui/StatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { BudgetCharts } from '@/components/budget/BudgetCharts';
import { BudgetLineRow } from '@/components/budget/BudgetLineRow';
import { SavingsTips } from '@/components/budget/SavingsTips';

type ExportKind = 'pdf' | 'png' | null;

export function BudgetPage() {
  useDocumentTitle('Budget');
  const trip = useTripStore((state) => state.trip);
  const budgetItems = useTripStore((state) => state.budgetItems);
  const maxBudget = useTripStore((state) => state.maxBudget);
  const selectedTransport = useTripStore((state) => state.selectedTransport);
  const setBudgetItems = useTripStore((state) => state.setBudgetItems);
  const updateBudgetItem = useTripStore((state) => state.updateBudgetItem);
  const setMaxBudget = useTripStore((state) => state.setMaxBudget);
  const { toast } = useToast();
  const { format, compact, symbol } = useCurrency();
  const planState = useTransport(
    getDestinationById(trip?.destinationId),
    trip?.origin ?? '',
    trip?.style ?? 'standard',
    trip?.adults ?? 2,
    trip?.children ?? 0,
    trip?.originCoords,
  );
  const plan = planState.data;
  const destination = getDestinationById(trip?.destinationId);
  const contentRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<ExportKind>(null);

  const suggested = useMemo(() => {
    if (!trip || !destination) return null;
    return createBudgetItems({
      destination,
      form: trip,
      plan,
      selected: selectedTransport,
    });
    // `plan` updates once the async transport estimate resolves.
  }, [trip, destination, plan, selectedTransport]);

  useEffect(() => {
    // Wait for the live road route so the seeded budget uses the real distance.
    if (!budgetItems && suggested && plan) setBudgetItems(suggested);
  }, [budgetItems, suggested, plan, setBudgetItems]);

  if (!trip || !destination || !suggested) return null;

  const items = budgetItems ?? suggested;
  const travelers = travelersCount(trip);
  const days = tripDays(trip);
  const summary = calculateBudget(items, {
    travelers,
    days,
    maxBudget: maxBudget > 0 ? maxBudget : null,
  });
  const comparisons = styleComparisons(destination, trip, plan, selectedTransport);
  const suggestions = savingsSuggestions(summary, destination, trip, plan, selectedTransport);

  const reset = () => {
    setBudgetItems(suggested);
    toast('Budget reset', { message: 'All line items are back to the recommended estimates.' });
  };

  const runExport = async (kind: Exclude<ExportKind, null>) => {
    if (!contentRef.current) return;
    setExporting(kind);
    try {
      if (kind === 'pdf') {
        await exportNodeAsPdf(contentRef.current, `wanderwise-${destination.id}-budget.pdf`);
      } else {
        await exportNodeAsPng(contentRef.current, `wanderwise-${destination.id}-budget.png`);
      }
      toast(kind === 'pdf' ? 'PDF downloaded' : 'Image downloaded', {
        message: 'The full budget breakdown is ready to share.',
      });
    } catch {
      toast('Export failed', {
        tone: 'error',
        message: 'Your browser blocked the capture. Try the print option instead.',
      });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <Section
        eyebrow="Live budget"
        title="Know the number before you book"
        description="Drag any rate and every total, chart and tip recalculates instantly. Nothing is locked in."
        action={
          <div className="flex flex-wrap gap-2" data-export-ignore="true">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => runExport('pdf')}
              loading={exporting === 'pdf'}
              leftIcon={<FileText className="h-4 w-4" aria-hidden="true" />}
            >
              PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => runExport('png')}
              loading={exporting === 'png'}
              leftIcon={<ImageIcon className="h-4 w-4" aria-hidden="true" />}
            >
              Image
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
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total budget"
            value={format(summary.total)}
            hint={`Includes ${format(summary.bufferAmount)} buffer`}
            icon={Wallet}
          />
          <StatCard
            label="Per person"
            value={format(summary.perPerson)}
            hint={`${travelers} traveller${travelers > 1 ? 's' : ''}`}
            icon={Users}
            tone="sunset"
          />
          <StatCard
            label="Per day"
            value={format(summary.perDay)}
            hint={`${days} day${days > 1 ? 's' : ''} in ${destination.name}`}
            icon={CalendarDays}
            tone="neutral"
          />
          <StatCard
            label="Max budget"
            value={maxBudget > 0 ? format(maxBudget) : 'Not set'}
            hint={
              maxBudget > 0
                ? summary.overBudget
                  ? `${format(summary.overBy)} over`
                  : `${format(maxBudget - summary.total)} spare`
                : 'Set a ceiling to get warnings'
            }
            icon={Target}
            tone={summary.overBudget ? 'brand' : 'success'}
          />
        </div>

        {maxBudget > 0 ? (
          <Card className="border-brand-600/15">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-bold text-ink-900 dark:text-white">
                <TrendingUp className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                {summary.overBudget ? 'You are over your ceiling' : 'You are inside your ceiling'}
              </p>
              <span className="text-xs font-semibold text-ink-700/70 dark:text-sand-100/70">
                {Math.round((summary.total / maxBudget) * 100)}% of {format(maxBudget)}
              </span>
            </div>
            <ProgressBar
              className="mt-3"
              value={Math.min(summary.total, maxBudget)}
              max={maxBudget}
              label="Budget used"
              tone={summary.overBudget ? 'danger' : 'brand'}
            />
            {summary.overBudget ? (
              <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-300">
                Trim {format(summary.overBy)} — the savings tips below are the fastest place to start.
              </p>
            ) : null}
          </Card>
        ) : null}

        {summary.overBudget ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-400/25 dark:bg-rose-500/10"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-300" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-rose-900 dark:text-rose-100">
                This plan is {format(summary.overBy)} over your max budget
              </p>
              <p className="mt-0.5 text-xs text-rose-800/80 dark:text-rose-100/70">
                Lower a rate, switch transport or change travel style. Your inputs update every chart
                on this page.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card>
            <CardHeader
              title="Line items"
              description={`${items.length} editable lines. Sliders are live.`}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={reset}
                  leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                >
                  Reset
                </Button>
              }
            />
            <div className="mt-4 space-y-2.5">
              {summary.lineItems.map((item) => (
                <BudgetLineRow
                  key={item.id}
                  item={item}
                  format={format}
                  onChangeRate={(id, rate) => updateBudgetItem(id, { rate })}
                />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-brand-600 px-4 py-3 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/90">
                  Subtotal + 10% buffer
                </p>
                <p className="font-display text-2xl font-extrabold">{format(summary.total)}</p>
              </div>
              <p className="text-xs text-white/90">
                {format(summary.perPerson)} per person · {format(summary.perDay)} per day
              </p>
            </div>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardHeader
                icon={<Target className="h-5 w-5" aria-hidden="true" />}
                title="Set a max budget"
                description="We will flag the plan the moment it crosses this line."
              />
              <div className="mt-4">
                <Input
                  type="number"
                  label="Max budget"
                  min={0}
                  step={1000}
                  value={maxBudget > 0 ? maxBudget : ''}
                  placeholder="e.g. 60000"
                  suffix={symbol}
                  onChange={(event) => setMaxBudget(Number(event.target.value) || 0)}
                  hint="Stored in INR. Displayed in your chosen currency."
                />
              </div>
            </Card>
            <SavingsTips suggestions={suggestions} format={format} />
          </div>
        </div>

        <BudgetCharts
          summary={summary}
          comparisons={comparisons}
          currentStyle={trip.style}
          format={format}
          compact={compact}
        />

        <p className="text-[11px] text-ink-700/70 dark:text-sand-100/70">
          Estimates, not quotes. Fares and hotel rates move with demand — the 10% buffer is there
          for exactly that. Export or print this page to keep a copy.
        </p>
      </div>
    </div>
  );
}
