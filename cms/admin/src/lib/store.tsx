import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';

export interface SectionMeta { updatedAt: string; updatedBy: string | null }
interface ContentState {
  content: Record<string, any> | null;
  meta: Record<string, SectionMeta>;
  reload: () => Promise<void>;
  setSection: (key: string, data: any, meta?: SectionMeta) => void;
  /** Sections with unsaved edits — used to warn before navigating away. */
  dirty: Set<string>;
  setDirty: (key: string, isDirty: boolean) => void;
}

const Ctx = createContext<ContentState>(null!);

export function ContentStore({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Record<string, any> | null>(null);
  const [meta, setMeta] = useState<Record<string, SectionMeta>>({});
  const [dirty, setDirtySet] = useState<Set<string>>(new Set());

  const reload = useCallback(async () => {
    const r = await api<{ content: Record<string, any>; meta: Record<string, SectionMeta> }>('/admin/content');
    setContent(r.content); setMeta(r.meta);
  }, []);
  useEffect(() => { reload().catch(() => {}); }, [reload]);

  const setSection = useCallback((key: string, data: any, m?: SectionMeta) => {
    setContent((c) => ({ ...c, [key]: data }));
    if (m) setMeta((x) => ({ ...x, [key]: m }));
  }, []);
  const setDirty = useCallback((key: string, isDirty: boolean) => {
    setDirtySet((s) => { if (s.has(key) === isDirty) return s; const n = new Set(s); isDirty ? n.add(key) : n.delete(key); return n; });
  }, []);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.size) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  return <Ctx.Provider value={{ content, meta, reload, setSection, dirty, setDirty }}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx);

/** Minimal hash router: #/content/hero → ['content','hero'] */
export function useRoute() {
  const parse = () => window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [route, setRoute] = useState(parse);
  useEffect(() => { const f = () => setRoute(parse()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return route;
}
export const navigate = (path: string) => { window.location.hash = '#/' + path.replace(/^\//, ''); };
