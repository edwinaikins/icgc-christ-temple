import { useEffect, useMemo, useState } from 'react';
import { Loader2, RotateCcw, Save, Undo2 } from 'lucide-react';
import { api, fmtDate } from '../lib/api';
import { sectionByKey, validate } from '../lib/schema';
import { linkPath, normalizeUrl } from '../../../../shared/links';
import { useStore, type SectionMeta } from '../lib/store';
import { FieldGrid, ListEditor } from '../components/Fields';
import { PageHeader } from '../components/Layout';
import { useToast } from '../components/Toast';

const FORM_PATHS = ['/connect', '/testimony', '/prayer'];
const OWN_SITE = /^https?:\/\/(www\.)?icgcsolictemple\.co\.uk\//i;

/**
 * Tidies every link before saving: adds a missing "https://" (so "www.x.com" doesn't
 * become a path on our own site) and stores links to our built-in forms as just
 * "/connect", "/testimony" or "/prayer".
 */
function tidyLinks<T>(v: T): T {
  if (Array.isArray(v)) return v.map(tidyLinks) as T;
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => {
      if (typeof x === 'string' && /url$/i.test(k) && x.trim()) {
        const fixed = normalizeUrl(x);
        const path = linkPath(fixed);
        return [k, OWN_SITE.test(fixed) && FORM_PATHS.includes(path) ? path : fixed];
      }
      return [k, tidyLinks(x)];
    })) as T;
  }
  return v;
}

/** List sections whose items carry an `id` (see shared/types.ts). */
const ID_SECTIONS = ['pillars', 'timeline', 'services', 'events', 'gallery', 'resources'];

export default function SectionEditor({ sectionKey }: { sectionKey?: string }) {
  const def = sectionByKey(sectionKey ?? '');
  const { content, meta, setSection, setDirty } = useStore();
  const toast = useToast();
  const saved = content?.[sectionKey ?? ''];
  const [draft, setDraft] = useState<any>(saved);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (saved !== undefined) setDraft(structuredClone(saved)); }, [saved]);
  const isDirty = useMemo(() => draft !== undefined && JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  useEffect(() => { if (def) setDirty(def.key, isDirty); }, [isDirty, def, setDirty]);
  useEffect(() => () => { if (def) setDirty(def.key, false); }, [def, setDirty]);

  if (!def) return <p className="text-gray-400">Section not found.</p>;
  if (draft === undefined) return <Loader2 className="w-6 h-6 text-gold animate-spin" />;

  const save = async () => {
    const items = def.kind === 'list' ? draft : [draft];
    const errors = items.flatMap((it: any, i: number) => validate(def.fields, it, def.kind === 'list' ? `${def.itemName} #${i + 1}: ` : ''));
    if (errors.length) { toast('error', errors.slice(0, 3).join(' · ')); return; }
    let data = tidyLinks(draft);
    if (def.kind === 'list' && def.sortBy) data = [...data].sort((a, b) => String(a[def.sortBy!] ?? '').localeCompare(String(b[def.sortBy!] ?? '')) * (def.sortDesc ? -1 : 1));
    setBusy(true);
    try {
      const r = await api<{ data: any; meta: SectionMeta }>(`/admin/content/${def.key}`, { method: 'PUT', json: { data } });
      setSection(def.key, r.data, r.meta);
      toast('ok', `${def.title} saved — live on the website shortly.`);
    } catch (e) { toast('error', (e as Error).message); } finally { setBusy(false); }
  };

  const reset = async () => {
    if (!confirm(`Reset “${def.title}” to the original built-in content? This replaces what’s on the website now.`)) return;
    setBusy(true);
    try {
      const r = await api<{ data: any }>(`/admin/content/${def.key}/reset`, { method: 'POST' });
      setSection(def.key, r.data, { updatedAt: new Date().toISOString(), updatedBy: 'reset' });
      toast('ok', `${def.title} reset to defaults.`);
    } catch (e) { toast('error', (e as Error).message); } finally { setBusy(false); }
  };

  const m = meta[def.key];
  return (
    <div className="pb-24">
      <PageHeader title={def.title}
        description={<>{def.description}{m && <span className="block text-xs text-gray-600 mt-2">Last saved {fmtDate(m.updatedAt)}{m.updatedBy && m.updatedBy !== 'seed' ? ` by ${m.updatedBy}` : ''}</span>}</>}
        actions={<button className="btn btn-ghost" onClick={reset} disabled={busy}><RotateCcw className="w-4 h-4" /> Reset to default</button>} />

      {def.kind === 'object'
        ? <div className="card p-6"><FieldGrid fields={def.fields} value={draft} onChange={setDraft} /></div>
        : <ListEditor fields={def.fields} itemName={def.itemName!} titleKey={def.titleKey!} value={draft} onChange={setDraft}
            withIds={ID_SECTIONS.includes(def.key)} markPast={def.key === 'events'} />}

      <div className={`fixed bottom-0 right-0 left-0 lg:left-64 z-30 border-t border-line bg-ink/95 backdrop-blur px-5 sm:px-8 py-3 flex items-center justify-between gap-3 transition-transform ${isDirty ? 'translate-y-0' : 'translate-y-full invisible'}`}>
        <span className="text-sm text-gold font-semibold">Unsaved changes</span>
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={() => setDraft(structuredClone(saved))} disabled={busy}><Undo2 className="w-4 h-4" /> Discard</button>
          <button className="btn btn-gold" onClick={save} disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save & publish</button>
        </div>
      </div>
    </div>
  );
}
