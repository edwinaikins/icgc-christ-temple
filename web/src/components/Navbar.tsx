import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X, HeartHandshake } from 'lucide-react';
import Brand from './Brand';
import { useSite } from '../context/ContentContext';
import { hasGalleryContent } from './Gallery';
import { ConnectLink } from './ConnectForm';
import { normalizeUrl } from '../../../shared/links';

export const NAV_ITEMS = [
  { label: 'Who We Are', id: 'who-we-are' },
  { label: 'Services', id: 'services' },
  { label: 'Events', id: 'events' },
  { label: 'Gallery', id: 'gallery' },
  { label: 'Watch', id: 'watch' },
  { label: 'Give', id: 'give' },
  { label: 'Contact', id: 'contact' },
];

export const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export default function Navbar() {
  const { settings, gallery, events } = useSite();
  const items = NAV_ITEMS.filter((n) => n.id !== 'gallery' || hasGalleryContent(gallery, events));
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (id: string) => { setOpen(false); scrollToId(id); };

  return (
    <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
      scrolled || open
        ? 'bg-ink/95 backdrop-blur-md py-3 border-b border-gold/20 shadow-[0_4px_30px_rgba(0,0,0,0.8)]'
        : 'bg-transparent py-5'
    }`}>
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        <Brand onClick={() => go('hero')} />

        <div className="hidden xl:flex items-center gap-7">
          {items.map((item) => (
            <button key={item.id} onClick={() => go(item.id)}
              className="font-sans text-sm font-semibold text-gray-300 hover:text-gold tracking-wide transition-colors relative py-1 group cursor-pointer">
              {item.label}
              <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-gold transition-all duration-300 group-hover:w-full" />
            </button>
          ))}
        </div>

        <div className="hidden xl:flex items-center gap-3">
          <a href={normalizeUrl(settings.liveStreamUrl)} target="_blank" rel="noopener noreferrer"
            className="px-4 py-2.5 rounded bg-card border border-line text-gray-200 hover:text-gold hover:border-gold/50 transition-all flex items-center gap-2 hover:scale-105 font-sans text-[10px] font-black uppercase tracking-widest">
            <span className="live-dot" /> Watch Live
          </a>
          <ConnectLink url={settings.connectUrl}
            className="px-5 py-2.5 rounded border border-gold text-gold font-sans text-xs font-black tracking-widest uppercase hover:bg-gold hover:text-black transition-all duration-300 shadow-[0_0_10px_rgba(212,175,55,0.1)] hover:shadow-[0_0_20px_rgba(212,175,55,0.4)] active:scale-95 flex items-center gap-1.5">
            <HeartHandshake className="w-3.5 h-3.5" /> Let’s Connect
          </ConnectLink>
        </div>

        <button onClick={() => setOpen(!open)} aria-label="Menu" className="xl:hidden text-gray-300 hover:text-gold transition-colors p-2 cursor-pointer">
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
            className="absolute top-full left-0 w-full bg-ink/98 border-b border-gold/20 py-5 px-6 flex flex-col gap-1 xl:hidden shadow-[0_10px_30px_rgba(0,0,0,0.95)]">
            {items.map((item) => (
              <button key={item.id} onClick={() => go(item.id)}
                className="font-sans text-left text-lg font-bold text-gray-200 hover:text-gold transition-colors py-3 border-b border-line">
                {item.label}
              </button>
            ))}
            <div className="flex flex-col gap-2.5 mt-4">
              <a href={normalizeUrl(settings.liveStreamUrl)} target="_blank" rel="noopener noreferrer"
                className="w-full py-3 rounded bg-card border border-line text-white font-sans text-sm font-black tracking-widest uppercase flex items-center justify-center gap-2">
                <span className="live-dot" /> Watch Live
              </a>
              <ConnectLink url={settings.connectUrl} onOpen={() => setOpen(false)}
                className="w-full py-3 rounded bg-gold text-black font-sans text-sm font-black tracking-widest uppercase hover:bg-gold-dark transition-all flex items-center justify-center gap-2">
                <HeartHandshake className="w-4 h-4" /> Let’s Connect
              </ConnectLink>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
