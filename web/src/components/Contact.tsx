import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Mail, Mailbox, MapPin, Phone, Send } from 'lucide-react';
import { useSite } from '../context/ContentContext';
import { hasBackend, sendContactMessage } from '../lib/api';
import SectionHeader, { Reveal } from './SectionHeader';
import LocationMap from './LocationMap';

const SUBJECTS = ['General Enquiry', 'Prayer', 'Counselling', 'Membership', 'Partnership'];
const input = 'w-full bg-ink border border-line rounded px-4 py-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/10 transition-all';
const label = 'block font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-1.5';

export default function Contact() {
  const { contact } = useSite();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: SUBJECTS[0], message: '', website: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!hasBackend) {
      // No CMS yet: hand off to the visitor's email app.
      const body = `Name: ${form.name}\nEmail: ${form.email}\nPhone: ${form.phone}\n\n${form.message}`;
      window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent(form.subject + ' — Website')}&body=${encodeURIComponent(body)}`;
      return;
    }
    setStatus('sending');
    try {
      await sendContactMessage(form);
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', subject: SUBJECTS[0], message: '', website: '' });
    } catch (err) {
      setError((err as Error).message);
      setStatus('error');
    }
  };

  const rows = [
    { icon: MapPin, title: 'Visit', body: contact.address },
    { icon: Mailbox, title: 'Post', body: contact.postal },
  ];

  return (
    <section id="contact" className="py-24 bg-[#071510] border-t border-line relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader eyebrow="Reach Out" title="Write To Us" description="We would love to hear from you. Visit, call or send us a message." />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 grid gap-4 content-start">
            {rows.map(({ icon: I, title, body }) => (
              <Reveal key={title}>
                <div className="flex gap-4 p-5 bg-card border border-line rounded-lg">
                  <div className="w-11 h-11 rounded-full bg-ink border border-gold/25 flex items-center justify-center shrink-0"><I className="w-5 h-5 text-gold" /></div>
                  <div><h4 className="font-sans text-[11px] font-black uppercase tracking-[0.2em] text-gold mb-1">{title}</h4>
                    <p className="text-sm text-gray-300 leading-relaxed">{body.map((l, i) => <span key={i} className="block">{l}</span>)}</p></div>
                </div>
              </Reveal>
            ))}
            <Reveal>
              <div className="flex gap-4 p-5 bg-card border border-line rounded-lg">
                <div className="w-11 h-11 rounded-full bg-ink border border-gold/25 flex items-center justify-center shrink-0"><Phone className="w-5 h-5 text-gold" /></div>
                <div><h4 className="font-sans text-[11px] font-black uppercase tracking-[0.2em] text-gold mb-1">Call</h4>
                  {contact.phones.map((p) => <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="block text-sm text-gray-300 hover:text-gold">{p}</a>)}</div>
              </div>
            </Reveal>
            <Reveal>
              <div className="flex gap-4 p-5 bg-card border border-line rounded-lg">
                <div className="w-11 h-11 rounded-full bg-ink border border-gold/25 flex items-center justify-center shrink-0"><Mail className="w-5 h-5 text-gold" /></div>
                <div><h4 className="font-sans text-[11px] font-black uppercase tracking-[0.2em] text-gold mb-1">Email</h4>
                  <a href={`mailto:${contact.email}`} className="text-sm text-gray-300 hover:text-gold break-all">{contact.email}</a></div>
              </div>
            </Reveal>
          </div>

          <Reveal className="lg:col-span-7">
            <form onSubmit={submit} className="bg-card border border-gold/30 rounded-lg p-6 sm:p-9 grid gap-4 shadow-[0_10px_40px_rgba(0,0,0,0.6)]">
              <h3 className="font-display text-2xl font-black uppercase text-white">Send A <span className="text-gold">Message</span></h3>
              {status === 'sent' ? (
                <div className="flex flex-col items-center text-center py-12 gap-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-light" />
                  <p className="font-display text-lg font-extrabold uppercase text-white">Message received</p>
                  <p className="text-sm text-gray-400">Thank you — our team will get back to you soon.</p>
                  <button type="button" onClick={() => setStatus('idle')} className="mt-2 text-xs font-black uppercase tracking-widest text-gold">Send another</button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label className={label} htmlFor="c-name">Full Name</label><input id="c-name" required value={form.name} onChange={set('name')} placeholder="Your name" className={input} /></div>
                    <div><label className={label} htmlFor="c-email">Email</label><input id="c-email" type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" className={input} /></div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label className={label} htmlFor="c-phone">Phone</label><input id="c-phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="e.g. 07958 029691" className={input} /></div>
                    <div><label className={label} htmlFor="c-subject">Subject</label>
                      <select id="c-subject" value={form.subject} onChange={set('subject')} className={input}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></div>
                  </div>
                  {/* Honeypot: hidden from people, bots fill it in and get silently dropped by the CMS. */}
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')}
                    className="absolute -left-[9999px] w-px h-px opacity-0" />
                  <div><label className={label} htmlFor="c-msg">Message</label><textarea id="c-msg" required rows={5} value={form.message} onChange={set('message')} placeholder="How can we help?" className={`${input} resize-y`} /></div>
                  {status === 'error' && <p className="text-sm text-red-400">Couldn’t send your message: {error}. Please try again or email us directly.</p>}
                  <button type="submit" disabled={status === 'sending'}
                    className="mt-1 px-8 py-4 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-sans text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all hover:shadow-[0_0_30px_rgba(212,175,55,0.5)] disabled:opacity-60 cursor-pointer">
                    {status === 'sending' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Submit
                  </button>
                </>
              )}
            </form>
          </Reveal>
        </div>
        <LocationMap />
      </div>
    </section>
  );
}
