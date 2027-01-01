// The daily habit: XP, the streak, the daily goal, quests, fish to spend and the end-of-lesson screen.
import * as sound from './sound.js';
import { roll, showChest } from './chest.js';
import { care } from './care.js';
import { active, GOAL } from './events.js';

const $ = id => document.getElementById(id);
const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return new Intl.DateTimeFormat('sv-SE').format(d); };
const gap = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
const WEEK = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'so'];
const PER_STAR = 100;
const COIN = '<i class="coin"></i>';
const QUESTS = [
  ['xp', 'Zdobądź 30 XP', 30],
  ['lessons', 'Ukończ 2 lekcje', 2],
  ['combo', 'Odpowiedz dobrze 5 razy z rzędu', 5],
];
const days = n => n === 1 ? '1 dzień' : `${n} dni`;

export function createJourney(ctx) {
  let combo = 0, run = null, goalToday = false, misses = 0, waiting = 0;

  // saved state, brought up to the current day every time it is read
  function J() {
    const j = ctx.S.j ??= { xp: 0, coins: 0, goal: 20, streak: 0, best: 0, last: null, freeze: 0, history: {}, quests: null };
    const today = day();
    // the fish of the first version are coins now
    if (j.fish !== undefined) { j.coins = j.fish; delete j.fish; }
    j.owned ??= {}; j.worn ??= {}; j.events ??= {};
    if (j.event) { j.events[j.event.key] = j.event.xp; delete j.event; }
    if (j.quests?.day !== today) j.quests = { day: today, xp: 0, lessons: 0, combo: 0, paid: {} };
    // on holiday the streak waits: no day counts as missed, however many there are
    if (j.vacation && j.last && gap(j.last, today) > 1) j.last = day(1);
    // days without the goal: each one eats a freeze, or the streak is over
    if (j.streak && j.last && gap(j.last, today) > 1) {
      const missed = gap(j.last, today) - 1;
      if (j.freeze >= missed) { j.freeze -= missed; j.last = day(1); } else j.streak = 0;
    }
    return j;
  }

  function hud() {
    const j = J(), today = j.history[day()] ?? 0;
    $('hud').innerHTML = `<span class="${j.last === day() ? 'lit' : 'cold'}">${j.vacation ? '🏖️' : '🔥'} ${j.streak}</span><span>⭐ ${stars()}</span><span>${COIN} ${j.coins}</span>`;
    $('hud').style.setProperty('--goal', `${Math.min(100, today / j.goal * 100)}%`);
    $('streakTitle').textContent = j.vacation ? `🏖️ Wakacje. Seria czeka: ${days(j.streak)}` : j.streak ? `🔥 ${days(j.streak)} z rzędu` : '';
  }

  // how Alicja and the cats feel today; before this was counted, the days with XP tell
  const looked = () => care(J().vacation ? day() : J().care ?? Object.keys(J().history).sort().pop(), day());   // nobody grumbles over a holiday

  const stars = () => Math.floor((ctx.S.j?.xp ?? 0) / PER_STAR);
  // coins for playing with the cat, only a few times a day
  function playPrize(coins, times) {
    const j = J(), today = day();
    if (j.play?.day !== today) j.play = { day: today, n: 0 };
    if (j.play.n >= times) return false;
    j.play.n++; j.coins += coins; ctx.save(); hud(); return true;
  }

  // paying for something out in Catland; false when there is not enough
  function spend(coins) {
    const j = J();
    if (j.coins < coins) return false;
    j.coins -= coins; ctx.save(); hud(); return true;
  }

  // a chest for a task done; no more than ten a day, so that one easy lesson cannot be milked
  function chest(flawless, next = () => {}) {
    const j = J(), today = day();
    if (j.chests?.day !== today) j.chests = { day: today, n: 0 };
    if (j.chests.n >= 10) return next();
    const prize = roll(flawless);
    j.chests.n++; j.coins += prize.coins; ctx.save();          // hers even if she closes it unopened
    showChest(prize, hud, () => { hud(); next(); });
  }

  function flash(text) {
    const t = $('toast'); t.innerHTML = text; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
  }

  function add(xp) {
    const j = J(), today = day(), before = j.history[today] ?? 0;
    const had = stars();
    holiday(j, xp);
    const missed = looked().away > 0;
    j.care = today;
    looked();
    if (missed) setTimeout(() => flash('💛 Alicja i koty znowu się cieszą!'), 1500);
    j.coins += Math.floor((j.xp + xp) / 10) - Math.floor(j.xp / 10);
    j.xp += xp; j.history[today] = before + xp; j.quests.xp += xp;
    for (const old of Object.keys(j.history).sort().slice(0, -14)) delete j.history[old];
    if (run) run.xp += xp;
    if (stars() > had) flash('⭐ Nowa gwiazdka!');
    if (before < j.goal && j.history[today] >= j.goal && j.last !== today) {
      j.streak++; j.last = today; j.best = Math.max(j.best, j.streak); goalToday = true;
      flash(`🔥 Cel dnia! Seria: ${days(j.streak)}`);
    }
  }

  // the holiday's costume: XP earned while its event is on
  function holiday(j, xp) {
    const e = active();
    if (!e) return;
    j.events[e.key] = (j.events[e.key] ?? 0) + xp;
    if (j.events[e.key] < GOAL || j.owned[e.suit]) return;
    j.owned[e.suit] = true; j.worn.suit = e.suit;
    setTimeout(() => flash(`${e.icon} Wygrany kostium: ${e.name}! Zobacz w Cat Shop.`), 1500);
  }

  function quests() {
    const j = J();
    for (const [id, name, need] of QUESTS) if (j.quests[id] >= need && !j.quests.paid[id]) {
      j.quests.paid[id] = true; j.coins += 15; flash(`Misja dnia: ${name}. +15 ${COIN}`);
    }
  }

  const update = () => { quests(); ctx.save(); hud(); };

  // one correct answer
  function right(xp = 10) {
    const j = J();
    misses = 0; combo++; j.quests.combo = Math.max(j.quests.combo, combo);
    if (run) run.good++;
    add(xp); flash(`+${xp} XP`);
    if (combo % 5 === 0) { add(5); j.coins += 2; flash(`${combo} z rzędu! +5 XP, +2 ${COIN}`); }
    update();
  }
  // Guessing until something fits does not pay: after a miss the answers are locked for a moment,
  // longer with every miss in a row.
  function wrong() {
    combo = 0; if (run) run.bad++;
    let left = [3, 6, 10][Math.min(misses++, 2)];
    clearInterval(waiting);
    const show = () => {
      $('choices').inert = left > 0;
      $('wait').hidden = !left; $('wait').textContent = `Pomyśl spokojnie… ${left}`;
      if (!left) clearInterval(waiting);
    };
    show(); waiting = setInterval(() => { left--; show(); }, 1000);
  }

  function begin() { run = { xp: 0, good: 0, bad: 0 }; goalToday = false; }
  function progress(n, total) { $('track').hidden = total === undefined; if (total) $('track').firstElementChild.style.width = `${n / total * 100}%`; }

  // the screen after a lesson; `next` happens when the child closes it
  function finish(next) {
    const done = run; run = null; progress();
    if (!done || !done.good) return next();
    const j = J();
    run = done; add(done.bad ? 10 : 15); run = null;
    j.quests.lessons++; j.coins += done.bad ? 3 : 5; update();
    const share = Math.round(done.good / (done.good + done.bad) * 100);
    $('winTitle').textContent = done.bad ? 'Lekcja ukończona!' : 'Bezbłędnie!';
    $('winStats').innerHTML = `<div><b>+${done.xp}</b>XP</div><div><b>${share}%</b>celność</div><div><b>🔥 ${j.streak}</b>seria</div>`;
    $('winNote').textContent = goalToday ? 'Cel dnia zrobiony. Do zobaczenia jutro albo gramy dalej!'
      : `Do celu dnia brakuje ${Math.max(0, j.goal - (j.history[day()] ?? 0))} XP.`;
    $('win').hidden = false; sound.fx('win');
    $('winNext').onclick = () => { $('win').hidden = true; chest(!done.bad, next); };
  }

  function panel() {
    const j = J();
    $('jLevel').textContent = `⭐ Gwiazdki: ${stars()}`;
    $('jXp').innerHTML = `${j.xp} XP razem (100 XP to 1 gwiazdka). Do następnej: ${PER_STAR - j.xp % PER_STAR} XP.<br>Dziś: ${j.history[day()] ?? 0} z ${j.goal} XP. Monety: ${COIN} ${j.coins}`;
    $('jBar').firstElementChild.style.width = `${j.xp % PER_STAR}%`;
    $('jStreak').textContent = `🔥 Seria: ${days(j.streak)} (rekord: ${days(j.best)})`;
    $('jWeek').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(back => {
      const xp = j.history[day(back)] ?? 0, d = new Date(); d.setDate(d.getDate() - back);
      return `<div class="${xp >= j.goal ? 'hit' : xp ? 'some' : ''}"><i>${xp >= j.goal ? '🔥' : xp ? '•' : ''}</i>${WEEK[d.getDay()]}</div>`;
    }).join('');
    for (const b of $('jGoals').children) b.className = +b.dataset.goal === j.goal ? 'lamp' : 'quiet';
    $('jQuests').innerHTML = QUESTS.map(([id, name, need]) => `<li class="${j.quests.paid[id] ? 'done' : ''}">${j.quests.paid[id] ? '✔' : '○'} ${name} (${Math.min(need, j.quests[id])}/${need}) +15 ${COIN}</li>`).join('');
    $('jHoliday').textContent = j.vacation ? '▶️ Koniec wakacji' : '🏖️ Wakacje';
    $('jHoliday').className = j.vacation ? 'lamp' : 'quiet';
    $('jAway').textContent = j.vacation ? 'Masz wakacje. Seria czeka, aż wrócisz.' : 'Wyjeżdżasz? Włącz wakacje, a seria nie przepadnie.';
    const n = Object.keys(ctx.S.review ?? {}).length;
    $('jReview').textContent = `Powtórka błędów (${n})`; $('jReview').disabled = !n;
    $('journey').hidden = false;
  }

  for (const b of $('jGoals').children) b.onclick = () => { J().goal = +b.dataset.goal; ctx.save(); hud(); panel(); };
  $('jHoliday').onclick = () => {
    const j = J();
    if (j.vacation) { delete j.vacation; j.care = day(); } else j.vacation = day();      // back home, the cats are glad
    ctx.save(); J(); hud(); panel();
  };
  $('jClose').onclick = () => $('journey').hidden = true;
  $('jReview').onclick = () => { $('journey').hidden = true; ctx.review(); };
  $('hud').onclick = panel;

  return { care: looked, spend, chest, right, wrong, begin, finish, progress, hud, panel, stars, playPrize, state: J, add: xp => { add(xp); update(); } };
}
