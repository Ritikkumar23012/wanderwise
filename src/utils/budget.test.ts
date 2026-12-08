import { describe, expect, it } from 'vitest';
import { destinations } from '@/data';
import type { TripForm } from '@/types';
import {
  buildBudgetItems,
  calculateBudget,
  travelersCount,
  updateItem,
} from '@/utils/budget';

const form: TripForm = {
  origin: 'Raipur',
  destinationId: 'jaipur',
  startDate: '2026-01-10',
  endDate: '2026-01-13',
  adults: 2,
  children: 1,
  style: 'standard',
  interests: ['history', 'photography'],
  currency: 'INR',
};

const destination = destinations.find((item) => item.id === 'jaipur')!;

function makeItems() {
  return buildBudgetItems({
    destination,
    form,
    transportGoingPerPerson: 3200,
    transportReturnPerPerson: 3100,
    transportGoingLabel: 'Train',
    transportReturnLabel: 'Train',
  });
}

describe('budget calculation', () => {
  it('builds one line per category', () => {
    const items = makeItems();
    expect(items).toHaveLength(7);
    expect(items.every((item) => item.amount === item.rate * item.quantity)).toBe(true);
    expect(travelersCount(form)).toBe(3);
  });

  it('adds a 10% emergency buffer to the subtotal', () => {
    const summary = calculateBudget(makeItems(), {
      travelers: 3,
      days: 4,
      maxBudget: 100000,
    });
    expect(summary.subtotal).toBeGreaterThan(0);
    expect(summary.bufferAmount).toBe(Math.round(summary.subtotal * 0.1));
    expect(summary.total).toBe(summary.subtotal + summary.bufferAmount);
    expect(summary.perPerson).toBe(Math.round(summary.total / 3));
    expect(summary.perDay).toBe(Math.round(summary.total / 4));
    expect(summary.overBudget).toBe(summary.total > 100000);
  });

  it('recalculates instantly when a rate is edited', () => {
    const items = makeItems();
    const before = calculateBudget(items, { travelers: 3, days: 4 });
    const edited = updateItem(items, 'stay', { rate: 4000 });
    const after = calculateBudget(edited, { travelers: 3, days: 4 });
    expect(after.total).toBeGreaterThan(before.total);
    expect(after.lineItems.find((item) => item.id === 'stay')?.amount).toBe(4000 * 3 * 3);
  });

  it('flags a plan above the max budget', () => {
    const summary = calculateBudget(makeItems(), {
      travelers: 3,
      days: 4,
      maxBudget: 1000,
    });
    expect(summary.overBudget).toBe(true);
    expect(summary.overBy).toBe(summary.total - 1000);
  });
});
