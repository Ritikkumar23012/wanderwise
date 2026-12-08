/**
 * Image helper. Mock data stores short seeds; real image URLs pass through.
 * Swapping mock data for real APIs later only changes the stored strings.
 */
export function img(
  source: string,
  width = 900,
  height = 650,
): string {
  if (!source) return `https://picsum.photos/seed/wanderwise/${width}/${height}`;
  if (source.startsWith('http://') || source.startsWith('https://')) return source;
  return `https://picsum.photos/seed/${encodeURIComponent(source)}/${width}/${height}`;
}

export function srcSet(source: string, widths: number[] = [480, 900, 1400]): string {
  return widths.map((width) => `${img(source, width, Math.round(width * 0.72))} ${width}w`).join(', ');
}
