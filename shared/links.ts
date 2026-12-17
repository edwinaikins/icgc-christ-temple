/**
 * Links typed into the CMS are often missing "https://" (e.g. "www.example.com/page").
 * Browsers treat those as paths on the current site, producing addresses like
 * https://www.icgcsolictemple.co.uk/www.example.com/page. These helpers fix that.
 */

/** "www.x.com/p" → "https://www.x.com/p". Leaves /paths, #anchors, mailto:, tel:, and full URLs alone. */
export function normalizeUrl(url: string | undefined | null): string {
  const u = (url ?? '').trim();
  if (!u || u.startsWith('/') || u.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(u)) return u;
  if (u.startsWith('//')) return `https:${u}`;
  // looks like a domain: "something.tld" before the first / ? or #
  if (/^[^\s/?#]+\.[a-z]{2,}([/?#:]|$)/i.test(u)) return `https://${u}`;
  return u;
}

/** Path part of a link, ignoring scheme and host: "https://www.site.co.uk/prayer/" → "/prayer". */
export function linkPath(url: string | undefined | null): string {
  const u = normalizeUrl(url);
  const path = u.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  return path.startsWith('/') ? path : `/${path}`;
}
