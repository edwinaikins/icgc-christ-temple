// Share links + deep links, same approach as the De Elites site.
// A shared event looks like https://<site>/events/<id>, an album /gallery/<id>.
// The site has no router: on load the section reads the id once, then the URL
// is reset to "/" (vercel.json sends every path to index.html).

export const canShareNatively = () => typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function';

export function absoluteUrl(path: string): string {
  return `${window.location.origin}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Opens the phone's share sheet. True if shown (even if the person cancelled). */
export async function shareNative(data: { title: string; text?: string; url: string }): Promise<boolean> {
  if (!canShareNatively()) return false;
  try { await (navigator as any).share(data); return true; }
  catch (err: any) { return err?.name === 'AbortError'; }
}

export const whatsappShareUrl = (title: string, url: string) => `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
export const facebookShareUrl = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
export const xShareUrl = (title: string, url: string) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;

/** consumeDeepLinkId('/events') on ".../events/abc" → "abc" (once). */
export function consumeDeepLinkId(prefix: string, only?: string): string | null {
  const path = window.location.pathname.replace(/\/+$/, '');
  const m = path.match(new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/([^/]+)$`));
  if (!m) return null;
  if (only !== undefined && m[1] !== only) return null; // e.g. consumeDeepLinkId('', 'connect') for /connect
  window.history.replaceState({}, '', '/');
  return decodeURIComponent(m[1]);
}
