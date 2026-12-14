import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Download, Loader2, Phone, Search, Trash2, Users } from 'lucide-react';
import { api, fmtDate } from '../lib/api';
import { navigate, useStore } from '../lib/store';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';

interface Rsvp { id: number; event_id: string; name: string; phone: string; email: string | null; attendees: number; created_at: string }
interface Ev { id: string; title: string; date: string; endDate?: string; rsvpEnabled?: boolean }

export default function Rsvps() {
  const { content } = useStore();
  const events = (content?.events ?? []) as Ev[];
  const [rows, setRows] = useState<Rsvp[] | null>(null);
  const [eventId, setEventId] = useState('');
  const [q, setQ] = useState('');
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => { api<{ rsvps: Rsvp[] }>('/admin/rsvps').then((r) => setRows(r.rsvps)).catch((e) => toast('error', e.message)); }, [toast]);

  // Events that have RSVPs or registration turned on, upcoming first.
  const options = useMemo(() => {
    const withRsvps = new Set((rows ?? []).map((r) => r.event_id));
    return events.filter((e) => e.rsvpEnabled || withRsvps.has(e.id))
      .sort((a, b) => Number((b.endDate || b.date) >= today) - Number((a.endDate || a.date) >= today) || a.date.localeCompare(b.date));
  }, [events, rows, today]);
  useEffect(() => { if (!eventId && options[0]) setEventId(options[0].id); }, [options, eventId]);

  const remove = async (r: Rsvp) => {
    if (!confirm(`Remove ${r.name}'s registration?`)) return;
    try { await api(`/admin/rsvps/${r.id}`, { method: 'DELETE' }); setRows((x) => x!.filter((y) => y.id !== r.id)); }
    catch (e) { toast('error', (e as Error).message); }
  };
  const exportCsv = async () => {
    try {
      const blob = await api<Blob>(`/admin/rsvps.csv?eventId=${encodeURIComponent(eventId)}`);
      const ev = events.find((e) => e.id === eventId);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `rsvps-${(ev?.title ?? 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { toast('error', (e as Error).message); }
  };

  if (!rows) return <Loader2 className="w-6 h-6 text-gold animate-spin" />;
  const ev = events.find((e) => e.id === eventId);
  const list = rows.filter((r) => r.event_id === eventId && `${r.name} ${r.phone} ${r.email ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const people = rows.filter((r) => r.event_id === eventId).reduce((a, r) => a + r.attendees, 0);

  return (
    <>
      <PageHeader title="Event RSVPs" description="People who registered to attend through the website. Turn registration on for an event under Events → “Let people register on the website”."
        actions={<button className="btn btn-gold" onClick={exportCsv} disabled={!list.length}><Download className="w-4 h-4" /> Export CSV</button>} />
      {options.length === 0 ? (
        <div className="card p-10 text-center text-gray-500">
          <CalendarDays className="w-8 h-8 mx-auto mb-3 text-gold/40" />
          No events have registration turned on yet.
          <div><button className="btn btn-ghost mt-4" onClick={() => navigate('content/events')}>Go to Events</button></div>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <select className="input sm:max-w-md" value={eventId} onChange={(e) => setEventId(e.target.value)}>
              {options.map((e) => <option key={e.id} value={e.id}>{e.title} — {new Date(e.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}{(e.endDate || e.date) < today ? ' (past)' : ''}</option>)}
            </select>
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input className="input !pl-9" placeholder="Search name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-5 max-w-md">
            <div className="card p-4"><div className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Registrations</div><div className="font-display text-3xl font-black text-white">{rows.filter((r) => r.event_id === eventId).length}</div></div>
            <div className="card p-4"><div className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 flex items-center gap-1"><Users className="w-3 h-3" /> People expected</div><div className="font-display text-3xl font-black text-gold">{people}</div></div>
          </div>
          {ev && !ev.rsvpEnabled && <p className="text-xs text-gray-500 mb-3">Registration is currently turned off for this event.</p>}
          {list.length === 0 ? <div className="card p-10 text-center text-gray-500">{q ? 'No matches.' : 'No registrations yet.'}</div> : (
            <div className="card divide-y divide-line">
              {list.map((r) => (
                <div key={r.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-semibold truncate">{r.name} {r.attendees > 1 && <span className="text-gold text-xs font-bold">+{r.attendees - 1}</span>}</div>
                    <div className="text-xs text-gray-400 flex flex-wrap gap-x-3"><a href={`tel:${r.phone}`} className="hover:text-gold flex items-center gap-1"><Phone className="w-3 h-3" />{r.phone}</a>{r.email && <a href={`mailto:${r.email}`} className="hover:text-gold">{r.email}</a>}</div>
                  </div>
                  <span className="text-xs text-gray-600 hidden sm:block">{fmtDate(r.created_at)}</span>
                  <button className="icon-btn hover:!text-red-400" onClick={() => remove(r)} aria-label="Remove"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
