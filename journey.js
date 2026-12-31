// The daily habit: XP, the streak, the daily goal, quests, fish to spend and the end-of-lesson screen.
import * as sound from './sound.js';

const $ = id => document.getElementById(id);
const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return new Intl.DateTimeFormat('sv-SE').format(d); };
const gap = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
const WEEK = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'so'];
const FREEZE = 60, PER_LEVEL = 100;
const QUESTS = [
  ['xp', 'Zdobądź 30 XP', 30],
  ['lessons', 'Ukończ 2 lekcje', 2],
  ['combo', 'Odpowiedz dobrze 5 razy z rzędu', 5],
];
const days = n => n === 1 ? '1 dzień' : `${n} dni`;

export function createJourney(ctx) {
  let combo = 0, run = null, goalToday = false;

  // saved state, brought up to the current day every time it is read
  function J() {
    const j = ctx.S.j ??= { xp: 0, fish: 0, goal: 20, streak: 0, best: 0, last: null, freeze: 0, history: {}, quests: null };
    const today = day();
    if (j.quests?.day !== today) j.quests = { day: today, xp: 0, lessons: 0, combo: 0, paid: {} };
    // days without the goal: each one eats a freeze, or the streak is over
    if (j.streak && j.last && gap(j.last, today) > 1) {
      const missed = gap(j.last, today) - 1;
      if (j.freeze >= missed) { j.freeze -= missed; j.last = day(1); } else j.streak = 0;
    }
    return j;
  }

  function hud() {
    const j = J(), today = j.history[day()] ?? 0;
    $('hud').innerHTML = `<span class="${j.last === day() ? 'lit' : 'cold'}">🔥 ${j.streak}</span><span>⭐ ${today}/${j.goal}</span><span>🐟 ${j.fish}</span>`;
    $('hud').style.setProperty('--goal', `${Math.min(100, today / j.goal * 100)}%`);
    $('streakTitle').textContent = j.streak ? `🔥 ${days(j.streak)} z rzędu` : '';
  }

  function flash(text) {
    const t = $('toast'); t.textContent = text; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
  }

  function add(xp) {
    const j = J(), today = day(), before = j.history[today] ?? 0;
    j.xp += xp; j.history[today] = before + xp; j.quests.xp += xp;
    for (const old of Object.keys(j.history).sort().slice(0, -14)) delete j.history[old];
    if (run) run.xp += xp;
    if (before < j.goal && j.history[today] >= j.goal && j.last !== today) {
      j.streak++; j.last = today; j.best = Math.max(j.best, j.streak); goalToday = true;
      flash(`🔥 Cel dnia! Seria: ${days(j.streak)}`);
    }
  }

  function quests() {
    const j = J();
    for (const [id, name, need] of QUESTS) if (j.quests[id] >= need && !j.quests.paid[id]) {
      j.quests.paid[id] = true; j.fish += 15; flash(`Misja dnia: ${name}. +15 🐟`);
    }
  }

  const update = () => { quests(); ctx.save(); hud(); };

  // one correct answer
  function right(xp = 10) {
    const j = J();
    combo++; j.quests.combo = Math.max(j.quests.combo, combo);
    if (run) run.good++;
    add(xp); flash(`+${xp} XP`);
    if (combo % 5 === 0) { add(5); j.fish += 2; flash(`${combo} z rzędu! +5 XP, +2 🐟`); }
    update();
  }
  function wrong() { combo = 0; if (run) run.bad++; }

  function begin() { run = { xp: 0, good: 0, bad: 0 }; goalToday = false; }
  function progress(n, total) { $('track').hidden = total === undefined; if (total) $('track').firstElementChild.style.width = `${n / total * 100}%`; }

  // the screen after a lesson; `next` happens when the child closes it
  function finish(next) {
    const done = run; run = null; progress();
    if (!done || !done.good) return next();
    const j = J();
    run = done; add(done.bad ? 10 : 15); run = null;
    j.quests.lessons++; j.fish += done.bad ? 3 : 5; update();
    const share = Math.round(done.good / (done.good + done.bad) * 100);
    $('winTitle').textContent = done.bad ? 'Lekcja ukończona!' : 'Bezbłędnie!';
    $('winStats').innerHTML = `<div><b>+${done.xp}</b>XP</div><div><b>${share}%</b>celność</div><div><b>🔥 ${j.streak}</b>seria</div>`;
    $('winNote').textContent = goalToday ? 'Cel dnia zrobiony. Do zobaczenia jutro albo gramy dalej!'
      : `Do celu dnia brakuje ${Math.max(0, j.goal - (j.history[day()] ?? 0))} XP.`;
    $('win').hidden = false; sound.fx('win');
    $('winNext').onclick = () => { $('win').hidden = true; next(); };
  }

  function panel() {
    const j = J(), level = Math.floor(j.xp / PER_LEVEL) + 1;
    $('jLevel').textContent = `Poziom ${level}`;
    $('jXp').textContent = `${j.xp} XP razem. Do następnego poziomu: ${level * PER_LEVEL - j.xp} XP.`;
    $('jBar').firstElementChild.style.width = `${j.xp % PER_LEVEL}%`;
    $('jStreak').textContent = `🔥 Seria: ${days(j.streak)} (rekord: ${days(j.best)})`;
    $('jWeek').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(back => {
      const xp = j.history[day(back)] ?? 0, d = new Date(); d.setDate(d.getDate() - back);
      return `<div class="${xp >= j.goal ? 'hit' : xp ? 'some' : ''}"><i>${xp >= j.goal ? '🔥' : xp ? '•' : ''}</i>${WEEK[d.getDay()]}</div>`;
    }).join('');
    for (const b of $('jGoals').children) b.className = +b.dataset.goal === j.goal ? 'lamp' : 'quiet';
    $('jQuests').innerHTML = QUESTS.map(([id, name, need]) => `<li class="${j.quests.paid[id] ? 'done' : ''}">${j.quests.paid[id] ? '✔' : '○'} ${name} (${Math.min(need, j.quests[id])}/${need}) +15 🐟</li>`).join('');
    $('jFreeze').textContent = `❄ Zamrożenie serii za ${FREEZE} 🐟 (masz: ${j.freeze})`;
    $('jFreeze').disabled = j.fish < FREEZE || j.freeze >= 2;
    const n = Object.keys(ctx.S.review ?? {}).length;
    $('jReview').textContent = `Powtórka błędów (${n})`; $('jReview').disabled = !n;
    $('journey').hidden = false;
  }

  for (const b of $('jGoals').children) b.onclick = () => { J().goal = +b.dataset.goal; ctx.save(); hud(); panel(); };
  $('jFreeze').onclick = () => { const j = J(); j.fish -= FREEZE; j.freeze++; ctx.save(); hud(); panel(); };
  $('jClose').onclick = () => $('journey').hidden = true;
  $('jReview').onclick = () => { $('journey').hidden = true; ctx.review(); };
  $('hud').onclick = panel;

  return { right, wrong, begin, finish, progress, hud, panel, add: xp => { add(xp); update(); } };
}
