/** Prayer request form — same fields as the old church site's form. */
export interface PrayerRequest {
  firstName: string;
  lastName: string;
  phone?: string;
  email: string;
  request: string;
  forLovedOne?: boolean;
  lovedOneName?: string;
  wantsContact?: boolean;
  /** honeypot — must stay empty */
  website?: string;
}

export const PRAYER_PATH = '/prayer';
export const PRAYER_MAX = 5000;

export function validatePrayer(p: Partial<PrayerRequest>): string | null {
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  if (!s(p.firstName) || !s(p.lastName)) return 'Please enter your first and last name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s(p.email))) return 'Please enter a valid email address.';
  const phone = s(p.phone);
  if (phone && !/^[+\d][\d\s()-]{6,}$/.test(phone)) return 'Please enter a valid phone number, e.g. 07958 029691.';
  if (s(p.request).length < 5) return 'Please share your prayer request with us.';
  if (s(p.request).length > PRAYER_MAX) return `Please keep your request under ${PRAYER_MAX} characters.`;
  return null;
}
