// Events: there is always one on. Earning XP during it wins its costume, to keep for good.
// Where two overlap (Easter in spring), the one higher on the list counts.
export const GOAL = 100;
export const EVENTS = [
  // French holidays: short, so they come first and count over the longer events around them
  { id: 'rois', suit: 's-galette', name: 'La galette des rois', icon: '👑', from: [1, 7], to: [1, 13] },
  { id: 'chandeleur', suit: 's-crepe', name: 'La Chandeleur', icon: '🥞', from: [1, 31], to: [2, 6] },
  { id: 'avril', suit: 's-fish', name: "Poisson d'avril", icon: '🐟', from: [4, 1], to: [4, 5] },
  { id: 'muguet', suit: 's-muguet', name: 'Le muguet du 1er mai', icon: '🌼', from: [4, 28], to: [5, 4] },
  { id: 'musique', suit: 's-music', name: 'La Fête de la Musique', icon: '🎵', from: [6, 18], to: [6, 24] },
  { id: 'juillet', suit: 's-juillet', name: 'Le 14 Juillet', icon: '🇫🇷', from: [7, 10], to: [7, 18] },
  { id: 'newyear', suit: 's-newyear', name: 'Nowy Rok', icon: '🎆', from: [12, 27], to: [1, 6] },
  { id: 'love', suit: 's-love', name: 'Walentynki', icon: '💘', from: [2, 1], to: [2, 14] },
  { id: 'easter', suit: 's-easter', name: 'Wielkanoc', icon: '🐣' },
  { id: 'children', suit: 's-hero', name: 'Dzień Dziecka', icon: '🦸', from: [5, 25], to: [6, 7] },
  { id: 'halloween', suit: 's-pumpkin', name: 'Halloween', icon: '🎃', from: [10, 20], to: [11, 2] },
  { id: 'xmas', suit: 's-santa', name: 'Święta', icon: '🎄', from: [12, 1], to: [12, 26] },
  { id: 'winter', suit: 's-winter', name: 'Zima', icon: '⛄', from: [1, 7], to: [1, 31] },
  { id: 'carnival', suit: 's-carnival', name: 'Karnawał', icon: '🎭', from: [2, 15], to: [3, 0] },   // day 0 of March: the end of February
  { id: 'spring', suit: 's-spring', name: 'Wiosna', icon: '🌷', from: [3, 1], to: [4, 30] },
  { id: 'may', suit: 's-ladybug', name: 'Majówka', icon: '🐞', from: [5, 1], to: [5, 24] },
  { id: 'summer', suit: 's-summer', name: 'Wakacje', icon: '🏖️', from: [6, 8], to: [7, 31] },
  { id: 'stars', suit: 's-space', name: 'Spadające gwiazdy', icon: '🚀', from: [8, 1], to: [8, 31] },
  { id: 'school', suit: 's-school', name: 'Powrót do szkoły', icon: '🎒', from: [9, 1], to: [9, 30] },
  { id: 'autumn', suit: 's-autumn', name: 'Jesień', icon: '🍂', from: [10, 1], to: [10, 19] },
  { id: 'free', suit: 's-flag', name: 'Święto Niepodległości', icon: '🇵🇱', from: [11, 3], to: [11, 30] },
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
