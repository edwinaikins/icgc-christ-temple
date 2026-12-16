import { Loader2 } from 'lucide-react';
import { ContentProvider, useContent } from './context/ContentContext';
import { defaults } from '../../shared/defaults';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import WhoWeAre from './components/WhoWeAre';
import OurStory from './components/OurStory';
import ServiceTimes from './components/ServiceTimes';
import Events from './components/Events';
import NextSteps from './components/NextSteps';
import Gallery from './components/Gallery';
import Watch from './components/Watch';
import Give from './components/Give';
import Contact from './components/Contact';
import Footer from './components/Footer';
import NextServiceBanner from './components/NextServiceBanner';
import ConnectModal from './components/ConnectForm';
import TestimonyModal from './components/TestimonyForm';
import PrayerModal from './components/PrayerForm';

function Site() {
  const { loading } = useContent();

  if (loading) {
    return (
      <div className="min-h-screen bg-ink flex flex-col items-center justify-center gap-5">
        <img src={defaults.settings.logo} alt="" className="w-20 h-20 object-contain animate-pulse drop-shadow-[0_0_20px_rgba(212,175,55,0.3)]" />
        <div className="flex flex-col items-center gap-1">
          <span className="font-display text-sm font-black text-white uppercase tracking-widest">ICGC Solic Temple</span>
          <span className="flex items-center gap-1.5 text-gold text-[10px] font-black uppercase tracking-[0.2em]">
            <Loader2 className="w-3 h-3 animate-spin" /> Loading
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-ink min-h-screen text-white font-sans antialiased selection:bg-gold selection:text-black">
      <Navbar />
      <main>
        <Hero />
        <WhoWeAre />
        <OurStory />
        <ServiceTimes />
        <Events />
        <Gallery />
        <NextSteps />
        <Watch />
        <Give />
        <Contact />
      </main>
      <Footer />
      <NextServiceBanner />
      <ConnectModal />
      <TestimonyModal />
      <PrayerModal />
    </div>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <Site />
    </ContentProvider>
  );
}
