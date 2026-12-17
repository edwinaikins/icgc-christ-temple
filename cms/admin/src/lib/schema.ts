import type { SiteContent } from '../../../../shared/types';

/**
 * Describes how each content section is edited. The editor UI is generated
 * from this, so adding a field to the website means adding one line here.
 */
export type Field =
  | { key: string; label: string; type: 'text' | 'textarea' | 'url' | 'date' | 'email'; help?: string; placeholder?: string; required?: boolean }
  | { key: string; label: string; type: 'image'; help?: string }
  | { key: string; label: string; type: 'boolean'; help?: string }
  | { key: string; label: string; type: 'media'; help?: string }
  | { key: string; label: string; type: 'icon' }
  | { key: string; label: string; type: 'select'; options: { value: string; label: string }[] }
  | { key: string; label: string; type: 'lines'; help?: string }
  | { key: string; label: string; type: 'list'; itemName: string; titleKey: string; fields: Field[]; help?: string };

export interface SectionDef {
  key: keyof SiteContent;
  title: string;
  description: string;
  group: 'Site' | 'Homepage' | 'Footer';
  /** object sections are a single form; list sections are repeatable items */
  kind: 'object' | 'list';
  fields: Field[];
  itemName?: string;
  titleKey?: string;
  /** sort list items by this key when saving (e.g. events by date) */
  sortBy?: string;
  sortDesc?: boolean;
}

type TextOpts = { help?: string; placeholder?: string; required?: boolean };
const t = (key: string, label: string, extra: TextOpts = {}): Field => ({ key, label, type: 'text', ...extra });
const ta = (key: string, label: string, help?: string): Field => ({ key, label, type: 'textarea', help });
const url = (key: string, label: string, help?: string): Field => ({ key, label, type: 'url', help, placeholder: 'https://' });

export const SECTIONS: SectionDef[] = [
  {
    key: 'settings', title: 'Site Settings', group: 'Site', kind: 'object',
    description: 'Church name, logo and the main links used across the site.',
    fields: [
      t('churchName', 'Church name', { required: true }), t('parentName', 'Parent church'), t('shortTag', 'Tagline under the name'),
      { key: 'logo', label: 'Logo', type: 'image', help: 'Transparent PNG works best.' },
      url('liveStreamUrl', 'Live stream link'), { key: 'connectUrl', label: '“Let’s Connect” link', type: 'text', help: 'Leave as /connect to use the built-in card (responses appear under Let’s Connect). Or paste an external form link.' },
      t('copyright', 'Footer copyright line', { placeholder: '© 2022–{year} International Central Gospel Church – Solic Temple. All rights reserved.', help: 'Write {year} where the current year should go — it updates by itself every January. Leave empty for the automatic line.' }),
      { key: 'popup', label: 'Floating pop-up (bottom corner)', type: 'select', options: [
        { value: 'auto', label: 'Next event, or else the next service' },
        { value: 'events', label: 'Only events (hide when none in the next 7 days)' },
        { value: 'off', label: 'Off' },
      ] },
    ],
  },
  {
    key: 'hero', title: 'Hero Banner', group: 'Homepage', kind: 'object',
    description: 'The first thing visitors see. The last word of the title is shown in gold.',
    fields: [
      t('badge', 'Badge text'), t('title', 'Title', { required: true }), t('slogan', 'Slogan'), ta('description', 'Description'),
      { key: 'backgroundImage', label: 'Background image', type: 'image', help: 'Shown faintly behind the text. Landscape, at least 1600px wide.' },
      t('primaryCtaText', 'Main button text'), t('secondaryCtaText', 'Second button text (opens live stream)'),
      { key: 'stats', label: 'Stats', type: 'list', itemName: 'stat', titleKey: 'value', fields: [t('value', 'Value'), t('label', 'Label')], help: 'Two to four work best.' },
    ],
  },
  {
    key: 'pillars', title: 'Who We Are', group: 'Homepage', kind: 'list', itemName: 'pillar', titleKey: 'name',
    description: 'The foundation cards. Clicking a card shows it in the spotlight with its scripture.',
    fields: [t('name', 'Name', { required: true }), { key: 'icon', label: 'Icon', type: 'icon' }, ta('description', 'Description'), ta('scripture', 'Scripture text'), t('reference', 'Reference', { placeholder: 'Acts 2:42 (KJV)' })],
  },
  {
    key: 'timeline', title: 'Our Story', group: 'Homepage', kind: 'list', itemName: 'milestone', titleKey: 'year',
    description: 'History timeline milestones, shown left to right.',
    fields: [t('year', 'Year', { required: true }), t('title', 'Title'), { key: 'icon', label: 'Icon', type: 'icon' }, ta('description', 'Description')],
  },
  {
    key: 'services', title: 'Service Times', group: 'Homepage', kind: 'list', itemName: 'service', titleKey: 'name',
    description: 'Regular weekly and monthly services.',
    fields: [
      t('name', 'Service name', { required: true }), t('day', 'When', { placeholder: 'Every Sunday' }), { key: 'icon', label: 'Icon', type: 'icon' },
      { key: 'slots', label: 'Times', type: 'list', itemName: 'time', titleKey: 'label', fields: [t('label', 'Label'), t('time', 'Time', { placeholder: '7:30 – 9:00 AM' })] },
    ],
  },
  {
    key: 'events', title: 'Events', group: 'Homepage', kind: 'list', itemName: 'event', titleKey: 'title', sortBy: 'date',
    description: 'Upcoming events show first; past events move to the “Past Events” tab with their photos and videos. An event within 7 days also appears in the floating banner.',
    fields: [
      t('title', 'Title', { required: true }), t('category', 'Category', { placeholder: 'e.g. Conference, Youth, Crusade' }),
      { key: 'date', label: 'Date', type: 'date', required: true }, { key: 'endDate', label: 'End date (multi-day events)', type: 'date' },
      t('time', 'Time', { placeholder: '6:00 PM' }), t('venue', 'Venue'), ta('description', 'Description'),
      { key: 'image', label: 'Banner image', type: 'image', help: 'Landscape works best (e.g. the event flyer or a photo).' },
      { key: 'rsvpEnabled', label: 'Let people register on the website', type: 'boolean', help: 'Adds an “I’ll Attend” button. Registrations appear under Event RSVPs.' },
      url('registrationUrl', 'External registration link (optional)', 'Only used when website registration is off.'),
      { key: 'media', label: 'Event photos & videos', type: 'media', help: 'Shown in the event’s “View Gallery”. Add them during or after the event.' },
    ],
  },
  {
    key: 'gallery', title: 'Gallery', group: 'Homepage', kind: 'list', itemName: 'album', titleKey: 'title', sortBy: 'date', sortDesc: true,
    description: 'Photo and video albums. Each category you use becomes a filter on the website. Newest albums show first.',
    fields: [
      t('title', 'Album title', { required: true }), t('category', 'Category', { placeholder: 'e.g. Sunday Service, Youth, Outreach' }),
      { key: 'date', label: 'Date', type: 'date' }, ta('description', 'Description'),
      { key: 'media', label: 'Photos & videos', type: 'media', help: 'Upload several at once, or paste YouTube / TikTok / Facebook / Instagram video links.' },
      { key: 'cover', label: 'Cover image (optional)', type: 'image', help: 'Leave empty to use the first photo.' },
    ],
  },
  {
    key: 'resources', title: 'Next Steps', group: 'Homepage', kind: 'list', itemName: 'resource', titleKey: 'title',
    description: 'Resource cards: downloads, forms and guides.',
    fields: [t('title', 'Title', { required: true }), { key: 'icon', label: 'Icon', type: 'icon' }, ta('description', 'Description'), { key: 'url', label: 'Link', type: 'text', placeholder: 'https://… or /connect, /testimony, /prayer', help: 'Use /connect (Let’s Connect card), /testimony (testimony form) or /prayer (prayer request form); anything else opens as a normal link.' }, t('ctaText', 'Button text', { placeholder: 'Download' })],
  },
  {
    key: 'watch', title: 'Watch & Listen', group: 'Homepage', kind: 'object',
    description: 'The video section. The live stream link is set in Site Settings.',
    fields: [
      t('heading', 'Heading'), ta('description', 'Description'),
      url('youtubeEmbedUrl', 'YouTube embed link', 'Use the embed form: https://www.youtube.com/embed/VIDEO_ID (or ?list=PLAYLIST_ID).'),
      url('youtubeChannelUrl', 'YouTube channel link'),
    ],
  },
  {
    key: 'give', title: 'Giving', group: 'Homepage', kind: 'object',
    description: 'The online giving panel.',
    fields: [
      t('heading', 'Heading', { help: 'The last two words are shown in gold.' }), ta('description', 'Description'), url('giveUrl', '“Give Now” link'),
      { key: 'methods', label: 'Payment methods', type: 'list', itemName: 'method', titleKey: 'name', fields: [t('name', 'Name'), t('detail', 'Detail'), { key: 'icon', label: 'Icon', type: 'icon' }] },
    ],
  },
  {
    key: 'contact', title: 'Contact Details', group: 'Site', kind: 'object',
    description: 'Shown in the contact section. Website messages are also addressed to this email when the CMS is offline.',
    fields: [
      { key: 'address', label: 'Address', type: 'lines', help: 'One line per row.' }, { key: 'postal', label: 'Postal address', type: 'lines' },
      { key: 'phones', label: 'Phone numbers', type: 'lines', help: 'One number per row.' }, { key: 'email', label: 'Email', type: 'email' },
      url('mapUrl', 'Google Maps link', 'Used for the “Get directions” button. In Google Maps, tap Share and paste the link here.'),
      t('mapPlace', 'Place shown on the map', { placeholder: 'Vange Primary School & Nursery, London Rd, Basildon SS16 4QA', help: 'What the map on the website points at — a place name and postcode works best. Leave empty to use the address.' }),
      ta('mapEmbedUrl', 'Custom map embed (optional)', 'Advanced: paste the code from Google Maps → Share → Embed a map to pin an exact spot. Overrides the place above.'),
    ],
  },
  {
    key: 'socials', title: 'Social Media', group: 'Footer', kind: 'list', itemName: 'link', titleKey: 'label',
    description: 'Social icons in the footer.',
    fields: [
      { key: 'platform', label: 'Platform', type: 'select', options: ['facebook', 'youtube', 'instagram', 'x', 'tiktok', 'whatsapp'].map((v) => ({ value: v, label: v === 'x' ? 'X / Twitter' : v[0].toUpperCase() + v.slice(1) })) },
      t('label', 'Label'), url('url', 'Link'),
    ],
  },
  {
    key: 'familyLinks', title: 'ICGC Family Links', group: 'Footer', kind: 'list', itemName: 'link', titleKey: 'label',
    description: 'The “ICGC Family” column in the footer.',
    fields: [t('label', 'Label', { required: true }), url('url', 'Link')],
  },
  {
    key: 'legalLinks', title: 'Legal Links', group: 'Footer', kind: 'list', itemName: 'link', titleKey: 'label',
    description: 'Small links at the very bottom of the footer. A link left empty (or set to #) is hidden until you add a real page.',
    fields: [t('label', 'Label', { required: true }), url('url', 'Link')],
  },
];

export const sectionByKey = (k: string) => SECTIONS.find((s) => s.key === k);

/** A blank item for a list, with an id if the list's items use one. */
export function blankItem(fields: Field[], withId: boolean): Record<string, unknown> {
  const o: Record<string, unknown> = withId ? { id: Math.random().toString(36).slice(2, 10) } : {};
  for (const f of fields) {
    if (f.type === 'list' || f.type === 'lines') o[f.key] = [];
    else if (f.type === 'icon') o[f.key] = 'Sparkles';
    else if (f.type === 'media') o[f.key] = [];
    else if (f.type === 'boolean') o[f.key] = false;
    else if (f.type === 'select') o[f.key] = f.options[0].value;
    else o[f.key] = '';
  }
  return o;
}

/** Returns a list of human-readable problems, or [] if valid. */
export function validate(fields: Field[], value: any, path = ''): string[] {
  const errs: string[] = [];
  for (const f of fields) {
    const v = value?.[f.key];
    if ('required' in f && f.required && (v == null || String(v).trim() === '')) errs.push(`${path}${f.label} is required`);
    if (f.type === 'list' && Array.isArray(v)) v.forEach((item, i) => errs.push(...validate(f.fields, item, `${path}${f.label} #${i + 1}: `)));
  }
  return errs;
}
