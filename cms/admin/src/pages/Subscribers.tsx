import { useEffect, useState } from 'react';
import { Download, Loader2, Search, Trash2 } from 'lucide-react';
import { api, fmtDate } from '../lib/api';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';

interface Sub { id: number; email: string; created_at: string }

export default function Subscribers() {
  const [subs, setSubs] = useState<Sub[] | null>(null);
  const [q, setQ] = useState('');
  const toast = useToast();
  useEffect(() => { api<{ subscribers: Sub[] }>('/admin/subscribers').then((r) => setSubs(r.subscribers)).catch((e) => toast('error', e.message)); }, [toast]);

  const exportCsv = async () => {
    try {
      const blob = await api<Blob>('/admin/subscribers.csv');
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'christ-temple-subscribers.csv'; a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) { toast('error', (e as Error).message); }
  };
  const remove = async (s: Sub) => {
    if (!confirm(`Remove ${s.email} from the newsletter list?`)) return;
    try { await api(`/admin/subscribers/${s.id}`, { method: 'DELETE' }); setSubs((x) => x!.filter((y) => y.id !== s.id)); }
    catch (e) { toast('error', (e as Error).message); }
  };

  if (!subs) return <Loader2 className="w-6 h-6 text-gold animate-spin" />;
  const shown = subs.filter((s) => s.email.includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Subscribers" description={`${subs.length} people have signed up for the newsletter from the website footer.`}
        actions={<button className="btn btn-gold" onClick={exportCsv} disabled={!subs.length}><Download className="w-4 h-4" /> Export CSV</button>} />
      {subs.length > 0 && (
        <div className="relative mb-4 max-w-sm">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input !pl-9" placeholder="Search emails" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}
      {shown.length === 0 ? <div className="card p-12 text-center text-gray-500">{subs.length ? 'No matches.' : 'No subscribers yet.'}</div> : (
        <div className="card divide-y divide-line">
          {shown.map((s) => (
            <div key={s.id} className="flex items-center gap-4 px-5 py-3">
              <span className="flex-1 truncate text-white">{s.email}</span>
              <span className="text-xs text-gray-500 hidden sm:block">{fmtDate(s.created_at)}</span>
              <button className="icon-btn hover:!text-red-400" onClick={() => remove(s)} aria-label="Remove"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
