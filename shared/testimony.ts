/** "Share your testimony" (praise report) — same fields as the church's Microsoft Form. */
export interface TestimonyRequest {
  testimony: string;   // "Let us know what God has done for you" (required)
  name?: string;       // optional
  contact?: string;    // optional — phone or email
  /** honeypot — must stay empty */
  website?: string;
}

export const TESTIMONY_PATH = '/testimony';
export const TESTIMONY_MAX = 5000;

export function validateTestimony(t: Partial<TestimonyRequest>): string | null {
  const text = typeof t.testimony === 'string' ? t.testimony.trim() : '';
  if (text.length < 10) return 'Please tell us what God has done for you.';
  if (text.length > TESTIMONY_MAX) return `Please keep your testimony under ${TESTIMONY_MAX} characters.`;
  return null;
}
