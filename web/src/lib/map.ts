import type { Contact } from '../../../shared/types';
import { normalizeUrl } from '../../../shared/links';

/** The address shown on the embedded map. */
export function mapPlace(c: Contact): string {
  return (c.mapPlace?.trim() || c.address.join(' ').replace(/,\s*,/g, ',')).trim();
}

/**
 * iframe src for the map. A custom Google "Embed a map" code wins (whole <iframe> or just its src);
 * otherwise a key-free Google Maps embed searching for the place.
 */
export function mapEmbedSrc(c: Contact): string {
  const custom = c.mapEmbedUrl?.trim();
  if (custom) {
    const src = custom.match(/src=["']([^"']+)["']/i)?.[1] ?? custom;
    if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/i.test(src)) return src.replace(/&amp;/g, '&');
  }
  const place = mapPlace(c);
  return place ? `https://maps.google.com/maps?q=${encodeURIComponent(place)}&z=16&hl=en&output=embed` : '';
}

/** Link that opens Google Maps (app on phones) for directions. */
export function directionsUrl(c: Contact): string {
  const link = normalizeUrl(c.mapUrl);
  if (link) return link;
  const place = mapPlace(c);
  return place ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}` : '';
}
