import {
  Award, BookOpen, Calendar, CalendarClock, Church, Compass, CreditCard, Crown, Eye, Flame, Footprints,
  Gift, Globe, GraduationCap, HandHeart, Heart, HeartHandshake, Home, Landmark, Lightbulb, Mail, MapPin,
  Mic, Music, Phone, Play, ScrollText, ShieldCheck, Smartphone, Sparkles, Sprout, Star, Sun, Target,
  Users, Wine, type LucideProps,
} from 'lucide-react';

/** NOTE: keep this list in sync with web/src/components/Icon.tsx.
 *
 * Icons the CMS can reference by name. Add to this map to make more
 * available — kept explicit so the bundle only ships icons we use.
 */
const ICONS = {
  Award, BookOpen, Calendar, CalendarClock, Church, Compass, CreditCard, Crown, Eye, Flame, Footprints,
  Gift, Globe, GraduationCap, HandHeart, Heart, HeartHandshake, Home, Landmark, Lightbulb, Mail, MapPin,
  Mic, Music, Phone, Play, ScrollText, ShieldCheck, Smartphone, Sparkles, Sprout, Star, Sun, Target,
  Users, Wine,
};

export const ICON_NAMES = Object.keys(ICONS);

export default function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = (ICONS as Record<string, typeof Heart>)[name] ?? Sparkles;
  return <C {...props} />;
}
