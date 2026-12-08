interface CacheEntry<T> {
  value: T;
  expires: number;
  storedAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

/**
 * Memoises an async loader. Expired entries are kept briefly and returned if
 * the provider fails, so a flaky upstream never empties the screen.
 */
export async function cached<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const existing = store.get(key) as CacheEntry<T> | undefined;
  if (existing && existing.expires > Date.now()) return existing.value;

  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) return running;

  const promise = loader()
    .then((value) => {
      store.set(key, { value, expires: Date.now() + ttlMs, storedAt: Date.now() });
      return value;
    })
    .catch((error: unknown) => {
      if (existing) {
        // Serve stale data rather than a blank page.
        store.set(key, { ...existing, expires: Date.now() + 60_000 });
        return existing.value;
      }
      throw error;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function cacheStats() {
  let fresh = 0;
  let stale = 0;
  const now = Date.now();
  for (const entry of store.values()) {
    if (entry.expires > now) fresh += 1;
    else stale += 1;
  }
  return { entries: store.size, fresh, stale };
}

/** Clears cached provider data; used by the ops endpoint and tests. */
export function clearCache(): void {
  store.clear();
  inflight.clear();
}
