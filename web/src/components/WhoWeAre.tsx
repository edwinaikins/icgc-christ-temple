import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Quote } from 'lucide-react';
import { useSite } from '../context/ContentContext';
import SectionHeader from './SectionHeader';
import Icon from './Icon';

export default function WhoWeAre() {
  const { pillars } = useSite();
  const [activeId, setActiveId] = useState<string | null>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  if (pillars.length === 0) return null;
  const active = pillars.find((p) => p.id === activeId) ?? pillars[0];

  const select = (id: string) => {
    setActiveId(id);
    // On stacked (mobile/tablet) layouts the spotlight is below the cards.
    if (window.innerWidth < 1024) setTimeout(() => spotRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  };

  const [firstWord, ...rest] = active.name.split(' ');

  return (
    <section id="who-we-are" className="py-24 bg-ink relative overflow-hidden">
      <div className="absolute right-0 top-1/3 w-[420px] h-[420px] rounded-full bg-emerald/10 blur-[110px] pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 relative">
        <SectionHeader eyebrow="Core Foundations" title="Who We Are"
          description="Our vision is to establish the house of God through the development of model New Testament Christians and churches. Everything we do flows from these foundations." />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pillars.map((p) => {
              const isActive = p.id === active.id;
              return (
                <motion.div key={p.id} onClick={() => select(p.id)} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  className={`p-6 rounded-lg cursor-pointer transition-all duration-300 border ${
                    isActive ? 'bg-card border-gold gold-glow' : 'bg-card/40 border-line hover:border-emerald/60'}`}>
                  <div className="flex items-center gap-4 mb-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-all ${isActive ? 'bg-gold/10' : 'bg-ink'}`}>
                      <Icon name={p.icon} className="w-6 h-6 text-gold" />
                    </div>
                    <h3 className={`font-display text-base sm:text-lg font-extrabold uppercase tracking-wide ${isActive ? 'text-gold' : 'text-white'}`}>{p.name}</h3>
                  </div>
                  <p className="font-sans text-xs text-gray-400 leading-relaxed line-clamp-2">{p.description}</p>
                  <div className="flex justify-end mt-4">
                    <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isActive ? 'text-gold' : 'text-gray-500'}`}>
                      {isActive ? 'Active Focus' : 'Learn More'} <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div ref={spotRef} className="lg:col-span-5">
            <AnimatePresence mode="wait">
              <motion.div key={active.id}
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.4 }}
                className="bg-gradient-to-br from-card to-[#08130D] border border-gold/30 p-8 sm:p-10 rounded-lg h-full flex flex-col justify-between relative overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
                <div className="absolute right-[-20px] bottom-[-24px] font-display text-9xl font-black text-white/[0.025] uppercase select-none pointer-events-none">
                  {firstWord.slice(0, 5)}
                </div>
                <div className="absolute -top-20 -left-20 w-60 h-60 rounded-full bg-emerald/20 blur-[80px] pointer-events-none" />
                <div className="relative">
                  <div className="flex items-center justify-between mb-8">
                    <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/30 flex items-center justify-center">
                      <Icon name={active.icon} className="w-8 h-8 text-gold" />
                    </div>
                    <span className="font-sans text-[10px] font-black uppercase tracking-[0.25em] text-gold px-3 py-1 rounded bg-gold/5 border border-gold/20">Our Foundation</span>
                  </div>
                  <h3 className="font-display text-3xl font-black text-white uppercase mb-4 tracking-tight">
                    {firstWord} <span className="text-gold">{rest.join(' ')}</span>
                  </h3>
                  <p className="font-sans text-sm sm:text-base text-gray-300 leading-relaxed mb-8">{active.description}</p>
                </div>
                <div className="relative border-t border-line pt-6 mt-6">
                  <div className="flex gap-3 items-start">
                    <Quote className="w-8 h-8 text-gold/30 shrink-0 -scale-x-100" />
                    <p className="font-display text-sm sm:text-base italic font-extrabold text-white tracking-wide leading-relaxed">“{active.scripture}”</p>
                  </div>
                  <div className="text-right mt-4">
                    <span className="font-sans text-[10px] uppercase font-bold tracking-widest text-gold">— {active.reference}</span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
