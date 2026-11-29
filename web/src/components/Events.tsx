import { asset } from '../lib/api';
import { CalendarDays, Clock, MapPin, ArrowRight } from 'lucide-react';
import { useSite } from '../context/ContentContext';
import SectionHeader, { Reveal } from './SectionHeader';

/** Upcoming events from the CMS. Hidden entirely when there are none. */
export default function Events() {
  const { events } = useSite();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcoming = events
    .filter((e) => new Date(e.date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);
  if (upcoming.length === 0) return null;

  return (
    <section id="events" className="py-24 bg-ink relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader eyebrow="What’s Coming" title="Upcoming Events" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {upcoming.map((e, i) => {
            const d = new Date(e.date);
            return (
              <Reveal key={e.id} delay={i * 0.08}>
                <div className="h-full bg-card border border-line rounded-lg overflow-hidden flex flex-col transition-all duration-300 hover:border-gold/60 hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(212,175,55,0.2)]">
                  <div className="relative h-44 bg-gradient-to-br from-emerald/40 to-card">
                    {e.image && <img src={asset(e.image)} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />}
                    <div className="absolute top-4 left-4 bg-ink/90 border border-gold/40 rounded px-3 py-2 text-center">
                      <span className="block font-display text-2xl font-black text-gold leading-none">{d.getDate()}</span>
                      <span className="block font-sans text-[10px] font-black uppercase tracking-widest text-gray-300">
                        {d.toLocaleString('en-GB', { month: 'short' })}
                      </span>
                    </div>
                  </div>
                  <div className="p-6 flex flex-col flex-1">
                    <h3 className="font-display text-lg font-black uppercase text-white mb-3">{e.title}</h3>
                    <div className="space-y-1.5 text-xs text-gray-400 mb-4">
                      <p className="flex items-center gap-2"><CalendarDays className="w-3.5 h-3.5 text-gold" />{d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                      {e.time && <p className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-gold" />{e.time}</p>}
                      {e.venue && <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-gold" />{e.venue}</p>}
                    </div>
                    {e.description && <p className="text-sm text-gray-400 leading-relaxed flex-1">{e.description}</p>}
                    {e.registrationUrl && (
                      <a href={e.registrationUrl} target="_blank" rel="noopener noreferrer"
                        className="mt-5 inline-flex items-center gap-1.5 font-sans text-[11px] font-black uppercase tracking-[0.2em] text-gold group">
                        Register <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                      </a>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
