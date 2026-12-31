import * as THREE from './lib/three.module.js';
import { createWorld, fish, block, sign, cat, felt, rbox } from './world.js';
import * as sound from './sound.js';
import { createProgram, PLACES } from './program.js';
import { createLibrary } from './library.js';
import { createReading } from './reading.js';
import { createJourney } from './journey.js';
import { createShop } from './shop.js';
import { createWalk } from './walk.js';
import * as cloud from './cloud.js';
import { loadModels } from './models.js';
import { homeMenu, closable } from './menu.js';
import { closeChest } from './chest.js';

const $ = id => document.getElementById(id);
const V = THREE.Vector3, AT_TARG = -16, AT_LIB = 16;
const wait = ms => new Promise(r => setTimeout(r, ms));
const NAMES = { alicja: 'Alicja', narrator: 'Narrator', literka: 'Pani Literka', liczydlo: 'Liczydło', ...Object.fromEntries(Object.entries(PLACES).map(([k, p]) => [p.who, p.teacher])) };
const PRAISE = { targ: 'right2', lib: 'right3' };

const SAVE = 'catland-v1';
const fresh = () => ({ done: {}, tries: {}, muted: false });
let S = fresh();
const load = () => { try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(SAVE))); } catch {} };
await cloud.fromLink();
await cloud.sync();
load();
cloud.onAdopt(load);
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch {} cloud.changed(); };

let beside = false;                               // a menu screen closes by touching next to it
addEventListener('menuscreen', () => beside = true);
let lines, world, program, reading, journey, shop, walk, step = null, turn = 0, current = null;

// ---------- screen ----------
function speak(...ids) {
  const l = lines[ids[0]];
  $('who').textContent = NAMES[l.who]; $('text').textContent = l.text;
  $('again').hidden = false;
  $('again').onclick = () => sound.read(...ids);
  sound.say(...ids);
  layout();
}
function note(text = '', mood = '') { $('note').textContent = text; $('note').className = mood; layout(); }
function buttons(row, list) {
  $(row).innerHTML = '';
  if (row === 'choices') $(row).className = 'row';   // a mini game may have laid them out as a grid
  return list.map(([label, act, cls = 'tile', name, voiced]) => {
    const b = document.createElement('button');
    b.textContent = label; b.className = cls; if (name) b.setAttribute('aria-label', name);
    b.onclick = () => act(b);
    if (!voiced) { $(row).appendChild(b); return b; }
    const pair = document.createElement('span'), s = document.createElement('button');
    pair.className = cls.includes('opt') ? 'choice wide' : 'choice';
    s.className = 'say'; s.textContent = '🔊'; s.setAttribute('aria-label', `Przeczytaj: ${label}`);
    s.onclick = async () => { if (await sound.read(...[voiced].flat()) === false) note('Ten dźwięk jeszcze się nagrywa. Będzie niedługo.'); };
    pair.append(b, s); $(row).appendChild(pair); return b;
  });
}
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
let viewName = 'square';
function layout() {
  const top = !$('title').hidden ? innerHeight * .3 : $('card').getBoundingClientRect().bottom + 8;
  // a phone held sideways has the two panels next to each other, not above and below
  const side = matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
  const bottom = $('dock').hidden || side ? 10 : innerHeight - $('dock').getBoundingClientRect().top + 8;
  world?.go(viewName, { top: side && $('title').hidden ? 56 : top, bottom: !$('title').hidden ? innerHeight * .17 : bottom });
}
function go(name) { viewName = name; layout(); }

// ---------- answering ----------
function wrong(el, lineId = current.place === 'targ' ? 'again' : 'againL', text = '') {
  S.tries[current.id] = (S.tries[current.id] ?? 0) + 1; save(); journey.wrong();
  sound.fx('no'); if (el) shake(el);
  note(text || lines[lineId].text, 'bad'); sound.say(lineId);
}
// every step resolves once the child gets it right
function choose(list, answer, lineId) {
  return new Promise(done => {
    let solved = false;
    buttons('choices', list.map(c => [String(c), b => {
      if (solved) return;
      if (c === answer) { solved = true; sound.fx('tap'); journey.right(5); b.className = 'tile lamp'; done(); }
      else wrong(b, lineId);
    }, 'tile', null, `u|${c}`]));
    layout();
  });
}
function ask(id, hint, view) {
  speak(id); note(''); if (view) go(view);
  buttons('actions', hint ? [['Podpowiedz', () => { note(lines[hint].text); sound.say(hint); }, 'quiet']] : []);
}

// ---------- tasks ----------
const fishAt = (i, pos) => { const f = fish(i); f.rotation.y = i % 2 ? .25 : -.2; return world.put(f, pos, 'fish' + i); };

function basketTask(target) {
  const inBasket = [], all = Array.from({ length: 12 }, (_, i) => fishAt(i, world.spot.counter(i)));
  return new Promise(done => {
    let solved = false;
    const flip = it => {
      if (solved) return;
      const k = inBasket.indexOf(it);
      sound.fx('jump'); note('');
      if (k < 0) { inBasket.push(it); world.move(it, world.spot.basket(inBasket.length - 1)); }
      else { inBasket.splice(k, 1); world.move(it, it.home); inBasket.forEach((o, i) => world.move(o, world.spot.basket(i), .25, .1)); }
    };
    step.tap = flip;
    buttons('choices', [
      ['+ rybka', () => { const it = all.find(f => !inBasket.includes(f)); if (it) flip(it); }, 'tile', 'Włóż rybkę'],
      ['− rybka', () => { if (inBasket.length) flip(inBasket.at(-1)); }, 'tile', 'Wyjmij rybkę'],
      ['Gotowe!', b => {
        if (inBasket.length === target) { solved = true; done(); }
        else wrong(b, inBasket.length < target ? 'more' : 'less', `W koszyku: ${inBasket.length}. Ma być: ${target}.`);
      }, 'lamp'],
    ]);
    layout();
  });
}

const TASKS = {
  targ: [
    { id: 'm1', skill: 'Odlicza 7 przedmiotów', run: async () => { ask('m1', 'm1h', 'targ'); await basketTask(7); } },
    { id: 'm2', skill: 'Dodaje z przekroczeniem 10 (8 + 5)', run: async t => {
      ask('m2', 'm2h', 'targ');
      for (let i = 0; i < 8; i++) fishAt(i, world.spot.basket(i));
      const more = Array.from({ length: 5 }, (_, i) => fishAt(i + 3, world.spot.counter(i + 1)));
      wait(3200).then(() => t === turn && more.forEach((f, i) => world.move(f, world.spot.basket(8 + i), .6, 1, i * .25)));
      await choose([12, 13, 14], 13);
    } },
    { id: 'm3', skill: 'Sprawdza cudzy wynik odejmowania (15 − 6)', run: async t => {
      ask('m3', 'm3h', 'targ');
      const all = Array.from({ length: 15 }, (_, i) => fishAt(i, world.spot.counter(i)));
      wait(4200).then(() => t === turn && all.slice(9).forEach((f, i) => world.move(f, new V(AT_TARG - 1.25, 1.35, -.5), .7, .7, i * .2).then(() => f.obj.visible = false)));
      await new Promise(done => {
        buttons('choices', [['Tak', b => wrong(b, 'm3yes'), 'tile', null, 'u|Tak'], ['Nie', b => { b.className = 'tile lamp'; done(); }, 'tile', null, 'u|Nie']]);
        layout();
      });
      if (t !== turn) return;
      speak('m3b'); note('');
      await choose([8, 9, 11], 9);
    } },
    { id: 'm4', skill: 'Liczy co 2 na osi liczbowej', run: async t => {
      ask('m4', 'm4h', 'roof');
      const x = n => AT_TARG - 2.75 + n * .55, Y = 4.75;
      const beam = new THREE.Group(); rbox(6.3, .14, .5, felt('#5a3550'), 0, 0, 0, beam); world.put(beam, new V(AT_TARG, Y - .16, 0), 'beam');
      for (let n = 0; n <= 10; n++) {
        const tile = new THREE.Group(); rbox(.5, .16, .6, felt('#c96a3f'), 0, 0, 0, tile);
        const tag = sign(String(n), .4, .34); tag.position.set(0, -.34, .3); tile.add(tag);
        world.put(tile, new V(x(n), Y, 0), 'tile' + n);
      }
      const kitten = world.put(cat({ base: '#9a9ab0', mark: '#6a6a86', kind: 'stripes', size: .42 }), new V(x(0), Y + .08, 0), 'kitten');
      await choose([6, 8, 10], 8);
      for (let n = 2; n <= 8 && t === turn; n += 2) { sound.fx('jump'); await world.move(kitten, new V(x(n), Y + .08, 0), .55, .7); }
    } },
  ],
  lib: [
    { id: 'p1', skill: 'Rozpoznaje pierwszą literę słowa', run: async t => {
      const rounds = [
        ['p1', 'RYBA', ['K', 'R', 'M'], 'R', () => { const f = fish(1); f.scale.setScalar(2.2); return f; }, .35],
        ['p1b', 'KOT', ['K', 'T', 'O'], 'K', () => cat({ base: '#9a9ab0', mark: '#6a6a86', kind: 'stripes', size: .55 }), 0],
        ['p1c', 'DOM', ['B', 'M', 'D'], 'D', () => {
          const h = new THREE.Group(); rbox(.7, .5, .5, felt('#d9b48a'), 0, .25, 0, h);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(.62, .42, 4), felt('#a8455c')); roof.position.y = .7; roof.rotation.y = Math.PI / 4; h.add(roof);
          rbox(.18, .28, .06, felt('#5a3550'), 0, .14, .26, h); return h;
        }, 0],
      ];
      for (const [id, word, letters, answer, make, lift] of rounds) {
        if (t !== turn) return;
        world.clearProps(); ask(id, 'p1h', 'lib');
        world.put(make(), new V(AT_LIB, .8 + lift, .35), 'thing');
        await choose(letters, answer);
        if (t !== turn) return;
        const s = sign(word, 1.3, .46); world.put(s, new V(AT_LIB, 2.3, .3), 'word'); sound.fx('win');
        await wait(1500);
      }
    } },
    { id: 'p2', skill: 'Układa proste słowa z liter (kot, ryba)', run: async t => {
      for (const [id, word, order] of [['p2', 'KOT', 'TKO'], ['p2b', 'RYBA', 'BARY']]) {
        if (t !== turn) return;
        world.clearProps(); ask(id, 'p2h', 'lib');
        await spell(word, order);
        await wait(1300);
      }
    } },
    { id: 'p3', skill: 'Stawia kropkę i pytajnik na końcu zdania', run: async t => {
      for (const [id, sentence, mark] of [['p3', 'Czy lubisz mleko', '?'], ['p3b', 'Kot śpi na dachu', '.']]) {
        if (t !== turn) return;
        world.clearProps(); ask(id, 'p3h', 'lib');
        $('text').textContent = 'Jaki znak postawić na końcu?';
        const board = sign(sentence + ' …', 3.4, .62); world.put(board, new V(AT_LIB, 1.75, .5), 'sentence');
        await choose(['.', '?', '!'], mark);
        if (t !== turn) return;
        world.clearProps(); world.put(sign(sentence + mark, 3.4, .62, '#ffd678'), new V(AT_LIB, 1.75, .5), 'sentence');
        await wait(1500);
      }
    } },
    { id: 'p4', skill: 'Znajduje i poprawia przestawione litery', run: async t => {
      ask('p4', null, 'lib');
      const word = [...'DMO'].map((l, i) => world.put(block(l, '#5fb4d9'), world.spot.desk(i, 3), l));
      await new Promise(done => {
        buttons('choices', [['Tak', b => wrong(b, 'p4yes'), 'tile', null, 'u|Tak'], ['Nie', b => { b.className = 'tile lamp'; done(); }, 'tile', null, 'u|Nie']]);
        layout();
      });
      if (t !== turn) return;
      speak('p4b'); note('Dotknij dwóch klocków, żeby je zamienić.');
      await swap(word, 'DOM');
    } },
  ],
};

function spell(word, order) {
  const loose = [...order].map((l, i) => world.put(block(l), world.spot.desk(i, order.length, .75), l));
  let placed = 0;
  return new Promise(done => {
    const use = (it, el) => {
      if (placed === word.length || it.used) return;
      if (it.key !== word[placed]) return wrong(el);
      it.used = true; if (el) el.hidden = true;
      sound.fx('tap'); note('');
      const to = world.spot.desk(placed, word.length, .2); to.y = 1.85;
      world.move(it, to);
      if (++placed === word.length) done();
    };
    const keys = buttons('choices', loose.map(it => [it.key, b => use(it, b), 'tile', null, `u|${it.key}`]));
    step.tap = it => { if (loose.includes(it)) use(it, keys[loose.indexOf(it)]); };
    layout();
  });
}

function swap(blocks, word) {
  const row = blocks.slice();
  let first = null, solved = false;
  return new Promise(done => {
    const draw = () => {
      const keys = buttons('choices', row.map((it, i) => [it.key, () => use(i), first === i ? 'tile lamp' : 'tile', null, `u|${it.key}`]));
      layout(); return keys;
    };
    const use = i => {
      if (solved) return;
      sound.fx('tap');
      if (first === null || first === i) { first = first === i ? null : i; row.forEach((it, k) => world.move(it, world.spot.desk(k, 3).setY(k === first ? 1.4 : 1.09), .2, 0)); return draw(); }
      [row[first], row[i]] = [row[i], row[first]]; first = null;
      row.forEach((it, k) => world.move(it, world.spot.desk(k, 3), .45, .5));
      draw();
      if (row.map(it => it.key).join('') === word) { solved = true; done(); }
      else wrong(null);
    };
    step.tap = it => { if (row.includes(it)) use(row.indexOf(it)); };
    draw();
  });
}

// ---------- flow ----------
const solvedIn = place => TASKS[place].filter(t => S.done[t.id]).length;
const solvedAll = () => solvedIn('targ') + solvedIn('lib');

function reset() { beside = false; $('shut').hidden = false; walk?.stop(); turn++; step = {}; journey.progress(); $('win').hidden = true; world.clearProps(); note(''); $('show').textContent = ''; buttons('choices', []); buttons('actions', []); }
const lanterns = () => Math.min(8, Math.max(solvedAll(), program.placesStarted()));

const library = createLibrary({
  root: $('library'), list: $('shelf'), reader: $('reader'), title: $('bookTitle'), text: $('page'), info: $('pageInfo'),
  prev: $('pagePrev'), next: $('pageNext'), back: $('libBack'), onOpen: () => sound.hush(),
});
function square(line) {
  const care = journey.care();
  line ??= care.away ? care.line : 'map';            // left alone, they greet her with a grumble
  reset(); current = null; shop.dressUp(); $('shut').hidden = true;
  $('card').hidden = false; $('dock').hidden = false;
  speak(line); journey.hud();
  homeMenu($('choices'), {
    classes: program.classes, openClass: g => program.open(g), carryOn, walk: () => walk.start(), shop: () => shop.open(),
    reading: () => reading.menu(), library: () => library.open(), first: firstDay, solved: solvedAll(), event: shop.event(), care,
  });
  world.lights(lanterns());
  go('square');
}

// the classroom behind the school door in the garden
function school() {
  reset(); current = null; beside = true; sound.hush();
  $('card').hidden = false; $('dock').hidden = false; $('again').hidden = true;
  $('who').textContent = 'Szkoła'; $('text').textContent = 'Do której klasy idziemy?';
  world.dress('szkola');
  buttons('choices', program.classes.map((name, g) => [name, () => program.open(g), 'lamp']));
  buttons('actions', [['▶ Ucz się dalej', carryOn, 'lamp big'], ['Wróć do ogrodu', () => walk.start(), 'quiet']]);
  go('stage');
}

// the big button: back to where the child was last learning
function carryOn() {
  const last = S.last;
  if (!last || last.reading) return reading.menu();
  program.visit(last.g, last.key);
}
function firstDay() {
  reset(); current = null; beside = true;
  speak('map');
  buttons('choices', [
    [`Rybny Targ  ${solvedIn('targ')}/4`, () => enter('targ'), solvedIn('targ') < 4 ? 'lamp' : 'tile'],
    [`Biblioteka  ${solvedIn('lib')}/4`, () => enter('lib'), solvedIn('lib') < 4 ? 'lamp' : 'tile'],
  ]);
  buttons('actions', [['Wróć', () => square(), 'quiet']]);
  go('square');
}

async function enter(place) {
  reset(); const t = turn;
  go(place);
  speak(place === 'targ' ? 'targHello' : 'libHello');
  buttons('actions', [['Zaczynamy', () => play(place, Math.max(0, TASKS[place].findIndex(x => !S.done[x.id]))), 'lamp']]);
  layout();
}

async function play(place, i) {
  reset(); const t = turn;
  current = { place, id: TASKS[place][i].id };
  step = {};
  await TASKS[place][i].run(t);
  if (t !== turn) return;
  step.tap = null;
  const fresh = !S.done[current.id];
  journey.right(fresh ? 10 : 5);
  S.done[current.id] = true; save();
  // a chest comes with the whole set of a place, not with every task
  if (fresh && TASKS[current.place].every(x => S.done[x.id])) {
    const clean = TASKS[current.place].every(x => !S.tries[x.id]);
    setTimeout(() => journey.chest(clean), 1400);
  }
  world.lights(lanterns());
  sound.fx('win'); note('Zapaliła się latarnia!', 'good'); sound.say(PRAISE[place], 'lantern');
  const last = i === TASKS[place].length - 1;
  buttons('choices', []);
  buttons('actions', [[solvedAll() === 8 ? 'Zobacz latarnie' : last ? 'Wróć na plac' : 'Dalej', () => {
    if (solvedAll() === 8) { square('end'); sound.say('end', 'home'); return note(lines.home.text, 'good'); }
    if (!last) return play(place, i + 1);
    square(place === 'targ' ? 'targDone' : 'libDone');
  }, 'lamp']]);
  layout();
}

function cloudPanel(message) {
  $('cloudCode').textContent = cloud.shown();
  $('cloudState').textContent = message ?? (cloud.state === 'ok' ? 'Postęp zapisuje się w chmurze.' : 'Brak połączenia z chmurą. Postęp jest zapisany na tym telefonie.');
  $('cloudJoin').onclick = async () => {
    const answer = await cloud.join($('cloudInput').value);
    cloudPanel(answer); if (answer !== 'Wczytuję postęp…') alert(answer);   // the line above is off screen on a phone
  };
}
function report() {
  $('map').innerHTML = program.map();
  $('report').innerHTML = [['Matematyka', TASKS.targ], ['Język polski', TASKS.lib]].map(([name, list]) => `<li><b>${name}</b><ul>${list.map(t =>
    `<li>${t.skill}: ${!S.done[t.id] ? 'jeszcze przed nami' : S.tries[t.id] ? `udało się po poprawkach (${S.tries[t.id]})` : 'udało się od razu'}</li>`).join('')}</ul></li>`).join('');
}

async function start() {
  try {
    // signs are drawn on canvas, so the letters must be loaded first
    await Promise.race([document.fonts.load('800 40px "Baloo 2"', 'ąęółśżźćńŁ'), wait(2500)]);
    lines = await sound.load();
    await loadModels();                             // without them the earlier toy figures step in
    journey = createJourney({ get S() { return S; }, save, review: () => program.review() });
    program = await createProgram({ $, journey, get S() { return S; }, save, speak, note, buttons, shake, go, reset, layout, square, turn: () => turn, step: () => step,
      world: () => world, lanterns: () => lanterns(), setCurrent: c => current = c });
    reading = await createReading({ $, journey, get S() { return S; }, save, note, buttons, shake, go, reset, layout, square, turn: () => turn,
      world: () => world, setCurrent: c => current = c });
    // the saved progress can be replaced by "start again", so it is always looked up
    world = createWorld($('view'), 8);
    shop = createShop({ $, journey, save, note, buttons, go, reset, layout, square, turn: () => turn, world: () => world, setCurrent: c => current = c });
    shop.dressUp();
    walk = createWalk({ $, world, journey: () => journey, reset, openShop: () => shop.open(), openSchool: school, square: () => square(), setCurrent: c => current = c });
  } catch (e) {
    console.error(e); $('start').textContent = 'Nie udało się wczytać gry'; return;
  }
  sound.onSpeak(id => world.speak(id ? lines[id]?.who ?? null : null));
  world.lights(lanterns()); journey.hud(); go('square'); world.snap();
  addEventListener('resize', layout);
  world.canvas.addEventListener('pointerdown', e => { const it = world.pick(e); if (it) step?.tap?.(it); });
  $('start').disabled = false; $('start').textContent = 'Zaczynamy';
  $('start').onclick = async () => {
    sound.unlock(); sound.setMuted(S.muted);
    $('title').hidden = true; $('bar').hidden = false;
    if (Object.keys(S.done).length) return square();
    reset(); $('card').hidden = false; $('dock').hidden = false;
    const story = ['intro1', 'intro2', 'intro3'];
    const show = i => {
      speak(story[i]);
      buttons('actions', [['Dalej', () => i < story.length - 1 ? show(i + 1) : square(), 'lamp']]);
      layout();
    };
    show(0);
  };
  const soundLabel = () => { $('sound').textContent = S.muted ? '🔇' : '🔊'; $('sound').setAttribute('aria-label', S.muted ? 'Włącz dźwięk' : 'Wyłącz dźwięk'); };
  soundLabel();
  $('sound').onclick = () => { S.muted = !S.muted; sound.setMuted(S.muted); soundLabel(); save(); };
  $('home').onclick = () => square();
  $('shut').onclick = () => square();
  world.canvas.addEventListener('click', () => { if (beside) square(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('shut').hidden && !$('card').hidden && ['parents', 'library', 'journey', 'win', 'chest'].every(id => $(id).hidden)) square(); });
  $('shopBtn').onclick = () => { $('win').hidden = true; $('parents').hidden = true; shop.open(); };
  $('forParents').onclick = () => { report(); cloudPanel(); $('reset').textContent = 'Zacznij od nowa'; delete $('reset').dataset.sure; $('parents').hidden = false; };
  $('close').onclick = () => $('parents').hidden = true;
  closable({
    parents: () => $('parents').hidden = true, journey: () => $('journey').hidden = true,
    library: () => $('library').hidden = true, win: () => $('winNext').click(), chest: closeChest,
  });
  $('reset').onclick = e => {
    const b = e.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Dotknij jeszcze raz, żeby skasować'; return; }
    S = Object.assign(fresh(), { muted: S.muted }); save(); journey.hud(); world.lights(0); $('parents').hidden = true; square();
  };
  window.__game = { state: () => S, world, program, reading, journey, shop, walk };
}
start();
