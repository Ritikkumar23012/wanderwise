import { config } from '../config';
import { cached } from '../lib/cache';
import { fetchJson } from '../lib/http';
import { cleanHtml, fileNameTitle } from '../lib/text';

export interface CommonsPhoto {
  id: string;
  title: string;
  name: string;
  url: string;
  descriptionUrl?: string;
  width: number;
  height: number;
  lat?: number;
  lng?: number;
  description?: string;
  artist?: string;
  license?: string;
}

interface CommonsPage {
  pageid: number;
  title: string;
  coordinates?: { lat: number; lon: number }[];
  imageinfo?: {
    thumburl?: string;
    url?: string;
    descriptionurl?: string;
    width?: number;
    height?: number;
    mime?: string;
    extmetadata?: Record<string, { value?: string }>;
  }[];
}

interface CommonsResponse {
  query?: { pages?: Record<string, CommonsPage> };
}

const BAD_TITLE =
  /(map|diagram|logo|flag|coat of arms|plaque|signboard|signage|document|scan|chart|poster|stamp|book|cover|screenshot|plan of|layout)/i;

export async function nearbyCommonsPhotos(
  lat: number,
  lng: number,
  radiusMeters = 12000,
  limit = 30,
  signal?: AbortSignal,
): Promise<CommonsPhoto[]> {
  const key = `commons:nearby:${lat.toFixed(3)}:${lng.toFixed(3)}:${radiusMeters}:${limit}`;
  return cached(key, config.ttl.photos, async () => {
    const url = new URL('https://commons.wikimedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('format', 'json');
    url.searchParams.set('generator', 'geosearch');
    url.searchParams.set('ggscoord', `${lat}|${lng}`);
    url.searchParams.set('ggsradius', String(Math.min(10000, Math.max(500, radiusMeters))));
    url.searchParams.set('ggslimit', String(Math.min(50, Math.max(10, limit))));
    url.searchParams.set('ggsnamespace', '6');
    url.searchParams.set('prop', 'imageinfo|coordinates');
    url.searchParams.set('iiprop', 'url|size|mime|extmetadata');
    url.searchParams.set('iiurlwidth', '1400');
    url.searchParams.set(
      'iiextmetadatafilter',
      'ImageDescription|Artist|LicenseShortName|Credit|ObjectName',
    );
    url.searchParams.set('origin', '*');

    const data = await fetchJson<CommonsResponse>(url.toString(), {
      provider: 'Wikimedia Commons',
      signal,
      timeoutMs: 18000,
    });

    const photos: CommonsPhoto[] = [];
    for (const page of Object.values(data.query?.pages ?? {})) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime ?? '';
      if (!/^image\/(jpeg|png|webp)$/i.test(mime)) continue;
      if ((info.width ?? 0) < 900 || (info.height ?? 0) < 600) continue;
      const ratio = (info.width ?? 1) / (info.height ?? 1);
      if (ratio < 0.62 || ratio > 2.6) continue;
      if (BAD_TITLE.test(page.title)) continue;
      const title = fileNameTitle(page.title);
      if (title.length < 3) continue;

      const metadata = info.extmetadata ?? {};
      const urlValue = info.thumburl || info.url;
      if (!urlValue) continue;

      photos.push({
        id: `commons-${page.pageid}`,
        title: page.title,
        name: title,
        url: urlValue,
        descriptionUrl: info.descriptionurl,
        width: info.width ?? 0,
        height: info.height ?? 0,
        lat: page.coordinates?.[0]?.lat,
        lng: page.coordinates?.[0]?.lon,
        description: cleanHtml(metadata.ImageDescription?.value).slice(0, 260),
        artist: cleanHtml(metadata.Artist?.value).slice(0, 120),
        license: cleanHtml(metadata.LicenseShortName?.value).slice(0, 60),
      });
    }

    return photos.sort((a, b) => b.width * b.height - a.width * a.height);
  });
}
