import { ArrowRight } from 'lucide-react';
import { useSite } from '../context/ContentContext';
import SectionHeader, { Reveal } from './SectionHeader';
import Icon from './Icon';
import { ConnectLink } from './ConnectForm';
import { builtInForm } from '../lib/forms';
import { normalizeUrl } from '../../../shared/links';

export default function NextSteps() {
  const { resources } = useSite();
  if (resources.length === 0) return null;
  return (
    <section id="next-steps" className="py-24 bg-[#071510] border-y border-line relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader center eyebrow="Get Involved" title="Next Steps"
          description="Resources to help you grow, connect and be part of what God is doing at Solic Temple." />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((r, i) => (
            <Reveal key={r.id} delay={(i % 3) * 0.08}>
              {builtInForm(r.url) ? (
                <ConnectLink url={r.url} className="group h-full flex flex-col bg-card border border-line rounded-lg p-7 transition-all duration-300 hover:border-gold hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(212,175,55,0.22)]">
                <div className="w-12 h-12 rounded-full bg-ink border border-gold/25 flex items-center justify-center mb-5 group-hover:bg-emerald/30 transition-colors">
                  <Icon name={r.icon} className="w-5 h-5 text-gold" />
                </div>
                <h3 className="font-display text-base font-extrabold uppercase text-white mb-2">{r.title}</h3>
                <p className="font-sans text-sm text-gray-400 leading-relaxed flex-1">{r.description}</p>
                <span className="mt-5 flex items-center gap-1.5 font-sans text-[11px] font-black uppercase tracking-[0.2em] text-gold">
                  {r.ctaText} <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </ConnectLink>
              ) : (
              <a href={normalizeUrl(r.url)} target="_blank" rel="noopener noreferrer"
                className="group h-full flex flex-col bg-card border border-line rounded-lg p-7 transition-all duration-300 hover:border-gold hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(212,175,55,0.22)]">
                <div className="w-12 h-12 rounded-full bg-ink border border-gold/25 flex items-center justify-center mb-5 group-hover:bg-emerald/30 transition-colors">
                  <Icon name={r.icon} className="w-5 h-5 text-gold" />
                </div>
                <h3 className="font-display text-base font-extrabold uppercase text-white mb-2">{r.title}</h3>
                <p className="font-sans text-sm text-gray-400 leading-relaxed flex-1">{r.description}</p>
                <span className="mt-5 flex items-center gap-1.5 font-sans text-[11px] font-black uppercase tracking-[0.2em] text-gold">
                  {r.ctaText} <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </a>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
