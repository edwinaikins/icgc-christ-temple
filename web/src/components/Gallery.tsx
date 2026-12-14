import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays, Camera, ExternalLink, Film, Images, LayoutGrid, PlayCircle } from 'lucide-react';
import type { GalleryItem, MediaItem } from '../../../shared/types';
import { mediaInfo } from '../../../shared/media';
import { useSite } from '../context/ContentContext';
import { asset } from '../lib/api';
import { consumeDeepLinkId } from '../lib/share';
import ShareButton from './ShareButton';
import { MediaLightbox, MediaThumb } from './Media';

type View = 'albums' | 'photos' | 'videos';
type Flat = MediaItem & { from: string; date?: string };

const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const isVid = (m: MediaItem) => mediaInfo(asset(m.url)).kind !== 'image';

/** An album's items: the cover first (if it isn't already one of the photos), then its media. */
const albumItems = (a: GalleryItem): MediaItem[] =>
  a.cover && !a.media.some((m) => m.url === a.cover) ? [{ id: `${a.id}-cover`, url: a.cover }, ...a.media] : a.media;

export function hasGalleryContent(gallery: GalleryItem[], events: { media?: MediaItem[] }[]) {
  return gallery.some((a) => a.media?.length || a.cover) || events.some((e) => e.media?.length);
}

export default function Gallery() {
  const { gallery, events } = useSite();
  const [view, setView] = useState<View>('albums');
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState<{ title: string; subtitle?: string; items: MediaItem[]; start: number; share?: string } | null>(null);

  const albums = useMemo(() => [...gallery].filter((a) => a.media?.length || a.cover).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')), [gallery]);
  const categories = ['All', ...Array.from(new Set(albums.map((a) => a.category?.trim()).filter(Boolean) as string[]))];
  const shownAlbums = filter === 'All' ? albums : albums.filter((a) => a.category?.trim() === filter);

  // Every photo and video on the site — albums plus event galleries — newest first.
  const flat = useMemo<Flat[]>(() => {
    const out: Flat[] = [];
    for (const a of albums) for (const m of albumItems(a)) out.push({ ...m, from: a.title, date: a.date });
    for (const e of events) for (const m of e.media ?? []) out.push({ ...m, from: e.title, date: e.date });
    return out.sort((x, y) => (y.date ?? '').localeCompare(x.date ?? ''));
  }, [albums, events]);
  const photos = flat.filter((m) => !isVid(m));
  const videos = flat.filter(isVid);

  // Shared link /gallery/<id> opens that album straight away.
  useEffect(() => {
    if (!albums.length) return;
    const id = consumeDeepLinkId('/gallery');
    const a = id && albums.find((x) => x.id === id);
    if (!a) return;
    openAlbum(a);
    requestAnimationFrame(() => document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [albums]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!hasGalleryContent(gallery, events)) return null;

  function openAlbum(a: GalleryItem) {
    const items = albumItems(a);
    setOpen({ title: a.title, subtitle: [fmt(a.date), a.category, `${items.length} item${items.length === 1 ? '' : 's'}`].filter(Boolean).join(' • '), items, start: 0, share: `/gallery/${a.id}` });
  }
  const openFlat = (list: Flat[], i: number) =>
    setOpen({ title: list[i].from, items: list.map((m) => ({ ...m, caption: m.caption || [m.from, fmt(m.date)].filter(Boolean).join(' • ') })), start: i });

  const tabs: { id: View; label: string; icon: typeof Camera; n: number }[] = [
    { id: 'albums', label: 'Albums', icon: LayoutGrid, n: albums.length },
    { id: 'photos', label: 'Photos', icon: Camera, n: photos.length },
    { id: 'videos', label: 'Videos', icon: Film, n: videos.length },
  ];

  return (
    <section id="gallery" className="py-24 bg-ink relative overflow-hidden border-t border-line">
      <div className="absolute right-10 bottom-10 w-[420px] h-[420px] rounded-full bg-emerald/10 blur-[100px] pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 relative">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-6">
          <div className="max-w-xl text-center lg:text-left">
            <span className="text-xs font-black uppercase tracking-[0.3em] text-gold block mb-3">Moments & Memories</span>
            <h2 className="font-display text-3xl sm:text-5xl font-black text-white uppercase tracking-tight mb-4">Photo & Video <span className="text-gold-gradient">Gallery</span></h2>
            <div className="h-[2px] w-20 bg-gradient-to-r from-gold to-emerald-light mb-6 mx-auto lg:mx-0" />
            <p className="text-gray-400 text-sm leading-relaxed">Services, outreaches, celebrations and the people who make this house a family.</p>
          </div>
          <div className="flex flex-col items-center lg:items-end gap-3">
            <div className="flex bg-card p-1.5 rounded-lg border border-line">
              {tabs.filter((t) => t.n > 0).map((t) => (
                <button key={t.id} onClick={() => setView(t.id)}
                  className={`px-4 py-2 rounded text-xs font-black tracking-widest uppercase transition-all cursor-pointer flex items-center gap-1.5 ${view === t.id
                    ? 'bg-gradient-to-r from-gold to-gold-dark text-black shadow-[0_2px_10px_rgba(212,175,55,0.2)]' : 'text-gray-400 hover:text-white'}`}>
                  <t.icon className="w-3.5 h-3.5" /> {t.label} <span className="opacity-60">{t.n}</span>
                </button>
              ))}
            </div>
            {view === 'albums' && categories.length > 2 && (
              <div className="flex flex-wrap justify-center lg:justify-end gap-2">
                {categories.map((c) => (
                  <button key={c} onClick={() => setFilter(c)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase border transition-colors cursor-pointer ${filter === c ? 'border-gold text-gold bg-gold/10' : 'border-line text-gray-500 hover:text-white'}`}>
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {view === 'albums' && (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {shownAlbums.map((a) => {
                const items = albumItems(a);
                const vids = items.filter(isVid).length;
                const cover = a.cover || items.find((m) => !isVid(m))?.url || items[0]?.url;
                return (
                  <motion.div key={a.id} layout initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.4 }}
                    onClick={() => openAlbum(a)}
                    className="group relative bg-card border border-line rounded-lg overflow-hidden cursor-pointer hover:border-gold/30 transition-all duration-300 shadow-md hover:shadow-[0_8px_30px_rgba(0,0,0,0.8)]">
                    <div className="relative overflow-hidden aspect-video">
                      {cover && <MediaThumb url={cover} alt={a.title} showPlay={false} className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-105" />}
                      <div className="absolute inset-0 bg-gradient-to-t from-ink via-black/30 to-transparent opacity-80" />
                      {cover && isVid({ id: '', url: cover }) && <PlayCircle className="absolute inset-0 m-auto w-12 h-12 text-white/90 drop-shadow-lg pointer-events-none" />}
                      {a.category && <span className="absolute top-4 left-4 text-[9px] font-black uppercase tracking-[0.2em] text-black bg-gold px-2.5 py-1 rounded">{a.category}</span>}
                      <div className="absolute top-4 right-4"><ShareButton title={a.title} text={a.description} path={`/gallery/${a.id}`} /></div>
                      <span className="absolute bottom-3 right-3 flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.15em] text-white bg-black/70 border border-white/10 px-2 py-1 rounded backdrop-blur-sm">
                        <span className="flex items-center gap-1"><Images className="w-3 h-3" />{items.length - vids}</span>
                        {vids > 0 && <span className="flex items-center gap-1"><Film className="w-3 h-3" />{vids}</span>}
                      </span>
                    </div>
                    <div className="p-6">
                      {a.date && <div className="flex items-center gap-2 mb-2"><CalendarDays className="w-3.5 h-3.5 text-gold" /><span className="text-[10px] uppercase font-semibold text-gray-500 tracking-wider">{fmt(a.date)}</span></div>}
                      <h3 className="font-display text-lg font-extrabold text-white group-hover:text-gold transition-colors uppercase tracking-wide line-clamp-1">{a.title}</h3>
                      {a.description && <p className="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">{a.description}</p>}
                      <div className="mt-4 pt-4 border-t border-line">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gold group-hover:underline flex items-center gap-1.5">View Album <ExternalLink className="w-3 h-3" /></span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}

        {view !== 'albums' && (() => {
          const list = view === 'photos' ? photos : videos;
          return (
            <div className={`grid gap-3 ${view === 'photos' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
              {list.map((m, i) => (
                <motion.button key={`${m.id}-${i}`} type="button" onClick={() => openFlat(list, i)}
                  initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay: (i % 8) * 0.04 }}
                  className={`group relative overflow-hidden rounded-lg border border-line hover:border-gold/50 bg-card cursor-pointer text-left ${view === 'photos' ? 'aspect-square' : 'aspect-video'}`}>
                  <MediaThumb url={m.url} alt={m.from} className="w-full h-full transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="block text-[10px] font-black uppercase tracking-widest text-white truncate">{m.from}</span>
                    {m.date && <span className="block text-[9px] text-gray-400">{fmt(m.date)}</span>}
                  </div>
                </motion.button>
              ))}
            </div>
          );
        })()}
      </div>

      {open && (
        <MediaLightbox title={open.title} subtitle={open.subtitle} items={open.items} start={open.start} onClose={() => setOpen(null)}
          footer={open.share ? <ShareButton title={open.title} path={open.share} variant="full" /> : undefined} />
      )}
    </section>
  );
}
