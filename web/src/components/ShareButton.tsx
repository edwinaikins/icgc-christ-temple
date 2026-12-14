import { useState, type MouseEvent } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { absoluteUrl, canShareNatively, facebookShareUrl, shareNative, whatsappShareUrl, xShareUrl } from '../lib/share';
import SocialIcon from './SocialIcon';

/** Phone: native share sheet. Desktop: WhatsApp / Facebook / X / Copy link menu. */
export default function ShareButton({ title, text, path, variant = 'icon', className = '' }: {
  title: string; text?: string; path: string; variant?: 'icon' | 'full'; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = absoluteUrl(path);

  const click = async (e: MouseEvent) => {
    e.stopPropagation();
    if (canShareNatively() && (await shareNative({ title, text, url }))) return;
    setOpen(true);
  };
  const close = (e?: MouseEvent) => { e?.stopPropagation(); setOpen(false); setCopied(false); };
  const go = (e: MouseEvent, href: string) => { e.stopPropagation(); window.open(href, '_blank', 'noopener,noreferrer'); close(); };
  const copy = async (e: MouseEvent) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => close(), 1200); } catch { /* leave menu open */ }
  };
  const row = 'w-full flex items-center gap-2.5 px-4 py-3 text-left text-xs text-gray-300 hover:bg-ink hover:text-white transition-colors cursor-pointer';

  return (
    <div className={`relative inline-block ${className}`}>
      {variant === 'icon' ? (
        <button type="button" onClick={click} title="Share" aria-label="Share"
          className="w-9 h-9 flex items-center justify-center rounded-full bg-black/70 border border-white/10 text-white hover:text-gold hover:border-gold/40 backdrop-blur-sm transition-colors cursor-pointer">
          <Share2 className="w-4 h-4" />
        </button>
      ) : (
        <button type="button" onClick={click}
          className="px-4 py-2.5 rounded border border-line hover:border-gold/50 text-gray-300 hover:text-gold font-sans font-black tracking-widest text-[10px] uppercase transition-colors cursor-pointer flex items-center gap-1.5">
          <Share2 className="w-3.5 h-3.5" /> Share
        </button>
      )}
      {open && (
        <>
          <div className="fixed inset-0 z-[70]" onClick={close} />
          <div onClick={(e) => e.stopPropagation()} className="absolute right-0 top-full mt-2 z-[71] w-48 bg-card border border-line rounded-lg shadow-[0_10px_30px_rgba(0,0,0,0.6)] overflow-hidden">
            <button type="button" className={row} onClick={(e) => go(e, whatsappShareUrl(title, url))}><SocialIcon platform="whatsapp" className="w-4 h-4 text-gold" /> WhatsApp</button>
            <button type="button" className={`${row} border-t border-line`} onClick={(e) => go(e, facebookShareUrl(url))}><SocialIcon platform="facebook" className="w-4 h-4 text-gold" /> Facebook</button>
            <button type="button" className={`${row} border-t border-line`} onClick={(e) => go(e, xShareUrl(title, url))}><SocialIcon platform="x" className="w-4 h-4 text-gold" /> X (Twitter)</button>
            <button type="button" className={`${row} border-t border-line`} onClick={copy}>
              {copied ? <Check className="w-4 h-4 text-emerald-light" /> : <Copy className="w-4 h-4 text-gold" />} {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
