// A garden to walk around as Alicja, gathering a train of cats behind her, and a game of catching letters.
// One tap (or click) on the ground or on a sign sends her there; or the stick, or WASD and arrows.
import * as THREE from './lib/three.module.js';
import { felt, gloss, glow, mesh, ball, cyl, rbox, girl, sign, paint, rnd } from './toys.js';
import { friend, walkingPet } from './walkcat.js';
import { loadModels, has } from './models.js';
import * as deco from './decor.js';
import { makePond } from './pond.js';
import { buildLand } from './land.js';
import { PRICE } from './carousel.js';
import { createRiver, keep, way, height, STREAK } from './river.js';
import { createQuests } from './quest.js';
import { createTail } from './tail.js';
import * as sound from './sound.js';

const V = THREE.Vector3;
const HOME = 80;                                   // where the garden stands
const SHOP = new V(-7, 0, -2), DOOR = new V(0, 0, -7.9);
const WORDS = [['KOT', '🐱'], ['DOM', '🏠'], ['LAS', '🌲'], ['MAMA', '👩'], ['TATA', '👨'], ['RYBA', '🐟'], ['SOWA', '🦉'], ['KURA', '🐔'], ['LODY', '🍦'], ['MLEKO', '🥛'], ['BUTY', '👟'], ['SER', '🧀'], ['OSA', '🐝'], ['PIES', '🐶']];
const PRIZE = 5, PAID = 5;
const mix = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

export function createWalk({ $, world, journey, reset, openShop, openSchool, square, setCurrent }) {
  let garden, moving, hero, pet, outfit, strays, balls, blocks, game = null, active = false;
  const trail = [];                                 // where Alicja has been, newest first
  const solid = [];                                // [x, z, radius]
  const speed = new V(), goal = new V();
  let hasGoal = false, jump = 0, bounce = 0, frozen = 0, stick = { x: 0, y: 0 };
  const keys = new Set();
  const fingers = new Map();                       // on the picture: two of them pinch
  let zoom = 1, spread = 0;
  const zoomTo = z => zoom = THREE.MathUtils.clamp(z, .75, 1.7);
  let yaw = 0, tilt = .64, spinStick = { x: 0, y: 0 }, turning = [], river, open = false, told = false, tail, land, marker, quests, near = null, found = 0, held = null, best = 0, stuck = 0;

  function build() {
    garden = new THREE.Group(); garden.position.x = HOME; world.scene.add(garden); moving = [];
    const water = mesh(new THREE.CircleGeometry(90, 64), gloss('#24486e', { roughness: .25 }), 0, -.32, 0, garden);
    water.rotation.x = -Math.PI / 2;
    const grass = paint(512, 512, (g, n) => {
      g.fillStyle = '#4c7a55'; g.fillRect(0, 0, n, n);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `hsl(${105 + rnd() * 40} ${28 + rnd() * 18}% ${28 + rnd() * 20}%)`; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, 2, 5 + rnd() * 5, rnd() - .5, 0, 7); g.fill(); }
    });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(24, 24);
    mesh(new THREE.CylinderGeometry(30.9, 30.2, .5, 160), felt('#6b4a4a'), 0, -.26, 0, garden).castShadow = false;
    const lawn = mesh(new THREE.CircleGeometry(30.9, 160), new THREE.MeshStandardMaterial({ map: grass, roughness: .97 }), 0, .001, 0, garden);
    lawn.rotation.x = -Math.PI / 2; lawn.castShadow = false;
    // stepping stones from the fountain to the school, the shop and the pond
    const stone = felt('#bcaec6');
    for (const [tx, tz] of [[0, -8], [-6, -1.8], [6, 3.5], [0, 8]]) for (let i = 1; i <= 9; i++) {
      const k = i / 9.6, sx = tx * k + (rnd() - .5) * .3, sz = tz * k + (rnd() - .5) * .3;
      if (has('stone')) deco.place(garden, 'stone', sx, 0, sz, .9 + rnd() * .2, rnd() * 6);
      else cyl(.3 + rnd() * .08, .34, .05, stone, sx, .02, sz, garden, 9).castShadow = false;
    }
    deco.fountain(garden, 0, 0, 1.25, moving); solid.push([0, 0, 1.55]);

    // the school
    const school = new THREE.Group(); school.position.set(0, 0, -9.2); garden.add(school);
    if (has('school')) {
      deco.place(school, 'school', 0, 0, 0); deco.shadow(school, 0, .2, 3.6, 1.8);
      const board = sign('Szkoła pod Siedmioma Wąsami', 3.4, .46); board.position.set(0, 2.36, .86); school.add(board);
      deco.smoke(school, 1.5, 4.45, -.2, moving);
    } else {
    rbox(5.2, 2.6, 1.4, felt('#d9b48a'), 0, 1.3, 0, school, .12);
    const roof = mesh(new THREE.ConeGeometry(3.9, 1.6, 4), felt('#8c3f5c'), 0, 3.4, 0, school); roof.rotation.y = Math.PI / 4; roof.scale.z = .38;
    rbox(1, 1.5, .1, felt('#5a3550'), 0, .75, .72, school, .45);
    for (const x of [-1.6, 1.6]) { mesh(new THREE.CircleGeometry(.36, 32), glow('#ffc46b', .9), x, 1.45, .73, school); mesh(new THREE.TorusGeometry(.38, .05, 8, 32), felt('#f6e7cf'), x, 1.45, .73, school); }
    const board = sign('Szkoła pod Siedmioma Wąsami', 3.8, .5); board.position.set(0, 2.2, 1.15); school.add(board);
    deco.smoke(school, 1.3, 4, 0, moving);
    }
    for (let x = -2.2; x <= 2.3; x += 1.1) solid.push([x, -9.2, .95]);

    // the Cat Shop stall
    const stall = new THREE.Group(); stall.position.copy(SHOP); stall.rotation.y = .6; garden.add(stall);
    if (has('shop')) { deco.place(stall, 'shop', 0, 0, 0); deco.shadow(stall, 0, 0, 2, 1.2); }
    else {
    rbox(2.6, .9, .9, felt('#a8713f'), 0, .45, 0, stall);
    for (const x of [-1.2, 1.2]) cyl(.06, .06, 2.3, felt('#7a5236'), x, 1.15, -.35, stall, 8);
    for (let i = 0; i < 7; i++) rbox(.4, .08, 1.3, felt(i % 2 ? '#f6e7cf' : '#e8646e'), -1.2 + i * .4, 2.35, 0, stall, .03).rotation.x = .25;
    deco.yarn(stall, -.7, 0, '#5fb4d9', .2).position.y = 1.1; }
    const name = sign('CAT SHOP', 1.8, .44); name.position.set(0, 2.04, .66); stall.add(name);
    if (!has('shop')) { deco.yarn(stall, -.7, 0, '#5fb4d9', .2).position.y = 1.1; deco.yarn(stall, 0, 0, '#f0b429', .2).position.y = 1.1; deco.yarn(stall, .7, 0, '#b98ad6', .2).position.y = 1.1; }
    solid.push([SHOP.x - .7, SHOP.z + .45, .8], [SHOP.x + .7, SHOP.z - .45, .8], [SHOP.x, SHOP.z, .9]);

    // pond with lilies
    const pond = new THREE.Group(); pond.position.set(6.6, 0, 4); garden.add(pond);
    makePond(pond, moving);
    solid.push([6.6, 4, 2.3]);

    for (let i = 0; i < 24; i++) {
      const a = i / 24 * 6.283 + .1, x = Math.cos(a) * 10.9, z = Math.sin(a) * 10.9;
      if (z < -8 && Math.abs(x) < 4) continue;
      if (Math.abs((a / Math.PI * 180 + 22.5) % 45 - 22.5 - 22.5) < 9 || Math.abs((a / Math.PI * 180) % 45 - 22.5) < 9) continue;   // room for the paths
      if (z > 8 && Math.abs(x) < 6) deco.yarn(garden, x, z, ['#e8646e', '#5fb4d9', '#ffd45e'][i % 3], .3);   // low things in front, so nothing hides Alicja
      else if (z > 4 && Math.hypot(x - 6.6, z - 4) < 5.5) continue;   // an open view of the pond
      else { deco.tree(garden, x, z, .9 + rnd() * .5, moving); solid.push([x, z, .5]); }
    }
    for (const [x, z] of [[-4, -5], [4, -5]]) { deco.tree(garden, x, z, 1.1, moving, '#e58fb0'); solid.push([x, z, .45]); }
    for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-3, 3], [3, 3], [-6, 3.5], [5.5, -2.5]]) { deco.lampPost(garden, x, z, moving); solid.push([x, z, .25]); }
    const beds = [];
    for (const [cx, cz] of [[-6, -6], [6, -6], [-7, 3], [-3, 7], [3, 7], [8, -1], [-2, -7], [2, -7]]) for (let i = 0; i < 16; i++) beds.push([cx + (rnd() - .5) * 1.8, cz + (rnd() - .5) * 1.4]);
    deco.flowers(garden, beds, moving);
    if (has('bush')) {
      for (const [x, z] of [[-4.4, -8.3], [4.4, -8.3], [-3.4, -8.9], [3.4, -8.9], [-9, -4], [9, -4], [-9.5, 2], [8.8, 7]]) { deco.place(garden, 'bush', x, 0, z, .9 + rnd() * .5, rnd() * 6); solid.push([x, z, .45]); }
      for (const [x, z] of [[-5, 8.5], [9, 1.5], [-8.5, -6.5], [5, -7.5], [2.5, 9.5]]) deco.place(garden, 'rock', x, 0, z, .7 + rnd() * .5, rnd() * 6);
      deco.tufts(garden, 420, 2.4, 11.5);
    }
    deco.butterflies(garden, 10, [0, 0, 7, 6], moving);
    deco.fireflies(garden, 110, [0, 0, 11, 11], moving);

    deco.bake(garden);
    land = buildLand(garden, moving, (x, z, r) => solid.push([x, z, r]));
    const turf = grass.clone(); turf.repeat.set(30, 30);
    river = createRiver(garden, moving, turf, sign, push);
    for (const x of [-1.55, 1.55]) solid.push([x, -29.3, .34], [x, -36.6, .3]);      // gate posts and bridge pillars
    scatter();
    garden.traverse(o => { if (o.userData.turn) turning.push(o); });     // floating signs face whoever looks
    marker = mesh(new THREE.TorusGeometry(.34, .06, 8, 32), glow('#ffd45e', 1.2), 0, .08, 0, garden); marker.rotation.x = Math.PI / 2; marker.visible = false;

    // balls of yarn to kick about
    balls = [['#e8646e', 3, 1.5], ['#5fd0b0', -3.5, -3.5], ['#ffd45e', -1.5, 4.5]].map(([c, x, z]) => ({ obj: deco.yarn(garden, x, z, c, .34), v: new V() }));

    // the cats she can gather: these wait about the island, and two more live by the river
    const waiting = [
      { base: '#e8862f', mark: '#a8521b', kind: 'stripes', scarf: '#2f8f7a' },
      { base: '#f1e2c8', mark: '#d9772c', kind: 'patches', glasses: true, scarf: '#c8385a' },
      { base: '#2f2b33', mark: '#2f2b33', belly: '#d8d2da', scarf: '#f0b429' },
      { base: '#f4f1ee', mark: '#cfc6c0', scarf: '#ff7fb0' },
      { base: '#8d939c', mark: '#565c66', kind: 'stripes', scarf: '#f0b429' },
      { base: '#b5713f', mark: '#6e3f22', kind: 'patches', scarf: '#5fd0b0' },
      { base: '#f2b866', mark: '#d98a2b', kind: 'stripes', scarf: '#8a6fd0' },
      { base: '#4a3428', mark: '#2c1e17', belly: '#e9d6c2', scarf: '#e8646e' },
      { base: '#d9c4e0', mark: '#a88ab8', kind: 'patches', scarf: '#ffd45e' },
      { base: '#f6d9c4', mark: '#c98b6b', scarf: '#5fb4d9' },
      { base: '#c9c4d6', mark: '#8c86a0', kind: 'stripes', scarf: '#c8385a' },
      { base: '#3a3a46', mark: '#1f1f28', belly: '#f4efe6', scarf: '#5fd0b0' },
      { base: '#e9a56a', mark: '#b96a33', kind: 'patches', scarf: '#6f5fc0' },
      { base: '#fbe9cf', mark: '#e0a860', kind: 'stripes', scarf: '#e8646e' },
      { base: '#6e6a75', mark: '#3f3b47', scarf: '#ffd45e' },
      { base: '#c7895a', mark: '#7d4f2d', kind: 'stripes', scarf: '#5fb4d9' },
      { base: '#fdfcfa', mark: '#3a3038', kind: 'patches', scarf: '#b98ad6' },
      { base: '#a9b4c8', mark: '#6d7890', scarf: '#ff7fb0' },
      { base: '#7a4a2e', mark: '#4c2c1a', belly: '#efd9c0', scarf: '#8fe0a0' },
      { base: '#f7c9a0', mark: '#d98a55', scarf: '#2f8f7a' },
      { base: '#55505c', mark: '#a9a3b0', kind: 'stripes', scarf: '#ff7fb0' },
      { base: '#efe3f2', mark: '#b79bc4', scarf: '#f0b429' },
    ].map(coat => {
      const c = friend(coat);
      c.scale.setScalar(.9); shade(c, .5); noShadows(c);
      c.userData.mark = deco.halo('#ff8fc0', 1.5, .55, c, 0, .75, 0);   // a pink glow: come and fetch me
      garden.add(c); return c;
    });
    noShadows(garden);
    for (const c of river.regulars) { c.userData.roams = true; shade(c, .5); c.userData.mark = deco.halo('#ff8fc0', 1.5, .55, c, 0, .75, 0); }
    const placed = [];
    for (const c of waiting) {
      let x, z, n = 0;
      do { const a = rnd() * 6.283, r = 5 + rnd() * 21; x = Math.cos(a) * r; z = Math.sin(a) * r; }
      while (++n < 300 && (solid.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + .8) || placed.some(([ox, oz]) => Math.hypot(x - ox, z - oz) < 3) || Math.hypot(x, z - 4) < 4));
      placed.push([x, z]); c.position.set(x, 0, z); c.rotation.y = rnd() * 6;
    }
    strays = [...waiting, ...river.regulars];

    tail = createTail({ pet: () => pet, strays, push, way, keep: spot => keep(spot, open) });
    hero = girl(); noShadows(hero); garden.add(hero); shade(hero, .6);
  }

  // the kitten wears what it wears in the shop
  // a soft dot under the feet; real shadows are too much work for a phone out here
  let dot;
  function shade(obj, r) {
    dot ??= paint(64, 64, g => { const f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(0,0,0,.5)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false }));
    s.rotation.x = -Math.PI / 2; s.position.y = .03; obj.add(s); return s;
  }
  const noShadows = o => o.traverse(x => x.castShadow = false);

  function dressPet() {
    const worn = JSON.stringify(journey().state().worn ?? {});
    if (worn === outfit) return;
    outfit = worn;
    const at = pet?.position.clone();
    if (pet) garden.remove(pet);
    pet = walkingPet(JSON.parse(worn)); pet.scale.setScalar(.85); noShadows(pet); shade(pet, .45); garden.add(pet);
    pet.position.copy(at ?? hero.position).z += at ? 0 : 1;
  }

  // the golden fish: eight of them hidden about, a prize for all
  function scatter() {
    found = 0;
    for (const t of land.treasures) {
      let x, z, n = 0;
      do { const a = rnd() * 6.283, r = 6 + Math.random() * 21; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (++n < 100 && solid.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + .8));
      t.position.set(x, .8, z); t.visible = true;
    }
  }
  function collect(t, p) {
    for (const [i, f] of land.treasures.entries()) {
      if (!f.visible) continue;
      f.rotation.y = t * 2 + i; f.position.y = .8 + Math.sin(t * 2.4 + i) * .12;
      if (Math.hypot(f.position.x - p.x, f.position.z - p.z) > .8) continue;
      f.visible = false; found++; sound.fx('tap');
      if (found < land.treasures.length) { if (!game && !quests.game) $('walkHint').textContent = `🐟 Złota rybka! ${found} z ${land.treasures.length}`; continue; }
      const paid = journey().playPrize(10, 15);
      sound.fx('win'); hud(paid ? '🐟 Wszystkie rybki! +10 monet' : '🐟 Wszystkie rybki!', 'good'); scatter();
    }
  }

  function gathered() {
    sound.fx('tap');
    if (!game && !quests.game) hud(title(), 'good');
    if (tail.count < tail.total) { $('walkHint').textContent = `Miau! Nowy kot w ogonku: ${tail.count} z ${tail.total}.`; return; }
    const paid = journey().playPrize(10, 5);
    sound.fx('win'); jump = .001;
    $('walkHint').textContent = paid ? '🎉 Wszystkie koty idą za Tobą! +10 monet' : '🎉 Wszystkie koty idą za Tobą!';
  }

  // one tap on the map and she is there
  function travel(x, z) {
    dismount(false);
    const to = { x, z }; keep(to, open); x = to.x; z = to.z;
    quests.stop(); game = null; clearLetters(); $('walkMap').hidden = true; hasGoal = false; speed.set(0, 0, 0);
    hero.position.set(x, 0, z); trail.length = 0; jump = .001; sound.fx('jump');
    tail.settle(trail, hero.position);
    const at = garden.localToWorld(new V(x, 0, z)); world.camera.position.set(at.x, 7, at.z + 9);
    hud(title()); $('walkHint').textContent = ''; $('walkPlay').hidden = false;
  }
  function fillMap() {
    const spots = [['⛲ Plac przy szkole', 0, 4], ...land.stations.map(s => s.over && !open ? [`🔒 ${s.name}`, 0, -26.5] : [`${s.icon} ${s.name}`, s.x, s.z + 4]), ['🌉 Most', 0, -26.5], ['🎠 Karuzela', -23.4, 4.4], ['🤸 Trampolina', 23, 3]];
    $('walkMap').textContent = '';
    for (const [name, x, z] of spots) {
      const b = document.createElement('button'); b.textContent = name; b.onclick = () => travel(x, z); $('walkMap').appendChild(b);
    }
  }

  const title = () => `Spacer po Catlandii · 🐈 ${tail.count}/${tail.total}`;

  // ---------- the letter game ----------
  const hud = (html, mood = '') => { $('walkText').innerHTML = html; $('walkText').className = mood; };
  const progress = () => `${game.words[game.n][1]} ${[...game.words[game.n][0]].map((c, i) => `<b class="${i < game.got ? 'got' : i === game.got ? 'next' : ''}">${c}</b>`).join('')}`;

  function letter(char, used) {
    const g = new THREE.Group(), lift = new THREE.Group(); g.add(lift);
    rbox(.66, .66, .3, felt('#f0b429', { bumpScale: .25 }), 0, 0, 0, lift, .12);
    for (const s of [1, -1]) { const face = sign(char, .54, .54); face.position.z = s * .161; face.rotation.y = s < 0 ? Math.PI : 0; lift.add(face); }
    deco.halo('#ffd45e', 1.7, .4, lift, 0, 0, -.2);
    noShadows(g); shade(g, .5);
    let x, z, tries = 0;
    do { const a = rnd() * 6.283, r = 3 + rnd() * 6.5; x = Math.cos(a) * r; z = Math.sin(a) * r; }
    while (++tries < 200 && (solid.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + .9) || used.some(o => Math.hypot(x - o.x, z - o.z) < 2.6) || Math.hypot(x - hero.position.x, z - hero.position.z) < 3));
    g.position.set(x, 0, z); used.push(g.position); garden.add(g);
    return { g, lift, char, phase: rnd() * 6, shake: 0, away: false };
  }

  function clearLetters() { blocks?.forEach(b => garden.remove(b.g)); blocks = []; }

  function deal() {
    clearLetters();
    const word = game.words[game.n][0], used = [];
    const extra = mix([...'ABEGIKLMNOPRSTUWZ'].filter(c => !word.includes(c))).slice(0, 2);
    blocks = [...word, ...extra].map(c => letter(c, used));
    game.got = 0; hud(progress());
    $('walkHint').textContent = `Zbierz po kolei litery słowa ${word}.`;
  }

  function play() {
    dismount(); quests.stop(); if (Math.hypot(hero.position.x, hero.position.z) > 11) travel(0, 4);
    game = { words: mix(WORDS).slice(0, 3), n: 0, got: 0 };
    $('walkPlay').hidden = true; deal();
  }

  function finish() {
    const paid = journey().playPrize(PRIZE, PAID);
    if (paid) journey().add(10);
    sound.fx('win'); clearLetters(); game = null; jump = .001;
    hud(paid ? `🎉 Brawo! +${PRIZE} monet i 10 XP` : '🎉 Brawo! Monety za gry wrócą jutro.', 'good');
    $('walkHint').textContent = ''; $('walkPlay').hidden = false; $('walkPlay').textContent = '🔤 Jeszcze raz';
  }

  function touchLetters(t, dt) {
    for (const b of blocks ?? []) {
      b.lift.position.y = .85 + Math.sin(t * 2.2 + b.phase) * .12;
      b.shake = Math.max(0, b.shake - dt);
      b.lift.rotation.y = Math.sin(t * 1.2 + b.phase) * .5 + Math.sin(t * 40) * b.shake * .5;
      const d = Math.hypot(b.g.position.x - hero.position.x, b.g.position.z - hero.position.z);
      if (d > 1.3) b.away = true;                 // a wrong letter counts once per visit
      if (d > .75 || !game || !b.away) continue;
      const word = game.words[game.n][0];
      b.away = false;
      if (b.char !== word[game.got]) {
        sound.fx('no'); b.shake = 1; frozen = 3; hasGoal = false;
        $('walkHint').textContent = `To ${b.char}. Poszukaj litery ${word[game.got]}.`;
        continue;
      }
      sound.fx('tap'); game.got++; hud(progress());
      $('walkHint').textContent = '';
      garden.remove(b.g); blocks.splice(blocks.indexOf(b), 1);
      if (game.got < word.length) break;
      sound.fx('win'); jump = .001; game.n++;
      if (game.n === game.words.length) return finish();
      $('walkHint').textContent = `Dobrze: ${word}!`;
      clearLetters(); frozen = 0;
      const round = game; setTimeout(() => { if (active && game === round) deal(); }, 1400);
      break;
    }
  }

  // ---------- the carousel ----------
  const byCarousel = p => { const c = land.toys.carousel; return c && Math.hypot(p.x - c.x, p.z - c.z) < c.r + 1.8; };
  function ride() {
    const c = land.toys.carousel;
    if (c.riding) return dismount();
    if (!journey().spend(PRICE)) { sound.fx('no'); $('walkHint').textContent = `Jazda kosztuje ${PRICE} monetę. Zdobądź ją w lekcji.`; return; }
    quests.stop(); game = null; clearLetters(); hasGoal = false; speed.set(0, 0, 0); jump = bounce = 0;
    c.mount(hero.position); hero.userData.ride = true; sound.fx('win');
    hud('🎠 Jedziemy!'); $('walkHint').textContent = ''; $('walkPlay').hidden = true;
  }
  // down again, in front of the carousel
  function dismount(step = true) {
    const c = land.toys.carousel;
    if (!c?.riding) return;
    c.leave(); hero.userData.ride = false;
    if (step) { hero.position.set(c.x - .4, 0, c.z + c.r + .8); hero.rotation.y = 0; trail.length = 0; }
    hud(title()); $('walkPlay').hidden = false;
  }

  // ---------- moving ----------
  function push(p, radius) {
    if (!open && Math.abs(p.x) < 1.9 && p.z < -29.3 + radius + .15) p.z = -29.3 + radius + .15;   // the shut gate
    for (const [x, z, r] of solid) {
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), min = r + radius;
      if (d < min && d > .001) { p.x = x + dx / d * min; p.z = z + dz / d * min; }
    }
    keep(p, open);
  }
  const turnTo = (obj, angle, k) => { const d = Math.atan2(Math.sin(angle - obj.rotation.y), Math.cos(angle - obj.rotation.y)); obj.rotation.y += d * k; };
  const look = new V(), camGoal = new V();

  function update(dt, t) {
    moving.forEach(f => f(t));
    const p = hero.position;
    let x = stick.x + (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let z = stick.y + (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    if (x || z) hasGoal = false;
    else if (hasGoal) {
      const next = way(p, goal), d = Math.hypot(next.x - p.x, next.z - p.z) || 1;
      x = (next.x - p.x) / d; z = (next.z - p.z) / d;
      if (Math.hypot(goal.x - p.x, goal.z - p.z) < .2) { hasGoal = false; x = z = 0; }
    }
    // on the way to a tapped spot she steps round what stands in it
    if (hasGoal) for (const [sx, sz, sr] of solid) {
      const dx = p.x - sx, dz = p.z - sz, d = Math.hypot(dx, dz);
      if (d > sr + 1.1 || x * dx + z * dz >= 0 || Math.hypot(goal.x - sx, goal.z - sz) < sr + .4) continue;
      const side = -dz * x + dx * z >= 0 ? 1 : -1;
      x += -dz / d * side * 1.6; z += dx / d * side * 1.6;
    }
    // stick and keys push the way the picture is turned; a tapped spot is a place, and stays
    if (!hasGoal) [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
    const len = Math.hypot(x, z); if (len > 1) { x /= len; z /= len; }
    if (frozen > 0) { frozen -= dt; x = z = 0; }
    speed.x += (x * 4.8 - speed.x) * Math.min(1, dt * 10); speed.z += (z * 4.8 - speed.z) * Math.min(1, dt * 10);
    p.x += speed.x * dt; p.z += speed.z * dt; push(p, .35);
    const pace = Math.min(1, Math.hypot(speed.x, speed.z) / 3);
    if (pace > .15) turnTo(hero, Math.atan2(speed.x, speed.z), Math.min(1, dt * 12));
    else turnTo(hero, 0, Math.min(1, dt * 2));       // standing still she looks at us
    // no way through: give up instead of pushing at a wall
    if (hasGoal) {
      const d = Math.hypot(goal.x - p.x, goal.z - p.z);
      if (d < best - .25) { best = d; stuck = 0; } else if ((stuck += dt) > 2) hasGoal = false;
    }
    marker.visible = hasGoal; if (hasGoal) { marker.position.x = goal.x; marker.position.z = goal.z; marker.scale.setScalar(1 + Math.sin(t * 6) * .12); }
    // the trampoline throws her up, the carousel carries her round
    const { trampoline: tr, carousel: ca } = land.toys;
    if (!jump && Math.hypot(p.x - tr.x, p.z - tr.z) < tr.r) { jump = .001; bounce = 2.6; sound.fx('jump'); }
    if (jump > 0) { jump += dt / (bounce ? 1.1 : .65); if (jump >= 1) jump = bounce = 0; }
    p.y = height(p) + Math.sin(jump * Math.PI) * (bounce || 1.1) + (Math.hypot(p.x - tr.x, p.z - tr.z) < tr.r ? .45 : 0);
    const seat = ca?.riding ? ca.seat() : null;
    if (seat) {
      p.set(seat.x, seat.y, seat.z); hero.rotation.y = seat.facing; speed.set(0, 0, 0); hasGoal = false;
    } else if (ca?.riding) { dismount(); sound.fx('win'); $('walkHint').textContent = 'Koniec jazdy. Jeszcze raz?'; }
    hero.userData.walk = jump || seat ? 0 : pace;
    hero.userData.tick(t, false);

    // the cats walk in a train along the path she took
    if (!trail.length || Math.hypot(p.x - trail[0].x, p.z - trail[0].z) > .15) { trail.unshift({ x: p.x, z: p.z }); trail.length = Math.min(trail.length, 280); }
    // places far off are not drawn, and stand still
    for (const zone of land.zones) { const playing = quests.game?.station;      // in a game beyond the bridge the neighbours step aside, out of the camera's way
      zone.g.visible = Math.hypot(zone.x - p.x, zone.z - p.z) < 34 * Math.max(1, zoom) && !(zone.over && playing?.over && zone.over !== playing.id);
      if (seat) { const d = Math.hypot(zone.x - ca.x, zone.z - ca.z); if (d > 1 && d < 12) zone.g.visible = false; }   // nothing between the ride and the eye
      if (zone.g.visible) zone.moving.forEach(f => f(t));
    }
    quests.update(dt, p); collect(t, p);
    // while she rides, they wait where they are
    const come = tail.update(dt, t, seat ? trail[0] ?? p : p, seat ? 0 : pace, trail);
    for (const c of [...tail.line(), ...strays]) {
      c.position.y = height(c.position);
      c.visible = Math.hypot(c.position.x - p.x, c.position.z - p.z) < 24 * Math.max(1, zoom);   // far ones are not drawn: there are many of them
    }
    if (come) gathered();
    knock(p);

    for (const b of balls) {
      const q = b.obj.position;
      for (const [o, r] of [[p, .65], [pet.position, .5]]) {
        const ex = q.x - o.x, ez = q.z - o.z, d = Math.hypot(ex, ez);
        if (d < r && d > .001 && p.y < .4) b.v.set(ex / d * 4.5, 0, ez / d * 4.5);
      }
      const was = q.clone();
      q.x += b.v.x * dt; q.z += b.v.z * dt; push(q, .34);
      b.v.multiplyScalar(Math.exp(-dt * 1.3));
      b.obj.rotation.z -= (q.x - was.x) / .34; b.obj.rotation.x += (q.z - was.z) / .34;
    }

    touchLetters(t, dt);
    $('walkRide').hidden = !(seat || byCarousel(p)) || !!quests.game || !!game;
    $('walkRide').textContent = seat ? `⬇️ Zejdź (${Math.ceil(seat.left)} s)` : `🎠 Jedź: ${PRICE} moneta`;
    $('walkShop').hidden = Math.hypot(p.x - SHOP.x, p.z - SHOP.z) > 2.6;
    $('walkSchool').hidden = Math.hypot(p.x - DOOR.x, p.z - DOOR.z) > 2.2;
    near = land.stations.find(s => Math.hypot(p.x - s.x, p.z - s.z) < 5) ?? null;
    $('walkGame').hidden = !near || !!quests.game || !!game;
    if (near) $('walkGame').textContent = `▶ Zagraj: ${near.name}`;

    // the camera follows from behind, further off on a narrow screen
    const cam = world.camera, far2 = THREE.MathUtils.clamp(2.4 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect), 7.5, 11);
    // during a game the view steps back and rests on the place, so that the answers stay in sight
    const st = quests.game?.station, cx2 = st ? st.x : p.x, cz2 = st ? st.z : p.z, back = (st ? far2 * 1.27 : seat ? far2 * .62 : far2) * zoom;
    // the right stick walks the camera round her; a game is looked at from the front
    if (quests.game) yaw += Math.atan2(Math.sin(-yaw), Math.cos(-yaw)) * Math.min(1, dt * 3);
    else {
      yaw -= (spinStick.x + (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0)) * dt * 2.2;
      tilt = THREE.MathUtils.clamp(tilt + spinStick.y * dt * .9, .32, 1.15);
    }
    // on the carousel the view rides along, outside her and under the roof; the world goes round
    const view = seat ? Math.atan2(p.x - ca.x, p.z - ca.z) + .35 + yaw : yaw, high = seat ? p.y + .7 : .8;
    const el = quests.game ? .64 : seat ? tilt * .45 : tilt, level = back * Math.cos(el);
    for (const o of turning) o.rotation.y = view;
    if (ca?.sign) ca.sign.visible = !seat;
    look.set(HOME + cx2, high, cz2);
    camGoal.set(HOME + cx2 + Math.sin(view) * level, high + back * Math.sin(el), cz2 + Math.cos(view) * level);
    return { look, position: camGoal, far: back };
  }

  // at the shut gate: say what opens it
  const gateText = () => `Most otworzy się po ${STREAK} dniach nauki z rzędu. Masz teraz: ${journey().state().streak}.`;
  function knock(p) {
    const at = !open && Math.hypot(p.x, p.z + 29.3) < 3.2;
    if (at && !told) { $('walkHint').textContent = gateText(); hud('🔒 Brama do nowej krainy'); quests.gate(); }
    else if (!at && told && !quests.game && !game) hud(title());
    told = at;
  }

  // ---------- controls ----------
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new V(0, 1, 0), 0), hit = new V();
  const point = e => {
    const r = world.canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), world.camera);
    // a tap on an answer's sign means its pad, not the ground behind it
    const pad = quests.game?.station.pads.find(q => ray.intersectObject(q.group, true).length);
    if (pad) goal.set(pad.x, 0, pad.z);
    else {
      if (!ray.ray.intersectPlane(ground, hit)) return;
      goal.set(hit.x - HOME, 0, hit.z);
    }
    keep(goal, open);
    hasGoal = true; stuck = 0; best = Math.hypot(goal.x - hero.position.x, goal.z - hero.position.z);
  };
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  world.canvas.addEventListener('pointerdown', e => {
    if (!active) return;
    if (e.isPrimary) fingers.clear();               // a finger whose lifting we never heard of
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); $('walkMap').hidden = true;
    if (fingers.size > 1) { held = null; hasGoal = false; spread = apart(); return; }   // a pinch is not a tap to walk to
    held = e.pointerId; point(e);
  });
  world.canvas.addEventListener('pointermove', e => {
    if (!active || !fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size > 1) { const d = apart(); if (d > 10 && spread > 10) zoomTo(zoom * spread / d); spread = d; }
    else if (e.pointerId === held) point(e);         // or drag the finger along
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { fingers.delete(e.pointerId); if (e.pointerId === held) held = null; });
  world.canvas.addEventListener('wheel', e => { if (!active) return; e.preventDefault(); zoomTo(zoom * Math.exp(e.deltaY * .001)); }, { passive: false });
  // Safari would otherwise enlarge the whole page
  for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => { if (active) e.preventDefault(); }, { passive: false });
  world.canvas.style.touchAction = 'none';
  const pad = $('stick'), knob = pad.firstElementChild;
  let finger = null;
  const steer = e => {
    const r = pad.getBoundingClientRect(), half = r.width / 2;
    let x = (e.clientX - r.left - half) / (half * .7), y = (e.clientY - r.top - half) / (half * .7);
    const len = Math.hypot(x, y); if (len > 1) { x /= len; y /= len; }
    stick = len < .15 ? { x: 0, y: 0 } : { x, y };
    knob.style.transform = `translate(${x * half * .55}px,${y * half * .55}px)`;
  };
  const release = () => { finger = null; stick = { x: 0, y: 0 }; knob.style.transform = ''; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); finger = e.pointerId; try { pad.setPointerCapture(finger); } catch {} steer(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === finger) steer(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, release);
  // the second stick, on the right: sideways turns the view, up and down tips it
  const dial = $('turn'), dialKnob = dial.firstElementChild;
  let thumb = null;
  const swing = e => {
    const r = dial.getBoundingClientRect(), half = r.width / 2;
    let x = (e.clientX - r.left - half) / (half * .7), y = (e.clientY - r.top - half) / (half * .7);
    const len = Math.hypot(x, y); if (len > 1) { x /= len; y /= len; }
    spinStick = { x: Math.abs(x) < .18 ? 0 : x, y: Math.abs(y) < .35 ? 0 : y };
    dialKnob.style.transform = `translate(${x * half * .55}px,${y * half * .55}px)`;
  };
  const drop = () => { thumb = null; spinStick = { x: 0, y: 0 }; dialKnob.style.transform = ''; };
  dial.addEventListener('pointerdown', e => { e.preventDefault(); thumb = e.pointerId; try { dial.setPointerCapture(thumb); } catch {} swing(e); });
  dial.addEventListener('pointermove', e => { if (e.pointerId === thumb) swing(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) dial.addEventListener(type, drop);
  addEventListener('blur', drop);
  $('walkRide').onclick = ride;
  const leap = () => { if (active && !jump && frozen <= 0 && !land.toys.carousel?.riding) { jump = .001; sound.fx('jump'); } };
  $('jump').addEventListener('pointerdown', e => { e.preventDefault(); leap(); });
  addEventListener('keydown', e => {
    if (!active || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea')) return;
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); return leap(); }
    if (/^(w|a|s|d|q|e|arrow(up|down|left|right))$/.test(k)) { e.preventDefault(); keys.add(k); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => { keys.clear(); release(); });
  $('walkPlay').onclick = play;
  quests = createQuests({ $, journey, hud, freeze: s => { frozen = s; hasGoal = false; }, leap: () => jump ||= .001, done: () => $('walkPlay').hidden = false });
  $('walkGame').onclick = () => {
    const s = near; if (!s) return;
    dismount(); game = null; clearLetters(); $('walkPlay').hidden = true; hasGoal = false;
    hero.position.set(s.x, 0, s.z + 3.4); trail.length = 0;
    quests.begin(s);
  };
  $('walkSay').onclick = () => quests.again();
  $('walkMapBtn').onclick = () => { if ($('walkMap').hidden) fillMap(); $('walkMap').hidden = !$('walkMap').hidden; };
  $('walkShop').onclick = () => openShop();
  $('walkSchool').onclick = () => openSchool();
  // should a phone give up on the picture or the code fail, say so instead of standing still
  addEventListener('error', e => { if (active) $('walkHint').textContent = `Błąd: ${e.message}`; });
  world.canvas.addEventListener('webglcontextlost', () => { if (active) $('walkHint').textContent = 'Telefonowi zabrakło pamięci na obraz. Zamknij grę i otwórz ją jeszcze raz.'; });
  $('walkExit').onclick = () => square();

  // the Blender models come down on the first walk; without them the toy ones step in
  let fetching = false;
  async function start() {
    if (!garden) {
      if (fetching) return;
      fetching = true; reset(); hud('Koty już idą…'); $('walkHint').textContent = '';
      $('card').hidden = true; $('dock').hidden = true; $('walkUI').hidden = false;
      let gone = false; addEventListener('menuscreen', () => gone = true, { once: true });
      await loadModels(); fetching = false;
      if (gone || $('walkUI').hidden) return;
    }
    reset(); setCurrent(null); sound.hush();
    if (!garden) { build(); hero.position.set(0, 0, 4); }
    $('walkGame').hidden = true; $('walkRide').hidden = true; $('walkMap').hidden = true; $('walkSay').hidden = true;
    open = journey().state().best >= STREAK; river.open(open); told = false;
    if (!open) keep(hero.position, false);
    garden.visible = true; dressPet(); trail.length = 0;
    $('card').hidden = true; $('dock').hidden = true; $('walkUI').hidden = false;
    $('walkPlay').hidden = false; $('walkPlay').textContent = '🔤 Złap literki'; $('walkShop').hidden = true; $('walkSchool').hidden = true;
    hud(title()); $('walkHint').textContent = matchMedia('(pointer: coarse)').matches ? 'Zbieraj koty! Prawa gałka: chodzenie. Lewa: widok.' : 'Zbieraj koty! Kliknij, gdzie mam iść, albo użyj WASD. Q i E obracają.';
    if (tail.count === tail.total) $('walkHint').textContent = 'Wszystkie koty idą za Tobą!';
    active = true; world.roam(update);
  }

  function stop() {
    if (!active) return;
    dismount(); drop(); yaw = 0; active = false; game = null; clearLetters(); quests.stop(); held = null; fingers.clear(); keys.clear(); release(); hasGoal = false; frozen = 0; jump = 0; speed.set(0, 0, 0);
    garden.visible = false; $('walkUI').hidden = true;
    world.roam(null);
  }

  return { start, stop, travel, quests, get near() { return near; }, get active() { return active; }, get hero() { return hero; }, get blocks() { return blocks; } };
}
