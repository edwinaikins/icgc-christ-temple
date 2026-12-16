import { useEffect, useState, type ReactNode } from 'react';
import { CalendarCheck, HandHeart, HeartHandshake, Sparkles, ExternalLink, Image, Inbox, LayoutDashboard, LogOut, Mail, Menu, UserCog, Users, X } from 'lucide-react';
import { SECTIONS } from '../lib/schema';
import { SITE_URL, api } from '../lib/api';
import { navigate, useRoute, useStore } from '../lib/store';
import type { User } from '../App';

export default function Layout({ user, onLogout, children }: { user: User; onLogout: () => void; children: ReactNode }) {
  const route = useRoute();
  const current = route.join('/') || 'dashboard';
  const { dirty } = useStore();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [newPeople, setNewPeople] = useState(0);
  const [newTestimonies, setNewTestimonies] = useState(0);
  const [prayerPending, setPrayerPending] = useState(0);

  useEffect(() => {
    const load = () => api<{ unread: number; connectPending: number; testimoniesNew: number; prayerPending: number }>('/admin/stats').then((s) => { setUnread(s.unread); setNewPeople(s.connectPending); setNewTestimonies(s.testimoniesNew); setPrayerPending(s.prayerPending); }).catch(() => {});
    load(); const t = setInterval(load, 60_000); return () => clearInterval(t);
  }, [current]);
  useEffect(() => setOpen(false), [current]);

  const go = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (dirty.size && !confirm('You have unsaved changes. Leave this page and lose them?')) return;
    navigate(path);
  };

  const item = (path: string, label: string, icon: ReactNode, badge?: number, isDirty?: boolean) => {
    const active = current === path || (path === 'dashboard' && current === '');
    return (
      <a key={path} href={`#/${path}`} onClick={go(path)}
        className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${active ? 'bg-gold/10 text-gold font-semibold' : 'text-gray-400 hover:text-white hover:bg-card'}`}>
        <span className="w-4 h-4 flex items-center justify-center shrink-0">{icon}</span>
        <span className="flex-1 truncate">{label}</span>
        {isDirty && <span className="w-1.5 h-1.5 rounded-full bg-gold" title="Unsaved changes" />}
        {!!badge && <span className="text-[10px] font-black bg-gold text-black rounded-full px-1.5 min-w-[18px] text-center">{badge}</span>}
      </a>
    );
  };
  const groupTitle = (t: string) => <div className="px-3 pt-5 pb-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-gray-600">{t}</div>;

  const nav = (
    <nav className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-5 border-b border-line">
        <img src="/logo.png" alt="" className="w-10 h-10 object-contain" />
        <div><div className="font-display font-black text-sm uppercase tracking-widest text-white">Solic Temple</div>
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Content Manager</div></div>
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {item('dashboard', 'Dashboard', <LayoutDashboard className="w-4 h-4" />)}
        {item('inbox', 'Messages', <Inbox className="w-4 h-4" />, unread)}
        {item('connect', "Let's Connect", <HeartHandshake className="w-4 h-4" />, newPeople)}
        {item('prayer', 'Prayer Requests', <HandHeart className="w-4 h-4" />, prayerPending)}
        {item('testimonies', 'Testimonies', <Sparkles className="w-4 h-4" />, newTestimonies)}
        {item('rsvps', 'Event RSVPs', <CalendarCheck className="w-4 h-4" />)}
        {item('subscribers', 'Subscribers', <Mail className="w-4 h-4" />)}
        {item('media', 'Media Library', <Image className="w-4 h-4" />)}
        {(['Site', 'Homepage', 'Footer'] as const).map((g) => (
          <div key={g}>{groupTitle(g)}
            {SECTIONS.filter((s) => s.group === g).map((s) => item(`content/${s.key}`, s.title, <span className="w-1.5 h-1.5 rounded-full bg-emerald-light" />, undefined, dirty.has(s.key)))}
          </div>
        ))}
        {groupTitle('Account')}
        {user.role === 'admin' && item('users', 'Users', <Users className="w-4 h-4" />)}
        {item('account', 'My Account', <UserCog className="w-4 h-4" />)}
      </div>
      <div className="p-3 border-t border-line space-y-1">
        <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-gray-400 hover:text-gold"><ExternalLink className="w-4 h-4" /> View website</a>
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-gray-400 hover:text-red-400 cursor-pointer"><LogOut className="w-4 h-4" /> Sign out</button>
        <div className="px-3 pt-2 text-xs text-gray-600 truncate">{user.name} · {user.role}</div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-panel border-r border-line fixed inset-y-0">{nav}</aside>
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setOpen(false)} />}
      <aside className={`lg:hidden fixed inset-y-0 left-0 z-50 w-72 bg-panel border-r border-line transition-transform ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <button className="absolute top-5 right-3 icon-btn" onClick={() => setOpen(false)} aria-label="Close menu"><X className="w-5 h-5" /></button>{nav}
      </aside>
      <div className="flex-1 lg:ml-64 min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center gap-3 px-4 py-3 bg-ink/95 backdrop-blur border-b border-line">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Menu"><Menu className="w-5 h-5" /></button>
          <img src="/logo.png" alt="" className="w-7 h-7 object-contain" />
          <span className="font-display font-black text-sm uppercase tracking-widest">Solic Temple CMS</span>
        </header>
        <main className="p-5 sm:p-8 max-w-5xl">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-black uppercase text-white tracking-tight">{title}</h1>
        <div className="h-[2px] w-14 bg-gradient-to-r from-gold to-emerald-light my-3" />
        {description && <p className="text-sm text-gray-400 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}
