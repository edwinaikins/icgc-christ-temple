import { useState, type FormEvent } from 'react';
import { Loader2, LogIn } from 'lucide-react';
import { api } from '../lib/api';
import type { User } from '../App';

export default function Login({ onLogin }: { onLogin: (token: string, user: User) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const r = await api<{ token: string; user: User }>('/auth/login', { method: 'POST', json: { email, password } });
      onLogin(r.token, r.user);
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-5 relative overflow-hidden">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-emerald/25 blur-[130px] pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#10241A_1px,transparent_1px),linear-gradient(to_bottom,#10241A_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_60%,transparent_100%)] opacity-40" />
      <form onSubmit={submit} className="relative card w-full max-w-sm p-8 border-gold/30 shadow-[0_10px_60px_rgba(0,0,0,0.8)]">
        <img src="/logo.png" alt="ICGC" className="w-20 h-20 object-contain mx-auto mb-4 drop-shadow-[0_0_20px_rgba(212,175,55,0.3)]" />
        <h1 className="font-display text-xl font-black uppercase text-center text-white tracking-wider">Christ Temple</h1>
        <p className="text-center text-[10px] font-black uppercase tracking-[0.25em] text-gold mb-8">Content Manager</p>
        <div className="space-y-4">
          <div><label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><label className="label" htmlFor="pw">Password</label>
            <input id="pw" type="password" autoComplete="current-password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button className="btn btn-gold w-full !py-3" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />} Sign in</button>
        </div>
      </form>
    </div>
  );
}
