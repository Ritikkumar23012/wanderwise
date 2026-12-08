import type { TransportOption, TravelStyle } from '@/types';

export function perPersonRange(
  option: TransportOption,
  travelers: number,
): [number, number] {
  const people = Math.max(1, travelers);
  if (option.pricing === 'perVehicle') {
    return [Math.round(option.priceMin / people), Math.round(option.priceMax / people)];
  }
  return [option.priceMin, option.priceMax];
}

export function perPersonMid(option: TransportOption, travelers: number): number {
  const [min, max] = perPersonRange(option, travelers);
  return Math.round((min + max) / 2);
}

const PRICE_WEIGHT: Record<TravelStyle, number> = {
  budget: 0.74,
  standard: 0.52,
  luxury: 0.24,
};

/** Scores options 0–100 and returns the best id for the chosen style. */
export function recommendTransportId(
  options: TransportOption[],
  travelers: number,
  style: TravelStyle,
): string {
  if (options.length === 0) return '';
  const mids = options.map((option) => perPersonMid(option, travelers));
  const min = Math.min(...mids);
  const max = Math.max(...mids);
  const spread = max - min || 1;
  const priceWeight = PRICE_WEIGHT[style];

  let bestId = options[0].id;
  let bestScore = -Infinity;

  options.forEach((option, index) => {
    const priceScore = (max - mids[index]) / spread;
    const comfortScore = option.comfort / 5;
    const styleBonus = option.recommendedForStyles.includes(style) ? 0.12 : 0;
    const score = priceScore * priceWeight + comfortScore * (1 - priceWeight) + styleBonus;
    if (score > bestScore) {
      bestScore = score;
      bestId = option.id;
    }
  });

  return bestId;
}

export function scoreOptions(
  options: TransportOption[],
  travelers: number,
  style: TravelStyle,
): TransportOption[] {
  const recommendedId = recommendTransportId(options, travelers, style);
  return options.map((option) => ({
    ...option,
    recommended: option.id === recommendedId,
    score: Math.round(
      ((perPersonMid(option, travelers) /
        Math.max(1, ...options.map((candidate) => perPersonMid(candidate, travelers)))) *
        PRICE_WEIGHT[style] +
        (option.comfort / 5) * (1 - PRICE_WEIGHT[style])) *
        100,
    ),
  }));
}

export function fareLabel(option: TransportOption, travelers: number): string {
  const [min, max] = perPersonRange(option, travelers);
  return `₹${min.toLocaleString('en-IN')}–${max.toLocaleString('en-IN')}`;
}

export function transportSummary(option: TransportOption, travelers: number): string {
  const [min, max] = perPersonRange(option, travelers);
  return `${option.label} · ₹${min.toLocaleString('en-IN')}–${max.toLocaleString('en-IN')} pp`;
}
