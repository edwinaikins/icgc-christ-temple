import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Copy, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import type { Field } from '../lib/schema';
import { blankItem } from '../lib/schema';
import Icon, { ICON_NAMES } from './Icon';
import MediaPicker from './MediaPicker';

type Obj = Record<string, any>;

export function FieldInput({ field, value, onChange }: { field: Field; value: any; onChange: (v: any) => void }) {
  const id = `f-${field.key}-${Math.random().toString(36).slice(2, 7)}`;
  const help = 'help' in field && field.help ? <p className="text-xs text-gray-500 mt-1.5">{field.help}</p> : null;
  const label = <label className="label" htmlFor={id}>{field.label}{'required' in field && field.required && <span className="text-gold"> *</span>}</label>;

  switch (field.type) {
    case 'textarea':
      return <div>{label}<textarea id={id} className="input min-h-[96px] resize-y" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />{help}</div>;
    case 'lines':
      return <div>{label}<textarea id={id} className="input min-h-[76px] resize-y" value={(value ?? []).join('\n')}
        onChange={(e) => onChange(e.target.value.split('\n'))} onBlur={() => onChange((value ?? []).map((s: string) => s.trim()).filter(Boolean))} />{help}</div>;
    case 'select':
      return <div>{label}<select id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>;
    case 'icon':
      return <div>{label}<IconPicker value={value} onChange={onChange} /></div>;
    case 'image':
      return <div>{label}<ImageField value={value} onChange={onChange} />{help}</div>;
    case 'list':
      return <div>{label}{help}<ListEditor fields={field.fields} itemName={field.itemName} titleKey={field.titleKey} value={value ?? []} onChange={onChange} nested /></div>;
    default:
      return <div>{label}<input id={id} className="input" type={field.type === 'url' ? 'url' : field.type} value={value ?? ''}
        placeholder={'placeholder' in field ? field.placeholder : undefined} onChange={(e) => onChange(e.target.value)} />{help}</div>;
  }
}

export function FieldGrid({ fields, value, onChange }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
      {fields.map((f) => (
        <div key={f.key} className={['textarea', 'list', 'image', 'lines'].includes(f.type) ? 'md:col-span-2' : ''}>
          <FieldInput field={f} value={value?.[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} />
        </div>
      ))}
    </div>
  );
}

function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)} className="input flex items-center gap-3 text-left cursor-pointer">
        <span className="w-8 h-8 rounded-full bg-card border border-gold/25 flex items-center justify-center shrink-0"><Icon name={value} className="w-4 h-4 text-gold" /></span>
        <span className="flex-1">{value || 'Choose…'}</span><ChevronDown className="w-4 h-4 text-gray-500" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute z-30 mt-1 w-full min-w-[280px] card p-2 grid grid-cols-6 gap-1 max-h-64 overflow-y-auto shadow-2xl">
            {ICON_NAMES.map((n) => (
              <button type="button" key={n} title={n} onClick={() => { onChange(n); setOpen(false); }}
                className={`aspect-square rounded flex items-center justify-center cursor-pointer transition-colors ${n === value ? 'bg-gold text-black' : 'text-gray-300 hover:bg-ink hover:text-gold'}`}>
                <Icon name={n} className="w-4 h-4" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [picking, setPicking] = useState(false);
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="w-full sm:w-40 h-28 rounded-md border border-line bg-ink flex items-center justify-center overflow-hidden shrink-0 bg-[repeating-conic-gradient(#0B1A12_0%_25%,#050E09_0%_50%)] bg-[length:16px_16px]">
        {value ? <img src={value} alt="" className="max-w-full max-h-full object-contain" /> : <ImagePlus className="w-6 h-6 text-gray-600" />}
      </div>
      <div className="flex-1 flex flex-col gap-2">
        <input className="input" value={value ?? ''} placeholder="Image URL, or choose / upload one" onChange={(e) => onChange(e.target.value)} />
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => setPicking(true)}><ImagePlus className="w-4 h-4" /> Choose or upload</button>
          {value && <button type="button" className="btn btn-danger" onClick={() => onChange('')}><X className="w-4 h-4" /> Remove</button>}
        </div>
      </div>
      {picking && <MediaPicker onClose={() => setPicking(false)} onPick={(u) => { onChange(u); setPicking(false); }} />}
    </div>
  );
}

/** Repeatable items with add / reorder / duplicate / delete. */
export function ListEditor({ fields, itemName, titleKey, value, onChange, nested, withIds }: {
  fields: Field[]; itemName: string; titleKey: string; value: Obj[]; onChange: (v: Obj[]) => void; nested?: boolean; withIds?: boolean;
}) {
  const [open, setOpen] = useState<number | null>(nested ? -1 : null);
  const move = (i: number, d: number) => { const a = [...value]; [a[i], a[i + d]] = [a[i + d], a[i]]; onChange(a); setOpen(open === i ? i + d : open); };
  const remove = (i: number) => {
    const name = value[i]?.[titleKey] || `this ${itemName}`;
    if (!confirm(`Remove “${name}”? (Nothing is deleted until you save.)`)) return;
    onChange(value.filter((_, j) => j !== i)); setOpen(null);
  };
  const dup = (i: number) => {
    const copy = structuredClone(value[i]); if (withIds) copy.id = Math.random().toString(36).slice(2, 10);
    const a = [...value]; a.splice(i + 1, 0, copy); onChange(a); setOpen(i + 1);
  };
  const add = () => { onChange([...value, blankItem(fields, !!withIds)]); setOpen(value.length); };

  if (nested) {
    // Compact inline rows for small sub-lists (stats, service times, payment methods)
    return (
      <div className="space-y-2">
        {value.map((item, i) => (
          <div key={i} className="flex gap-2 items-start p-3 rounded-md border border-line bg-panel">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
              {fields.map((f) => <FieldInput key={f.key} field={f} value={item[f.key]} onChange={(v) => onChange(value.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />)}
            </div>
            <div className="flex flex-col pt-5">
              <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="w-3.5 h-3.5" /></button>
              <button type="button" className="icon-btn" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="w-3.5 h-3.5" /></button>
              <button type="button" className="icon-btn hover:!text-red-400" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
        <button type="button" className="btn btn-ghost" onClick={add}><Plus className="w-4 h-4" /> Add {itemName}</button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {value.length === 0 && <div className="card p-10 text-center text-gray-500 text-sm">No {itemName}s yet.</div>}
      {value.map((item, i) => {
        const isOpen = open === i;
        const iconField = fields.find((f) => f.type === 'icon');
        const imgField = fields.find((f) => f.type === 'image');
        const dateField = fields.find((f) => f.type === 'date');
        const past = dateField && item[dateField.key] && item[dateField.key] < new Date().toISOString().slice(0, 10);
        return (
          <div key={item.id ?? i} className={`card overflow-hidden transition-colors ${isOpen ? 'border-gold/50' : ''}`}>
            <div className="flex items-center gap-3 px-4 py-3">
              <button type="button" onClick={() => setOpen(isOpen ? null : i)} className="flex-1 flex items-center gap-3 text-left min-w-0 cursor-pointer">
                {iconField ? <span className="w-9 h-9 rounded-full bg-ink border border-gold/25 flex items-center justify-center shrink-0"><Icon name={item[iconField.key]} className="w-4 h-4 text-gold" /></span>
                  : imgField && item[imgField.key] ? <img src={item[imgField.key]} alt="" className="w-9 h-9 rounded object-cover shrink-0" /> : null}
                <span className="min-w-0">
                  <span className="block font-semibold text-white truncate">{item[titleKey] || <em className="text-gray-500 font-normal">Untitled {itemName}</em>}</span>
                  {dateField && item[dateField.key] && (
                    <span className={`text-xs ${past ? 'text-gray-600' : 'text-gold'}`}>
                      {new Date(item[dateField.key]).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}{past && ' · past (hidden on site)'}
                    </span>
                  )}
                </span>
              </button>
              <div className="flex items-center shrink-0">
                <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="w-4 h-4" /></button>
                <button type="button" className="icon-btn" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="w-4 h-4" /></button>
                <button type="button" className="icon-btn" onClick={() => dup(i)} aria-label="Duplicate"><Copy className="w-4 h-4" /></button>
                <button type="button" className="icon-btn hover:!text-red-400" onClick={() => remove(i)} aria-label="Remove"><Trash2 className="w-4 h-4" /></button>
                <button type="button" className="icon-btn" onClick={() => setOpen(isOpen ? null : i)} aria-label="Expand">
                  <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>
            {isOpen && (
              <div className="px-4 pb-5 pt-4 border-t border-line">
                <FieldGrid fields={fields} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} />
              </div>
            )}
          </div>
        );
      })}
      <button type="button" className="btn btn-ghost" onClick={add}><Plus className="w-4 h-4" /> Add {itemName}</button>
    </div>
  );
}
