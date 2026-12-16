import type { ContactMessage, SiteContent } from '../../../shared/types';

/** CMS base URL, e.g. https://cms.solictemple.org — empty means "no backend". */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || '';
export const hasBackend = API_URL.length > 0;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try { const body = await res.json(); if (body?.error) msg = body.error; } catch { /* not JSON */ }
    throw new Error(msg);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

/** GET /api/site — the whole public site in one payload. */
export const fetchSiteContent = () => request<Partial<SiteContent>>('/api/site');

/** POST /api/contact — "Write to us" form. */
export const sendContactMessage = (msg: ContactMessage) =>
  request<void>('/api/contact', { method: 'POST', body: JSON.stringify(msg) });

/** POST /api/newsletter — footer newsletter signup. */
export const subscribeNewsletter = (email: string) =>
  request<void>('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) });

/**
 * Images uploaded through the CMS are stored as "/uploads/…" paths on the CMS
 * server. Prefix those with the CMS address; leave full URLs and the site's
 * own /logo.png etc. alone.
 */
export const asset = (url?: string) =>
  url && url.startsWith('/uploads/') && API_URL ? `${API_URL}${url}` : url ?? '';

/** POST /api/events/:id/rsvp — "I'll attend" registration. */
export const sendRsvp = (eventId: string, body: import('../../../shared/types').RsvpRequest) =>
  request<{ ok: true; updated: boolean }>(`/api/events/${encodeURIComponent(eventId)}/rsvp`, { method: 'POST', body: JSON.stringify(body) });

/** POST /api/connect — the "Let's Connect" card. */
export const sendConnect = (body: import('../../../shared/connect').ConnectRequest) =>
  request<void>('/api/connect', { method: 'POST', body: JSON.stringify(body) });

/** POST /api/testimony — "Share your testimony". */
export const sendTestimony = (body: import('../../../shared/testimony').TestimonyRequest) =>
  request<void>('/api/testimony', { method: 'POST', body: JSON.stringify(body) });

/** POST /api/prayer — prayer request. */
export const sendPrayer = (body: import('../../../shared/prayer').PrayerRequest) =>
  request<void>('/api/prayer', { method: 'POST', body: JSON.stringify(body) });
