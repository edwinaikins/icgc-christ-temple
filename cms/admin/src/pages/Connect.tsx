import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Download, Loader2, Mail, MapPin, MessageCircle, MessageSquare, Phone, Search, Trash2, UserPlus } from 'lucide-react';
import { api, fmtDate } from '../lib/api';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';
import { INTENTIONS, waNumber } from '../../../../shared/connect';

interface Card {
  id: number; name: string; phone: string | null; residence: string | null; email: string | null;
  gender: string; age_group: string; heard_via: string; intention: string; contact_pref: string;
  followed_up: boolean; notes: string | null; created_at: string;
}

const SHORT: Record<string, string> = {
  'I am only visiting': 'Visiting', 'I would like to join the Church': 'Wants to join',
  'I would like to know more about the Church': 'Wants to know more', 'I am undecided': 'Undecided',
};
const TONE: Record<string, string> = {
  'I would like to join the Church': 'bg-gold text-black', 'I would like to know more about the Church': 'bg-emerald-light/20 text-emerald-light border border-emerald-light/40',
  'I am only visiting': 'bg-ink text-gray-300 border border-line', 'I am undecided': 'bg-ink text-gray-400 border border-line',
};

export default function Connect() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [status, setStatus] = useState<'pending' | 'done' | 'all'>('pending');
  const [intent, setIntent] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const toast = useToast();

  useEffect(() => { api<{ cards: Card[] }>('/admin/connect').then((r) => setCards(r.cards)).catch((e) => toast('error', e.message)); }, [toast]);

  const patch = async (c: Card, body: Partial<{ followedUp: boolean; notes: string }>, msg?: string) => {
    setCards((x) => x!.map((y) => (y.id === c.id ? { ...y, ...(body.followedUp !== undefined && { followed_up: body.followedUp }), ...(body.notes !== undefined && { notes: body.notes }) } : y)));
    try { await api(`/admin/connect/${c.id}`, { method: 'PATCH', json: body }); if (msg) toast('ok', msg); } catch (e) { toast('error', (e as Error).message); }
  };
  const remove = async (c: Card) => {
    if (!confirm(`Delete ${c.name}'s connect card? This can't be undone.`)) return;
    try { await api(`/admin/connect/${c.id}`, { method: 'DELETE' }); setCards((x) => x!.filter((y) => y.id !== c.id)); } catch (e) { toast('error', (e as Error).message); }
  };
  const exportCsv = async () => {
    try {
      const blob = await api<Blob>('/admin/connect.csv');
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lets-connect-cards.csv'; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { toast('error', (e as Error).message); }
  };

  const shown = useMemo(() => (cards ?? []).filter((c) =>
    (status === 'all' || (status === 'pending' ? !c.followed_up : c.followed_up)) &&
    (!intent || c.intention === intent) &&
    `${c.name} ${c.phone ?? ''} ${c.email ?? ''} ${c.residence ?? ''}`.toLowerCase().includes(q.toLowerCase())), [cards, status, intent, q]);

  if (!cards) return <Loader2 className="w-6 h-6 text-gold animate-spin" />;
  const pending = cards.filter((c) => !c.followed_up).length;
  const joiners = cards.filter((c) => c.intention === 'I would like to join the Church').length;

  return (
    <>
      <PageHeader title="Let's Connect" description="New people who filled in the “Let’s Connect” card on the website. Reach them the way they asked, then mark them as followed up."
        actions={<button className="btn btn-gold" onClick={exportCsv} disabled={!cards.length}><Download className="w-4 h-4" /> Export CSV</button>} />

      <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6 max-w-2xl">
        {[['Total cards', cards.length, 'text-white'], ['To follow up', pending, 'text-gold'], ['Want to join', joiners, 'text-emerald-light']].map(([l, n, c]) => (
          <div key={l as string} className="card p-4"><div className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">{l}</div><div className={`font-display text-3xl font-black ${c}`}>{n}</div></div>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-3 mb-5">
        <div className="flex rounded-md border border-line overflow-hidden shrink-0">
          {([['pending', `To follow up (${pending})`], ['done', 'Followed up'], ['all', 'All']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setStatus(k)} className={`px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer ${status === k ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'}`}>{l}</button>
          ))}
        </div>
        <select className="input lg:max-w-xs" value={intent} onChange={(e) => setIntent(e.target.value)}>
          <option value="">Everyone</option>
          {INTENTIONS.map((i) => <option key={i} value={i}>{SHORT[i]}</option>)}
        </select>
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input !pl-9" placeholder="Search name, phone, area" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">
          <UserPlus className="w-8 h-8 mx-auto mb-3 text-gold/40" />
          {cards.length === 0 ? 'No connect cards yet. They appear here when someone fills in “Let’s Connect” on the website.' : status === 'pending' ? 'Everyone has been followed up. 🙌' : 'No matches.'}
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((c) => {
            const isOpen = open === c.id;
            const actions = [
              c.phone && { pref: 'Phone Call', href: `tel:${c.phone.replace(/\s/g, '')}`, icon: Phone, label: 'Call' },
              c.phone && { pref: 'WhatsApp', href: `https://wa.me/${waNumber(c.phone)}?text=${encodeURIComponent(`Hello ${c.name.split(' ')[0]}, thank you for connecting with ICGC Solic Temple!`)}`, icon: MessageCircle, label: 'WhatsApp' },
              c.phone && { pref: 'SMS', href: `sms:${c.phone.replace(/\s/g, '')}`, icon: MessageSquare, label: 'SMS' },
              c.email && { pref: 'Email', href: `mailto:${c.email}?subject=${encodeURIComponent('Welcome to ICGC Solic Temple')}`, icon: Mail, label: 'Email' },
            ].filter(Boolean) as { pref: string; href: string; icon: typeof Phone; label: string }[];
            return (
              <div key={c.id} className={`card overflow-hidden ${c.followed_up ? 'opacity-70' : ''}`}>
                <div className="flex flex-col md:flex-row md:items-center gap-3 px-5 py-4">
                  <button onClick={() => patch(c, { followedUp: !c.followed_up }, c.followed_up ? undefined : `${c.name} marked as followed up.`)}
                    title={c.followed_up ? 'Mark as not followed up' : 'Mark as followed up'} className="shrink-0 cursor-pointer self-start md:self-center">
                    {c.followed_up ? <CheckCircle2 className="w-6 h-6 text-emerald-light" /> : <Circle className="w-6 h-6 text-gray-600 hover:text-gold" />}
                  </button>
                  <button onClick={() => setOpen(isOpen ? null : c.id)} className="flex-1 min-w-0 text-left cursor-pointer">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-white font-semibold">{c.name}</span>
                      <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${TONE[c.intention]}`}>{SHORT[c.intention] ?? c.intention}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-3">
                      <span>Prefers <b className="text-gray-300">{c.contact_pref}</b></span>
                      {c.residence && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{c.residence}</span>}
                      <span>{fmtDate(c.created_at)}</span>
                    </div>
                  </button>
                  <div className="flex flex-wrap gap-1.5">
                    {actions.map((a) => (
                      <a key={a.pref} href={a.href} target={a.pref === 'WhatsApp' ? '_blank' : undefined} rel="noopener noreferrer"
                        className={`btn !px-3 !py-2 ${a.pref === c.contact_pref ? 'btn-gold' : 'btn-ghost'}`}><a.icon className="w-3.5 h-3.5" /> {a.label}</a>
                    ))}
                  </div>
                </div>
                {isOpen && (
                  <div className="px-5 pb-5 pt-4 border-t border-line grid md:grid-cols-2 gap-5">
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                      {[['Phone', c.phone], ['Email', c.email], ['Lives in', c.residence], ['Gender', c.gender], ['Age group', c.age_group],
                        ['Heard via', c.heard_via], ['Wants', c.intention], ['Contact by', c.contact_pref]].map(([k, v]) => (
                        <div key={k} className="contents"><dt className="text-gray-500">{k}</dt><dd className="text-gray-200">{v || '—'}</dd></div>
                      ))}
                    </dl>
                    <div>
                      <label className="label">Follow-up notes</label>
                      <textarea className="input min-h-[110px]" defaultValue={c.notes ?? ''} placeholder="e.g. Called on Monday — coming on Sunday with family."
                        onBlur={(e) => { if (e.target.value !== (c.notes ?? '')) patch(c, { notes: e.target.value }, 'Notes saved.'); }} />
                      <div className="flex justify-end mt-3">
                        <button className="btn btn-danger" onClick={() => remove(c)}><Trash2 className="w-4 h-4" /> Delete</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
