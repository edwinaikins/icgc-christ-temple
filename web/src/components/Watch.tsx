import { Play } from 'lucide-react';
import { useSite } from '../context/ContentContext';
import SectionHeader, { Reveal } from './SectionHeader';
import SocialIcon from './SocialIcon';
import { normalizeUrl } from '../../../shared/links';

export default function Watch() {
  const { watch, settings } = useSite();
  const [first, ...rest] = watch.heading.split(' ');
  const last = rest.pop();
  return (
    <section id="watch" className="py-24 bg-ink relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader eyebrow="Word to Go" title="Watch & Listen" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <Reveal className="lg:col-span-7">
            <div className="relative pt-[56.25%] rounded-lg overflow-hidden border border-gold/30 shadow-[0_10px_40px_rgba(0,0,0,0.8)] bg-card">
              <iframe src={watch.youtubeEmbedUrl} title="Word to Go" loading="lazy" allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                className="absolute inset-0 w-full h-full border-0" />
            </div>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-5">
            <div className="bg-card border border-line rounded-lg p-8">
              <span className="inline-flex items-center gap-2 font-sans text-[10px] font-black uppercase tracking-[0.25em] text-red-400 px-3 py-1.5 rounded-full bg-red-500/10 border border-red-500/30 mb-5">
                <span className="live-dot" /> Online Streaming
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-black uppercase text-white leading-tight mb-4">
                {first} {rest.join(' ')} <span className="text-gold">{last}</span>
              </h3>
              <p className="font-sans text-gray-400 leading-relaxed mb-7">{watch.description}</p>
              <div className="grid gap-3">
                <a href={normalizeUrl(settings.liveStreamUrl)} target="_blank" rel="noopener noreferrer"
                  className="px-6 py-4 rounded bg-gradient-to-r from-gold to-gold-dark text-black font-sans text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(212,175,55,0.5)]">
                  <Play className="w-4 h-4" /> Watch Live Service
                </a>
                <a href={normalizeUrl(watch.youtubeChannelUrl)} target="_blank" rel="noopener noreferrer"
                  className="px-6 py-4 rounded bg-ink border border-emerald/60 hover:border-gold text-white font-sans text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all hover:scale-[1.02]">
                  <SocialIcon platform="youtube" className="w-4 h-4" /> YouTube Channel
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
