import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Loader2, Shield, Trash2, UserPlus } from 'lucide-react';
import { api, fmtDate } from '../lib/api';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';
import type { User } from '../App';

interface Row extends User { created_at: string; last_login_at: string | null }

export default function Users({ me }: { me: User }) {
  const [users, setUsers] = useState<Row[] | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'editor' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const load = () => api<{ users: Row[] }>('/admin/users').then((r) => setUsers(r.users)).catch((e) => toast('error', e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const add = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await api('/admin/users', { method: 'POST', json: form }); toast('ok', `${form.name} can now sign in.`); setForm({ name: '', email: '', password: '', role: 'editor' }); load(); }
    catch (err) { toast('error', (err as Error).message); } finally { setBusy(false); }
  };
  const patch = async (u: Row, body: object, msg: string) => {
    try { await api(`/admin/users/${u.id}`, { method: 'PATCH', json: body }); toast('ok', msg); load(); } catch (e) { toast('error', (e as Error).message); }
  };
  const resetPw = (u: Row) => {
    const pw = prompt(`New password for ${u.name} (at least 10 characters):`);
    if (pw) patch(u, { password: pw }, `Password changed for ${u.name}. Share it with them securely.`);
  };
  const remove = async (u: Row) => {
    if (!confirm(`Remove ${u.name}’s access to the CMS?`)) return;
    try { await api(`/admin/users/${u.id}`, { method: 'DELETE' }); load(); } catch (e) { toast('error', (e as Error).message); }
  };

  return (
    <>
      <PageHeader title="Users" description="People who can sign in. Editors can change content and read messages; administrators can also manage users." />
      {!users ? <Loader2 className="w-6 h-6 text-gold animate-spin" /> : (
        <div className="card divide-y divide-line mb-8">
          {users.map((u) => (
            <div key={u.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4">
              <div className="flex-1 min-w-0">
                <div className="text-white font-semibold flex items-center gap-2">{u.name}{u.id === me.id && <span className="text-[10px] text-gray-500 font-normal">(you)</span>}</div>
                <div className="text-sm text-gray-400 truncate">{u.email}</div>
                <div className="text-xs text-gray-600">Last sign-in: {fmtDate(u.last_login_at)}</div>
              </div>
              <div className="flex items-center gap-2">
                <select className="input !w-auto !py-1.5 text-xs" value={u.role} disabled={u.id === me.id}
                  onChange={(e) => patch(u, { role: e.target.value }, `${u.name} is now ${e.target.value === 'admin' ? 'an administrator' : 'an editor'}.`)}>
                  <option value="editor">Editor</option><option value="admin">Administrator</option>
                </select>
                <button className="icon-btn" onClick={() => resetPw(u)} title="Set password" aria-label="Set password"><KeyRound className="w-4 h-4" /></button>
                <button className="icon-btn hover:!text-red-400" onClick={() => remove(u)} disabled={u.id === me.id} aria-label="Remove"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <form onSubmit={add} className="card p-6">
        <h2 className="font-display font-black uppercase text-white mb-5 flex items-center gap-2"><UserPlus className="w-4 h-4 text-gold" /> Add a user</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="label">Name</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Temporary password</label><input className="input" type="text" minLength={10} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <p className="text-xs text-gray-500 mt-1.5">At least 10 characters. They can change it under My Account.</p></div>
          <div><label className="label">Role</label><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="editor">Editor</option><option value="admin">Administrator</option></select></div>
        </div>
        <button className="btn btn-gold mt-5" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />} Create user</button>
      </form>
    </>
  );
}
