import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, HandHeart, Loader2, Lock, X } from 'lucide-react';
import { PRAYER_MAX, validatePrayer } from '../../../shared/prayer';
import { useSite } from '../context/ContentContext';
import { asset, hasBackend, sendPrayer } from '../lib/api';
import { consumeDeepLinkId } from '../lib/share';
import { onOpenForm } from '../lib/forms';

const EMPTY = { firstName: '', lastName: '', phone: '', email: '', request: '', forLovedOne: false, lovedOneName: '', wantsContact: false, website: '' };

/** Prayer request pop-up. Opens from any /prayer link or a shared https://<site>/prayer. */
export default function PrayerModal() {
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const show = () => { setOpen(true); setDone(false); setError(''); };
    const off = onOpenForm('prayer', show);
    if (hasBackend && consumeDeepLinkId('', 'prayer')) show();
    return off;
  }, []);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => { setF((x) => ({ ...x, [k]: v })); setError(''); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = { ...f, firstName: f.firstName.trim(), lastName: f.lastName.trim(), phone: f.phone.trim(), email: f.email.trim(), request: f.request.trim(), lovedOneName: f.forLovedOne ? f.lovedOneName.trim() : '' };
    const problem = validatePrayer(body);
    if (problem) { setError(problem); return; }
    setBusy(true);
    try { await sendPrayer(body); setDone(true); setF(EMPTY); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  const input = 'w-full bg-ink border border-line rounded px-4 py-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/10 transition-all';
  const label = 'block font-display text-sm font-extrabold text-white mb-2.5';
  const req = <span className="text-gold"> *</span>;
  const check = (k: 'forLovedOne' | 'wantsContact', text: string) => (
    <button type="button" role="checkbox" aria-checked={f[k]} onClick={() => set(k, !f[k])}
      className={`w-full text-left px-4 py-3 rounded border text-sm transition-all cursor-pointer flex items-center gap-3 ${f[k] ? 'border-gold bg-gold/10 text-white' : 'border-line bg-ink text-gray-300 hover:border-gold/40'}`}>
      <span className={`w-5 h-5 rounded border-2 shrink-0 flex items-center justify-center ${f[k] ? 'border-gold bg-gold' : 'border-gray-600'}`}>
        {f[k] && <Check className="w-3.5 h-3.5 text-black" strokeWidth={3} />}
      </span>
      {text}
    </button>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-start sm:items-center justify-center p-0 sm:p-4" onClick={() => setOpen(false)}>
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="prayer-title"
            className="relative bg-card border-gold/30 sm:border w-full sm:max-w-xl h-full sm:h-auto sm:max-h-[92vh] sm:rounded-xl overflow-y-auto overscroll-contain shadow-[0_20px_60px_rgba(0,0,0,0.9)]">
            <div className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-line px-6 py-4 flex items-center gap-3">
              <img src={asset(settings.logo)} alt="" className="w-10 h-10 object-contain" />
              <div className="flex-1">
                <h2 id="prayer-title" className="font-display text-lg font-black uppercase tracking-wide text-white leading-none">Prayer <span className="text-gold">Request</span></h2>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mt-1">We will stand with you in prayer · {settings.churchName}</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-ink cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            {done ? (
              <div className="px-6 py-14 text-center">
                <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/40 flex items-center justify-center mx-auto mb-5"><HandHeart className="w-8 h-8 text-gold" /></div>
                <h3 className="font-display text-2xl font-black uppercase text-white mb-2">We’re Praying With You</h3>
                <p className="text-gray-400 text-sm max-w-sm mx-auto leading-relaxed">Your request has been received by our prayer team. “The effectual fervent prayer of a righteous man availeth much.” — James 5:16</p>
                <button onClick={() => setOpen(false)} className="mt-8 px-8 py-3 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase cursor-pointer">Close</button>
              </div>
            ) : (
              <form onSubmit={submit} className="px-6 py-6 space-y-6" noValidate>
                <p className="text-xs text-gray-500 flex items-center gap-2"><Lock className="w-3.5 h-3.5 text-gold shrink-0" /> Your request is confidential and only seen by our prayer team.</p>
                <div>
                  <span className={label}>Name{req}</span>
                  <div className="grid grid-cols-2 gap-3">
                    <input className={input} autoComplete="given-name" placeholder="First" value={f.firstName} onChange={(e) => set('firstName', e.target.value)} />
                    <input className={input} autoComplete="family-name" placeholder="Last" value={f.lastName} onChange={(e) => set('lastName', e.target.value)} />
                  </div>
                </div>
                <label className="block"><span className={label}>Phone</span>
                  <input className={input} type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 07958 029691" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label>
                <label className="block"><span className={label}>Email{req}</span>
                  <input className={input} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
                <label className="block"><span className={label}>Please share your prayer request with us{req}</span>
                  <textarea className={`${input} min-h-[150px] resize-y leading-relaxed`} maxLength={PRAYER_MAX} value={f.request} onChange={(e) => set('request', e.target.value)} placeholder="What would you like us to pray about?" /></label>
                <div className="space-y-2.5">
                  {check('forLovedOne', 'I want to make a prayer request for a loved one')}
                  {f.forLovedOne && (
                    <input className={input} placeholder="Loved one’s name (optional)" value={f.lovedOneName} onChange={(e) => set('lovedOneName', e.target.value)} />
                  )}
                  {check('wantsContact', 'I want the prayer team to contact me')}
                </div>
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => set('website', e.target.value)} className="absolute -left-[9999px] w-px h-px opacity-0" />
                <div className="sticky bottom-0 -mx-6 px-6 py-4 bg-card/95 backdrop-blur border-t border-line space-y-3">
                  {error && <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-2.5 rounded"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
                  <button disabled={busy}
                    className="w-full py-4 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase transition-all hover:shadow-[0_0_25px_rgba(212,175,55,0.45)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60">
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <HandHeart className="w-4 h-4" />} Send Prayer Request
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
