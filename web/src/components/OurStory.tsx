import { useSite } from '../context/ContentContext';
import SectionHeader, { Reveal } from './SectionHeader';
import Icon from './Icon';

export default function OurStory() {
  const { timeline } = useSite();
  if (timeline.length === 0) return null;
  return (
    <section id="our-story" className="py-24 bg-[#071510] border-y border-line relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader center eyebrow="Our Legacy" title="Our Story"
          description="From twenty people in a small classroom to a movement with congregations across Ghana, Europe and the United States." />
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
          <div className="hidden lg:block absolute top-7 left-[8%] right-[8%] h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
          {timeline.map((t, i) => (
            <Reveal key={t.id} delay={i * 0.1} className="relative text-center px-2">
              <div className="w-14 h-14 mx-auto mb-6 rounded-full bg-card border border-gold flex items-center justify-center text-gold shadow-[0_0_18px_rgba(212,175,55,0.2)] relative z-10">
                <Icon name={t.icon} className="w-6 h-6" />
              </div>
              <span className="font-display text-3xl font-black text-gold block">{t.year}</span>
              <h4 className="font-display text-sm font-extrabold uppercase tracking-wider text-white mt-1.5 mb-3">{t.title}</h4>
              <p className="font-sans text-sm text-gray-400 leading-relaxed">{t.description}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
