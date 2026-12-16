import { useEffect, useState } from 'react';
import { HandHeart, HeartHandshake, Sparkles, CalendarDays, ExternalLink, Inbox, Mail, PenSquare, Clock } from 'lucide-react';
import { api, fmtDate, SITE_URL } from '../lib/api';
import { navigate } from '../lib/store';
import { PageHeader } from '../components/Layout';

interface Stats { messages: number; unread: number; subscribers: number; upcomingEvents: number; upcomingRsvps: number; connectTotal: number; connectPending: number; testimoniesTotal: number; testimoniesNew: number; prayerTotal: number; prayerPending: number; lastUpdated: string }

export default function Dashboard() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => { api<Stats>('/admin/stats').then(setS).catch(() => {}); }, []);

  const tiles = [
    { label: 'New people to follow up', value: s?.connectPending, sub: `${s?.connectTotal ?? '–'} Let’s Connect cards`, icon: HeartHandshake, to: 'connect' },
    { label: 'Prayer requests', value: s?.prayerPending, sub: `waiting · ${s?.prayerTotal ?? '–'} in total`, icon: HandHeart, to: 'prayer' },
    { label: 'New testimonies', value: s?.testimoniesNew, sub: `${s?.testimoniesTotal ?? '–'} shared in total`, icon: Sparkles, to: 'testimonies' },
    { label: 'Unread messages', value: s?.unread, sub: `${s?.messages ?? '–'} total`, icon: Inbox, to: 'inbox' },
    { label: 'Upcoming events', value: s?.upcomingEvents, sub: `${s?.upcomingRsvps ?? '–'} people registered`, icon: CalendarDays, to: 'content/events' },
    { label: 'Subscribers', value: s?.subscribers, sub: 'newsletter', icon: Mail, to: 'subscribers' },
  ];
  const quick = [
    ['content/events', 'Add or edit events'], ['content/gallery', 'Add photos & videos to the gallery'], ['rsvps', 'See who registered for events'], ['content/hero', 'Change the hero banner'], ['content/services', 'Update service times'],
    ['content/resources', 'Update next-step resources'], ['content/watch', 'Change the featured video'], ['content/settings', 'Site settings & logo'],
  ];

  return (
    <>
      <PageHeader title="Dashboard" description="Welcome. Everything you change here updates the website within about a minute."
        actions={<a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><ExternalLink className="w-4 h-4" /> View website</a>} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {tiles.map((t) => (
          <button key={t.label} onClick={() => navigate(t.to)} className="card p-5 text-left hover:border-gold/50 transition-colors cursor-pointer">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">{t.label}</span>
              <t.icon className="w-4 h-4 text-gold" />
            </div>
            <div className="font-display text-4xl font-black text-white">{t.value ?? '–'}</div>
            <div className="text-xs text-gray-500 mt-1">{t.sub}</div>
          </button>
        ))}
      </div>
      <div className="card p-6">
        <h2 className="font-display font-black uppercase text-white mb-4 flex items-center gap-2"><PenSquare className="w-4 h-4 text-gold" /> Quick edits</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {quick.map(([to, label]) => (
            <button key={to} onClick={() => navigate(to)} className="text-left px-4 py-3 rounded-md bg-ink border border-line hover:border-gold/50 hover:text-gold text-sm transition-colors cursor-pointer">{label} →</button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-5 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Content last changed {fmtDate(s?.lastUpdated)}</p>
      </div>
    </>
  );
}
