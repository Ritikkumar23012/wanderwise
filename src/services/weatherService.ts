import { weatherPatterns } from '@/data';
import type { Destination, WeatherCondition, WeatherDay } from '@/types';
import { isAbortError, respond } from '@/services/api';
import { liveGet } from '@/services/liveApi';
import { addDaysISO, parseISO } from '@/utils/date';

const DEFAULT_PATTERN = [
  {
    condition: 'sunny' as WeatherCondition,
    label: 'Clear skies',
    highC: 28,
    lowC: 16,
    precipitationChance: 10,
  },
  {
    condition: 'partly-cloudy' as WeatherCondition,
    label: 'Sun and clouds',
    highC: 27,
    lowC: 17,
    precipitationChance: 20,
  },
];

function seasonalAdjustment(
  destinationId: string,
  month: number,
  pattern: (typeof DEFAULT_PATTERN)[number],
): (typeof DEFAULT_PATTERN)[number] {
  if (destinationId === 'manali') {
    if ([11, 12, 1, 2].includes(month)) {
      return {
        ...pattern,
        condition: pattern.precipitationChance > 25 ? 'snow' : pattern.condition,
        label: pattern.precipitationChance > 25 ? 'Snow showers' : 'Cold and clear',
        highC: pattern.highC - 5,
        lowC: pattern.lowC - 7,
      };
    }
    if ([6, 7, 8].includes(month)) {
      return { ...pattern, condition: 'rain', label: 'Monsoon showers', precipitationChance: Math.max(55, pattern.precipitationChance) };
    }
  }

  if (destinationId === 'goa' && [6, 7, 8, 9].includes(month)) {
    return {
      ...pattern,
      condition: pattern.precipitationChance > 35 ? 'thunder' : 'rain',
      label: 'Monsoon rain',
      highC: pattern.highC - 2,
      precipitationChance: Math.max(60, pattern.precipitationChance),
    };
  }

  if (destinationId === 'jaipur' && [4, 5, 6].includes(month)) {
    return {
      ...pattern,
      label: 'Hot and dry',
      highC: pattern.highC + 9,
      lowC: pattern.lowC + 7,
      precipitationChance: Math.min(pattern.precipitationChance, 10),
    };
  }

  if (destinationId === 'udaipur' && [4, 5, 6].includes(month)) {
    return {
      ...pattern,
      label: 'Hot and dry',
      highC: pattern.highC + 9,
      lowC: pattern.lowC + 7,
      precipitationChance: Math.min(pattern.precipitationChance, 10),
    };
  }

  if (destinationId === 'varanasi') {
    if ([4, 5, 6].includes(month)) {
      return {
        ...pattern,
        label: 'Hot and humid',
        highC: pattern.highC + 12,
        lowC: pattern.lowC + 8,
        precipitationChance: Math.min(pattern.precipitationChance, 10),
      };
    }
    if ([7, 8, 9].includes(month)) {
      return {
        ...pattern,
        condition: pattern.precipitationChance > 20 ? 'thunder' : 'rain',
        label: 'Monsoon rain',
        highC: pattern.highC + 4,
        lowC: pattern.lowC + 3,
        precipitationChance: Math.max(65, pattern.precipitationChance),
      };
    }
  }

  if (destinationId === 'leh' && [11, 12, 1, 2].includes(month)) {
    return {
      ...pattern,
      condition: 'snow',
      label: 'Deep winter',
      highC: -4,
      lowC: -15,
      precipitationChance: 15,
    };
  }

  return pattern;
}

export function buildForecast(
  destinationId: string,
  startDate: string,
  days: number,
): WeatherDay[] {
  const base = weatherPatterns[destinationId] ?? DEFAULT_PATTERN;
  const month = parseISO(startDate).getMonth() + 1;
  return Array.from({ length: Math.max(1, days) }).map((_, index) => {
    const pattern = base[index % base.length];
    const adjusted = seasonalAdjustment(destinationId, month, pattern);
    return {
      date: addDaysISO(startDate, index),
      condition: adjusted.condition,
      label: adjusted.label,
      highC: Math.round(adjusted.highC),
      lowC: Math.round(adjusted.lowC),
      precipitationChance: Math.round(adjusted.precipitationChance),
    };
  });
}

export async function getForecast(
  destinationId: string,
  startDate: string,
  days: number,
  signal?: AbortSignal,
): Promise<WeatherDay[]> {
  return respond(buildForecast(destinationId, startDate, days), signal, 260);
}

/**
 * Open-Meteo forecast for the exact destination coordinates. For trips beyond
 * the forecast horizon the server returns a measured climate estimate.
 */
export async function getForecastForDestination(
  destination: Destination,
  startDate: string,
  days: number,
  signal?: AbortSignal,
): Promise<WeatherDay[]> {
  try {
    const data = await liveGet<{ days: WeatherDay[] }>(
      '/weather',
      {
        lat: destination.coords.lat,
        lng: destination.coords.lng,
        start: startDate,
        days: Math.max(1, Math.min(14, days)),
      },
      signal,
    );
    if (data.days.length > 0) return data.days;
  } catch (error) {
    if (isAbortError(error)) throw error;
  }
  return respond(buildForecast(destination.id, startDate, days), signal, 240);
}
