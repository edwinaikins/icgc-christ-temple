import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SiteContent } from '../../../shared/types';
import { defaults } from '../../../shared/defaults';
import { fetchSiteContent, hasBackend } from '../lib/api';

interface ContentState {
  content: SiteContent;
  loading: boolean;
  /** Set when the CMS couldn't be reached; the site keeps running on defaults. */
  error: string | null;
}

const ContentContext = createContext<ContentState>({ content: defaults, loading: false, error: null });

/**
 * Shallow-merges the CMS payload over the defaults: objects are merged
 * key-by-key, arrays/strings are replaced wholesale when present. So the CMS
 * can send just `{ hero: {...}, events: [...] }` and everything else stays.
 */
function merge(remote: Partial<SiteContent>): SiteContent {
  const out: any = { ...defaults };
  for (const [key, value] of Object.entries(remote ?? {})) {
    if (value == null) continue;
    const base = (defaults as any)[key];
    out[key] = base && !Array.isArray(base) && typeof base === 'object' && typeof value === 'object' && !Array.isArray(value)
      ? { ...base, ...value }
      : value;
  }
  return out as SiteContent;
}

export function ContentProvider({ children }: { children: ReactNode }) {
  // With a backend we hold the page behind a branded loader until the real
  // content arrives, so visitors never see the defaults flash and swap
  // (same approach as the De Elites site).
  const [state, setState] = useState<ContentState>({ content: defaults, loading: hasBackend, error: null });

  useEffect(() => {
    if (!hasBackend) return;
    let cancelled = false;
    fetchSiteContent()
      .then((remote) => !cancelled && setState({ content: merge(remote), loading: false, error: null }))
      .catch((err: Error) => {
        console.warn('[cms] falling back to default content:', err.message);
        if (!cancelled) setState({ content: defaults, loading: false, error: err.message });
      });
    return () => { cancelled = true; };
  }, []);

  return <ContentContext.Provider value={state}>{children}</ContentContext.Provider>;
}

export const useContent = () => useContext(ContentContext);
export const useSite = () => useContext(ContentContext).content;
