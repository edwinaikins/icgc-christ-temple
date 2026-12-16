/**
 * The "Let's Connect" card — same questions as the church's Microsoft Form.
 * Used by the website form, the CMS API (validation) and the admin (labels).
 */
export const GENDERS = ['Male', 'Female'] as const;
export const AGE_GROUPS = ['17-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70 and above'] as const;
export const HEARD_VIA = ['Personal Invitation', 'Community Evangelism', 'Living Word Broadcast (Television)', 'Social Media'] as const;
export const INTENTIONS = ['I am only visiting', 'I would like to join the Church', 'I would like to know more about the Church', 'I am undecided'] as const;
export const CONTACT_PREFS = ['Phone Call', 'WhatsApp', 'Email', 'SMS'] as const;

export interface ConnectRequest {
  name: string;
  phone?: string;
  residence?: string;
  email?: string;
  gender: (typeof GENDERS)[number];
  ageGroup: (typeof AGE_GROUPS)[number];
  heardVia: (typeof HEARD_VIA)[number];
  intention: (typeof INTENTIONS)[number];
  contactPref: (typeof CONTACT_PREFS)[number];
  /** honeypot — must stay empty */
  website?: string;
}

/** Where a Let's Connect link points when the form is the built-in one. */
export const CONNECT_PATH = '/connect';

/** Returns an error message, or null if the card is valid. Shared by browser and server. */
export function validateConnect(c: Partial<ConnectRequest>): string | null {
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  if (s(c.name).length < 2) return 'Please enter your name.';
  if (!GENDERS.includes(c.gender as never)) return 'Please select your gender.';
  if (!AGE_GROUPS.includes(c.ageGroup as never)) return 'Please select your age group.';
  if (!HEARD_VIA.includes(c.heardVia as never)) return 'Please tell us how you heard about our church.';
  if (!INTENTIONS.includes(c.intention as never)) return 'Please select what applies to you.';
  if (!CONTACT_PREFS.includes(c.contactPref as never)) return 'Please choose how we should connect with you.';
  const phone = s(c.phone), email = s(c.email);
  if (phone && !/^[+\d][\d\s()-]{6,}$/.test(phone)) return 'Please enter a valid phone number, e.g. 07958 029691.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address.';
  if (c.contactPref === 'Email' && !email) return 'You chose Email — please enter your email address.';
  if (c.contactPref !== 'Email' && !phone) return `You chose ${c.contactPref} — please enter your phone number.`;
  return null;
}

/**
 * Phone number → international digits for WhatsApp links.
 * UK mobiles 07… (11 digits) → 447…, Ghana 0… (10 digits) → 233…, +/00 prefixes kept.
 */
export function waNumber(phone: string) {
  let d = phone.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d.slice(1);
  if (d.startsWith('00')) return d.slice(2);
  if (d.startsWith('0') && d.length === 11) return `44${d.slice(1)}`;
  if (d.startsWith('0') && d.length === 10) return `233${d.slice(1)}`;
  return d;
}
