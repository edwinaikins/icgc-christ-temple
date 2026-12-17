import { Heart } from 'lucide-react';
import { useSite } from '../context/ContentContext';
import { Reveal } from './SectionHeader';
import Icon from './Icon';
import { normalizeUrl } from '../../../shared/links';

export default function Give() {
  const { give } = useSite();
  const words = give.heading.split(' ');
  const split = Math.max(1, words.length - 2);
  return (
    <section id="give" className="pb-24 pt-4 bg-ink relative">
      <div className="max-w-7xl mx-auto px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-xl border border-gold/35 bg-gradient-to-br from-emerald/50 via-card to-card p-8 sm:p-14 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center emerald-glow">
            <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-gold/10 blur-[90px] pointer-events-none" />
            <div className="relative">
              <span className="font-sans text-xs font-black uppercase tracking-[0.3em] text-gold block mb-3">Online Giving</span>
              <h2 className="font-display text-3xl sm:text-5xl font-black uppercase text-white leading-[1.05] mb-5">
                {words.slice(0, split).join(' ')} <span className="text-gold-gradient">{words.slice(split).join(' ')}</span>
              </h2>
              <p className="font-sans text-gray-300/80 leading-relaxed mb-8">{give.description}</p>
              <a href={normalizeUrl(give.giveUrl)} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-8 py-4 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-sans text-xs font-black uppercase tracking-widest transition-all hover:scale-105 hover:shadow-[0_0_30px_rgba(212,175,55,0.55)]">
                <Heart className="w-4 h-4" /> Give Now
              </a>
            </div>
            <div className="relative grid gap-3">
              {give.methods.map((m, i) => (
                <div key={i} className="flex items-center gap-4 p-4 rounded-md bg-ink/70 border border-line">
                  <div className="w-11 h-11 rounded-full bg-gold/10 border border-gold/25 flex items-center justify-center shrink-0">
                    <Icon name={m.icon} className="w-5 h-5 text-gold" />
                  </div>
                  <div>
                    <b className="block font-display text-sm font-extrabold uppercase tracking-wide text-white">{m.name}</b>
                    <small className="text-xs text-gray-500">{m.detail}</small>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
