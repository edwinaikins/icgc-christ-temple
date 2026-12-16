import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Download, Heart, Loader2, Lock, Mail, Phone, PhoneCall, Search, Trash2, Users } from 'lucide-react';
import { api, fmtDate } from '../lib/api';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';

interface P {
  id: number; first_name: string; last_name: string; phone: string | null; email: string; request: string;
  for_loved_one: boolean; loved_one_name: string | null; wants_contact: boolean; prayed: boolean; notes: string | null; created_at: string;
}

export default function Prayer() {
  const [list, setList] = useState<P[] | null>(null);
  const [view, setView] = useState<'pending' | 'contact' | 'prayed' | 'all'>('pending');
  const [q, setQ] = useState('');
  const toast = useToast();

  useEffect(() => { api<{ requests: P[] }>('/admin/prayer').then((r) => setList(r.requests)).catch((e) => toast('error', e.message)); }, [toast]);

  const patch = async (p: P, body: Partial<{ prayed: boolean; notes: string }>, msg?: string) => {
    setList((x) => x!.map((y) => (y.id === p.id ? { ...y, ...(body.prayed !== undefined && { prayed: body.prayed }), ...(body.notes !== undefined && { notes: body.notes }) } : y)));
    try { await api(`/admin/prayer/${p.id}`, { method: 'PATCH', json: body }); if (msg) toast('ok', msg); } catch (e) { toast('error', (e as Error).message); }
  };
  const remove = async (p: P) => {
    if (!confirm('Delete this prayer request? This can’t be undone.')) return;
    try { await api(`/admin/prayer/${p.id}`, { method: 'DELETE' }); setList((x) => x!.filter((y) => y.id !== p.id)); } catch (e) { toast('error', (e as Error).message); }
  };
  const exportCsv = async () => {
    try {
      const blob = await api<Blob>('/admin/prayer.csv');
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'prayer-requests.csv'; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { toast('error', (e as Error).message); }
  };

  if (!list) return <Loader2 className="w-6 h-6 text-gold animate-spin" />;
  const pending = list.filter((p) => !p.prayed).length;
  const contact = list.filter((p) => p.wants_contact && !p.prayed).length;
  const shown = list.filter((p) =>
    (view === 'all' || (view === 'pending' && !p.prayed) || (view === 'prayed' && p.prayed) || (view === 'contact' && p.wants_contact && !p.prayed)) &&
    `${p.first_name} ${p.last_name} ${p.request} ${p.loved_one_name ?? ''}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="Prayer Requests"
        description={<><span className="flex items-center gap-1.5 text-gold/80 text-xs mb-1"><Lock className="w-3.5 h-3.5" /> Confidential: only for the prayer team.</span>Requests from the website. Pray, mark them as prayed for, and reach out to those who asked to be contacted.</>}
        actions={<button className="btn btn-gold" onClick={exportCsv} disabled={!list.length}><Download className="w-4 h-4" /> Export CSV</button>} />
      <div className="flex flex-col lg:flex-row gap-3 mb-5">
        <div className="flex flex-wrap rounded-md border border-line overflow-hidden shrink-0">
          {([['pending', `To pray (${pending})`], ['contact', `Want contact (${contact})`], ['prayed', 'Prayed for'], ['all', `All (${list.length})`]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} className={`px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer ${view === k ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'}`}>{l}</button>
          ))}
        </div>
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input !pl-9" placeholder="Search names or requests" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {shown.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">
          <Heart className="w-8 h-8 mx-auto mb-3 text-gold/40" />
          {list.length === 0 ? 'No prayer requests yet. They appear here when someone submits one on the website.' : view === 'pending' ? 'Every request has been prayed for. 🙏' : 'No matches.'}
        </div>
      ) : (
        <div className="space-y-4">
          {shown.map((p) => (
            <article key={p.id} className={`card p-5 sm:p-6 ${p.prayed ? 'opacity-75' : p.wants_contact ? 'border-gold/40' : ''}`}>
              <div className="flex items-start gap-4">
                <button onClick={() => patch(p, { prayed: !p.prayed }, p.prayed ? undefined : 'Marked as prayed for. 🙏')} title={p.prayed ? 'Mark as not yet prayed for' : 'Mark as prayed for'} className="shrink-0 mt-0.5 cursor-pointer">
                  {p.prayed ? <CheckCircle2 className="w-6 h-6 text-emerald-light" /> : <Circle className="w-6 h-6 text-gray-600 hover:text-gold" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="text-white font-semibold">{p.first_name} {p.last_name}</span>
                    {p.for_loved_one && <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-light/20 text-emerald-light border border-emerald-light/40 flex items-center gap-1"><Users className="w-3 h-3" />For {p.loved_one_name || 'a loved one'}</span>}
                    {p.wants_contact && <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-gold text-black flex items-center gap-1"><PhoneCall className="w-3 h-3" />Please contact</span>}
                    <span className="text-xs text-gray-600">{fmtDate(p.created_at)}</span>
                  </div>
                  <p className="text-gray-100 leading-relaxed whitespace-pre-wrap">{p.request}</p>
                  <div className="grid md:grid-cols-[1fr_auto] gap-4 mt-4 pt-4 border-t border-line items-start">
                    <textarea className="input min-h-[60px] text-xs" defaultValue={p.notes ?? ''} placeholder="Prayer team notes (only visible here)"
                      onBlur={(e) => { if (e.target.value !== (p.notes ?? '')) patch(p, { notes: e.target.value }, 'Notes saved.'); }} />
                    <div className="flex flex-wrap gap-1.5 md:justify-end">
                      {p.phone && <a href={`tel:${p.phone.replace(/\s/g, '')}`} className={`btn !px-3 !py-2 ${p.wants_contact ? 'btn-gold' : 'btn-ghost'}`}><Phone className="w-3.5 h-3.5" /> Call</a>}
                      <a href={`mailto:${p.email}?subject=${encodeURIComponent('Your prayer request — ICGC Solic Temple')}`} className={`btn !px-3 !py-2 ${p.wants_contact && !p.phone ? 'btn-gold' : 'btn-ghost'}`}><Mail className="w-3.5 h-3.5" /> Email</a>
                      <button className="icon-btn hover:!text-red-400" onClick={() => remove(p)} title="Delete" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
                    </div>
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
