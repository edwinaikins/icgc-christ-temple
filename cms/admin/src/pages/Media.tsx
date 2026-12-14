import { useEffect, useRef, useState } from 'react';
import { Copy, ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { api } from '../lib/api';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';
import { ACCEPT_MEDIA, MediaThumb, uploadFiles, type MediaFile } from '../components/MediaPicker';

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

export default function Media() {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const load = () => api<{ files: MediaFile[] }>('/admin/media').then((r) => setFiles(r.files)).catch((e) => toast('error', e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    try { const up = await uploadFiles(list, (p) => setProgress(`Uploading ${p.index + 1} of ${p.total}: ${p.file} — ${Math.round(p.percent)}%`)); toast('ok', `${up.length} file${up.length > 1 ? 's' : ''} uploaded.`); await load(); }
    catch (e) { toast('error', (e as Error).message); } finally { setBusy(false); setProgress(''); }
  };
  const remove = async (f: MediaFile) => {
    if (!confirm(`Delete ${f.name}? Any part of the site still using it will show a broken image.`)) return;
    try { await api(`/admin/media?url=${encodeURIComponent(f.url)}`, { method: 'DELETE' }); setFiles((x) => x!.filter((y) => y.url !== f.url)); }
    catch (e) { toast('error', (e as Error).message); }
  };
  const copy = (f: MediaFile) => { navigator.clipboard?.writeText(f.url).then(() => toast('ok', 'Link copied.')); };

  return (
    <>
      <PageHeader title="Media Library" description="Images uploaded for the website: logos, banners and event photos. Photos (JPG, PNG, WebP, GIF) and videos (MP4, WebM, MOV, up to 300 MB). Large photos are resized automatically."
        actions={<button className="btn btn-gold" onClick={() => input.current?.click()} disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />} Upload photos & videos</button>} />
      <input ref={input} type="file" multiple accept={ACCEPT_MEDIA} hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
        className={`rounded-lg border-2 border-dashed p-6 mb-6 text-center text-sm transition-colors ${drag ? 'border-gold bg-gold/5 text-gold' : 'border-line text-gray-500'}`}>
        <UploadCloud className="w-6 h-6 mx-auto mb-2" /> {progress || 'Drag and drop photos or videos here'}
      </div>
      {!files ? <Loader2 className="w-6 h-6 text-gold animate-spin" /> : files.length === 0 ? <div className="card p-12 text-center text-gray-500">No images yet.</div> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {files.map((f) => (
            <div key={f.url} className="card overflow-hidden group">
              <div className="aspect-[4/3] bg-ink"><MediaThumb url={f.url} className="w-full h-full" /></div>
              <div className="flex items-center gap-1 px-3 py-2">
                <div className="flex-1 min-w-0"><div className="text-xs text-gray-300 truncate">{f.name}</div><div className="text-[10px] text-gray-600">{kb(f.size)}</div></div>
                <button className="icon-btn" onClick={() => copy(f)} aria-label="Copy path"><Copy className="w-3.5 h-3.5" /></button>
                <button className="icon-btn hover:!text-red-400" onClick={() => remove(f)} aria-label="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
