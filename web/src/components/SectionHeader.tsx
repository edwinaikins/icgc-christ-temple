import { motion } from 'motion/react';

interface Props {
  eyebrow: string;
  title: string;
  description?: string;
  center?: boolean;
}

export default function SectionHeader({ eyebrow, title, description, center }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className={`mb-14 max-w-3xl ${center ? 'mx-auto text-center' : 'text-center md:text-left'}`}
    >
      <span className="font-sans text-xs font-black uppercase tracking-[0.3em] text-gold block mb-3">{eyebrow}</span>
      <h2 className="font-display text-3xl sm:text-5xl font-black text-white uppercase tracking-tight mb-4">{title}</h2>
      <div className={`h-[2px] w-20 bg-gradient-to-r from-gold to-emerald-light mb-6 ${center ? 'mx-auto' : 'mx-auto md:mx-0'}`} />
      {description && <p className="font-sans text-gray-400 text-sm sm:text-base leading-relaxed">{description}</p>}
    </motion.div>
  );
}

/** Fade-up wrapper used for cards across sections. */
export function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
