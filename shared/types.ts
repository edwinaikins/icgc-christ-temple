/**
 * Content model for the site. The CMS backend should return a `SiteContent`
 * object from GET /api/site (see README → "CMS API contract").
 * Every field is optional on the wire — anything missing falls back to
 * src/data/defaults.ts, so the CMS can be built up section by section.
 */

/** Name of a lucide-react icon, e.g. "Crown", "BookOpen". See components/Icon.tsx. */
export type IconName = string;

export interface Settings {
  churchName: string;        // "Christ Temple"
  parentName: string;        // "International Central Gospel Church"
  shortTag: string;          // "ICGC · Accra"
  logo: string;              // URL
  liveStreamUrl: string;
  connectUrl: string;        // "Let's Connect" form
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

export interface ChurchEvent {
  id: string;
  title: string;
  date: string;              // ISO date, e.g. "2026-12-24"
  time?: string;             // "6:00 PM"
  venue?: string;
  description?: string;
  image?: string;
  registrationUrl?: string;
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
  resources: Resource[];
  watch: Watch;
  give: Give;
  contact: Contact;
  socials: Social[];
  familyLinks: LinkItem[];
  legalLinks: LinkItem[];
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
