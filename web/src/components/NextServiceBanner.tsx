import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, X } from 'lucide-react';
import { useSite } from '../context/ContentContext';

import { nextService } from '../lib/nextService';
import { scrollToId } from './Navbar';

/**
 * Floating "next gathering" card. Prefers the soonest CMS event in the next
 * 7 days; otherwise the next service from Service Times. Controlled by
 * Site Settings → Floating pop-up.
 */
export default function NextServiceBanner() {
  const { events, services, settings } = useSite();
  const mode = settings.popup || 'auto';
  const [show, setShow] = useState(false);

  const info = useMemo(() => {
    const now = new Date();
    const week = new Date(now.getTime() + 7 * 864e5);
    const soon = events
      .filter((e) => { const d = new Date(e.date); return d >= new Date(now.toDateString()) && d <= week; })
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    if (soon) {
      const d = new Date(soon.date);
      return { label: 'Upcoming Event', target: 'events', title: soon.title, time: `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}${soon.time ? ' · ' + soon.time : ''}` };
    }
    if (mode !== 'auto') return null;
    const next = nextService(services, now);
    return next && { label: 'Next Gathering', target: 'services', ...next };
  }, [events, services, mode]);

  useEffect(() => {
    if (sessionStorageSafe('banner-dismissed')) return;
    const t = setTimeout(() => setShow(true), 2500);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => { setShow(false); try { sessionStorage.setItem('banner-dismissed', '1'); } catch { /* private mode */ } };

  return (
    <AnimatePresence>
      {show && info && mode !== 'off' && (
        <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-5 right-5 left-5 sm:left-auto sm:max-w-sm z-40 flex items-center gap-4 bg-card/95 backdrop-blur-md border border-gold/40 rounded-xl p-4 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
          <div onClick={() => scrollToId(info.target)} className="cursor-pointer w-11 h-11 rounded-full bg-emerald/40 border border-gold/30 flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5 text-gold" />
          </div>
          <button type="button" onClick={() => scrollToId(info.target)} className="flex-1 min-w-0 text-left cursor-pointer group">
            <small className="font-sans text-[9.5px] font-black uppercase tracking-[0.2em] text-gold">{info.label}</small>
            <b className="block font-display text-sm font-extrabold uppercase text-white truncate group-hover:text-gold transition-colors">{info.title}</b>
            <span className="text-xs text-gray-400 group-hover:text-gray-300">{info.time}</span>
          </button>
          <button onClick={dismiss} aria-label="Close" className="self-start text-gray-500 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function sessionStorageSafe(key: string) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
