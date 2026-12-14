import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, PlayCircle, X } from 'lucide-react';
import { api, getToken } from '../lib/api';
import { mediaInfo, PROVIDER_LABEL } from '../../../../shared/media';
import { useToast } from './Toast';

export interface MediaFile { url: string; name: string; size: number; modified?: string }

const MAX_SIDE = 2400;        // px — plenty for full-width hero banners
const MAX_BYTES = 4 * 1024 * 1024; // server limit (Vercel caps requests at 4.5 MB)

/**
 * Shrinks big photos in the browser before upload: longest side to 2400px,
 * re-encoded as WebP. Keeps uploads under Vercel's request limit and makes
 * the website faster on mobile data. GIFs are left alone (animation).
 */
export async function prepareImage(file: File): Promise<File> {
  if (file.type === 'image/gif' || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) { bmp.close(); return file; }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  for (const q of [0.85, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', q));
    if (blob && blob.size <= MAX_BYTES) {
      if (blob.size >= file.size && file.size <= MAX_BYTES) return file; // original was already smaller
      return new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' });
    }
  }
  return file;
}

const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v'];
export const ACCEPT_IMAGES = 'image/jpeg,image/png,image/webp,image/gif';
export const ACCEPT_MEDIA = `${ACCEPT_IMAGES},${VIDEO_TYPES.join(',')}`;

let configPromise: Promise<{ direct: boolean; maxVideoBytes: number }> | null = null;
const mediaConfig = () => (configPromise ??= api<{ direct: boolean; maxVideoBytes: number }>('/admin/media/config'));

export type UploadProgress = (info: { file: string; index: number; total: number; percent: number }) => void;

/**
 * Uploads photos and videos and returns their URLs, in order.
 *  - Photos are resized in the browser, then sent through the CMS (under Vercel's 4.5 MB limit).
 *  - Videos go straight from the browser to Vercel Blob with a short-lived token from the CMS,
 *    so they can be hundreds of MB. Locally (no Blob) they go through the CMS instead.
 */
export async function uploadFiles(files: FileList | File[], onProgress?: UploadProgress): Promise<MediaFile[]> {
  const list = Array.from(files);
  const out: MediaFile[] = [];
  for (let i = 0; i < list.length; i++) {
    const file = list[i];
    const report = (percent: number) => onProgress?.({ file: file.name, index: i, total: list.length, percent });
    report(0);
    if (VIDEO_TYPES.includes(file.type)) {
      const cfg = await mediaConfig();
      if (file.size > cfg.maxVideoBytes) throw new Error(`${file.name} is larger than ${Math.round(cfg.maxVideoBytes / 1024 / 1024)} MB. Trim it, or upload it to YouTube and paste the link.`);
      if (cfg.direct) {
        const { upload } = await import('@vercel/blob/client');
        const { pathname } = await api<{ pathname: string }>('/admin/media/upload-path', { method: 'POST', json: { name: file.name, type: file.type } });
        const blob = await upload(pathname, file, {
          access: 'public',
          handleUploadUrl: '/api/admin/media/blob-token',
          headers: { Authorization: `Bearer ${getToken() ?? ''}` },
          contentType: file.type,
          multipart: file.size > 20 * 1024 * 1024,
          onUploadProgress: (p) => report(p.percentage),
        });
        out.push({ url: blob.url, name: pathname.split('/').pop()!, size: file.size });
        continue;
      }
      const fd = new FormData(); fd.append('files', file);
      const r = await api<{ files: MediaFile[] }>('/admin/media', { method: 'POST', body: fd });
      out.push(...r.files);
      continue;
    }
    const prepared = await prepareImage(file);
    if (prepared.size > MAX_BYTES) throw new Error(`${prepared.name} is too large (GIFs must be under 4 MB).`);
    const fd = new FormData(); fd.append('files', prepared);
    const r = await api<{ files: MediaFile[] }>('/admin/media', { method: 'POST', body: fd });
    out.push(...r.files);
    report(100);
  }
  return out;
}

/** Thumbnail for any media URL: photo, uploaded video (first frame) or platform embed. */
export function MediaThumb({ url, className = '' }: { url: string; className?: string }) {
  const info = mediaInfo(url);
  if (info.kind === 'video') {
    return (
      <div className={`relative bg-black ${className}`}>
        <video src={`${url}#t=0.5`} muted playsInline preload="metadata" className="w-full h-full object-cover" />
        <PlayCircle className="absolute inset-0 m-auto w-7 h-7 text-white/90 drop-shadow" />
      </div>
    );
  }
  if (info.kind === 'embed') {
    return (
      <div className={`relative bg-gradient-to-br from-emerald/40 to-black flex items-center justify-center ${className}`}>
        {info.thumbnail && <img src={info.thumbnail} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="absolute inset-0 w-full h-full object-cover" />}
        <PlayCircle className="relative w-7 h-7 text-white/90 drop-shadow" />
        <span className="absolute bottom-1 left-1 text-[9px] font-black uppercase tracking-wider bg-black/80 text-gold px-1.5 py-0.5 rounded">{PROVIDER_LABEL[info.provider!]}</span>
      </div>
    );
  }
  return <img src={url} alt="" loading="lazy" className={`object-cover ${className}`} />;
}

/** Modal: pick an existing uploaded image or upload a new one. */
export default function MediaPicker({ onPick, onClose, allowVideo = false }: { onPick: (url: string) => void; onClose: () => void; allowVideo?: boolean }) {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => { api<{ files: MediaFile[] }>('/admin/media').then((r) => setFiles(r.files)).catch((e) => toast('error', e.message)); }, [toast]);

  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    try { const up = await uploadFiles(list); onPick(up[0].url); } catch (e) { toast('error', (e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="card w-full max-w-3xl max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h3 className="font-display font-black uppercase text-white">Choose an image</h3>
          <div className="flex items-center gap-2">
            <button className="btn btn-gold" onClick={() => input.current?.click()} disabled={busy}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />} Upload new
            </button>
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></button>
          </div>
          <input ref={input} type="file" accept={allowVideo ? ACCEPT_MEDIA : ACCEPT_IMAGES} hidden onChange={(e) => upload(e.target.files)} />
        </div>
        <div className="p-5 overflow-y-auto">
          {files === null ? <Loader2 className="w-6 h-6 animate-spin text-gold mx-auto my-10" />
            : files.length === 0 ? <p className="text-center text-gray-500 py-12">No images uploaded yet.</p>
            : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {files.filter((f) => allowVideo || mediaInfo(f.url).kind === 'image').map((f) => (
                  <button key={f.url} onClick={() => onPick(f.url)} title={f.name}
                    className="aspect-square rounded-md overflow-hidden border border-line hover:border-gold bg-ink cursor-pointer transition-colors">
                    <MediaThumb url={f.url} className="w-full h-full" />
                  </button>
                ))}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
