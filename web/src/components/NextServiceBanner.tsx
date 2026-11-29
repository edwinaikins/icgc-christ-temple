import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, X } from 'lucide-react';
import { useSite } from '../context/ContentContext';

/**
 * Floating "next gathering" card. Prefers the soonest CMS event in the next
 * 7 days; otherwise works out the next regular service (Accra is UTC+0, so
 * UTC getters give local church time).
 */
function nextRegular(now: Date) {
  const d = now.getUTCDay();
  const h = now.getUTCHours() + now.getUTCMinutes() / 60;
  const lastTuesday = (() => {
    const x = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
    while (x.getUTCDay() !== 2) x.setUTCDate(x.getUTCDate() - 1);
    return x.getUTCDate();
  })();
  if (d === 0 && h < 9) return { title: 'Sunday Service — Today', time: 'First service 7:30 AM' };
  if (d === 0 && h < 11.5) return { title: 'Second Service — Today', time: '10:00 AM' };
  if (d === 1 || (d === 2 && h < 20) || d === 0) {
    const daysToTue = d === 2 ? 0 : d === 1 ? 1 : 2;
    const comm = now.getUTCDate() + daysToTue === lastTuesday;
    return { title: `${comm ? 'Communion' : 'Tuesday'} Service${d === 2 ? ' — Today' : ''}`, time: d === 2 ? '6:00 PM' : 'Tuesday · 6:00 PM' };
  }
  return { title: 'Sunday Service', time: 'Sunday · 7:30 AM & 10:00 AM' };
}

export default function NextServiceBanner() {
  const { events } = useSite();
  const [show, setShow] = useState(false);

  const info = useMemo(() => {
    const now = new Date();
    const week = new Date(now.getTime() + 7 * 864e5);
    const soon = events
      .filter((e) => { const d = new Date(e.date); return d >= new Date(now.toDateString()) && d <= week; })
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    if (soon) {
      const d = new Date(soon.date);
      return { label: 'Upcoming Event', title: soon.title, time: `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}${soon.time ? ' · ' + soon.time : ''}` };
    }
    return { label: 'Next Gathering', ...nextRegular(now) };
  }, [events]);

  useEffect(() => {
    if (sessionStorageSafe('banner-dismissed')) return;
    const t = setTimeout(() => setShow(true), 2500);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => { setShow(false); try { sessionStorage.setItem('banner-dismissed', '1'); } catch { /* private mode */ } };

  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-5 right-5 left-5 sm:left-auto sm:max-w-sm z-40 flex items-center gap-4 bg-card/95 backdrop-blur-md border border-gold/40 rounded-xl p-4 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
          <div className="w-11 h-11 rounded-full bg-emerald/40 border border-gold/30 flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5 text-gold" />
          </div>
          <div className="flex-1 min-w-0">
            <small className="font-sans text-[9.5px] font-black uppercase tracking-[0.2em] text-gold">{info.label}</small>
            <b className="block font-display text-sm font-extrabold uppercase text-white truncate">{info.title}</b>
            <span className="text-xs text-gray-400">{info.time}</span>
          </div>
          <button onClick={dismiss} aria-label="Close" className="self-start text-gray-500 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function sessionStorageSafe(key: string) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
