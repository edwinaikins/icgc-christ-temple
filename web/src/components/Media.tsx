import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, PlayCircle, X } from 'lucide-react';
import { mediaInfo, PROVIDER_LABEL } from '../../../shared/media';
import type { MediaItem } from '../../../shared/types';
import { asset } from '../lib/api';

/** Small preview for grids: photo, first frame of an uploaded video, or a platform thumbnail. */
export function MediaThumb({ url, alt = '', className = '', showPlay = true }: { url: string; alt?: string; className?: string; showPlay?: boolean }) {
  const src = asset(url);
  const info = mediaInfo(src);
  if (info.kind === 'image') return <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" className={`object-cover ${className}`} />;
  return (
    <div className={`relative bg-gradient-to-br from-emerald/50 via-card to-black overflow-hidden ${className}`}>
      {info.kind === 'video' && <video src={`${src}#t=0.5`} muted playsInline preload="metadata" className="absolute inset-0 w-full h-full object-cover" />}
      {info.thumbnail && <img src={info.thumbnail} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="absolute inset-0 w-full h-full object-cover" />}
      {showPlay && <PlayCircle className="absolute inset-0 m-auto w-12 h-12 text-white/90 drop-shadow-lg pointer-events-none" />}
      {info.provider && !info.thumbnail && (
        <span className="absolute bottom-2 left-2 text-[9px] font-black uppercase tracking-widest bg-black/80 text-gold px-2 py-0.5 rounded">{PROVIDER_LABEL[info.provider]}</span>
      )}
    </div>
  );
}

/** Full-size view of one item inside the lightbox. */
function MediaView({ item, title }: { item: MediaItem; title: string }) {
  const src = asset(item.url);
  const info = mediaInfo(src);
  if (info.kind === 'video') return <video key={item.id} src={src} controls autoPlay playsInline className="w-full h-full object-contain" />;
  if (info.kind === 'embed') {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <iframe key={item.id} src={info.embedUrl} title={title} allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          className={`border-0 bg-black ${info.portrait ? 'h-full aspect-[9/16] max-w-full' : 'w-full h-full'}`} />
      </div>
    );
  }
  return <img key={item.id} src={src} alt={item.caption || title} referrerPolicy="no-referrer" className="w-full h-full object-contain" />;
}

/** Photo/video lightbox with arrows, thumbnails, swipe-free keyboard support. Same look as De Elites. */
export function MediaLightbox({ title, subtitle, items, start = 0, onClose, footer }: {
  title: string; subtitle?: string; items: MediaItem[]; start?: number; onClose: () => void; footer?: React.ReactNode;
}) {
  const [i, setI] = useState(start);
  const n = items.length;
  const active = items[i] ?? items[0];
  const portrait = active && mediaInfo(asset(active.url)).portrait;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % n);
      if (e.key === 'ArrowLeft') setI((x) => (x - 1 + n) % n);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [n, onClose]);

  if (!active) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/95 backdrop-blur-md" onClick={onClose}>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} onClick={(e) => e.stopPropagation()}
        className="bg-card border border-gold/40 max-w-4xl w-full max-h-[94vh] rounded-lg overflow-y-auto overscroll-contain relative shadow-[0_20px_50px_rgba(0,0,0,0.95)]">
        <button onClick={onClose} aria-label="Close"
          className="absolute top-3 right-3 sm:top-4 sm:right-4 text-white hover:text-gold p-2 transition-colors cursor-pointer z-20 bg-black/60 rounded-full w-10 h-10 flex items-center justify-center">
          <X className="w-5 h-5" />
        </button>
        <div className={`relative w-full bg-black ${portrait ? 'h-[70vh]' : 'aspect-video'}`}>
          <MediaView item={active} title={title} />
          {n > 1 && (
            <>
              <button onClick={() => setI((x) => (x - 1 + n) % n)} aria-label="Previous"
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white rounded-full w-10 h-10 flex items-center justify-center cursor-pointer z-10"><ChevronLeft className="w-5 h-5" /></button>
              <button onClick={() => setI((x) => (x + 1) % n)} aria-label="Next"
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white rounded-full w-10 h-10 flex items-center justify-center cursor-pointer z-10"><ChevronRight className="w-5 h-5" /></button>
              <span className="absolute bottom-3 right-3 text-[10px] font-black tracking-widest bg-black/70 text-white px-2 py-1 rounded">{i + 1} / {n}</span>
            </>
          )}
        </div>
        <div className="p-5 sm:p-6">
          <h3 className="font-display text-lg sm:text-xl font-black text-white uppercase tracking-tight mb-1">{title}</h3>
          {(subtitle || active.caption) && <p className="text-[11px] uppercase tracking-widest text-gray-500 mb-4">{active.caption || subtitle}</p>}
          {n > 1 && (
            <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
              {items.map((m, j) => (
                <button key={m.id} type="button" onClick={() => setI(j)} aria-label={`Item ${j + 1}`}
                  className={`relative aspect-square rounded overflow-hidden border-2 transition-all cursor-pointer ${j === i ? 'border-gold' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <MediaThumb url={m.url} className="w-full h-full" showPlay={false} />
                  {mediaInfo(asset(m.url)).kind !== 'image' && <PlayCircle className="absolute inset-0 m-auto w-5 h-5 text-gold drop-shadow" />}
                </button>
              ))}
            </div>
          )}
        </div>
        {footer && <div className="bg-ink/80 p-4 sm:p-5 border-t border-line flex justify-end items-center gap-3 sticky bottom-0">{footer}</div>}
      </motion.div>
    </div>
  );
}
