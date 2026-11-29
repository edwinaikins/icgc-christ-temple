import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from './Toast';

export interface MediaFile { url: string; name: string; size: number; modified?: string }

export async function uploadFiles(files: FileList | File[]): Promise<MediaFile[]> {
  const fd = new FormData();
  Array.from(files).forEach((f) => fd.append('files', f));
  const r = await api<{ files: MediaFile[] }>('/admin/media', { method: 'POST', body: fd });
  return r.files;
}

/** Modal: pick an existing uploaded image or upload a new one. */
export default function MediaPicker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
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
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => upload(e.target.files)} />
        </div>
        <div className="p-5 overflow-y-auto">
          {files === null ? <Loader2 className="w-6 h-6 animate-spin text-gold mx-auto my-10" />
            : files.length === 0 ? <p className="text-center text-gray-500 py-12">No images uploaded yet.</p>
            : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {files.map((f) => (
                  <button key={f.url} onClick={() => onPick(f.url)} title={f.name}
                    className="aspect-square rounded-md overflow-hidden border border-line hover:border-gold bg-ink cursor-pointer transition-colors">
                    <img src={f.url} alt={f.name} loading="lazy" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
