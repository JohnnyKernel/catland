// Holiday events: while one is on, earning XP wins that holiday's costume, to keep for good.
export const GOAL = 100;
export const EVENTS = [
  { id: 'newyear', suit: 's-newyear', name: 'Nowy Rok', icon: '🎆', from: [12, 27], to: [1, 6] },
  { id: 'love', suit: 's-love', name: 'Walentynki', icon: '💘', from: [2, 7], to: [2, 14] },
  { id: 'easter', suit: 's-easter', name: 'Wielkanoc', icon: '🐣' },
  { id: 'children', suit: 's-hero', name: 'Dzień Dziecka', icon: '🦸', from: [5, 25], to: [6, 7] },
  { id: 'halloween', suit: 's-pumpkin', name: 'Halloween', icon: '🎃', from: [10, 20], to: [11, 2] },
  { id: 'xmas', suit: 's-santa', name: 'Święta', icon: '🎄', from: [12, 1], to: [12, 26] },
];

// Easter Sunday of a year (the usual Gregorian reckoning)
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, (h + l - 7 * m + 114) % 31 + 1);
}

// the first and last day of an event that starts in the given year
export function span(e, year) {
  if (e.id === 'easter') {
    const d = easter(year);
    return [new Date(year, d.getMonth(), d.getDate() - 10), new Date(year, d.getMonth(), d.getDate() + 1)];
  }
  const across = e.to[0] < e.from[0];
  return [new Date(year, e.from[0] - 1, e.from[1]), new Date(year + (across ? 1 : 0), e.to[0] - 1, e.to[1])];
}

export function active(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const e of EVENTS) for (const year of [today.getFullYear(), today.getFullYear() - 1]) {
    const [from, to] = span(e, year);
    if (today >= from && today <= to) return { ...e, key: `${e.id}-${year}`, left: Math.round((to - today) / 864e5) + 1 };
  }
  return null;
}

export function nextStart(e, now = new Date()) {
  const [from] = span(e, now.getFullYear());
  const d = from >= now ? from : span(e, now.getFullYear() + 1)[0];
  return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}
