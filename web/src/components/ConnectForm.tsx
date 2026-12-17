import { useEffect, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, HeartHandshake, Loader2, X } from 'lucide-react';
import {
  AGE_GROUPS, CONNECT_PATH, CONTACT_PREFS, GENDERS, HEARD_VIA, INTENTIONS, validateConnect, type ConnectRequest,
} from '../../../shared/connect';
import { useSite } from '../context/ContentContext';
import { asset, hasBackend, sendConnect } from '../lib/api';
import { consumeDeepLinkId } from '../lib/share';
import { builtInForm, onOpenForm, openForm } from '../lib/forms';
import { normalizeUrl } from '../../../shared/links';

export const openConnect = () => openForm('connect');

/** True when a link opens one of the built-in forms (/connect, /testimony). An empty Let's Connect link also means the built-in card. */
export const isBuiltInConnect = (url?: string) => !url || builtInForm(url) !== null;

/**
 * A link that opens the built-in Let's Connect card when it points at /connect,
 * otherwise behaves as a normal external link. Use wherever a connect URL is shown.
 */
export function ConnectLink({ url, className, children, onOpen }: { url?: string; className?: string; children: ReactNode; onOpen?: () => void }) {
  const form = url ? builtInForm(url) : 'connect';
  if (form && hasBackend) {
    return <a href={url || CONNECT_PATH} className={className} onClick={(e: MouseEvent) => { e.preventDefault(); onOpen?.(); openForm(form); }}>{children}</a>;
  }
  return <a href={normalizeUrl(url) || '#contact'} target={normalizeUrl(url).startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={className}>{children}</a>;
}

type Form = Omit<ConnectRequest, 'gender' | 'ageGroup' | 'heardVia' | 'intention' | 'contactPref'> & Record<'gender' | 'ageGroup' | 'heardVia' | 'intention' | 'contactPref', string>;
const EMPTY: Form = { name: '', phone: '', residence: '', email: '', gender: '', ageGroup: '', heardVia: '', intention: '', contactPref: '', website: '' };

/** The modal itself. Mount once (in App); open with openConnect() or a /connect link. */
export default function ConnectModal() {
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<Form>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const show = () => { setOpen(true); setDone(false); setError(''); };
    const off = onOpenForm('connect', show);
    if (hasBackend && consumeDeepLinkId('', 'connect')) show(); // shared link https://<site>/connect
    return off;
  }, []);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => ({ ...x, [k]: v })); setError(''); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = { ...f, name: f.name.trim(), phone: f.phone?.trim(), residence: f.residence?.trim(), email: f.email?.trim() } as ConnectRequest;
    const problem = validateConnect(body);
    if (problem) { setError(problem); return; }
    setBusy(true);
    try { await sendConnect(body); setDone(true); setF(EMPTY); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  const input = 'w-full bg-ink border border-line rounded px-4 py-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/10 transition-all';
  const q = (n: number, label: string, required = false) => (
    <span className="block font-display text-sm font-extrabold text-white mb-2.5">
      <span className="text-gold mr-1.5">{n}.</span>{label}{required && <span className="text-gold"> *</span>}
    </span>
  );
  const choices = (key: 'gender' | 'ageGroup' | 'heardVia' | 'intention' | 'contactPref', options: readonly string[], cols = '') => (
    <div role="radiogroup" className={`grid gap-2 ${cols}`}>
      {options.map((o) => {
        const on = f[key] === o;
        return (
          <button type="button" key={o} role="radio" aria-checked={on} onClick={() => set(key, o)}
            className={`text-left px-4 py-3 rounded border text-sm transition-all cursor-pointer flex items-center gap-3 ${on ? 'border-gold bg-gold/10 text-white' : 'border-line bg-ink text-gray-300 hover:border-gold/40'}`}>
            <span className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${on ? 'border-gold' : 'border-gray-600'}`}>
              {on && <span className="w-2 h-2 rounded-full bg-gold" />}
            </span>
            {o}
          </button>
        );
      })}
    </div>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-start sm:items-center justify-center p-0 sm:p-4" onClick={() => setOpen(false)}>
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="connect-title"
            className="relative bg-card border-gold/30 sm:border w-full sm:max-w-xl h-full sm:h-auto sm:max-h-[92vh] sm:rounded-xl overflow-y-auto overscroll-contain shadow-[0_20px_60px_rgba(0,0,0,0.9)]">
            <div className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-line px-6 py-4 flex items-center gap-3">
              <img src={asset(settings.logo)} alt="" className="w-10 h-10 object-contain" />
              <div className="flex-1">
                <h2 id="connect-title" className="font-display text-lg font-black uppercase tracking-wide text-white leading-none">Let’s <span className="text-gold">Connect</span></h2>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mt-1">{settings.parentName} · {settings.churchName}</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-ink cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            {done ? (
              <div className="px-6 py-14 text-center">
                <div className="w-16 h-16 rounded-full bg-emerald/30 border border-emerald-light/40 flex items-center justify-center mx-auto mb-5"><CheckCircle2 className="w-8 h-8 text-emerald-light" /></div>
                <h3 className="font-display text-2xl font-black uppercase text-white mb-2">Welcome to the Family!</h3>
                <p className="text-gray-400 text-sm max-w-sm mx-auto leading-relaxed">Thank you for connecting with us. Someone from our team will reach out to you soon. God bless you.</p>
                <button onClick={() => setOpen(false)} className="mt-8 px-8 py-3 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase cursor-pointer">Close</button>
              </div>
            ) : (
              <form onSubmit={submit} className="px-6 py-6 space-y-7" noValidate>
                <p className="text-sm text-gray-400 leading-relaxed flex gap-2.5">
                  <HeartHandshake className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  New here, or want to get to know us? Fill in this card and our team will reach out to you. We only use your details to connect with you.
                </p>

                <div className="space-y-5">
                  <label className="block">{q(1, 'Name', true)}<input className={input} autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Your full name" /></label>
                  <label className="block">{q(2, 'Phone Number')}<input className={input} type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="e.g. 07958 029691" /></label>
                  <label className="block">{q(3, 'Place of Residence')}<input className={input} autoComplete="address-level2" value={f.residence} onChange={(e) => set('residence', e.target.value)} placeholder="e.g. Basildon, Essex" /></label>
                  <label className="block">{q(4, 'Email')}<input className={input} type="email" inputMode="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" /></label>
                </div>

                <fieldset>{q(5, 'Gender', true)}{choices('gender', GENDERS, 'grid-cols-2')}</fieldset>
                <fieldset>{q(6, 'Age Group', true)}{choices('ageGroup', AGE_GROUPS, 'grid-cols-2 sm:grid-cols-3')}</fieldset>
                <fieldset>{q(7, 'How did you hear about our Church?', true)}{choices('heardVia', HEARD_VIA)}</fieldset>
                <fieldset>{q(8, 'Kindly select what applies to you', true)}{choices('intention', INTENTIONS)}</fieldset>
                <fieldset>{q(9, 'How would you like us to connect with you?', true)}{choices('contactPref', CONTACT_PREFS, 'grid-cols-2')}</fieldset>

                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => set('website', e.target.value)} className="absolute -left-[9999px] w-px h-px opacity-0" />

                <div className="sticky bottom-0 -mx-6 px-6 py-4 bg-card/95 backdrop-blur border-t border-line space-y-3">
                  {error && <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-2.5 rounded"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
                  <button disabled={busy}
                    className="w-full py-4 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase transition-all hover:shadow-[0_0_25px_rgba(212,175,55,0.45)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60">
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <HeartHandshake className="w-4 h-4" />} Submit
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
