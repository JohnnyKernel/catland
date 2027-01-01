// The wide part of Catland: eight places with a game each, and things to play with on the way.
// Every place is a group of its own, so that the ones far off cost nothing to draw.
import * as THREE from './lib/three.module.js';
import { felt, gloss, glow, mesh, ball, cyl, rbox, sign, rnd, fish } from './toys.js';
import * as deco from './decor.js';
import { has } from './models.js';

export const RIM = 30, FAR = 21;
// the river runs round Catland; over the bridge to the north lies a new island
export const RIVER = [30.9, 35.2], ISLE = { x: 0, z: -50, r: 13.8 }, BRIDGE = { w: 1.15, from: -29.2, to: -36.8 };
const PADS = [[-1.75, 1], [0, 1], [1.75, 1]];
export const NOTES = [[-1.25, -.1, '#e8646e', 523], [1.25, -.1, '#5fb4d9', 659], [-1.25, 2.3, '#ffd45e', 784], [1.25, 2.3, '#8fe0a0', 1047]];

const PLACES = [
  ['sad', 'Sad liczb', '🍎', 22.5, '#d9534f'], ['mlyn', 'Młyn mnożenia', '🌀', 67.5, '#f0b429'],
  ['zegar', 'Wieża zegarowa', '🕒', 112.5, '#8c6fd0'], ['kram', 'Kramik z monetami', '🪙', 157.5, '#e8862f'],
  ['polana', 'Polana zwierząt', '🦉', 202.5, '#5a9e5a'], ['paryz', 'Mały Paryż', '🗼', 247.5, '#4a6fd0'],
  ['port', 'Angielski port', '⛵', 292.5, '#2f9fb0'], ['nuty', 'Grająca polana', '🎵', 337.5, '#c85a9a'],
];
// beyond the bridge: [id, name, icon, x, z, colour]
const NEW = [
  ['ciagi', 'Zamek liczb', '🏰', -7, -45, '#4a6fd0'], ['orto', 'Wielka Księga', '📖', 7, -45, '#b0485c'],
  ['sylaby', 'Domek sylab', '🍄', -6, -56, '#d9534f'], ['kosmos', 'Obserwatorium', '🔭', 6, -56, '#6f5fc0'],
];
const HIGH = { mlyn: 5.5, zegar: 6.6, paryz: 5.9, polana: 5.6, kram: 4.2, ciagi: 5.7, orto: 4.2, sylaby: 4.5, kosmos: 5 };

const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const live = (parent, x, y, z) => { const g = group(parent, x, y, z); g.userData.live = true; return g; };
const cone = (r, h, mat, x, y, z, parent, n = 12) => mesh(new THREE.ConeGeometry(r, h, n), mat, x, y, z, parent);
const ring = (r, t, mat, x, y, z, parent) => { const m = mesh(new THREE.TorusGeometry(r, t, 8, 40), mat, x, y, z, parent); m.rotation.x = Math.PI / 2; return m; };

// the Blender building of a place, with its shadow; false where the models did not arrive
const stand = (g, name, x, z, r, size = 1) => { if (!has(name)) return false; deco.place(g, name, x, 0, z, size); deco.shadow(g, x, z, r); return true; };

function pine(parent, x, z, s) {
  if (stand(parent, 'pine', x, z, .9 * s, s)) return;
  cyl(.12 * s, .16 * s, .6 * s, felt('#6b4a32'), x, .3 * s, z, parent, 7);
  cone(.8 * s, 1.3 * s, felt('#2f6a55'), x, 1.1 * s, z, parent, 9); cone(.6 * s, 1.1 * s, felt('#3f8a6a'), x, 1.8 * s, z, parent, 9);
}

// the landmark of each place, standing behind its answer pads
const BUILD = {
  sad(g, solid, moving) {
    for (const [x, z, s] of [[0, -3.6, 1.7], [-3.4, -2.4, 1.15], [3.4, -2.4, 1.2]]) {
      deco.tree(g, x, z, s, moving, has('apple_crown') ? 'apple' : '#4f9a5a'); solid(x, z, .5 * s);
      if (!has('apple_crown')) for (let i = 0; i < 9; i++) ball(.12 * s, gloss('#d9373f'), x + (rnd() - .5) * 1.1 * s, (1.5 + rnd() * .8) * s, z + .62 * s + rnd() * .1, g);
    }
    for (const x of [-1.5, 1.5]) { cyl(.45, .34, .4, felt('#b98a50'), x, .2, -2.2, g, 14); for (let i = 0; i < 5; i++) ball(.14, gloss('#d9373f'), x + (rnd() - .5) * .5, .46, -2.2 + (rnd() - .5) * .4, g); solid(x, -2.2, .45); }
  },
  mlyn(g, solid, moving) {
    const built = stand(g, 'mill', 0, -3.6, 2.4);
    if (!built) { cyl(.9, 1.35, 3.2, felt('#e9d5b0'), 0, 1.6, -3.6, g, 16); cone(1.25, 1.1, felt('#a8455c'), 0, 3.75, -3.6, g, 16); }
    const sails = live(g, 0, 2.7, -2.3);
    if (built) deco.place(sails, 'sails', 0, 0, 0);
    else for (let i = 0; i < 4; i++) { const arm = group(sails); arm.rotation.z = i * Math.PI / 2; rbox(.12, 1.9, .06, felt('#7a5236'), 0, .95, 0, arm, .02); rbox(.5, 1.3, .03, felt('#f6e7cf'), .28, 1.2, 0, arm, .02); }
    if (!built) ball(.16, felt('#5a3550'), 0, 0, .06, sails);
    moving.push(t => sails.rotation.z = -t * .7);
    solid(0, -3.6, 1.4);
    for (const x of [-2.8, 2.8]) { if (!built) cyl(.5, .5, .9, felt('#d8b45a'), x, .45, -2.6, g, 14).rotation.z = Math.PI / 2; solid(x, -2.6, .55); }
  },
  zegar(g, solid, moving, out) {
    if (!stand(g, 'clocktower', 0, -3.6, 2)) { rbox(1.9, 3.4, 1.3, felt('#8f7ab0'), 0, 1.7, -3.6, g, .12); cone(1.5, 1.4, felt('#453a6c'), 0, 4.1, -3.6, g, 4).rotation.y = Math.PI / 4; }
    mesh(new THREE.CircleGeometry(.78, 40), new THREE.MeshBasicMaterial({ color: '#fff6e0', toneMapped: false }), 0, 2.4, -2.93, g);
    mesh(new THREE.TorusGeometry(.8, .07, 8, 40), felt('#f0b429'), 0, 2.4, -2.93, g);
    for (let i = 1; i <= 12; i++) { const a = i / 12 * 6.283, n = sign(String(i), .2, .2); n.position.set(Math.sin(a) * .6, 2.4 + Math.cos(a) * .6, -2.91); g.add(n); }
    const hand = (len, wide, colour) => { const h = live(g, 0, 2.4, -2.88); rbox(wide, len, .03, gloss(colour), 0, len / 2 - .05, 0, h, .01); return h; };
    const small = hand(.38, .09, '#2d1a3e'), big = hand(.56, .055, '#c8385a');
    out.clock = h => { small.rotation.z = -h / 12 * 6.283; big.rotation.z = -(h % 1) * 6.283; };
    out.clock(3);
    ball(.07, gloss('#2d1a3e'), 0, 2.4, -2.84, g);
    solid(0, -3.6, 1.2);
    for (const x of [-2.8, 2.8]) { deco.lampPost(g, x, -2.4, moving); solid(x, -2.4, .25); }
  },
  kram(g, solid, moving) {
    if (!stand(g, 'shop', 0, -3, 2.1)) {
    rbox(3, .9, .9, felt('#a8713f'), 0, .45, -3, g);
    for (const x of [-1.4, 1.4]) cyl(.06, .06, 2.4, felt('#7a5236'), x, 1.2, -3.35, g, 8);
    for (let i = 0; i < 8; i++) rbox(.4, .08, 1.3, felt(i % 2 ? '#f6e7cf' : '#e8862f'), -1.4 + i * .4, 2.45, -3, g, .03).rotation.x = .25;
    for (let i = 0; i < 9; i++) ball(.17, felt(['#e8646e', '#8fcf6a', '#ffd45e'][i % 3]), -1.2 + i * .3, 1.08, -2.9, g);
    }
    const coin = live(g, 0, 3.4, -3);
    cyl(.45, .45, .1, gloss('#f3b51f', { metalness: .6 }), 0, 0, 0, coin, 28).rotation.x = Math.PI / 2; mesh(new THREE.TorusGeometry(.32, .04, 8, 28), gloss('#fff0b0'), 0, 0, .06, coin);
    moving.push(t => { coin.rotation.y = t * 1.6; coin.position.y = 3.4 + Math.sin(t * 2) * .12; });
    solid(-.9, -3, .8); solid(.9, -3, .8);
  },
  polana(g, solid, moving) {
    solid(0, -3.6, .65);
    if (!stand(g, 'owltree', 0, -3.6, 2.2)) {
    cyl(.45, .65, 2.2, felt('#7a5236'), 0, 1.1, -3.6, g, 12);
    ball(1.3, felt('#4f9a5a'), 0, 3, -3.7, g); ball(.9, felt('#3f8a6a'), -1, 2.6, -3.6, g); ball(.9, felt('#6aa84f'), 1, 2.7, -3.6, g);
    mesh(new THREE.CircleGeometry(.3, 20), felt('#2a1a14'), 0, 1.55, -3.04, g);
    }
    ball(.2, felt('#b58a60'), 0, 1.5, -3.02, g, 1, 1.2, .6); for (const s of [-1, 1]) { ball(.07, glow('#ffd45e', 1), s * .08, 1.57, -2.89, g); ball(.03, gloss('#111'), s * .08, 1.57, -2.83, g); }
    // a hedgehog, a frog and toadstools
    ball(.34, felt('#8a6a50'), -2.3, .26, -2.3, g, 1.2, .8, 1); for (let i = 0; i < 24; i++) cone(.05, .2, felt('#4a3426'), -2.3 + (rnd() - .5) * .6, .45 + rnd() * .1, -2.3 + (rnd() - .5) * .4, g, 5); ball(.14, felt('#d8b490'), -1.9, .2, -2.2, g);
    const frog = live(g, 2.3, 0, -2.3); ball(.3, felt('#6fbf4a'), 0, .22, 0, frog, 1.2, .8, 1); for (const s of [-1, 1]) { ball(.1, felt('#6fbf4a'), s * .17, .45, .14, frog); ball(.05, gloss('#111'), s * .17, .47, .22, frog); }
    moving.push(t => frog.position.y = Math.max(0, Math.sin(t * 2.4)) * .35);
    for (const [x, z] of [[-3.4, -1], [3.5, -1.2], [1.4, -2.8], [-1.3, -2.9]]) { cyl(.07, .09, .26, felt('#f6e7cf'), x, .13, z, g, 8); ball(.2, felt('#d9373f'), x, .3, z, g, 1, .65, 1); }
    solid(-2.3, -2.3, .45); solid(2.3, -2.3, .4);
  },
  paryz(g, solid, moving) {
    const iron = felt('#8b6f57');
    if (!stand(g, 'eiffel', 0, -3.6, 1.6)) {
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = cyl(.09, .15, 1.9, iron, x * .72, .9, -3.6 + z * .72, g, 6); leg.rotation.set(-z * .24, 0, x * .24); }
    rbox(1.5, .14, 1.5, iron, 0, 1.75, -3.6, g, .04); cyl(.22, .55, 1.6, iron, 0, 2.6, -3.6, g, 4); rbox(.6, .1, .6, iron, 0, 3.4, -3.6, g, .03); cyl(.05, .2, 1.1, iron, 0, 4, -3.6, g, 4); ball(.09, glow('#ffd27a', 1.6), 0, 4.6, -3.6, g);
    }
    solid(0, -3.6, 1.1);
    ['#2f4fb0', '#f6f2ea', '#d9373f'].forEach((c, i) => rbox(.24, .5, .03, felt(c), 2.35 + i * .24, 1.9, -2.6, g, .01));
    cyl(.035, .035, 2.2, felt('#7a5236'), 2.2, 1.1, -2.6, g, 6); solid(2.2, -2.6, .2);
    cyl(.34, .34, .06, felt('#f6e7cf'), -2.4, .7, -2.4, g, 18); cyl(.05, .08, .7, iron, -2.4, .35, -2.4, g, 8); ball(.14, felt('#d99a4a'), -2.4, .8, -2.4, g, 1.9, .7, .8); solid(-2.4, -2.4, .4);
    ['#2f4fb0', '#f6f2ea', '#d9373f'].forEach((c, i) => { const b = live(g, -2.9 + i * .5, 2.4, -3.2); ball(.26, gloss(c), 0, 0, 0, b, 1, 1.2, 1); cyl(.006, .006, 1.6, gloss('#2a2038'), 0, -1.1, 0, b, 4); moving.push(t => b.position.y = 2.4 + Math.sin(t * 1.5 + i * 2) * .14); });
  },
  port(g, solid, moving) {
    const sea = cyl(2.6, 2.6, .05, gloss('#3f8fc0', { roughness: .15 }), 1.9, .02, -3.9, g, 32); sea.scale.z = .6;
    if (!stand(g, 'lighthouse', -2.2, -3.4, 1.5)) {
    for (let i = 0; i < 5; i++) cyl(.55 - i * .05, .6 - i * .05, .6, felt(i % 2 ? '#f6e7cf' : '#d9373f'), -2.2, .3 + i * .6, -3.4, g, 16);
    cyl(.24, .24, .34, glow('#ffd27a', 1.5), -2.2, 3.15, -3.4, g, 12); cone(.44, .45, felt('#453a6c'), -2.2, 3.55, -3.4, g);
    }
    solid(-2.2, -3.4, .7); solid(1.9, -3.7, 1.7);
    const boat = live(g, 1.9, .2, -3.7);
    rbox(1.7, .36, .7, felt('#a8713f'), 0, .1, 0, boat, .18); cyl(.035, .035, 1.6, felt('#7a5236'), 0, 1, 0, boat, 6);
    const sail = cone(.6, 1.3, felt('#f6f2ea'), .32, 1.05, 0, boat, 3); sail.scale.z = .12;
    moving.push(t => { boat.position.y = .2 + Math.sin(t * 1.4) * .08; boat.rotation.z = Math.sin(t * 1.1) * .07; });
  },
  ciagi(g, solid, moving) {
    stand(g, 'castle', 0, -3.6, 2.6); solid(-1.65, -3.6, .75); solid(0, -3.7, 1); solid(1.65, -3.6, .75);
  },
  orto(g, solid) { stand(g, 'bigbook', 0, -3.6, 2.1); solid(-.8, -3.6, 1); solid(.8, -3.6, 1); solid(1.8, -2.9, .4); },
  sylaby(g, solid, moving) {
    stand(g, 'mushroom', 0, -3.6, 2.2); solid(0, -3.6, 1.35); solid(-1.6, -3.1, .45); solid(1.65, -3.2, .4);
    deco.smoke(g, .5, 3.7, -4, moving);
  },
  kosmos(g, solid, moving) {
    stand(g, 'observatory', 0, -3.6, 2.1); solid(0, -3.6, 1.55);
    const moon = live(g, 0, 3.4, -3.6);
    ball(.22, glow('#fff0b0', .8), 2.1, 0, 0, moon); ball(.14, gloss('#e8862f'), -2.1, .5, 0, moon); mesh(new THREE.TorusGeometry(.23, .025, 6, 24), glow('#ffd45e', .6), -2.1, .5, 0, moon).rotation.x = 1.2;
    moving.push(t => moon.rotation.y = t * .5);
  },
  nuty(g, solid, moving) {
    for (let i = 0; i < 7; i++) rbox(.42, 2.4 - i * .2, .2, gloss(['#e8646e', '#e8862f', '#ffd45e', '#8fe0a0', '#5fb4d9', '#6f7fe0', '#b98ad6'][i]), -1.65 + i * .55, (2.4 - i * .2) / 2 + .3, -3.6, g, .09);
    rbox(4.2, .14, .3, felt('#7a5236'), 0, .25, -3.6, g, .05); solid(-1, -3.6, .8); solid(1, -3.6, .8);
    for (let i = 0; i < 3; i++) {
      const n = live(g, -2.4 + i * 2.4, 3.2, -3);
      ball(.17, glow('#ffd45e', .9), 0, 0, 0, n, 1.25, .9, 1); rbox(.05, .7, .05, glow('#ffd45e', .9), .18, .34, 0, n, .02); rbox(.28, .14, .05, glow('#ffd45e', .9), .3, .65, 0, n, .03);
      moving.push(t => { n.position.y = 3.2 + Math.sin(t * 2 + i * 2) * .2; n.rotation.z = Math.sin(t * 1.3 + i) * .2; });
    }
  },
};

export function buildLand(garden, moving, addSolid) {
  const zones = [], stations = [];
  const zone = (x, z) => { const g = group(garden, x, 0, z), own = []; zones.push({ g, x, z, moving: own }); return { g, own, solid: (sx, sz, r) => addSolid(x + sx, z + sz, r) }; };

  const all = [...PLACES.map(([id, name, icon, angle, colour]) => ({ id, name, icon, colour, a: angle / 180 * Math.PI })), ...NEW.map(([id, name, icon, x, z, colour]) => ({ id, name, icon, colour, x, z }))];
  for (const { id, name, icon, colour, a, x = Math.cos(a) * FAR, z = Math.sin(a) * FAR } of all) {
    const { g, own, solid } = zone(x, z), over = a === undefined;
    const st = { id, name, icon, x, z, over, pads: [], clock: null };
    cyl(4.4, 4.4, .03, felt('#7d6f94'), 0, .012, -.4, g, 40);
    BUILD[id](g, solid, own, st);
    const title = sign(name, 2.9, .52, colour, '#fff6e0'); title.position.set(0, HIGH[id] ?? 4.9, -3); g.add(title);
    for (const [px, pz, tint, tone] of id === 'nuty' ? NOTES : PADS.map(p => [...p, '#f6e7cf'])) {
      const pad = live(g, px, 0, pz), top = felt(tint);
      cyl(.72, .78, .1, top, 0, .06, 0, pad, 24); ring(.74, .06, felt(colour), 0, .12, 0, pad);
      st.pads.push({ x: x + px, z: z + pz, group: pad, top, tone, label: null });
    }
    stations.push(st);
    if (over) zones[zones.length - 1].over = id;
    deco.bake(g);
    // stepping stones from the old garden, or from the end of the bridge
    const way = [];
    if (over) for (let i = 1; i < 12; i++) { const k = i / 12, tx = x, tz = z + 3.2; if (Math.hypot((tx) * k, (tz + 37) * k) < Math.hypot(tx, tz + 37) - 1.5) way.push([tx * k, -37 + (tz + 37) * k]); }
    else for (let r = 12.6; r < FAR - 4.6; r += 1) way.push([Math.cos(a) * r, Math.sin(a) * r]);
    for (const [wx, wz] of way) {
      const sx = wx + (rnd() - .5) * .3, sz = wz + (rnd() - .5) * .3;
      if (has('stone')) deco.place(garden, 'stone', sx, 0, sz, .95 + rnd() * .2, rnd() * 6);
      else cyl(.34, .38, .05, felt('#bcaec6'), sx, .02, sz, garden, 9);
    }
  }

  // things to play with
  const toys = {};
  {
    const { g, solid } = zone(FAR + 2, 0);
    cyl(1.3, 1.3, .1, gloss('#453a6c'), 0, .42, 0, g, 28); ring(1.3, .14, felt('#e8646e'), 0, .46, 0, g);
    for (let i = 0; i < 6; i++) cyl(.07, .07, .42, felt('#c9c2d6'), Math.cos(i) * 1.15, .2, Math.sin(i) * 1.15, g, 8);
    const s = sign('Trampolina', 1.9, .4); s.position.set(0, 2.2, -1.8); g.add(s); cyl(.05, .05, 2, felt('#7a5236'), 0, 1, -1.82, g, 6); solid(0, -1.8, .2);
    deco.bake(g); toys.trampoline = { x: FAR + 2, z: 0, r: 1.15 };
  }
  {
    const { g, own, solid } = zone(-FAR - 2, 0), spin = live(g, 0, 0, 0);
    cyl(2.3, 2.4, .2, felt('#f6e7cf'), 0, .1, 0, spin, 32); cyl(.14, .14, 3, gloss('#f0b429'), 0, 1.6, 0, spin, 12);
    cone(2.6, 1, felt('#d9373f'), 0, 3.5, 0, spin, 16); ball(.18, gloss('#f0b429'), 0, 4.1, 0, spin);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.283, x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75;
      cyl(.04, .04, 2.8, gloss('#f0b429'), x, 1.55, z, spin, 8);
      const horse = group(spin, x, .9, z); horse.rotation.y = -a;
      ball(.24, felt(['#5fb4d9', '#ff8fb8', '#8fe0a0'][i % 3]), 0, 0, 0, horse, .8, .9, 1.4); ball(.15, felt('#f6e7cf'), 0, .24, .34, horse);
      own.push(t => horse.position.y = .9 + Math.sin(t * 3 + i) * .18);
    }
    own.push(t => spin.rotation.y = -t * .5);
    deco.bake(g); solid(0, 0, .3);
    toys.carousel = { x: -FAR - 2, z: 0, r: 2.3 };
  }
  {
    const { g, own } = zone(0, FAR + 2), up = live(g, 0, 3.6, 0);
    ball(1.3, felt('#e8646e'), 0, 1.1, 0, up, 1, 1.15, 1); for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(1.31, .05, 6, 32), felt('#ffd45e'), 0, 1.1, 0, up).rotation.y = i * Math.PI / 4;
    rbox(.8, .55, .8, felt('#a8713f'), 0, -.7, 0, up, .12); for (const s of [-1, 1]) cyl(.012, .012, .8, gloss('#2a2038'), s * .35, -.1, 0, up, 4);
    own.push(t => { up.position.y = 3.9 + Math.sin(t * .6) * .9; up.position.x = Math.sin(t * .23) * 1.4; });
  }

  // woods and flowers round the edge, in quarters
  for (let q = 0; q < 4; q++) {
    const mid = (q + .5) * Math.PI / 2, { g, own } = zone(Math.cos(mid) * 22, Math.sin(mid) * 22), beds = [];
    const local = (r, a) => [Math.cos(a) * r - g.position.x, Math.sin(a) * r - g.position.z];
    // a few pines on this side of the river, a wood on the far bank; the bridge stays in the open
    for (let i = 0; i < 7; i++) {
      const a = q * Math.PI / 2 + (i + .3 + rnd() * .4) / 7 * Math.PI / 2, [x, z] = local(27.6 + rnd() * 1.2, a), s = .8 + rnd() * .5;
      if (Math.abs(a - Math.PI * 1.5) < .24) continue;
      pine(g, x, z, s); addSolid(g.position.x + x, g.position.z + z, .45 * s);
    }
    for (let i = 0; i < 20; i++) {
      const a = q * Math.PI / 2 + (i + rnd()) / 20 * Math.PI / 2, [x, z] = local(36.4 + rnd() * 5, a);
      if (Math.abs(a - Math.PI * 1.5) < .46) continue;
      pine(g, x, z, 1 + rnd() * .9);
    }
    for (let i = 0; i < 110; i++) {
      const a = q * Math.PI / 2 + rnd() * Math.PI / 2, r = 13 + rnd() * 3.5;
      beds.push(local(r, a));
    }
    if (has('bush')) for (let i = 0; i < 9; i++) {
      // between the paths, never on them
      const a = q * Math.PI / 2 + Math.PI / 4 + (rnd() - .5) * .22 + (i % 3 - 1) * .02, [x, z] = local(13 + i * 1.6 + rnd(), a), rock = i % 4 === 3;
      deco.place(g, rock ? 'rock' : 'bush', x, 0, z, .8 + rnd() * .7, rnd() * 6);
      if (!rock) addSolid(g.position.x + x, g.position.z + z, .45);
    }
    deco.tufts(g, 450, 12.5, 29.5, q * Math.PI / 2, (q + 1) * Math.PI / 2, g.position.x, g.position.z);
    deco.flowers(g, beds, own); deco.butterflies(g, 3, [0, 0, 5, 5], own); deco.fireflies(g, 30, [0, 0, 7, 7], own);
    deco.bake(g);
  }

  // the edge of the new island
  {
    const { g, own } = zone(ISLE.x, ISLE.z), beds = [];
    for (let i = 0; i < 46; i++) {
      const a = i / 46 * 6.283, r = 14 + rnd() * .6;
      if (Math.abs(a - Math.PI / 2) < .42) continue;                       // the way from the bridge
      if (i % 3) pine(g, Math.cos(a) * r, Math.sin(a) * r, .8 + rnd() * .8);
      else deco.tree(g, Math.cos(a) * r, Math.sin(a) * r, 1 + rnd() * .5, own, '#e58fb0');
    }
    for (let i = 0; i < 110; i++) { const a = rnd() * 6.283, r = 10.5 + rnd() * 3; beds.push([Math.cos(a) * r, Math.sin(a) * r]); }
    deco.flowers(g, beds, own); deco.fireflies(g, 60, [0, 0, 10, 10], own); deco.butterflies(g, 5, [0, 0, 6, 6], own);
    for (const s of [-1, 1]) { deco.lampPost(g, s * 2, 11.6, own); addSolid(ISLE.x + s * 2, ISLE.z + 11.6, .25); }
    deco.tufts(g, 500, 0, 14.4);
    deco.bake(g);
  }

  // golden fish to find
  const treasures = Array.from({ length: 8 }, () => {
    const t = live(garden, 0, .8, 0), f = fish(3); f.scale.setScalar(1.7); t.add(f); deco.halo('#ffd45e', 1.3, .5, t, 0, 0, 0); return t;
  });

  return { zones, stations, toys, treasures };
}
