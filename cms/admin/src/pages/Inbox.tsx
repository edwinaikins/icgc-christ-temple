import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Mail, MailOpen, Phone, Reply, Trash2 } from 'lucide-react';
import { api, fmtDate } from '../lib/api';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';

interface Msg { id: number; name: string; email: string; phone: string | null; subject: string; message: string; is_read: boolean; created_at: string }

export default function Inbox() {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const toast = useToast();

  useEffect(() => { api<{ messages: Msg[] }>('/admin/messages').then((r) => setMsgs(r.messages)).catch((e) => toast('error', e.message)); }, [toast]);

  const setRead = async (m: Msg, isRead: boolean) => {
    setMsgs((x) => x!.map((y) => (y.id === m.id ? { ...y, is_read: isRead } : y)));
    try { await api(`/admin/messages/${m.id}`, { method: 'PATCH', json: { isRead } }); } catch (e) { toast('error', (e as Error).message); }
  };
  const open = (m: Msg) => { setOpenId(m.id); if (!m.is_read) setRead(m, true); };
  const remove = async (m: Msg) => {
    if (!confirm(`Delete the message from ${m.name}? This can’t be undone.`)) return;
    try { await api(`/admin/messages/${m.id}`, { method: 'DELETE' }); setMsgs((x) => x!.filter((y) => y.id !== m.id)); setOpenId(null); toast('ok', 'Message deleted.'); }
    catch (e) { toast('error', (e as Error).message); }
  };

  if (!msgs) return <Loader2 className="w-6 h-6 text-gold animate-spin" />;
  const current = msgs.find((m) => m.id === openId);
  const shown = msgs.filter((m) => filter === 'all' || !m.is_read);
  const unread = msgs.filter((m) => !m.is_read).length;

  if (current) {
    return (
      <>
        <button className="btn btn-ghost mb-5" onClick={() => setOpenId(null)}><ArrowLeft className="w-4 h-4" /> Back to messages</button>
        <div className="card p-6 sm:p-8">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gold">{current.subject}</span>
          <h2 className="font-display text-2xl font-black text-white mt-1">{current.name}</h2>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-400 mt-2 mb-6">
            <a href={`mailto:${current.email}`} className="hover:text-gold flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{current.email}</a>
            {current.phone && <a href={`tel:${current.phone}`} className="hover:text-gold flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{current.phone}</a>}
            <span>{fmtDate(current.created_at)}</span>
          </div>
          <p className="whitespace-pre-wrap text-gray-200 leading-relaxed border-t border-line pt-6">{current.message}</p>
          <div className="flex flex-wrap gap-2 mt-8">
            <a className="btn btn-gold" href={`mailto:${current.email}?subject=${encodeURIComponent('Re: ' + current.subject)}`}><Reply className="w-4 h-4" /> Reply by email</a>
            <button className="btn btn-ghost" onClick={() => { setRead(current, false); setOpenId(null); }}><Mail className="w-4 h-4" /> Mark unread</button>
            <button className="btn btn-danger" onClick={() => remove(current)}><Trash2 className="w-4 h-4" /> Delete</button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Messages" description="Sent from the “Write To Us” form on the website."
        actions={<div className="flex rounded-md border border-line overflow-hidden">
          {(['all', 'unread'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer ${filter === f ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'}`}>
              {f === 'all' ? `All (${msgs.length})` : `Unread (${unread})`}
            </button>))}
        </div>} />
      {shown.length === 0 ? <div className="card p-12 text-center text-gray-500">{filter === 'unread' ? 'All caught up — no unread messages.' : 'No messages yet.'}</div> : (
        <div className="card divide-y divide-line overflow-hidden">
          {shown.map((m) => (
            <button key={m.id} onClick={() => open(m)} className="w-full text-left flex gap-4 px-5 py-4 hover:bg-ink transition-colors cursor-pointer">
              <span className="pt-0.5">{m.is_read ? <MailOpen className="w-4 h-4 text-gray-600" /> : <Mail className="w-4 h-4 text-gold" />}</span>
              <span className="flex-1 min-w-0">
                <span className="flex justify-between gap-3">
                  <span className={`truncate ${m.is_read ? 'text-gray-300' : 'text-white font-bold'}`}>{m.name}</span>
                  <span className="text-xs text-gray-500 shrink-0">{fmtDate(m.created_at)}</span>
                </span>
                <span className="block text-xs text-gold/80 font-semibold">{m.subject}</span>
                <span className="block text-sm text-gray-500 truncate">{m.message}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
