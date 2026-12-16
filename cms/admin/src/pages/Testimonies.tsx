import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Copy, Download, Loader2, Search, Sparkles, Trash2, User } from 'lucide-react';
import { api, fmtDate } from '../lib/api';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';

interface T { id: number; testimony: string; name: string | null; contact: string | null; reviewed: boolean; created_at: string }

export default function Testimonies() {
  const [list, setList] = useState<T[] | null>(null);
  const [view, setView] = useState<'new' | 'reviewed' | 'all'>('new');
  const [q, setQ] = useState('');
  const toast = useToast();

  useEffect(() => { api<{ testimonies: T[] }>('/admin/testimonies').then((r) => setList(r.testimonies)).catch((e) => toast('error', e.message)); }, [toast]);

  const setReviewed = async (t: T, reviewed: boolean) => {
    setList((x) => x!.map((y) => (y.id === t.id ? { ...y, reviewed } : y)));
    try { await api(`/admin/testimonies/${t.id}`, { method: 'PATCH', json: { reviewed } }); } catch (e) { toast('error', (e as Error).message); }
  };
  const remove = async (t: T) => {
    if (!confirm('Delete this testimony? This can’t be undone.')) return;
    try { await api(`/admin/testimonies/${t.id}`, { method: 'DELETE' }); setList((x) => x!.filter((y) => y.id !== t.id)); } catch (e) { toast('error', (e as Error).message); }
  };
  const copy = (t: T) => navigator.clipboard?.writeText(`${t.testimony}\n\n— ${t.name || 'Anonymous'}`).then(() => toast('ok', 'Testimony copied.'));
  const exportCsv = async () => {
    try {
      const blob = await api<Blob>('/admin/testimonies.csv');
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'testimonies.csv'; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { toast('error', (e as Error).message); }
  };

  if (!list) return <Loader2 className="w-6 h-6 text-gold animate-spin" />;
  const fresh = list.filter((t) => !t.reviewed).length;
  const shown = list.filter((t) => (view === 'all' || (view === 'new' ? !t.reviewed : t.reviewed)) &&
    `${t.testimony} ${t.name ?? ''} ${t.contact ?? ''}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="Testimonies" description="Praise reports shared through the website. Read them, mark them as reviewed, and copy one to share in service or on social media."
        actions={<button className="btn btn-gold" onClick={exportCsv} disabled={!list.length}><Download className="w-4 h-4" /> Export CSV</button>} />
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex rounded-md border border-line overflow-hidden shrink-0">
          {([['new', `New (${fresh})`], ['reviewed', 'Reviewed'], ['all', `All (${list.length})`]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} className={`px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer ${view === k ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'}`}>{l}</button>
          ))}
        </div>
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input !pl-9" placeholder="Search testimonies" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {shown.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">
          <Sparkles className="w-8 h-8 mx-auto mb-3 text-gold/40" />
          {list.length === 0 ? 'No testimonies yet. They appear here when someone shares one on the website.' : view === 'new' ? 'All testimonies have been reviewed.' : 'No matches.'}
        </div>
      ) : (
        <div className="space-y-4">
          {shown.map((t) => (
            <article key={t.id} className={`card p-5 sm:p-6 ${t.reviewed ? 'opacity-75' : 'border-gold/30'}`}>
              <div className="flex items-start gap-4">
                <button onClick={() => setReviewed(t, !t.reviewed)} title={t.reviewed ? 'Mark as new' : 'Mark as reviewed'} className="shrink-0 mt-0.5 cursor-pointer">
                  {t.reviewed ? <CheckCircle2 className="w-6 h-6 text-emerald-light" /> : <Circle className="w-6 h-6 text-gray-600 hover:text-gold" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-gray-100 leading-relaxed whitespace-pre-wrap">{t.testimony}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-4 pt-4 border-t border-line text-sm">
                    <span className="flex items-center gap-1.5 text-white font-semibold"><User className="w-3.5 h-3.5 text-gold" />{t.name || <em className="text-gray-500 font-normal">Anonymous</em>}</span>
                    {t.contact && (t.contact.includes('@')
                      ? <a href={`mailto:${t.contact}`} className="text-gray-400 hover:text-gold">{t.contact}</a>
                      : <a href={`tel:${t.contact.replace(/\s/g, '')}`} className="text-gray-400 hover:text-gold">{t.contact}</a>)}
                    <span className="text-xs text-gray-600">{fmtDate(t.created_at)}</span>
                    <span className="flex-1" />
                    <button className="icon-btn" onClick={() => copy(t)} title="Copy" aria-label="Copy"><Copy className="w-4 h-4" /></button>
                    <button className="icon-btn hover:!text-red-400" onClick={() => remove(t)} title="Delete" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
