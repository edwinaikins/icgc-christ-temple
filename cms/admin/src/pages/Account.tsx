import { useState, type FormEvent } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';
import type { User } from '../App';

export default function Account({ user }: { user: User }) {
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.newPassword !== f.confirm) return toast('error', 'The new passwords don’t match.');
    setBusy(true);
    try {
      await api('/auth/change-password', { method: 'POST', json: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      toast('ok', 'Password changed.'); setF({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) { toast('error', (err as Error).message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="My Account" description={`${user.name} · ${user.email} · ${user.role === 'admin' ? 'Administrator' : 'Editor'}`} />
      <form onSubmit={submit} className="card p-6 max-w-md space-y-4">
        <h2 className="font-display font-black uppercase text-white flex items-center gap-2"><KeyRound className="w-4 h-4 text-gold" /> Change password</h2>
        <div><label className="label">Current password</label><input className="input" type="password" autoComplete="current-password" required value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></div>
        <div><label className="label">New password</label><input className="input" type="password" autoComplete="new-password" minLength={10} required value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></div>
        <div><label className="label">Confirm new password</label><input className="input" type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></div>
        <button className="btn btn-gold" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} Update password</button>
      </form>
    </>
  );
}
