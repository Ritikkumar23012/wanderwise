import type {
  BudgetItem,
  Destination,
  SelectedTransport,
  TransportOption,
  TransportPlan,
  TravelStyle,
  TripForm,
} from '@/types';
import { buildTransportPlan, selectedOptions } from '@/services/transportService';
import {
  buildBudgetItems,
  buildSavingsSuggestions,
  estimateStyleTotals,
  travelersCount,
} from '@/utils/budget';
import { tripDays } from '@/utils/date';
import { perPersonMid } from '@/utils/transport';

export interface BudgetRequest {
  destination: Destination;
  form: TripForm;
  plan?: TransportPlan | null;
  selected?: SelectedTransport | null;
}

export function createBudgetItems(request: BudgetRequest): BudgetItem[] {
  const { destination, form } = request;
  const plan =
    request.plan ??
    buildTransportPlan({
      destination,
      origin: form.origin,
      travelers: travelersCount(form),
      style: form.style,
    });
  const { going, returning } = selectedOptions(plan, request.selected);
  return buildBudgetItems({
    destination,
    form,
    transportGoingPerPerson: perPersonMid(going, travelersCount(form)),
    transportReturnPerPerson: perPersonMid(returning, travelersCount(form)),
    transportGoingLabel: going.label,
    transportReturnLabel: returning.label,
  });
}

export function budgetTotalsFor(
  destination: Destination,
  form: TripForm,
  plan: TransportPlan | null | undefined,
  selected: SelectedTransport | null | undefined,
) {
  const items = createBudgetItems({ destination, form, plan, selected });
  return { items, travelers: travelersCount(form), days: tripDays(form) };
}

export function applyTransportSelection(
  items: BudgetItem[],
  going: TransportOption,
  returning: TransportOption,
  travelers: number,
): BudgetItem[] {
  return items.map((item) => {
    if (item.id === 'transport-going') {
      return {
        ...item,
        rate: perPersonMid(going, travelers),
        label: item.label.replace(/·.*$/, `· ${going.label}`),
      };
    }
    if (item.id === 'transport-return') {
      return {
        ...item,
        rate: perPersonMid(returning, travelers),
        label: item.label.replace(/·.*$/, `· ${returning.label}`),
      };
    }
    return item;
  });
}

export function styleComparisons(
  destination: Destination,
  form: TripForm,
  plan: TransportPlan | null | undefined,
  selected: SelectedTransport | null | undefined,
) {
  const effectivePlan =
    plan ??
    buildTransportPlan({
      destination,
      origin: form.origin,
      travelers: travelersCount(form),
      style: form.style,
    });
  const { going, returning } = selectedOptions(effectivePlan, selected);
  const roundTrip =
    perPersonMid(going, travelersCount(form)) + perPersonMid(returning, travelersCount(form));
  return estimateStyleTotals(destination, form, roundTrip);
}

export function savingsSuggestions(
  summary: Parameters<typeof buildSavingsSuggestions>[0],
  destination: Destination,
  form: TripForm,
  plan: TransportPlan | null | undefined,
  selected: SelectedTransport | null | undefined,
) {
  const effectivePlan =
    plan ??
    buildTransportPlan({
      destination,
      origin: form.origin,
      travelers: travelersCount(form),
      style: form.style,
    });
  const { going, returning } = selectedOptions(effectivePlan, selected);
  const trainGoing = effectivePlan.going.find((option) => option.mode === 'train');
  const trainReturning = effectivePlan.returning.find((option) => option.mode === 'train');
  const currentRoundTrip =
    perPersonMid(going, travelersCount(form)) + perPersonMid(returning, travelersCount(form));
  const trainRoundTrip =
    trainGoing && trainReturning
      ? perPersonMid(trainGoing, travelersCount(form)) +
        perPersonMid(trainReturning, travelersCount(form))
      : undefined;

  return buildSavingsSuggestions(summary, destination, form, {
    selectedMode: going.mode,
    currentRoundTripPerPerson: currentRoundTrip,
    trainRoundTripPerPerson: trainRoundTrip,
  });
}

export function suggestedStyle(
  comparisons: ReturnType<typeof styleComparisons>,
  maxBudget: number,
  travelers: number,
): TravelStyle | null {
  const affordable = comparisons
    .filter((entry) => entry.total <= maxBudget)
    .sort((a, b) => b.total - a.total);
  if (affordable.length > 0) return affordable[0].style;
  return comparisons.length > 0 ? comparisons[0].style : null;
}
