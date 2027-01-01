// Living scenery: trees, lamps, flowers, a fountain, butterflies. Each builder that moves adds its
// own step to `moving`, a list the caller runs every frame.
import * as THREE from './lib/three.module.js';
import { felt, gloss, glow, mesh, cyl, rbox, paint, rnd } from './toys.js';
import { has, prop } from './models.js';

// put a Blender model down, turned and sized
export function place(parent, name, x, y, z, size = 1, turn = 0) {
  const g = prop(name); g.position.set(x, y, z); g.scale.setScalar(size); g.rotation.y = turn; parent.add(g); return g;
}
// the soft dark patch that makes a thing stand on the ground
let shade;
export function shadow(parent, x, z, w, d = w) {
  shade ??= new THREE.MeshBasicMaterial({ map: paint(64, 64, g => { const f = g.createRadialGradient(32, 32, 4, 32, 32, 32); f.addColorStop(0, 'rgba(10,8,30,.55)'); f.addColorStop(1, 'rgba(10,8,30,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false });
  const m = mesh(new THREE.PlaneGeometry(w * 2, d * 2), shade, x, .045, z, parent); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m;
}

// scenery balls need far fewer faces than faces do
const ball = (r, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 16, 12), mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m; };

// Joins the still parts of a model into one mesh for each look, so that a phone has far less to draw.
// A part marked `live` moves by itself and is left as it is.
export function bake(root) {
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert(), looks = new Map(), used = [];
  const visit = o => {
    if (o !== root && o.userData.live) return;
    if (o.isMesh && !o.isInstancedMesh && (o.material.isMeshStandardMaterial || o.material.isMeshBasicMaterial)) {
      const m = o.material;
      const key = [m.type, m.vertexColors, m.color.getHex(), m.roughness, m.metalness, m.emissive?.getHex(), m.emissiveIntensity, m.map?.uuid, m.bumpMap?.uuid, m.transparent, m.opacity, m.side, m.fog, m.toneMapped, o.castShadow].join();
      if (!looks.has(key)) looks.set(key, { material: m, cast: o.castShadow, parts: [] });
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      looks.get(key).parts.push(geo.applyMatrix4(back.clone().multiply(o.matrixWorld)));
      used.push(o);
    }
    o.children.forEach(visit);
  };
  visit(root);
  used.forEach(o => o.removeFromParent());
  for (const { material, cast, parts } of looks.values()) {
    const geo = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ...material.vertexColors ? [['color', 3]] : []]) {
      const all = new Float32Array(parts.reduce((n, p) => n + p.attributes.position.count * size, 0));
      let at = 0;
      for (const p of parts) {
        const a = p.attributes[name], count = p.attributes.position.count;
        if (a) for (let i = 0; i < count; i++) for (let k = 0; k < size; k++) all[at + i * size + k] = a.getComponent(i, k);   // unpacks small integers
        at += count * size;
      }
      geo.setAttribute(name, new THREE.BufferAttribute(all, size));
    }
    const m = mesh(geo, material, 0, 0, 0, root); m.castShadow = cast;
    parts.forEach(p => p.dispose());
  }
  return root;
}
const living = g => { g.userData.live = true; return g; };

const soft = () => paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
let dot;
const halo = (color, size, opacity, parent, x, y, z) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot ??= soft(), color, blending: THREE.AdditiveBlending, depthWrite: false, opacity }));
  s.position.set(x, y, z); s.scale.setScalar(size); parent.add(s); return s;
};
export { halo };
const group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

export function tree(parent, x, z, size, moving, colour) {
  const g = group(parent, x, 0, z); g.scale.setScalar(size);
  if (has('oak_crown')) {
    const kind = { apple: 'apple', '#e58fb0': 'blossom', '#4f9a5a': 'oak' }[colour] ?? ['oak', 'birch', 'oak', 'birch', 'blossom'][Math.floor(rnd() * 5)];
    const turn = rnd() * 6.283;
    place(g, kind + '_trunk', 0, 0, 0, 1, turn); shadow(g, 0, 0, .95);
    const crown = group(g, 0, 1.1, 0), phase = rnd() * 6;
    place(crown, kind + '_crown', 0, 0, 0, 1, kind === 'apple' ? 0 : turn); living(crown);
    moving.push(t => { crown.rotation.z = Math.sin(t * .9 + phase) * .03; crown.rotation.x = Math.sin(t * .7 + phase) * .018; });
    return g;
  }
  cyl(.13, .2, 1.2, felt('#7a5236'), 0, .6, 0, g, 10);
  const crown = group(g, 0, 1.1, 0), leaf = felt(colour ?? ['#4f9a5a', '#3f8a6a', '#6aa84f', '#e58fb0'][Math.floor(rnd() * 4)]);
  for (const [px, py, pz, r] of [[0, .55, 0, .66], [-.45, .3, .1, .42], [.46, .34, -.05, .45], [.08, 1.02, .05, .4]]) ball(r, leaf, px, py, pz, crown);
  for (let i = 0; i < 5; i++) ball(.07, felt('#ffd678'), -.5 + rnd(), .3 + rnd() * .7, .45 + rnd() * .15, crown);
  bake(living(crown));
  const phase = rnd() * 6;
  moving.push(t => { crown.rotation.z = Math.sin(t * .9 + phase) * .035; crown.rotation.x = Math.sin(t * .7 + phase) * .02; });
  return g;
}

export function lampPost(parent, x, z, moving) {
  const g = group(parent, x, 0, z), iron = gloss('#2a2038');
  if (has('lamp')) {
    place(g, 'lamp', 0, 0, 0); shadow(g, 0, 0, .4);
    ball(.13, glow('#ffd27a', 1.6), 0, 2.08, 0, g, 1, 1.15, 1).castShadow = false;
    const light = halo('#ffb347', 1.5, .55, g, 0, 2.08, 0), phase = rnd() * 6;
    moving.push(t => light.material.opacity = .5 + Math.sin(t * 2.3 + phase) * .08);
    return g;
  }
  cyl(.05, .09, 1.9, iron, 0, .95, 0, g, 10); cyl(.16, .2, .12, iron, 0, .06, 0, g, 12);
  ball(.17, glow('#ffd27a', 1.6), 0, 2.02, 0, g, 1, 1.15, 1).castShadow = false;
  mesh(new THREE.ConeGeometry(.24, .18, 16), iron, 0, 2.27, 0, g);
  const light = halo('#ffb347', 1.5, .55, g, 0, 2.02, 0), phase = rnd() * 6;
  moving.push(t => light.material.opacity = .5 + Math.sin(t * 2.3 + phase) * .08);
  return g;
}

// many small flowers drawn in two calls
export function flowers(parent, spots, moving) {
  const n = spots.length, heads = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 10, 8), felt('#ffffff'), n);
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(.015, .02, .22, 5), felt('#3f8a45'), n);
  const m = new THREE.Object3D(), c = new THREE.Color(), tall = spots.map(() => .8 + rnd() * .5);
  const place = t => spots.forEach(([x, z], i) => {
    const sway = Math.sin(t * 1.4 + x * 2 + z) * .025;
    m.position.set(x + sway, .23 * tall[i], z); m.scale.set(1, .75, 1); m.updateMatrix(); heads.setMatrixAt(i, m.matrix);
    m.position.set(x + sway / 2, .11 * tall[i], z); m.scale.set(1, tall[i], 1); m.updateMatrix(); stems.setMatrixAt(i, m.matrix);
  });
  spots.forEach((_, i) => heads.setColorAt(i, c.set(['#ff8fb8', '#ffd45e', '#f6f2ea', '#b98ad6', '#ff7a6b'][Math.floor(rnd() * 5)])));
  place(0);
  heads.frustumCulled = stems.frustumCulled = false;
  parent.add(stems, heads);
  let wait = 0;
  moving.push(t => { if (++wait % 2 === 0) { place(t); heads.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true; } });
}

// blades of grass in one call, round (0,0) of the parent, between two radii or two angles
export function tufts(parent, n, from, to, a0 = 0, a1 = Math.PI * 2, cx = 0, cz = 0) {
  if (!has('tuft')) return;
  const source = prop('tuft').children[0], grass = new THREE.InstancedMesh(source.geometry, source.material, n), m = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = a0 + rnd() * (a1 - a0), r = Math.sqrt(from * from + rnd() * (to * to - from * from));
    m.position.set(Math.cos(a) * r - cx, 0, Math.sin(a) * r - cz); m.rotation.y = rnd() * 6.283; m.scale.setScalar(.7 + rnd() * .8);
    m.updateMatrix(); grass.setMatrixAt(i, m.matrix);
  }
  grass.computeBoundingSphere();
  parent.add(grass);
}

// many of one Blender plant or stone in one call: [x, y, z, size] each
export function strew(parent, name, at) {
  if (!has(name)) return;
  const source = prop(name).children[0], all = new THREE.InstancedMesh(source.geometry, source.material, at.length), m = new THREE.Object3D();
  at.forEach(([x, y, z, size = 1], i) => { m.position.set(x, y, z); m.rotation.y = rnd() * 6.283; m.scale.setScalar(size); m.updateMatrix(); all.setMatrixAt(i, m.matrix); });
  all.computeBoundingSphere();
  parent.add(all);
}

export function butterflies(parent, n, area, moving) {
  for (let i = 0; i < n; i++) {
    const g = living(group(parent, 0, 0, 0)), colour = felt(['#ff8fb8', '#ffd45e', '#5fd0ff', '#c9a0ff'][i % 4], { side: THREE.DoubleSide });
    const wings = [-1, 1].map(s => { const w = group(g, 0, 0, 0); mesh(new THREE.CircleGeometry(.09, 12), colour, s * .085, 0, 0, w).rotation.x = -Math.PI / 2; return w; });
    ball(.025, felt('#2a2038'), 0, 0, 0, g, 1, 1, 2.6);
    const [cx, cz, rx, rz] = area, a = rnd() * 6, speed = .25 + rnd() * .3;
    moving.push(t => {
      const u = t * speed + a;
      g.position.set(cx + Math.sin(u) * rx * (.5 + (i % 3) * .25), 1.2 + Math.sin(u * 2.7) * .35, cz + Math.sin(u * 1.6 + i) * rz);
      g.rotation.y = Math.atan2(Math.cos(u), Math.cos(u * 1.6 + i));
      wings.forEach((w, k) => w.rotation.z = (k ? 1 : -1) * Math.sin(t * 16 + i) * .9);
    });
  }
}

export function fireflies(parent, n, [cx, cz, rx, rz], moving) {
  const base = Array.from({ length: n }, () => [cx + (rnd() - .5) * 2 * rx, .3 + rnd() * 2.6, cz + (rnd() - .5) * 2 * rz, rnd() * 6]);
  const pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot ??= soft(), color: '#ffe79a', size: .17, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false; parent.add(points);
  moving.push(t => {
    base.forEach(([x, y, z, a], i) => pos.set([x + Math.sin(t * .6 + a) * .35, y + Math.sin(t * .9 + a * 2) * .25, z + Math.cos(t * .5 + a) * .35], i * 3));
    geo.attributes.position.needsUpdate = true;
  });
}

export function fountain(parent, x, z, size, moving) {
  const g = group(parent, x, 0, z); g.scale.setScalar(size);
  const stone = felt('#cfc3d8'), water = gloss('#5fc4e8', { transparent: true, opacity: .85 });
  cyl(1, 1.1, .34, stone, 0, .17, 0, g); mesh(new THREE.TorusGeometry(.98, .08, 10, 48), stone, 0, .36, 0, g).rotation.x = Math.PI / 2;
  cyl(.92, .92, .06, water, 0, .34, 0, g);
  cyl(.12, .18, .75, stone, 0, .7, 0, g, 16); cyl(.45, .25, .18, stone, 0, 1.1, 0, g); cyl(.4, .4, .04, water, 0, 1.2, 0, g);
  ball(.11, stone, 0, 1.32, 0, g);
  const n = 90, pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const drops = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot ??= soft(), color: '#cdf3ff', size: .13 * size, transparent: true, depthWrite: false }));
  drops.frustumCulled = false; g.add(drops);
  moving.push(t => {
    for (let i = 0; i < n; i++) {
      const k = (t * .7 + i / n * 7.3) % 1, a = i * 2.4;
      pos.set([Math.cos(a) * k * .75, 1.38 + k * 1.5 - k * k * 2.55, Math.sin(a) * k * .75], i * 3);
    }
    geo.attributes.position.needsUpdate = true;
  });
}

export function clouds(parent, n, moving) {
  for (let i = 0; i < n; i++) {
    const g = living(group(parent, 0, 9 + rnd() * 5, -28 - rnd() * 10)), m = new THREE.MeshBasicMaterial({ color: '#8d86bd', fog: false, transparent: true, opacity: .55, depthWrite: false });
    for (let k = 0; k < 5; k++) ball(.9 + rnd() * .6, m, k * 1.1 - 2.2, rnd() * .5, 0, g, 1, .6, .5).castShadow = false;
    bake(g);
    const start = i * 60 / n + rnd() * 6;
    moving.push(t => g.position.x = (start + t * .35) % 60 - 30);
  }
}

export function smoke(parent, x, y, z, moving) {
  const puffs = Array.from({ length: 4 }, () => halo('#c9c2e8', .5, 0, parent, x, y, z));
  moving.push(t => puffs.forEach((p, i) => {
    const k = (t * .22 + i / 4) % 1;
    p.position.set(x + Math.sin(k * 5) * .15 + k * .4, y + k * 1.5, z); p.scale.setScalar(.25 + k * .6); p.material.opacity = (1 - k) * .28;
  }));
}

export function yarn(parent, x, z, colour, r = .24) {
  const g = living(group(parent, x, r, z));
  ball(r, felt(colour), 0, 0, 0, g);
  for (const [a, b] of [[0, 0], [1.2, .5], [.5, 1.6], [2, 1]]) mesh(new THREE.TorusGeometry(r * 1.005, r * .06, 6, 24), felt(colour), 0, 0, 0, g).rotation.set(a, b, 0);
  return bake(g);
}

// what surrounds the school square
export function dressSquare(place, moving) {
  const square = group(place, 0, 0, 0);
  tree(square, -3.45, -1.9, 1.05, moving, '#4f9a5a'); tree(square, 3.5, -2, 1.1, moving, '#e58fb0');
  tree(square, -5.3, -3.2, 1.3, moving); tree(square, 5.4, -3.1, 1.25, moving);
  lampPost(square, -2.55, -1.25, moving); lampPost(square, 2.55, -1.25, moving);
  const beds = [];
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) beds.push([s * (.75 + rnd() * 1.6), -2.35 + rnd() * .4]);
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) beds.push([s * (2.7 + rnd() * 1.6), -.9 + rnd() * 1.5]);
  flowers(square, beds, moving);
  fountain(square, -4.3, -.2, .8, moving);
  rbox(.34, .8, .34, felt('#8c3f5c'), 1.1, 3.75, -3.2, square); smoke(square, 1.1, 4.3, -3.2, moving);
  butterflies(square, 5, [0, -.6, 3, 1.2], moving);
  fireflies(square, 45, [0, -1, 5, 2], moving);
  clouds(square, 5, moving);
  const ballOfYarn = yarn(square, -1, 1.25, '#e8646e', .16);
  moving.push(t => { ballOfYarn.position.x = -1 + Math.sin(t * .5) * .45; ballOfYarn.rotation.z = -Math.sin(t * .5) * .45 / .16; });
  bake(square);
}

// hanging lamps and toys in the Cat Shop
export function dressShop(place, moving) {
  const shop = group(place, 0, 0, 0);
  for (let i = 0; i < 14; i++) ball(.23, felt(i % 2 ? '#f6e7cf' : '#e8646e'), -2.86 + i * .44, 3.08, -1.5, shop, 1, .75, .5);
  for (const [i, x] of [-2.2, -1.1, 1.1, 2.2].entries()) {
    const g = living(group(shop, x, 3.05, -1.1));
    cyl(.008, .008, .5, gloss('#2a2038'), 0, -.25, 0, g, 6);
    ball(.14, glow(['#ffd678', '#ff8fb8', '#5fd0ff', '#8fe0a0'][i], 1.3), 0, -.58, 0, g).castShadow = false;
    halo('#ffd27a', .8, .35, g, 0, -.58, 0);
    moving.push(t => g.rotation.z = Math.sin(t * 1.3 + i * 1.7) * .09);
  }
  yarn(shop, -2.4, .1, '#5fb4d9'); yarn(shop, -2.05, .5, '#f0b429', .18); yarn(shop, 2.35, .3, '#b98ad6', .28);
  const coin = living(group(shop, 2.2, 1.6, -.9));
  cyl(.24, .24, .06, gloss('#f3b51f', { metalness: .6 }), 0, 0, 0, coin, 32).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(.17, .025, 8, 32), gloss('#fff0b0'), 0, 0, .035, coin);
  moving.push(t => { coin.rotation.y = t * 2; coin.position.y = 1.6 + Math.sin(t * 2) * .09; });
  fireflies(shop, 24, [0, -.6, 3, 1], moving);
  bake(shop);
}
