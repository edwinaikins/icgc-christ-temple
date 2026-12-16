import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api, getToken, setToken, setUnauthorizedHandler } from './lib/api';
import { ContentStore, useRoute } from './lib/store';
import { ToastProvider } from './components/Toast';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SectionEditor from './pages/SectionEditor';
import Inbox from './pages/Inbox';
import Subscribers from './pages/Subscribers';
import Media from './pages/Media';
import Users from './pages/Users';
import Account from './pages/Account';
import Rsvps from './pages/Rsvps';
import Connect from './pages/Connect';
import Testimonies from './pages/Testimonies';
import Prayer from './pages/Prayer';

export interface User { id: number; email: string; name: string; role: 'admin' | 'editor' }

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(getToken() ? undefined : null);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    if (getToken()) api<{ user: User }>('/auth/me').then((r) => setUser(r.user)).catch(() => setUser(null));
  }, []);

  const logout = () => { setToken(null); setUser(null); };

  return (
    <ToastProvider>
      {user === undefined ? (
        <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 text-gold animate-spin" /></div>
      ) : user === null ? (
        <Login onLogin={(token, u) => { setToken(token); setUser(u); }} />
      ) : (
        <ContentStore>
          <Layout user={user} onLogout={logout}><Page user={user} /></Layout>
        </ContentStore>
      )}
    </ToastProvider>
  );
}

function Page({ user }: { user: User }) {
  const [page, arg] = useRoute();
  switch (page) {
    case 'content': return <SectionEditor key={arg} sectionKey={arg} />;
    case 'inbox': return <Inbox />;
    case 'subscribers': return <Subscribers />;
    case 'rsvps': return <Rsvps />;
    case 'connect': return <Connect />;
    case 'testimonies': return <Testimonies />;
    case 'prayer': return <Prayer />;
    case 'media': return <Media />;
    case 'users': return user.role === 'admin' ? <Users me={user} /> : <Dashboard />;
    case 'account': return <Account user={user} />;
    default: return <Dashboard />;
  }
}
