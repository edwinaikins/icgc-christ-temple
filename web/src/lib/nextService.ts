import type { ServiceTime as Service } from '../../../shared/types';

/**
 * Works out the next in-person/online gathering from the CMS Service Times.
 * Day text like "Every Sunday", "First Sunday of every Month", "Last Friday"
 * is understood; vague ones ("Twice in a Month") are skipped. Times are UK time.
 */
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const ORD: Record<string, number> = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, last: -1 };
const TZ = 'Europe/London';

/** "Wall clock" time in the church's time zone, as a Date whose UTC fields hold London time. */
function londonNow(now = new Date()): Date {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(now).map((x) => [x.type, x.value]));
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute));
}

function startMinutes(time: string): number | null {
  const m = time.match(/(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?m/i);
  if (!m) return null;
  let h = +m[1] % 12; if (m[3].toLowerCase() === 'p') h += 12;
  return h * 60 + (m[2] ? +m[2] : 0);
}

function matchesDay(dayText: string, d: Date): boolean {
  const t = dayText.toLowerCase();
  if (/twice|every other|alternate|fortnight/.test(t)) return false;
  const wd = DAYS.findIndex((n) => t.includes(n) || t.includes(n.slice(0, 3) + ' '));
  if (wd < 0) return /daily|every day/.test(t);
  if (d.getUTCDay() !== wd) return false;
  const ord = Object.keys(ORD).find((k) => new RegExp(`\\b${k}\\b`).test(t));
  if (!ord) return true;
  const n = ORD[ord];
  const date = d.getUTCDate();
  if (n === -1) return date + 7 > new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  return Math.ceil(date / 7) === n;
}

const clock = (mins: number) => {
  const h = Math.floor(mins / 60), m = mins % 60;
  return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

export function nextService(services: Service[], now = new Date()) {
  const local = londonNow(now);
  const today = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const nowMins = local.getUTCHours() * 60 + local.getUTCMinutes();
  for (let i = 0; i < 40; i++) {
    const day = new Date(today + i * 864e5);
    const found = services.flatMap((s) => (matchesDay(s.day, day) ? s.slots.map((slot) => ({ s, slot, mins: startMinutes(slot.time) })) : []))
      // Still show a service that started under an hour ago ("happening now").
      .filter((x) => x.mins != null && (i > 0 || x.mins + 60 > nowMins))
      .sort((a, b) => a.mins! - b.mins!)[0];
    if (!found) continue;
    const mins = found.mins!;
    const when = i === 0 ? (mins <= nowMins ? 'Happening now' : 'Today') : i === 1 ? 'Tomorrow'
      : day.toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
    const online = /online/i.test(found.slot.label) ? ' · Online' : '';
    return { title: found.s.name, time: `${when} · ${clock(mins)}${online}` };
  }
  return null;
}
