import { asset } from '../lib/api';
import { useSite } from '../context/ContentContext';

export default function Brand({ size = 'md', onClick }: { size?: 'md' | 'sm'; onClick?: () => void }) {
  const { settings } = useSite();
  const box = size === 'md' ? 'w-12 h-12' : 'w-10 h-10';
  return (
    <button onClick={onClick} className="flex items-center gap-3 cursor-pointer group text-left">
      <div className={`${box} rounded-full border border-gold/60 bg-card flex items-center justify-center overflow-hidden p-1 transition-all duration-300 group-hover:scale-105 group-hover:shadow-[0_0_15px_rgba(212,175,55,0.4)]`}>
        <img src={asset(settings.logo)} alt={`${settings.parentName} logo`} className="w-full h-full object-contain" />
      </div>
      <div className="flex flex-col">
        <span className={`font-display ${size === 'md' ? 'text-lg' : 'text-base'} font-black tracking-widest text-white leading-none uppercase`}>
          {settings.churchName}
        </span>
        <span className="font-sans text-[10px] uppercase font-bold tracking-[0.25em] text-gold mt-1">{settings.shortTag}</span>
      </div>
    </button>
  );
}
