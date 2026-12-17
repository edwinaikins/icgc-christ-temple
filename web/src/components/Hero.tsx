import { asset } from '../lib/api';
import { motion } from 'motion/react';
import { useSite } from '../context/ContentContext';
import { scrollToId } from './Navbar';
import { normalizeUrl } from '../../../shared/links';

const container = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.15, delayChildren: 0.2 } } };
const item = { hidden: { y: 30, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const } } };

export default function Hero() {
  const { hero, settings } = useSite();
  const words = hero.title.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop() : '';
  const first = words.join(' ');

  return (
    <section id="hero" className="relative min-h-screen flex items-center justify-center bg-ink overflow-hidden pt-28 pb-16">
      <div className="absolute inset-0 z-0">
        {hero.backgroundImage && (
          <div className="absolute inset-0 bg-cover bg-center opacity-20 grayscale-[30%]" style={{ backgroundImage: `url('${asset(hero.backgroundImage)}')` }} />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,14,9,0.55),#050E09_75%)]" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full bg-emerald/25 blur-[130px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full bg-gold/8 blur-[110px] pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#10241A_1px,transparent_1px),linear-gradient(to_bottom,#10241A_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-40" />
      </div>

      <div className="max-w-5xl mx-auto px-6 text-center z-10 relative">
        <motion.div variants={container} initial="hidden" animate="visible" className="flex flex-col items-center">
          <motion.img variants={item} src={asset(settings.logo)} alt={`${settings.parentName} logo`}
            className="w-28 h-28 sm:w-36 sm:h-36 object-contain mb-6 drop-shadow-[0_0_30px_rgba(212,175,55,0.35)]" />

          <motion.div variants={item}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-card border border-gold/30 gold-glow mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-light shadow-[0_0_8px_#13804A]" />
            <span className="font-sans text-[10px] sm:text-[11px] font-black uppercase tracking-[0.25em] text-gold">{hero.badge}</span>
          </motion.div>

          <motion.h1 variants={item}
            className="font-display text-5xl sm:text-7xl md:text-8xl font-black text-white uppercase leading-none tracking-tighter mb-5">
            {first} {last && <span className="text-gold-gradient gold-text-glow">{last}</span>}
          </motion.h1>

          <motion.div variants={item}
            className="font-display text-base sm:text-2xl md:text-3xl font-extrabold tracking-[0.18em] text-gray-200 uppercase mb-8">
            {hero.slogan}
          </motion.div>

          <motion.p variants={item} className="font-sans text-gray-400 text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-12">
            {hero.description}
          </motion.p>

          <motion.div variants={item} className="flex flex-col sm:flex-row items-center gap-4 justify-center w-full sm:w-auto">
            <button onClick={() => scrollToId('services')}
              className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-gold to-gold-dark text-black font-sans font-black tracking-widest text-xs uppercase rounded transition-all duration-300 shadow-[0_4px_20px_rgba(212,175,55,0.25)] hover:shadow-[0_0_30px_rgba(212,175,55,0.55)] hover:scale-105 cursor-pointer">
              {hero.primaryCtaText}
            </button>
            <a href={normalizeUrl(settings.liveStreamUrl)} target="_blank" rel="noopener noreferrer"
              className="w-full sm:w-auto px-8 py-4 bg-card border border-emerald/60 hover:border-gold text-white font-sans font-black tracking-widest text-xs uppercase rounded transition-all duration-300 hover:shadow-[0_0_15px_rgba(212,175,55,0.15)] hover:scale-105 flex items-center justify-center gap-2">
              <span className="live-dot" /> {hero.secondaryCtaText}
            </a>
          </motion.div>

          {hero.stats.length > 0 && (
            <motion.div variants={item}
              className="grid gap-6 sm:gap-12 mt-20 max-w-3xl mx-auto border-t border-line pt-10 w-full"
              style={{ gridTemplateColumns: `repeat(${hero.stats.length}, minmax(0, 1fr))` }}>
              {hero.stats.map((s, i) => (
                <div key={i} className={`flex flex-col items-center ${i > 0 ? 'border-l border-line' : ''}`}>
                  <span className="font-display text-2xl sm:text-4xl font-black text-gold">{s.value}</span>
                  <span className="font-sans text-[9px] sm:text-xs uppercase tracking-widest text-gray-500 font-bold mt-1 text-center">{s.label}</span>
                </div>
              ))}
            </motion.div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
