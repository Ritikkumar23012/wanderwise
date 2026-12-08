import { config } from '../config';

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface FetchOptions {
  provider: string;
  headers?: Record<string, string>;
  method?: 'GET' | 'POST';
  body?: string;
  timeoutMs?: number;
  retries?: number;
  signal?: AbortSignal;
}

/** JSON fetch with timeouts, retries for transient upstream failures and a UA. */
export async function fetchJson<T>(url: string, options: FetchOptions): Promise<T> {
  const {
    provider,
    headers = {},
    method = 'GET',
    body,
    timeoutMs = config.providerTimeoutMs,
    retries = 2,
    signal,
  } = options;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });

    try {
      const response = await fetch(url, {
        method,
        body,
        signal: controller.signal,
        headers: {
          'User-Agent': config.userAgent,
          Accept: 'application/json',
          'Accept-Language': 'en',
          ...headers,
        },
      });

      if (response.status === 429 || response.status >= 500) {
        lastError = new ProviderError(
          `${provider} responded ${response.status}`,
          provider,
          response.status,
        );
        if (attempt < retries) {
          const retryAfter = Number(response.headers.get('retry-after'));
          await sleep(Number.isFinite(retryAfter) ? retryAfter * 1000 : 600 * (attempt + 1));
          continue;
        }
        throw lastError;
      }

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new ProviderError(
          `${provider} responded ${response.status}${detail ? `: ${detail.slice(0, 160)}` : ''}`,
          provider,
          response.status,
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      lastError = error;
      if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (error instanceof ProviderError && error.status && error.status < 500 && error.status !== 429) {
        throw error;
      }
      if (attempt < retries) {
        await sleep(400 * (attempt + 1));
        continue;
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new ProviderError(`${provider} request failed`, provider);
}
