import { config } from '../config';
import { cached } from '../lib/cache';
import { fetchJson } from '../lib/http';
import { addDaysISO, clamp, hashString } from '../lib/text';
import type { DataMeta, WeatherPayload } from '../types';
import type { WeatherCondition, WeatherDay } from '../../src/types/index';

interface DailyWeather {
  time: string[];
  weather_code?: (number | null)[];
  weathercode?: (number | null)[];
  temperature_2m_max: (number | null)[];
  temperature_2m_min: (number | null)[];
  precipitation_probability_max?: (number | null)[];
  precipitation_sum?: (number | null)[];
}

interface OpenMeteoResponse {
  daily?: DailyWeather;
  timezone?: string;
}

const ATTRIBUTION = 'Weather data by Open-Meteo.com (CC BY 4.0)';

function meta(updatedAt = new Date().toISOString(), source: 'live' | 'estimated' = 'live'): DataMeta {
  return {
    source,
    updatedAt,
    providers: ['Open-Meteo'],
    attribution: ATTRIBUTION,
  };
}

const DESCRIPTIONS: Record<number, { condition: WeatherCondition; label: string }> = {
  0: { condition: 'sunny', label: 'Clear skies' },
  1: { condition: 'sunny', label: 'Mostly clear' },
  2: { condition: 'partly-cloudy', label: 'Partly cloudy' },
  3: { condition: 'cloudy', label: 'Overcast' },
  45: { condition: 'cloudy', label: 'Foggy' },
  48: { condition: 'cloudy', label: 'Rime fog' },
  51: { condition: 'rain', label: 'Light drizzle' },
  53: { condition: 'rain', label: 'Drizzle' },
  55: { condition: 'rain', label: 'Heavy drizzle' },
  56: { condition: 'rain', label: 'Freezing drizzle' },
  57: { condition: 'rain', label: 'Freezing drizzle' },
  61: { condition: 'rain', label: 'Light rain' },
  63: { condition: 'rain', label: 'Rain' },
  65: { condition: 'rain', label: 'Heavy rain' },
  66: { condition: 'rain', label: 'Freezing rain' },
  67: { condition: 'rain', label: 'Freezing rain' },
  71: { condition: 'snow', label: 'Light snow' },
  73: { condition: 'snow', label: 'Snow' },
  75: { condition: 'snow', label: 'Heavy snow' },
  77: { condition: 'snow', label: 'Snow grains' },
  80: { condition: 'rain', label: 'Rain showers' },
  81: { condition: 'rain', label: 'Rain showers' },
  82: { condition: 'rain', label: 'Heavy showers' },
  85: { condition: 'snow', label: 'Snow showers' },
  86: { condition: 'snow', label: 'Heavy snow showers' },
  95: { condition: 'thunder', label: 'Thunderstorms' },
  96: { condition: 'thunder', label: 'Thunder and hail' },
  99: { condition: 'thunder', label: 'Thunder and hail' },
};

function describe(code: number | null | undefined) {
  return DESCRIPTIONS[code ?? 3] ?? DESCRIPTIONS[3];
}

function daysBetween(a: string, b: string): number {
  const start = new Date(`${a}T12:00:00Z`).getTime();
  const end = new Date(`${b}T12:00:00Z`).getTime();
  return Math.round((end - start) / 86_400_000);
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function windowFor(startDate: string, days: number): string[] {
  return Array.from({ length: Math.max(1, days) }, (_, index) => addDaysISO(startDate, index));
}

function forecastDays(
  daily: DailyWeather,
  startDate: string,
  days: number,
): WeatherDay[] {
  const index = new Map(daily.time.map((date, position) => [date, position]));
  return windowFor(startDate, days).flatMap((date) => {
    const position = index.get(date);
    if (position === undefined) return [];
    const code = daily.weather_code?.[position] ?? daily.weathercode?.[position] ?? 3;
    const description = describe(code);
    const high = daily.temperature_2m_max[position];
    const low = daily.temperature_2m_min[position];
    if (high === null || low === null) return [];
    const precipitation =
      daily.precipitation_probability_max?.[position] ??
      Math.min(90, Math.round((daily.precipitation_sum?.[position] ?? 0) * 18));
    return [
      {
        date,
        condition: description.condition,
        label: description.label,
        highC: Math.round(high),
        lowC: Math.round(low),
        precipitationChance: clamp(Math.round(precipitation), 0, 100),
      },
    ];
  });
}

function climateFallback(lat: number, lng: number, startDate: string, days: number): WeatherDay[] {
  const month = new Date(`${startDate}T12:00:00Z`).getUTCMonth();
  const absLat = Math.abs(lat);
  const tropical = absLat < 16;
  const subtropical = absLat < 28;
  const cold = absLat > 48;
  const summer = lat >= 0 ? month >= 3 && month <= 8 : month <= 2 || month >= 9;

  let high = cold ? 18 : tropical ? 31 : subtropical ? 29 : 24;
  let low = cold ? 8 : tropical ? 23 : subtropical ? 18 : 13;
  if (summer) {
    high += 4;
    low += 2;
  } else {
    high -= 3;
    low -= 4;
  }
  const seed = hashString(`${lat.toFixed(2)}:${lng.toFixed(2)}:${month}`);

  return windowFor(startDate, days).map((date, index) => {
    const roll = (seed + index * 0.137) % 1;
    const rain = tropical ? 42 : subtropical ? 26 : 22;
    const precipitationChance = Math.round(clamp(rain + (roll - 0.5) * 45, 3, 92));
    const condition: WeatherCondition =
      precipitationChance > 68
        ? roll > 0.55
          ? 'thunder'
          : 'rain'
        : precipitationChance > 38
          ? 'partly-cloudy'
          : cold && month <= 1
            ? 'snow'
            : 'sunny';
    return {
      date,
      condition,
      label:
        condition === 'thunder'
          ? 'Storm risk'
          : condition === 'rain'
            ? 'Showers possible'
            : condition === 'partly-cloudy'
              ? 'Sun and clouds'
              : condition === 'snow'
                ? 'Cold and clear'
                : 'Clear skies',
      highC: Math.round(high + (roll - 0.5) * 4),
      lowC: Math.round(low + (roll - 0.5) * 3),
      precipitationChance,
      meta: meta(undefined, 'estimated'),
    };
  });
}

export async function getWeather(
  lat: number,
  lng: number,
  startDate: string,
  days: number,
  signal?: AbortSignal,
): Promise<WeatherPayload> {
  const count = clamp(Math.round(days), 1, 14);
  const offset = daysBetween(todayISO(), startDate);
  const key = `weather:${lat.toFixed(2)}:${lng.toFixed(2)}:${startDate}:${count}`;

  return cached(key, config.ttl.weather, async () => {
    if (offset >= -1 && offset <= 13) {
      try {
        const url = new URL('https://api.open-meteo.com/v1/forecast');
        url.searchParams.set('latitude', String(lat));
        url.searchParams.set('longitude', String(lng));
        url.searchParams.set(
          'daily',
          'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        );
        url.searchParams.set('timezone', 'auto');
        url.searchParams.set('forecast_days', String(clamp(offset + count + 1, 2, 16)));
        const data = await fetchJson<OpenMeteoResponse>(url.toString(), {
          provider: 'Open-Meteo',
          signal,
          timeoutMs: 15000,
        });
        const forecast = data.daily ? forecastDays(data.daily, startDate, count) : [];
        if (forecast.length >= Math.min(count, 3)) {
          return {
            days: forecast.map((day) => ({ ...day, meta: meta() })),
            meta: meta(),
            kind: 'forecast' as const,
          };
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
      }
    }

    // Long-range trips: use last year's measured weather for the same dates.
    try {
      const previousYearStart = `${Number(startDate.slice(0, 4)) - 1}${startDate.slice(4)}`;
      const previousYearEnd = addDaysISO(previousYearStart, count - 1);
      const url = new URL('https://archive-api.open-meteo.com/v1/archive');
      url.searchParams.set('latitude', String(lat));
      url.searchParams.set('longitude', String(lng));
      url.searchParams.set('start_date', previousYearStart);
      url.searchParams.set('end_date', previousYearEnd);
      url.searchParams.set(
        'daily',
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum',
      );
      url.searchParams.set('timezone', 'auto');
      const data = await fetchJson<OpenMeteoResponse>(url.toString(), {
        provider: 'Open-Meteo Archive',
        signal,
        timeoutMs: 20000,
        retries: 1,
      });
      if (data.daily) {
        const historical = forecastDays(data.daily, previousYearStart, count);
        if (historical.length > 0) {
          const historicalMeta: DataMeta = {
            source: 'estimated',
            updatedAt: new Date().toISOString(),
            providers: ['Open-Meteo Historical Weather'],
            attribution:
              'Climate estimate from last year’s measured weather · Open-Meteo (CC BY 4.0)',
          };
          return {
            days: historical.map((day, index) => ({
              ...day,
              date: windowFor(startDate, count)[index] ?? day.date,
              meta: historicalMeta,
            })),
            meta: historicalMeta,
            kind: 'climate' as const,
          };
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
    }

    const fallback = climateFallback(lat, lng, startDate, count);
    return {
      days: fallback,
      meta: meta(undefined, 'estimated'),
      kind: 'climate' as const,
    };
  });
}
