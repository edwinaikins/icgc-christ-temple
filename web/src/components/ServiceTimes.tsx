import { useSite } from '../context/ContentContext';
import SectionHeader, { Reveal } from './SectionHeader';
import Icon from './Icon';
import { MapPin } from 'lucide-react';
import { directionsUrl } from '../lib/map';

export default function ServiceTimes() {
  const { services, contact } = useSite();
  if (services.length === 0) return null;
  return (
    <section id="services" className="py-24 bg-ink relative overflow-hidden">
      <div className="absolute -left-24 top-1/4 w-[380px] h-[380px] rounded-full bg-emerald/10 blur-[110px] pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 relative">
        <SectionHeader eyebrow="Join Us" title="Service Times"
          description="Come as you are. Worship with us in person, or join online from anywhere in the world." />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((s, i) => (
            <Reveal key={s.id} delay={i * 0.1}>
              <div className="h-full bg-card border border-line rounded-lg p-8 transition-all duration-300 hover:border-gold/50 hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(212,175,55,0.18)] relative overflow-hidden">
                <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-emerald via-emerald-light to-gold opacity-70" />
                <div className="flex items-center gap-2 font-sans text-[11px] font-black uppercase tracking-[0.25em] text-gold mb-4">
                  <Icon name={s.icon} className="w-4 h-4" /> {s.day}
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-black uppercase text-white mb-5">{s.name}</h3>
                {s.slots.map((slot, j) => (
                  <div key={j} className="flex justify-between items-center py-3 border-t border-line text-sm text-gray-300">
                    <span>{slot.label}</span>
                    <strong className="font-display font-extrabold text-white">{slot.time}</strong>
                  </div>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
        <a href={directionsUrl(contact) || '#location'} target="_blank" rel="noopener noreferrer"
          className="mt-8 flex w-fit mx-auto md:mx-0 items-center gap-2 text-sm text-gray-400 hover:text-gold transition-colors">
          <MapPin className="w-4 h-4 text-gold" /> {contact.address.join(' ')} <span className="text-gold text-xs font-bold uppercase tracking-widest">· Directions</span>
        </a>
      </div>
    </section>
  );
}
