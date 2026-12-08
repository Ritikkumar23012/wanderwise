const DAY_MS = 24 * 60 * 60 * 1000;

/** Local (not UTC) ISO date for today, formatted as yyyy-mm-dd. */
export function todayISO(): string {
  return toISO(new Date());
}

export function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISO(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addDaysISO(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

export function datesBetween(startISO: string, endISO: string): string[] {
  if (!startISO || !endISO) return [];
  const start = parseISO(startISO).getTime();
  const end = parseISO(endISO).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return [];
  const result: string[] = [];
  const count = Math.round((end - start) / DAY_MS) + 1;
  for (let i = 0; i < count; i += 1) {
    result.push(addDaysISO(startISO, i));
  }
  return result;
}

/** Inclusive day count between two ISO dates. */
export function tripDays(range: { startDate: string; endDate: string }): number {
  const days = datesBetween(range.startDate, range.endDate).length;
  return Math.max(1, days);
}

export function nightsBetween(range: {
  startDate: string;
  endDate: string;
}): number {
  return Math.max(1, tripDays(range) - 1);
}

export function formatDate(
  iso: string,
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  },
): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-IN', options).format(parseISO(iso));
}

export function formatDateShort(iso: string): string {
  return formatDate(iso, { day: 'numeric', month: 'short' });
}

export function formatWeekday(iso: string): string {
  return formatDate(iso, { weekday: 'short' });
}

export function formatDateRange(startISO: string, endISO: string): string {
  if (!startISO || !endISO) return '';
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  const sameMonth =
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear();
  const sameYear = start.getFullYear() === end.getFullYear();

  if (sameMonth) {
    return `${start.getDate()}–${new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(end)}`;
  }
  if (sameYear) {
    return `${new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
    }).format(start)} – ${new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(end)}`;
  }
  return `${formatDate(startISO)} – ${formatDate(endISO)}`;
}

/** 450 -> "7h 30m" */
export function durationLabel(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function timeLabel(slot: string): string {
  const [hoursRaw, minutesRaw] = slot.split(':').map(Number);
  const hours = hoursRaw % 12 === 0 ? 12 : hoursRaw % 12;
  const suffix = hoursRaw >= 12 ? 'PM' : 'AM';
  return `${hours}:${`${minutesRaw}`.padStart(2, '0')} ${suffix}`;
}

export function seasonForMonth(month: number): 'winter' | 'summer' | 'monsoon' {
  if (month >= 10 || month <= 1) return 'winter';
  if (month >= 6 && month <= 9) return 'monsoon';
  return 'summer';
}
