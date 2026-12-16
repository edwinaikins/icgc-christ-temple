import { CONNECT_PATH } from '../../../shared/connect';
import { TESTIMONY_PATH } from '../../../shared/testimony';
import { PRAYER_PATH } from '../../../shared/prayer';

/**
 * Built-in forms that open as a pop-up instead of a page:
 *   /connect   → Let's Connect card
 *   /testimony → Share your testimony
 *   /prayer    → Prayer request
 * Any link (menu, Next Steps card, CMS) set to one of these paths opens the form.
 */
export type BuiltInForm = 'connect' | 'testimony' | 'prayer';
const PATHS: Record<BuiltInForm, string> = { connect: CONNECT_PATH, testimony: TESTIMONY_PATH, prayer: PRAYER_PATH };

export function builtInForm(url?: string): BuiltInForm | null {
  if (!url) return null;
  const path = url.replace(/^https?:\/\/[^/]+/, '').replace(/\/+$/, '');
  return (Object.keys(PATHS) as BuiltInForm[]).find((k) => path === PATHS[k]) ?? null;
}

export const openForm = (form: BuiltInForm) => window.dispatchEvent(new CustomEvent('open-form', { detail: form }));
export const onOpenForm = (form: BuiltInForm, fn: () => void) => {
  const h = (e: Event) => { if ((e as CustomEvent).detail === form) fn(); };
  window.addEventListener('open-form', h);
  return () => window.removeEventListener('open-form', h);
};
