import { packing } from '@/data';
import type { Destination, PackingItem } from '@/types';

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export function buildPackingList(destination: Destination): PackingItem[] {
  const base = packing.base.flatMap((group) =>
    group.items.map((label) => ({
      id: `pack-${slug(label)}`,
      label,
      category: group.category,
      checked: false,
    })),
  );
  const extras = (packing.extras[destination.id] ?? []).map((label) => ({
    id: `pack-${slug(label)}`,
    label,
    category: `${destination.name} extras`,
    checked: false,
  }));
  return [...base, ...extras];
}
