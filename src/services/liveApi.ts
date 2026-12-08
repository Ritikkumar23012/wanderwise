/** Thin client for the WanderWise live-data API. */

const BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api').replace(
  /\/$/,
  '',
);

export class LiveApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'LiveApiError';
  }
}

type ParamValue = string | number | boolean | null | undefined;

function url(path: string, params: Record<string, ParamValue> = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return `${BASE}${path}${query ? `?${query}` : ''}`;
}

export async function liveGet<T>(
  path: string,
  params: Record<string, ParamValue> = {},
  signal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });

  try {
    const response = await fetch(url(path, params), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      let message = `Live data request failed (${response.status}).`;
      try {
        const body = (await response.json()) as { error?: string; detail?: string };
        message = body.error ?? body.detail ?? message;
      } catch {
        // Keep the status-based message.
      }
      throw new LiveApiError(message, response.status);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (error instanceof LiveApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new LiveApiError('The live data service took too long to respond.', 504);
    }
    throw new LiveApiError(
      'The live data service is offline. Start it with "npm run dev" and try again.',
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
