import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Loader2, Sparkles, X } from 'lucide-react';
import { TESTIMONY_MAX, validateTestimony } from '../../../shared/testimony';
import { useSite } from '../context/ContentContext';
import { asset, hasBackend, sendTestimony } from '../lib/api';
import { consumeDeepLinkId } from '../lib/share';
import { onOpenForm } from '../lib/forms';

const EMPTY = { testimony: '', name: '', contact: '', website: '' };

/** "Share your testimony" pop-up. Opens from any /testimony link or a shared https://<site>/testimony. */
export default function TestimonyModal() {
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const show = () => { setOpen(true); setDone(false); setError(''); };
    const off = onOpenForm('testimony', show);
    if (hasBackend && consumeDeepLinkId('', 'testimony')) show();
    return off;
  }, []);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = { testimony: f.testimony.trim(), name: f.name.trim(), contact: f.contact.trim(), website: f.website };
    const problem = validateTestimony(body);
    if (problem) { setError(problem); return; }
    setBusy(true);
    try { await sendTestimony(body); setDone(true); setF(EMPTY); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  const input = 'w-full bg-ink border border-line rounded px-4 py-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/10 transition-all';
  const label = 'block font-display text-sm font-extrabold text-white mb-2.5';

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-start sm:items-center justify-center p-0 sm:p-4" onClick={() => setOpen(false)}>
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="testimony-title"
            className="relative bg-card border-gold/30 sm:border w-full sm:max-w-xl h-full sm:h-auto sm:max-h-[92vh] sm:rounded-xl overflow-y-auto overscroll-contain shadow-[0_20px_60px_rgba(0,0,0,0.9)]">
            <div className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-line px-6 py-4 flex items-center gap-3">
              <img src={asset(settings.logo)} alt="" className="w-10 h-10 object-contain" />
              <div className="flex-1">
                <h2 id="testimony-title" className="font-display text-lg font-black uppercase tracking-wide text-white leading-none">Praise <span className="text-gold">Report</span></h2>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mt-1">Share your testimony · {settings.churchName}</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-ink cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            {done ? (
              <div className="px-6 py-14 text-center">
                <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/40 flex items-center justify-center mx-auto mb-5"><Sparkles className="w-8 h-8 text-gold" /></div>
                <h3 className="font-display text-2xl font-black uppercase text-white mb-2">Glory to God!</h3>
                <p className="text-gray-400 text-sm max-w-sm mx-auto leading-relaxed">Thank you for sharing what the Lord has done. Your testimony will encourage others in their faith.</p>
                <button onClick={() => setOpen(false)} className="mt-8 px-8 py-3 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase cursor-pointer">Close</button>
              </div>
            ) : (
              <form onSubmit={submit} className="px-6 py-6 space-y-6" noValidate>
                <p className="text-sm text-gray-400 leading-relaxed italic border-l-2 border-gold/50 pl-4">
                  “And they overcame him by the blood of the Lamb, and by the word of their testimony.” <span className="not-italic text-gold text-xs font-bold">— Revelation 12:11</span>
                </p>
                <label className="block">
                  <span className={label}>Let us know what God has done for you <span className="text-gold">*</span></span>
                  <textarea className={`${input} min-h-[180px] resize-y leading-relaxed`} maxLength={TESTIMONY_MAX} value={f.testimony}
                    onChange={(e) => { setF({ ...f, testimony: e.target.value }); setError(''); }} placeholder="Share your testimony…" />
                  <span className="block text-right text-[10px] text-gray-600 mt-1">{f.testimony.length} / {TESTIMONY_MAX}</span>
                </label>
                <label className="block">
                  <span className={label}>Name <span className="text-gray-500 font-sans font-normal text-xs">(optional)</span></span>
                  <input className={input} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Leave blank to share anonymously" />
                </label>
                <label className="block">
                  <span className={label}>Contact <span className="text-gray-500 font-sans font-normal text-xs">(optional)</span></span>
                  <input className={input} value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} placeholder="Phone or email, if you’d like us to reach you" />
                </label>
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} className="absolute -left-[9999px] w-px h-px opacity-0" />
                <div className="sticky bottom-0 -mx-6 px-6 py-4 bg-card/95 backdrop-blur border-t border-line space-y-3">
                  {error && <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-2.5 rounded"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
                  <button disabled={busy}
                    className="w-full py-4 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-black tracking-widest text-xs uppercase transition-all hover:shadow-[0_0_25px_rgba(212,175,55,0.45)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60">
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Submit Testimony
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
