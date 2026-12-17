/**
 * Content model for the site. The CMS backend should return a `SiteContent`
 * object from GET /api/site (see README → "CMS API contract").
 * Every field is optional on the wire — anything missing falls back to
 * src/data/defaults.ts, so the CMS can be built up section by section.
 */

/** Name of a lucide-react icon, e.g. "Crown", "BookOpen". See components/Icon.tsx. */
export type IconName = string;

export interface Settings {
  churchName: string;        // "Solic Temple"
  parentName: string;        // "International Central Gospel Church"
  shortTag: string;          // "ICGC · Accra"
  logo: string;              // URL
  liveStreamUrl: string;
  connectUrl: string;        // "Let's Connect": "/connect" opens the built-in card; or an external form URL
  /** Floating corner pop-up: 'auto' = next event (within 7 days) or else next service; 'events' = events only; 'off'. */
  popup?: 'auto' | 'events' | 'off';
  /** Footer copyright line. {year} becomes the current year. Empty = automatic. */
  copyright?: string;
}

export interface Hero {
  badge: string;
  title: string;             // last word gets the gold gradient
  slogan: string;
  description: string;
  backgroundImage?: string;
  primaryCtaText: string;
  secondaryCtaText: string;
  stats: { value: string; label: string }[];
}

export interface Pillar {
  id: string;
  name: string;
  icon: IconName;
  description: string;
  scripture: string;
  reference: string;
}

export interface TimelineItem {
  id: string;
  year: string;
  title: string;
  description: string;
  icon: IconName;
}

export interface ServiceTime {
  id: string;
  day: string;               // "Every Sunday"
  name: string;              // "Sunday Services"
  icon: IconName;
  slots: { label: string; time: string }[];
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  url: string;
  ctaText: string;
}

/**
 * One photo or video. `url` is either an uploaded file (image or .mp4/.webm/.mov)
 * or a link to a video on YouTube, TikTok, Facebook or Instagram, which is
 * embedded. See shared/media.ts for how each kind is detected and shown.
 */
export interface MediaItem {
  id: string;
  url: string;
  caption?: string;
}

export interface ChurchEvent {
  id: string;
  title: string;
  category?: string;         // free text, e.g. "Conference", "Youth", "Crusade"
  date: string;              // ISO date, e.g. "2026-12-24"
  endDate?: string;          // ISO date for multi-day events
  time?: string;             // "6:00 PM"
  venue?: string;
  description?: string;
  image?: string;            // banner
  /** Photos/videos from the event, shown in its "View Gallery" lightbox. */
  media?: MediaItem[];
  /** Lets visitors register attendance on the website (stored in the CMS). */
  rsvpEnabled?: boolean;
  /** Optional external registration link (used when RSVP is off). */
  registrationUrl?: string;
}

/** An album in the Gallery section: a cover plus any number of photos/videos. */
export interface GalleryItem {
  id: string;
  title: string;
  category?: string;         // free text; each category in use becomes a filter
  date?: string;             // ISO date
  description?: string;
  cover?: string;            // optional — falls back to the first photo/video
  media: MediaItem[];
}

export interface Watch {
  youtubeEmbedUrl: string;
  youtubeChannelUrl: string;
  heading: string;
  description: string;
}

export interface Give {
  heading: string;
  description: string;
  giveUrl: string;
  methods: { name: string; detail: string; icon: IconName }[];
}

export interface Contact {
  address: string[];
  postal: string[];
  phones: string[];
  email: string;
  /** Google Maps link for “Get directions” (any share link works). */
  mapUrl?: string;
  /** What the embedded map searches for, e.g. “Vange Primary School, Basildon SS16 4QA”. Falls back to the address. */
  mapPlace?: string;
  /** Optional: src (or whole <iframe>) from Google Maps → Share → Embed a map. Overrides mapPlace. */
  mapEmbedUrl?: string;
}

export interface Social {
  platform: 'facebook' | 'youtube' | 'instagram' | 'x' | 'tiktok' | 'whatsapp';
  label: string;
  url: string;
}

export interface LinkItem {
  label: string;
  url: string;
}

export interface SiteContent {
  settings: Settings;
  hero: Hero;
  pillars: Pillar[];
  timeline: TimelineItem[];
  services: ServiceTime[];
  events: ChurchEvent[];
  gallery: GalleryItem[];
  resources: Resource[];
  watch: Watch;
  give: Give;
  contact: Contact;
  socials: Social[];
  familyLinks: LinkItem[];
  legalLinks: LinkItem[];
  /** Not a CMS section: RSVP head-counts per event id, added by GET /api/site. */
  rsvpCounts?: Record<string, number>;
}

export interface RsvpRequest {
  name: string;
  phone: string;
  email?: string;
  attendees: number;
  /** honeypot — must stay empty */
  website?: string;
}

export interface ContactMessage {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  /** honeypot — must stay empty */
  website?: string;
}
