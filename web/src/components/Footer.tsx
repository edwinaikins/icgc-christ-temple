import { useState, type FormEvent } from 'react';
import { ArrowUp, Check, Loader2 } from 'lucide-react';
import { useSite } from '../context/ContentContext';
import { hasBackend, subscribeNewsletter } from '../lib/api';
import Brand from './Brand';
import SocialIcon from './SocialIcon';
import { scrollToId } from './Navbar';
import { normalizeUrl } from '../../../shared/links';

const QUICK = [
  { label: 'Who We Are', id: 'who-we-are' },
  { label: 'Our Story', id: 'our-story' },
  { label: 'Service Times', id: 'services' },
  { label: 'Events', id: 'events' },
  { label: 'Next Steps', id: 'next-steps' },
  { label: 'Give', id: 'give' },
];

export default function Footer() {
  const { settings, socials, familyLinks, legalLinks, contact } = useSite();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');

  const subscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!hasBackend) {
      window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent('Newsletter subscription')}&body=${encodeURIComponent(`Please add ${email} to the newsletter.`)}`;
      return;
    }
    setState('busy');
    try { await subscribeNewsletter(email); setState('done'); setEmail(''); } catch { setState('error'); }
  };

  const heading = 'font-display text-sm font-black text-white uppercase tracking-widest mb-6 border-l-2 border-gold pl-3';
  const link = 'font-sans text-xs text-gray-400 hover:text-gold transition-colors uppercase tracking-wider font-semibold cursor-pointer';

  return (
    <footer className="bg-deep border-t border-line pt-20 pb-10 relative overflow-hidden">
      <div className="absolute right-0 bottom-0 w-80 h-80 bg-emerald/10 rounded-full blur-[90px] pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 relative">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-line">
          <div className="lg:col-span-4">
            <Brand size="sm" onClick={() => scrollToId('hero')} />
            <p className="font-sans text-gray-400 text-sm leading-relaxed mt-6 max-w-sm">
              {settings.parentName} — {settings.churchName}. Raising Leaders, Shaping Vision, Influencing Society through Christ.
            </p>
          </div>
          <div className="lg:col-span-2">
            <h4 className={heading}>Quick Links</h4>
            <ul className="space-y-3.5">{QUICK.map((q) => <li key={q.id}><button onClick={() => scrollToId(q.id)} className={link}>/ {q.label}</button></li>)}</ul>
          </div>
          <div className="lg:col-span-3">
            <h4 className={heading}>ICGC Family</h4>
            <ul className="space-y-3.5">{familyLinks.map((l) => <li key={l.label}><a href={normalizeUrl(l.url)} target="_blank" rel="noopener noreferrer" className={link}>/ {l.label}</a></li>)}</ul>
          </div>
          <div className="lg:col-span-3">
            <h4 className={heading}>Stay Connected</h4>
            <div className="flex flex-wrap gap-3">
              {socials.map((s) => (
                <a key={s.url} href={normalizeUrl(s.url)} target="_blank" rel="noopener noreferrer" title={s.label}
                  className="w-11 h-11 rounded-full bg-card border border-line hover:border-gold/50 flex items-center justify-center text-gray-400 hover:text-gold transition-all duration-300 hover:shadow-[0_0_15px_rgba(212,175,55,0.25)] hover:scale-110">
                  <SocialIcon platform={s.platform} className="w-[18px] h-[18px]" />
                </a>
              ))}
            </div>
            <form onSubmit={subscribe} className="flex gap-2 mt-6">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email for newsletter"
                className="flex-1 min-w-0 bg-card border border-line rounded px-3 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-gold" />
              <button disabled={state === 'busy'} className="px-4 rounded bg-gold text-black font-sans text-[11px] font-black uppercase tracking-widest hover:bg-gold-dark transition-colors flex items-center cursor-pointer">
                {state === 'busy' ? <Loader2 className="w-4 h-4 animate-spin" /> : state === 'done' ? <Check className="w-4 h-4" /> : 'Join'}
              </button>
            </form>
            {state === 'done' && <p className="text-xs text-emerald-light mt-2">You’re subscribed. God bless you!</p>}
            {state === 'error' && <p className="text-xs text-red-400 mt-2">Couldn’t subscribe right now — please try again.</p>}
          </div>
        </div>

        <div className="pt-10 flex flex-col md:flex-row items-center justify-between gap-5 text-xs text-gray-500">
          <span className="text-center md:text-left">{(settings.copyright?.trim() || `© 2022–{year} ${settings.parentName} – ${settings.churchName}. All rights reserved.`).replace(/\{year\}/gi, String(new Date().getFullYear()))}</span>
          <div className="flex gap-5">{legalLinks.filter((l) => l.url?.trim() && l.url.trim() !== '#').map((l) => <a key={l.label} href={normalizeUrl(l.url)} target="_blank" rel="noopener noreferrer" className="hover:text-gold">{l.label}</a>)}</div>
          <button onClick={() => scrollToId('hero')} aria-label="Back to top"
            className="w-11 h-11 rounded-full border border-gold/40 flex items-center justify-center text-gold hover:bg-gold hover:text-black transition-all cursor-pointer">
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
