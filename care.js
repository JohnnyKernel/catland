// Tamagotchi: a day with a lesson in it keeps Alicja and the cats happy. Left alone they grumble.
// Nothing is ever taken away, and one right answer makes everything good again.
import { mood } from './models.js';
import * as sound from './sound.js';

// after so many days without a lesson: hearts, the word under them, what can be said
const STATES = [
  { days: 0, hearts: 5, name: 'Zadowoleni', lines: ['care_happy'], mood: 0 },
  { days: 1, hearts: 3, name: 'Czekają na lekcję', lines: ['care_wait1', 'care_wait2'], mood: .35 },
  { days: 2, hearts: 2, name: 'Marudzą', lines: ['care_sad1', 'care_sad2', 'care_sad3'], mood: .7 },
  { days: 4, hearts: 1, name: 'Obrażeni', lines: ['care_cross1', 'care_cross2', 'care_cross3'], mood: 1 },
];

// `last` is the day of the last right answer; a newcomer starts happy
export function care(last, today) {
  const days = last ? Math.max(0, Math.round((Date.parse(today) - Date.parse(last)) / 864e5)) : 0;
  const state = [...STATES].reverse().find(s => days >= s.days);
  mood.level = state.mood;
  return { ...state, away: days, line: state.lines[Math.floor(Math.random() * state.lines.length)] };
}

export function careStrip(now) {
  const b = document.createElement('button');
  b.className = `care h${now.hearts}`;
  b.innerHTML = `<span aria-hidden="true">${'♥'.repeat(now.hearts)}<i>${'♥'.repeat(5 - now.hearts)}</i></span><b>${now.name}</b>`;
  b.setAttribute('aria-label', `Alicja i koty: ${now.name}, ${now.hearts} z 5 serduszek`);
  b.onclick = () => sound.read(now.line);
  return b;
}
