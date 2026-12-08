import type {
  BudgetItem,
  BudgetSummary,
  Destination,
  SavingsSuggestion,
  StyleComparison,
  TransportMode,
  TravelStyle,
  TripForm,
} from '@/types';
import { DEFAULT_BUFFER_RATE, STYLE_META } from '@/utils/constants';
import { nightsBetween, tripDays } from '@/utils/date';
import { uid } from '@/utils/id';

export interface BudgetBuildInput {
  destination: Destination;
  form: TripForm;
  transportGoingPerPerson: number;
  transportReturnPerPerson: number;
  transportGoingLabel: string;
  transportReturnLabel: string;
}

export function travelersCount(form: Pick<TripForm, 'adults' | 'children'>): number {
  return Math.max(1, form.adults + form.children);
}

export function roomsCount(form: Pick<TripForm, 'adults' | 'children'>): number {
  // Mock rates are quoted per room-night; assume one room per traveller so the
  // estimate stays conservative and matches the editable line-item maths.
  return travelersCount(form);
}

export function computeAmount(item: Pick<BudgetItem, 'rate' | 'quantity'>): number {
  return Math.round(Math.max(0, item.rate) * Math.max(0, item.quantity));
}

export function withAmounts(items: BudgetItem[]): BudgetItem[] {
  return items.map((item) => ({ ...item, amount: computeAmount(item) }));
}

/** Applies a partial edit and keeps the derived amount in sync. */
export function updateItem(
  items: BudgetItem[],
  id: string,
  patch: Partial<Pick<BudgetItem, 'rate' | 'quantity' | 'label'>>,
): BudgetItem[] {
  return items.map((item) => {
    if (item.id !== id) return item;
    const next = { ...item, ...patch };
    return { ...next, amount: computeAmount(next) };
  });
}

/** Default editable budget lines. All rates are in INR. */
export function buildBudgetItems(input: BudgetBuildInput): BudgetItem[] {
  const { destination, form, transportGoingPerPerson, transportReturnPerPerson } = input;
  const days = tripDays(form);
  const nights = nightsBetween(form);
  const travelers = travelersCount(form);
  const rooms = roomsCount(form);
  const style = form.style;

  return withAmounts([
    {
      id: 'transport-going',
      label: `Getting to ${destination.name} · ${input.transportGoingLabel}`,
      category: 'transport',
      unit: 'person',
      rate: Math.round(transportGoingPerPerson),
      quantity: travelers,
      amount: 0,
      editable: true,
      note: 'Per person, one way',
      min: 0,
      max: 40000,
      step: 100,
    },
    {
      id: 'transport-return',
      label: `Return from ${destination.name} · ${input.transportReturnLabel}`,
      category: 'transport',
      unit: 'person',
      rate: Math.round(transportReturnPerPerson),
      quantity: travelers,
      amount: 0,
      editable: true,
      note: 'Per person, one way',
      min: 0,
      max: 40000,
      step: 100,
    },
    {
      id: 'stay',
      label: `${STYLE_META[style].short} stay`,
      category: 'stay',
      unit: 'room-night',
      rate: destination.stayPerNight[style],
      quantity: rooms * nights,
      amount: 0,
      editable: true,
      note: `${rooms} room${rooms > 1 ? 's' : ''} × ${nights} night${nights > 1 ? 's' : ''}`,
      min: 300,
      max: 30000,
      step: 100,
    },
    {
      id: 'food',
      label: 'Food & drink',
      category: 'food',
      unit: 'person-day',
      rate: destination.foodPerDay[style],
      quantity: travelers * days,
      amount: 0,
      editable: true,
      note: `${travelers} traveller${travelers > 1 ? 's' : ''} × ${days} day${days > 1 ? 's' : ''}`,
      min: 100,
      max: 8000,
      step: 50,
    },
    {
      id: 'local',
      label: 'Local transport',
      category: 'local',
      unit: 'day',
      rate: destination.localTransportPerDay[style],
      quantity: days,
      amount: 0,
      editable: true,
      note: `${days} day${days > 1 ? 's' : ''} of autos, cabs and metro`,
      min: 0,
      max: 6000,
      step: 50,
    },
    {
      id: 'activities',
      label: 'Activities & entry fees',
      category: 'activities',
      unit: 'person',
      rate: destination.activitiesPerPerson[style],
      quantity: travelers,
      amount: 0,
      editable: true,
      note: 'Per person for the whole trip',
      min: 0,
      max: 20000,
      step: 100,
    },
    {
      id: 'shopping',
      label: 'Shopping & misc',
      category: 'shopping',
      unit: 'person',
      rate: destination.shoppingPerPerson[style],
      quantity: travelers,
      amount: 0,
      editable: true,
      note: 'Souvenirs, tips, small surprises',
      min: 0,
      max: 15000,
      step: 100,
    },
  ]);
}

export interface CalculateBudgetOptions {
  travelers: number;
  days: number;
  bufferRate?: number;
  maxBudget?: number | null;
}

/**
 * Pure budget calculation. Every displayed total and chart is derived from
 * this function so edits recalculate consistently.
 */
export function calculateBudget(
  items: BudgetItem[],
  options: CalculateBudgetOptions,
): BudgetSummary {
  const bufferRate = options.bufferRate ?? DEFAULT_BUFFER_RATE;
  const lineItems = withAmounts(items.filter((item) => item.category !== 'buffer'));
  const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const bufferAmount = Math.round(subtotal * bufferRate);
  const bufferItem: BudgetItem = {
    id: 'buffer',
    label: `Emergency buffer (${Math.round(bufferRate * 100)}%)`,
    category: 'buffer',
    unit: 'trip',
    rate: bufferAmount,
    quantity: 1,
    amount: bufferAmount,
    editable: false,
    note: 'For delays, weather changes and surprises',
  };
  const total = subtotal + bufferAmount;
  const travelers = Math.max(1, options.travelers);
  const days = Math.max(1, options.days);
  const maxBudget = options.maxBudget ?? null;
  const overBudget = maxBudget !== null && total > maxBudget;

  return {
    lineItems: [...lineItems, bufferItem],
    subtotal,
    bufferRate,
    bufferAmount,
    total,
    perPerson: Math.round(total / travelers),
    perDay: Math.round(total / days),
    travelers,
    days,
    maxBudget,
    overBudget,
    overBy: overBudget && maxBudget !== null ? total - maxBudget : 0,
  };
}

/** Compares the three travel styles using destination baselines. */
export function estimateStyleTotals(
  destination: Destination,
  form: TripForm,
  roundTripPerPerson: number,
): StyleComparison[] {
  const days = tripDays(form);
  const nights = nightsBetween(form);
  const travelers = travelersCount(form);
  const rooms = roomsCount(form);

  return (Object.keys(STYLE_META) as TravelStyle[]).map((style) => {
    const subtotal =
      destination.stayPerNight[style] * rooms * nights +
      destination.foodPerDay[style] * travelers * days +
      destination.localTransportPerDay[style] * days +
      destination.activitiesPerPerson[style] * travelers +
      destination.shoppingPerPerson[style] * travelers +
      roundTripPerPerson * travelers;
    const total = Math.round(subtotal * (1 + DEFAULT_BUFFER_RATE));
    return {
      style,
      total,
      perPerson: Math.round(total / travelers),
      perDay: Math.round(total / days),
    };
  });
}

export interface SavingsContext {
  selectedMode?: TransportMode;
  currentRoundTripPerPerson?: number;
  trainRoundTripPerPerson?: number;
}

export function buildSavingsSuggestions(
  summary: BudgetSummary,
  destination: Destination,
  form: TripForm,
  context: SavingsContext = {},
): SavingsSuggestion[] {
  const suggestions: SavingsSuggestion[] = [];
  const travelers = travelersCount(form);
  const item = (id: string) => summary.lineItems.find((line) => line.id === id);

  const stay = item('stay');
  if (stay) {
    const cheaperRate = destination.stayPerNight.budget;
    if (stay.rate > cheaperRate * 1.15) {
      const savings = Math.round((stay.rate - cheaperRate) * stay.quantity);
      if (savings > 300) {
        suggestions.push({
          id: 'stay',
          title: 'Move to a budget stay',
          detail: 'Guesthouses and hostels in this destination are clean, central and often family-run.',
          savings,
        });
      }
    }
  }

  const food = item('food');
  if (food) {
    const cheaperRate = destination.foodPerDay.budget;
    if (food.rate > cheaperRate * 1.15) {
      const savings = Math.round((food.rate - cheaperRate) * food.quantity);
      if (savings > 200) {
        suggestions.push({
          id: 'food',
          title: 'Eat one meal a day local',
          detail: 'Swap one restaurant meal for a thali or street-food stop. Same flavour, a third of the price.',
          savings,
        });
      }
    }
  }

  if (
    context.selectedMode &&
    context.selectedMode !== 'train' &&
    context.currentRoundTripPerPerson &&
    context.trainRoundTripPerPerson &&
    context.currentRoundTripPerPerson > context.trainRoundTripPerPerson
  ) {
    const savings = Math.round(
      (context.currentRoundTripPerPerson - context.trainRoundTripPerPerson) * travelers,
    );
    if (savings > 300) {
      suggestions.push({
        id: 'transport',
        title: 'Switch to the train',
        detail: 'An overnight train keeps the journey scenic and removes a hotel night from the budget.',
        savings,
      });
    }
  }

  const activities = item('activities');
  if (activities && activities.amount > 2000) {
    const savings = Math.round(activities.amount * 0.2);
    suggestions.push({
      id: 'activities',
      title: 'Pick two paid experiences, not five',
      detail: 'Choose the two activities you will remember and replace the rest with free viewpoints and walks.',
      savings,
    });
  }

  return suggestions.sort((a, b) => b.savings - a.savings).slice(0, 4);
}

export function totalFromItems(items: BudgetItem[], bufferRate = DEFAULT_BUFFER_RATE): number {
  const subtotal = withAmounts(items).reduce((sum, line) => sum + line.amount, 0);
  return subtotal + Math.round(subtotal * bufferRate);
}

export function newCustomItem(partial: Partial<BudgetItem> = {}): BudgetItem {
  return {
    id: uid('budget'),
    label: 'Custom line item',
    category: 'shopping',
    unit: 'trip',
    rate: 1000,
    quantity: 1,
    amount: 1000,
    editable: true,
    min: 0,
    max: 50000,
    step: 100,
    ...partial,
  };
}
