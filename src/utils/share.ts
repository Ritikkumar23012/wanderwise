import type { TripSnapshot } from '@/types';

/**
 * Share payloads are deflate-compressed before base64url encoding. A live
 * destination snapshot is ~17 KB of JSON, which is larger than many servers'
 * HTTP header limits (Node rejects request lines over 16 KB) and is easily
 * truncated by chat apps. Compression brings a typical live trip under 6 KB.
 *
 * The token carries a one-character marker so links created before compression
 * (`j…` or unprefixed) still open.
 */
const COMPRESSED = 'z';
const PLAIN = 'j';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const withPadding = padded + '='.repeat((4 - (padded.length % 4)) % 4);
  const binary = atob(withPadding);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function hasCompression(): boolean {
  return typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
}

async function compress(json: string): Promise<Uint8Array | null> {
  if (!hasCompression()) return null;
  try {
    const stream = new Blob([json])
      .stream()
      .pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

async function decompress(bytes: Uint8Array): Promise<string> {
  // Copy into a plain ArrayBuffer-backed view so Blob accepts it across TS libs.
  const view = new Uint8Array(bytes.length);
  view.set(bytes);
  const stream = new Blob([view]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

function normalizeSnapshot(parsed: unknown): TripSnapshot | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const snapshot = parsed as TripSnapshot;
  if (!snapshot.form || typeof snapshot.form !== 'object') return null;
  if (!snapshot.form.destinationId || !snapshot.form.startDate || !snapshot.form.endDate) {
    return null;
  }
  return {
    form: snapshot.form,
    budgetItems: Array.isArray(snapshot.budgetItems) ? snapshot.budgetItems : null,
    maxBudget: Number(snapshot.maxBudget) || 0,
    selectedTransport: snapshot.selectedTransport ?? null,
    itinerary: Array.isArray(snapshot.itinerary) ? snapshot.itinerary : [],
    packing: Array.isArray(snapshot.packing) ? snapshot.packing : [],
  };
}

export async function encodeSnapshot(snapshot: TripSnapshot): Promise<string> {
  const json = JSON.stringify(snapshot);
  const compressed = await compress(json);
  if (compressed) return COMPRESSED + toBase64Url(compressed);
  return PLAIN + toBase64Url(new TextEncoder().encode(json));
}

export async function decodeSnapshot(token: string): Promise<TripSnapshot | null> {
  if (!token) return null;
  try {
    if (token.startsWith(COMPRESSED)) {
      if (!hasCompression()) return null;
      const json = await decompress(fromBase64Url(token.slice(1)));
      return normalizeSnapshot(JSON.parse(json));
    }
    // `j…` is the uncompressed format; anything else predates the marker.
    const legacy = token.startsWith(PLAIN) ? token.slice(1) : token;
    const json = new TextDecoder().decode(fromBase64Url(legacy));
    return normalizeSnapshot(JSON.parse(json));
  } catch {
    return null;
  }
}

export async function buildShareUrl(snapshot: TripSnapshot): Promise<string> {
  const url = new URL(window.location.origin + '/shared');
  url.searchParams.set('trip', await encodeSnapshot(snapshot));
  return url.toString();
}

export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
}
