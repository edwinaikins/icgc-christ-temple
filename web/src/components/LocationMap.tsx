import { Navigation, MapPin } from 'lucide-react';
import { useSite } from '../context/ContentContext';
import { Reveal } from './SectionHeader';
import { directionsUrl, mapEmbedSrc } from '../lib/map';

/** Embedded Google map of the church with a “Get directions” button. */
export default function LocationMap() {
  const { contact, settings } = useSite();
  const src = mapEmbedSrc(contact);
  const directions = directionsUrl(contact);
  if (!src) return null;
  return (
    <Reveal>
      <div id="location" className="mt-8 scroll-mt-24 bg-card border border-line rounded-lg overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:px-7 border-b border-line">
          <div className="flex gap-4 items-start">
            <div className="w-11 h-11 rounded-full bg-ink border border-gold/25 flex items-center justify-center shrink-0"><MapPin className="w-5 h-5 text-gold" /></div>
            <div>
              <h4 className="font-sans text-[11px] font-black uppercase tracking-[0.2em] text-gold mb-1">Find Us</h4>
              <p className="text-sm text-gray-300">{contact.address.join(' ')}</p>
            </div>
          </div>
          {directions && (
            <a href={directions} target="_blank" rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-sans text-xs font-black uppercase tracking-widest transition-all hover:shadow-[0_0_30px_rgba(212,175,55,0.5)]">
              <Navigation className="w-4 h-4" /> Get Directions
            </a>
          )}
        </div>
        <iframe title={`Map showing ${settings.churchName}`} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen
          className="block w-full h-[320px] sm:h-[420px] border-0 grayscale-[35%] contrast-[1.05]" />
      </div>
    </Reveal>
  );
}
