import {
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSun,
  Snowflake,
  Sun,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { WeatherCondition, WeatherDay } from '@/types';
import { formatDateShort, formatWeekday } from '@/utils/date';
import { Skeleton } from '@/components/ui/Skeleton';

const ICONS: Record<WeatherCondition, LucideIcon> = {
  sunny: Sun,
  'partly-cloudy': CloudSun,
  cloudy: Cloud,
  rain: CloudRain,
  thunder: CloudLightning,
  snow: Snowflake,
};

const TONES: Record<WeatherCondition, string> = {
  sunny: 'text-amber-500',
  'partly-cloudy': 'text-sky-500',
  cloudy: 'text-slate-500',
  rain: 'text-sky-700',
  thunder: 'text-violet-600',
  snow: 'text-cyan-500',
};

export function WeatherStrip({ days, loading }: { days: WeatherDay[]; loading?: boolean }) {
  if (loading) {
    return (
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-32 shrink-0 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (days.length === 0) return null;

  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" aria-label="Trip weather forecast">
      {days.map((day) => {
        const Icon = ICONS[day.condition];
        return (
          <div
            key={day.date}
            className="min-w-[128px] flex-1 rounded-2xl border border-ink-900/[0.06] bg-white p-3 dark:border-white/10 dark:bg-ink-800/70"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-700/70 dark:text-sand-100/70">
              {formatWeekday(day.date)} · {formatDateShort(day.date)}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <Icon className={`h-6 w-6 ${TONES[day.condition]}`} aria-hidden="true" />
              <p className="text-xs font-semibold leading-tight text-ink-900 dark:text-white">
                {day.label}
              </p>
            </div>
            <p className="mt-1.5 text-xs font-bold text-ink-900 dark:text-white">
              {day.highC}° <span className="font-medium text-ink-700/70 dark:text-sand-100/70">{day.lowC}°</span>
              <span className="ml-2 font-medium text-sky-700 dark:text-sky-300">
                {day.precipitationChance}% rain
              </span>
            </p>
          </div>
        );
      })}
    </div>
  );
}
