import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle, CalendarDays, CalendarPlus, CheckCircle2, Clock, ExternalLink, Images, Loader2, MapPin, Phone, Tag, User, Users, X, Mail,
} from 'lucide-react';
import type { ChurchEvent } from '../../../shared/types';
import { useSite } from '../context/ContentContext';
import { asset, hasBackend, sendRsvp } from '../lib/api';
import { consumeDeepLinkId } from '../lib/share';
import ShareButton from './ShareButton';
import { MediaLightbox, MediaThumb } from './Media';
import { normalizeUrl } from '../../../shared/links';

const today = () => new Date().toISOString().slice(0, 10); // Accra is UTC+0
const isPast = (e: ChurchEvent) => (e.endDate || e.date) < today();

export function formatEventDate(e: ChurchEvent, long = false) {
  const d = new Date(e.date);
  const opts: Intl.DateTimeFormatOptions = long
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
  if (!e.endDate || e.endDate === e.date) return d.toLocaleDateString('en-GB', opts);
  const end = new Date(e.endDate);
  const sameMonth = d.getMonth() === end.getMonth() && d.getFullYear() === end.getFullYear();
  return `${d.toLocaleDateString('en-GB', sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

/** Google Calendar "add event" link (all-day if no time). */
function calendarUrl(e: ChurchEvent, place: string) {
  const ymd = (s: string) => s.replace(/-/g, '');
  const endDay = new Date(e.endDate || e.date); endDay.setDate(endDay.getDate() + 1);
  const dates = `${ymd(e.date)}/${ymd(endDay.toISOString().slice(0, 10))}`;
  const details = [e.time && `Time: ${e.time}`, e.description].filter(Boolean).join('\n\n');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${dates}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(e.venue || place)}`;
}

type Saved = { name: string; attendees: number };
const savedKey = (id: string) => `rsvp:${id}`;
const loadSaved = (id: string): Saved | null => { try { return JSON.parse(localStorage.getItem(savedKey(id)) || 'null'); } catch { return null; } };

const card = {
  hidden: { y: 30, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: 'spring' as const, stiffness: 100, damping: 15 } },
};

export default function Events() {
  const { events, rsvpCounts = {}, settings, contact } = useSite();
  const upcoming = useMemo(() => events.filter((e) => !isPast(e)).sort((a, b) => a.date.localeCompare(b.date)), [events]);
  const past = useMemo(() => events.filter(isPast).sort((a, b) => b.date.localeCompare(a.date)), [events]);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [galleryEvent, setGalleryEvent] = useState<ChurchEvent | null>(null);
  const [rsvpEvent, setRsvpEvent] = useState<ChurchEvent | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, Saved | null>>({});
  const [countBump, setCountBump] = useState<Record<string, number>>({});

  useEffect(() => { setSaved(Object.fromEntries(events.map((e) => [e.id, loadSaved(e.id)]))); }, [events]);

  // Shared link: /events/<id> → open the right tab, scroll to the card, highlight it.
  useEffect(() => {
    if (!events.length) return;
    const id = consumeDeepLinkId('/events');
    const match = id && events.find((e) => e.id === id);
    if (!match) return;
    setTab(isPast(match) ? 'past' : 'upcoming');
    setHighlight(match.id);
    setTimeout(() => document.getElementById(`event-${match.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    const t = setTimeout(() => setHighlight(null), 4500);
    return () => clearTimeout(t);
  }, [events]);

  const list = tab === 'upcoming' ? upcoming : past;
  const place = contact.address.join(', ');

  return (
    <section id="events" className="py-24 relative overflow-hidden bg-gradient-to-b from-[#030906] to-ink border-y border-line">
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-gold/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <motion.div initial={{ opacity: 0, y: -10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/10 border border-gold/20 text-gold text-[10px] font-black tracking-[0.25em] uppercase mb-4">
            <CalendarDays className="w-3.5 h-3.5" /> Church Calendar
          </motion.div>
          <motion.h2 initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.1 }}
            className="font-display text-3xl md:text-5xl font-black uppercase tracking-tight text-white mb-4">
            {tab === 'upcoming' ? 'Upcoming' : 'Past'} <span className="text-gold-gradient">Events</span>
          </motion.h2>
          <motion.p initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.2 }}
            className="text-gray-400 text-sm md:text-base leading-relaxed">
            {tab === 'upcoming'
              ? `Conferences, crusades, outreaches and special services at ${settings.churchName}. Come, and bring someone with you.`
              : 'Relive what God has done — photos and videos from our recent gatherings.'}
          </motion.p>

          {past.length > 0 && (
            <div className="inline-flex mt-8 bg-card p-1.5 rounded-lg border border-line">
              {(['upcoming', 'past'] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={`px-5 py-2 rounded text-xs font-black tracking-widest uppercase transition-all cursor-pointer ${tab === t
                    ? 'bg-gradient-to-r from-gold to-gold-dark text-black shadow-[0_2px_10px_rgba(212,175,55,0.2)]' : 'text-gray-400 hover:text-white'}`}>
                  {t === 'upcoming' ? `Upcoming (${upcoming.length})` : `Past (${past.length})`}
                </button>
              ))}
            </div>
          )}
        </div>

        {list.length > 0 ? (
          <motion.div key={tab} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-80px' }}
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.12 } } }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {list.map((e) => {
              const mine = saved[e.id];
              const count = (rsvpCounts[e.id] ?? 0) + (countBump[e.id] ?? 0);
              const canRsvp = !!e.rsvpEnabled && hasBackend && !isPast(e);
              return (
                <motion.article key={e.id} id={`event-${e.id}`} variants={card}
                  className={`group bg-card border rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:shadow-[0_15px_40px_rgba(212,175,55,0.08)] ${
                    highlight === e.id ? 'border-gold shadow-[0_0_0_3px_rgba(212,175,55,0.25)]' : 'border-line hover:border-gold/30'}`}>
                  <div>
                    <div className="h-52 relative overflow-hidden bg-black/60">
                      {e.image ? (
                        <img src={asset(e.image)} alt={e.title} referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${isPast(e) ? 'opacity-60 grayscale-[40%]' : 'opacity-85 group-hover:opacity-95'}`} />
                      ) : e.media?.[0] ? (
                        <MediaThumb url={e.media[0].url} alt={e.title} showPlay={false} className="w-full h-full opacity-70 group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-emerald/60 via-card to-black flex items-center justify-center">
                          <img src={asset(settings.logo)} alt="" className="w-24 h-24 object-contain opacity-40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
                      <div className="absolute top-4 left-4 flex flex-wrap gap-1.5">
                        {e.category && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-black/90 border border-gold/30 text-gold text-[9px] font-bold uppercase tracking-wider backdrop-blur-sm">
                            <Tag className="w-3 h-3" /> {e.category}
                          </span>
                        )}
                        {isPast(e) && <span className="px-2.5 py-1 rounded bg-black/90 border border-line text-gray-400 text-[9px] font-bold uppercase tracking-wider">Past</span>}
                      </div>
                      <div className="absolute top-4 right-4">
                        <ShareButton title={e.title} text={`${formatEventDate(e)}${e.venue ? ` • ${e.venue}` : ''}`} path={`/events/${e.id}`} />
                      </div>
                    </div>

                    <div className="p-6 space-y-4">
                      <h3 className="font-display text-xl font-black text-white uppercase tracking-wide group-hover:text-gold transition-colors leading-tight line-clamp-2">{e.title}</h3>
                      {e.description && <p className="text-gray-400 text-xs leading-relaxed line-clamp-3">{e.description}</p>}
                      <div className="pt-4 border-t border-line space-y-2.5 text-xs text-gray-400">
                        <div className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-gold/80 shrink-0" /><span>{formatEventDate(e)}</span></div>
                        {e.time && <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-gold/80 shrink-0" /><span>{e.time}</span></div>}
                        <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-gold/80 shrink-0" /><span className="truncate" title={e.venue || place}>{e.venue || place}</span></div>
                        {e.rsvpEnabled && count > 0 && (
                          <div className="flex items-center gap-2"><Users className="w-4 h-4 text-gold/80 shrink-0" /><span>{count} {isPast(e) ? 'registered' : `${count === 1 ? 'person' : 'people'} attending`}</span></div>
                        )}
                      </div>
                      {!!e.media?.length && (
                        <button type="button" onClick={() => setGalleryEvent(e)}
                          className="w-full flex items-center justify-center gap-2 py-2.5 rounded border border-line hover:border-gold/50 text-gray-400 hover:text-gold text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer">
                          <Images className="w-3.5 h-3.5" /> View Gallery ({e.media.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {!isPast(e) && (
                    <div className="px-6 pb-6 space-y-2">
                      {canRsvp ? (mine ? (
                        <div className="flex items-center gap-2">
                          <div className="flex-1 py-3 rounded border bg-emerald/20 border-emerald-light/40 text-emerald-light font-black tracking-widest text-xs uppercase flex items-center justify-center gap-2">
                            <CheckCircle2 className="w-4 h-4" /> You’re Registered{mine.attendees > 1 ? ` (${mine.attendees})` : ''}
                          </div>
                          <button onClick={() => setRsvpEvent(e)}
                            className="shrink-0 px-3 py-3 rounded border border-line hover:border-gold/50 text-gray-400 hover:text-gold text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer">Change</button>
                        </div>
                      ) : (
                        <button onClick={() => setRsvpEvent(e)}
                          className="w-full py-3 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase transition-all duration-300 shadow-[0_4px_15px_rgba(212,175,55,0.2)] hover:shadow-[0_0_25px_rgba(212,175,55,0.4)] cursor-pointer flex items-center justify-center gap-2">
                          <CheckCircle2 className="w-4 h-4" /> I’ll Attend
                        </button>
                      )) : e.registrationUrl ? (
                        <a href={normalizeUrl(e.registrationUrl)} target="_blank" rel="noopener noreferrer"
                          className="w-full py-3 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase transition-all duration-300 hover:shadow-[0_0_25px_rgba(212,175,55,0.4)] flex items-center justify-center gap-2">
                          <ExternalLink className="w-4 h-4" /> Register
                        </a>
                      ) : null}
                      <a href={calendarUrl(e, place)} target="_blank" rel="noopener noreferrer"
                        className="w-full py-2.5 rounded border border-line hover:border-gold/50 text-gray-400 hover:text-gold text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2">
                        <CalendarPlus className="w-3.5 h-3.5" /> Add to Calendar
                      </a>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </motion.div>
        ) : (
          <div className="text-center py-16 bg-card border border-line rounded-xl max-w-md mx-auto">
            <CalendarDays className="w-12 h-12 text-gold/30 mx-auto mb-4" />
            <h4 className="font-display text-lg font-black text-white uppercase tracking-wide mb-2">No Upcoming Events Yet</h4>
            <p className="text-xs text-gray-500 px-6">New events are announced here and on our socials. Meanwhile, join us at our regular services.</p>
            <a href="#services" className="inline-block mt-5 text-[10px] font-black uppercase tracking-widest text-gold hover:underline">See service times →</a>
          </div>
        )}
      </div>

      {galleryEvent && (
        <MediaLightbox title={galleryEvent.title} subtitle={`${formatEventDate(galleryEvent)} • ${galleryEvent.media!.length} photo${galleryEvent.media!.length === 1 ? '' : 's'} & videos`}
          items={galleryEvent.media!} onClose={() => setGalleryEvent(null)}
          footer={<ShareButton title={galleryEvent.title} path={`/events/${galleryEvent.id}`} variant="full" />} />
      )}

      {rsvpEvent && (
        <RsvpModal event={rsvpEvent} place={place} initial={saved[rsvpEvent.id]} onClose={() => setRsvpEvent(null)}
          onDone={(s, updated) => {
            localStorage.setItem(savedKey(rsvpEvent.id), JSON.stringify(s));
            const prevCount = saved[rsvpEvent.id]?.attendees ?? 0;
            setSaved((x) => ({ ...x, [rsvpEvent.id]: s }));
            setCountBump((x) => ({ ...x, [rsvpEvent.id]: (x[rsvpEvent.id] ?? 0) + s.attendees - (updated ? prevCount : 0) }));
          }} />
      )}
    </section>
  );
}

function RsvpModal({ event, place, initial, onClose, onDone }: {
  event: ChurchEvent; place: string; initial: Saved | null; onClose: () => void; onDone: (s: Saved, updated: boolean) => void;
}) {
  const [f, setF] = useState({ name: initial?.name ?? '', phone: '', email: '', attendees: initial?.attendees ?? 1, website: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError('');
    if (f.name.trim().length < 2) return setError('Please enter your full name.');
    if (!/^[+\d][\d\s()-]{6,}$/.test(f.phone.trim())) return setError('Please enter a valid phone number, e.g. 07958 029691.');
    setBusy(true);
    try {
      const r = await sendRsvp(event.id, { name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim() || undefined, attendees: f.attendees, website: f.website });
      onDone({ name: f.name.trim(), attendees: f.attendees }, r?.updated ?? false);
      setDone(true);
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  const input = 'w-full bg-ink border border-line rounded pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-gold';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md" onClick={onClose}>
      <motion.div initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} onClick={(e) => e.stopPropagation()}
        className="bg-card border border-gold/40 max-w-sm w-full rounded-lg p-6 relative shadow-[0_20px_50px_rgba(0,0,0,0.95)]">
        <button onClick={onClose} aria-label="Close" className="absolute top-3 right-3 text-gray-500 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
        {done ? (
          <div className="text-center py-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-light mx-auto mb-3" />
            <h3 className="font-display text-lg font-black uppercase text-white mb-1">See You There!</h3>
            <p className="text-sm text-gray-400 mb-6">You’re registered for <b className="text-white">{event.title}</b> on {formatEventDate(event, true)}.</p>
            <a href={calendarUrl(event, place)} target="_blank" rel="noopener noreferrer"
              className="w-full py-3 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase flex items-center justify-center gap-2 mb-2">
              <CalendarPlus className="w-4 h-4" /> Add to Calendar
            </a>
            <button onClick={onClose} className="text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-white cursor-pointer">Close</button>
          </div>
        ) : (
          <>
            <h3 className="font-display text-sm font-black text-gold uppercase tracking-widest mb-1">{initial ? 'Update Registration' : 'Register to Attend'}</h3>
            <p className="text-white text-sm font-bold leading-snug">{event.title}</p>
            <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-5">{formatEventDate(event)}{event.time ? ` • ${event.time}` : ''}</p>
            <form onSubmit={submit} className="space-y-3">
              <div className="relative"><User className="w-4 h-4 text-gray-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input className={input} placeholder="Full Name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
              <div className="relative"><Phone className="w-4 h-4 text-gray-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input className={input} type="tel" placeholder="Phone Number, e.g. 07958 029691" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
              <div className="relative"><Mail className="w-4 h-4 text-gray-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input className={input} type="email" placeholder="Email (optional)" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
              <div className="relative"><Users className="w-4 h-4 text-gray-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <select className={input} value={f.attendees} onChange={(e) => setF({ ...f, attendees: Number(e.target.value) })}>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n === 1 ? 'Just me' : `${n} people (including me)`}</option>)}
                </select></div>
              <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} className="absolute -left-[9999px] w-px h-px opacity-0" />
              {initial && <p className="text-[10px] text-gray-500">Use the same phone number you registered with to update your entry.</p>}
              {error && <div className="flex items-center gap-1.5 text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-2 rounded"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{error}</div>}
              <button disabled={busy}
                className="w-full py-3 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase hover:shadow-[0_0_25px_rgba(212,175,55,0.4)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} {initial ? 'Update' : 'Confirm Attendance'}
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}
