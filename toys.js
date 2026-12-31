// Characters and props of Catland, built from soft rounded shapes like wooden and felt toys.
import * as THREE from './lib/three.module.js';

const V = THREE.Vector3;
import { loaded, assemble, girlModel, mood } from './models.js';
let seed = 5;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// felt grain shared by everything soft
const grain = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), img = g.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) { const v = 100 + rnd() * 155; img.data.set([v, v, v, 255], i); }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
})();
export const felt = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .92, bumpMap: grain, bumpScale: .6, ...extra });
export const gloss = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .18, metalness: .1, ...extra });
export const glow = (color, i = 1.4) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: .5 });

export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent?.add(m); return m;
}
export const ball = (r, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 32, 24), mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m; };
export const cyl = (rt, rb, h, mat, x, y, z, parent, n = 32) => mesh(new THREE.CylinderGeometry(rt, rb, h, n), mat, x, y, z, parent);
export const capsule = (r, len, mat, x, y, z, parent) => mesh(new THREE.CapsuleGeometry(r, len, 8, 20), mat, x, y, z, parent);
export function rbox(w, h, d, mat, x, y, z, parent, r = .06) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI);
  s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const bev = Math.min(r, d / 4);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bev * 2, bevelThickness: bev, bevelSize: bev * .6, bevelOffset: -bev * .6, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -d / 2 + bev);
  return mesh(g, mat, x, y, z, parent);
}
const lathe = (points, mat, x, y, z, parent) => mesh(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), 40), mat, x, y, z, parent);

function eyes(head, y, z, dx, r) {
  return [-1, 1].map(s => {
    const e = new THREE.Group(); e.position.set(s * dx, y, z); head.add(e);
    ball(r, gloss('#17120f'), 0, 0, 0, e, 1, 1.2, .6);
    ball(r * .32, glow('#ffffff', .9), r * .3, r * .45, r * .6, e);
    return e;
  });
}

// pattern wraps a sphere: the face is at u = .75
function fur(kind, base, mark) {
  return paint(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = mark;
    if (kind === 'stripes') {
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse((i + .5) * w / 9, h * .06, 9, h * .26, (i % 2 - .5) * .2, 0, 7); g.fill(); }
      for (const u of [.57, .93, .07, .43]) for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(u * w, h * (.42 + k * .13), 34, 6, 0, 0, 7); g.fill(); }
    }
    if (kind === 'patches') for (const [u, v, r, c] of [[.68, .3, 62, mark], [.86, .55, 46, '#2b2220'], [.2, .4, 80, mark], [.4, .2, 55, '#2b2220'], [.05, .7, 60, '#2b2220']]) { g.fillStyle = c; g.beginPath(); g.ellipse(u * w, v * h, r, r * .8, 0, 0, 7); g.fill(); }
  });
}

export function cat(look) {
  return loaded() ? sitting(look) : toyCat(look);
}

// glasses and the collar are the same on both cats
function dressUp(head, body, glasses, scarf) {
  if (glasses) {
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(.13, .016, 8, 32), gloss('#d9a441', { metalness: .8 }), s * .18, .05, .5, head);
    cyl(.012, .012, .12, gloss('#d9a441', { metalness: .8 }), 0, .08, .505, head, 8).rotation.z = Math.PI / 2;
  }
  if (scarf) {
    mesh(new THREE.TorusGeometry(.23, .065, 12, 32), felt(scarf), 0, .93, .05, body).rotation.x = Math.PI / 2;
    rbox(.15, .34, .07, felt(scarf), .12, .76, .36, body).rotation.z = .18;
  }
}

// the Blender cat, sitting. `head` keeps the size and place of the toy one, for hats and glasses.
function sitting({ base, mark, kind = 'plain', belly = '#f6e7cf', size = 1, glasses = false, scarf = null }) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const part = assemble('cat', { base, mark: mark || base, belly, kind });
  body.add(part.sit, part.pawL, part.pawR, part.curl);
  const head = new THREE.Group(); head.position.set(0, 1.28, .04); body.add(head);
  const face = new THREE.Group(); face.scale.setScalar(1.22); face.add(part.head, part.face, part.mouth); head.add(face);
  part.mouth.scale.y = .01;
  dressUp(head, body, glasses, scarf);
  root.scale.setScalar(size);
  const phase = rnd() * 6, paws = [part.pawL, part.pawR], rest = paws.map(p => p.position.y);
  Object.assign(root.userData, { head, body, claw: 0 });
  root.userData.tick = (t, talking) => {
    // scratching: the front paws reach up and pull down in turn
    const claw = root.userData.claw;
    if (claw > 0) root.userData.claw = Math.max(0, claw - .025);
    const reach = Math.min(1, claw * 2);
    paws.forEach((p, i) => {
      p.rotation.x = -reach * (1.5 + Math.sin(t * 16 + i * Math.PI) * .35);
      p.position.y = rest[i] + reach * .22;
    });
    const hop = (t + phase * 2) % 11;
    body.position.y = hop < .5 && !claw && !mood.level ? Math.sin(hop * Math.PI * 2) * .16 : 0;
    // a grumbling cat hangs its head and lashes its tail
    head.rotation.x = talking ? 0 : mood.level * .26;
    part.curl.rotation.z = Math.sin(t * (1.6 + mood.level * 4) + phase) * (.09 + mood.level * .12);
    head.rotation.z = Math.sin(t * .7 + phase) * .05;
    head.position.y = 1.28 + (talking ? Math.abs(Math.sin(t * 9)) * .045 : Math.sin(t * 1.8 + phase) * .008);
    part.mouth.scale.y = talking ? .25 + Math.abs(Math.sin(t * 13)) * .8 : .01;
  };
  return root;
}

function toyCat({ base, mark, kind = 'plain', belly = '#f6e7cf', size = 1, glasses = false, scarf = null, plump = 1 }) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const coat = felt('#ffffff', { map: fur(kind, base, mark || base) }), plain = felt(base), pale = felt(belly);
  lathe([[0, 0], [.46, .03], [.55, .26], [.5, .55], [.34, .84], [.2, .98], [0, 1]], coat, 0, .04, 0, body).scale.set(plump, 1, plump);
  ball(.3, pale, 0, .46, .27 * plump, body, 1.05 * plump, 1.35, .8);
  const paws = [];
  for (const s of [-1, 1]) {
    ball(.19, plain, s * .34 * plump, .16, .26, body, 1, .85, 1.35);          // haunches and feet
    paws.push({ s, leg: capsule(.085, .34, plain, s * .17, .34, .44 * plump, body), toe: ball(.11, pale, s * .17, .1, .5 * plump, body, 1, .75, 1.2) });
  }
  const head = new THREE.Group(); head.position.set(0, 1.28, .04); body.add(head);
  ball(.46, coat, 0, 0, 0, head, 1.1, .95, .98);
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * .3, .34, 0); ear.rotation.z = -s * .36; head.add(ear);
    mesh(new THREE.ConeGeometry(.19, .34, 24), plain, 0, .08, 0, ear).scale.z = .55;
    mesh(new THREE.ConeGeometry(.11, .22, 24), felt('#e8939a'), 0, .06, .075, ear).scale.z = .4;
  }
  const lids = eyes(head, .05, .42, .18, .082);
  for (const s of [-1, 1]) ball(.11, pale, s * .085, -.13, .4, head, 1.1, .85, .85);
  ball(.045, gloss('#c4616a'), 0, -.075, .5, head, 1.3, .9, .8);
  const mouth = ball(.05, felt('#5a1f26'), 0, -.21, .41, head, 1.2, .15, .5);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const w = cyl(.004, .004, .34, gloss('#fff6e8'), s * .33, -.11 - i * .045, .38, head, 5);
    w.rotation.z = Math.PI / 2 + s * (i - 1) * .14; w.rotation.y = -s * .45; w.castShadow = false;
  }
  dressUp(head, body, glasses, scarf);
  const tail = [];
  let joint = new THREE.Group(); joint.position.set(.2, .14, -.42 * plump); body.add(joint);
  for (let i = 0; i < 7; i++) {
    ball(.11 - i * .006, i === 6 ? pale : plain, 0, 0, 0, joint, 1, 1.25, 1);
    const next = new THREE.Group(); next.position.set(.055, .12, -.02); joint.add(next); tail.push(joint); joint = next;
  }
  root.scale.setScalar(size);
  const phase = rnd() * 6;
  Object.assign(root.userData, { head, body, claw: 0 });
  root.userData.tick = (t, talking) => {
    // scratching: the front paws reach up and pull down in turn
    const claw = root.userData.claw;
    if (claw > 0) root.userData.claw = Math.max(0, claw - .025);
    const reach = Math.min(1, claw * 2);
    for (const { s, leg, toe } of paws) {
      const beat = Math.sin(t * 16 + (s > 0 ? Math.PI : 0)) * .16 * reach;
      leg.position.set(s * .17, .34 + reach * .42 + beat, .44 * plump + reach * .16); leg.rotation.x = -reach * .9;
      toe.position.set(s * .17, .1 + reach * .88 + beat, .5 * plump + reach * .3);
      const step = Math.sin(t * 13 + (s > 0 ? Math.PI : 0)) * (root.userData.walk ?? 0);
      leg.position.z += step * .09; toe.position.z += step * .14; toe.position.y += Math.max(0, step) * .08;
    }
    // trotting bounces; sitting still there is a little hop now and then
    const walk = root.userData.walk ?? 0, hop = (t + phase * 2) % 11;
    body.position.y = walk ? Math.abs(Math.sin(t * 13)) * .09 * walk : hop < .5 && !claw ? Math.sin(hop * Math.PI * 2) * .18 : 0;
    tail.forEach((j, i) => j.rotation.z = Math.sin(t * 1.6 + phase - i * .55) * .14);
    head.rotation.z = Math.sin(t * .7 + phase) * .05;
    head.position.y = 1.28 + (talking ? Math.abs(Math.sin(t * 9)) * .045 : Math.sin(t * 1.8 + phase) * .008);
    mouth.scale.y = talking ? .25 + Math.abs(Math.sin(t * 13)) * .9 : .15;
    lids.forEach(e => e.scale.y = (t + phase) % 4.3 < .12 ? .08 : 1);
  };
  return root;
}

export function girl() {
  return loaded() ? girlModel() : toyGirl();
}

function toyGirl() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = felt('#f2c29c'), dress = felt('#c8385a'), hair = felt('#8a3f22'), sock = felt('#f6e7cf'), shoe = gloss('#3a2a4a');
  const legs = [-1, 1].map(s => {
    const leg = new THREE.Group(); leg.position.set(s * .15, .56, 0); body.add(leg);
    capsule(.085, .34, sock, 0, -.22, 0, leg);
    ball(.14, shoe, s * .01, -.47, .06, leg, 1, .65, 1.35);
    return leg;
  });
  lathe([[0, .46], [.46, .48], [.44, .56], [.27, .9], [.2, 1.14], [.14, 1.24], [0, 1.26]], dress, 0, 0, 0, body);
  mesh(new THREE.TorusGeometry(.17, .045, 10, 32), sock, 0, 1.21, 0, body).rotation.x = Math.PI / 2;
  const arms = [-1, 1].map(s => {
    const a = new THREE.Group(); a.position.set(s * .22, 1.1, 0); a.rotation.z = s * .42; body.add(a);
    capsule(.07, .4, dress, 0, -.22, 0, a); ball(.085, skin, 0, -.5, 0, a);
    return a;
  });
  // satchel
  rbox(.34, .28, .14, felt('#3f7d55'), -.4, .68, .1, body);
  rbox(.36, .11, .16, felt('#2f6042'), -.4, .79, .1, body);
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); body.add(head);
  ball(.42, skin, 0, 0, 0, head, 1, .96, .94);
  mesh(new THREE.SphereGeometry(.455, 40, 24, 0, Math.PI * 2, 0, Math.PI * .52), hair, 0, .02, -.025, head).rotation.x = -.42;
  for (let i = -2; i <= 2; i++) ball(.13, hair, i * .13, .3 - Math.abs(i) * .025, .3, head, 1, .65, .7);
  for (const s of [-1, 1]) {
    ball(.17, hair, s * .5, -.02, -.05, head, .85, 1.25, .85);
    ball(.11, hair, s * .57, -.24, -.05, head, .8, 1.1, .8);
    mesh(new THREE.TorusGeometry(.08, .032, 8, 20), felt('#f0b429'), s * .44, .12, -.05, head).rotation.y = Math.PI / 2;
    ball(.06, felt('#ea8f86'), s * .24, -.1, .34, head, 1.2, .8, .35);
  }
  const lids = eyes(head, .02, .385, .14, .058);
  const mouth = ball(.055, felt('#8d2b33'), 0, -.17, .365, head, 1.4, .25, .4);
  root.userData.tick = (t, talking) => {
    head.rotation.z = Math.sin(t * .9) * .05;
    head.position.y = 1.62 + (talking ? Math.abs(Math.sin(t * 8)) * .035 : Math.sin(t * 1.7) * .006);
    mouth.scale.y = talking ? .3 + Math.abs(Math.sin(t * 12)) * .7 : .25;
    lids.forEach(e => e.scale.y = (t + 1.7) % 3.7 < .12 ? .08 : 1);
    arms[1].rotation.z = .42 + (talking ? Math.abs(Math.sin(t * 3)) * .5 : 0);
    const walk = root.userData.walk ?? 0, swing = Math.sin(t * 11) * walk;
    legs.forEach((l, i) => l.rotation.x = (i ? -swing : swing) * .75);
    arms.forEach((a, i) => a.rotation.x = (i ? swing : -swing) * .8);
    body.position.y = Math.abs(Math.cos(t * 11)) * .07 * walk;
    body.rotation.x = walk * .08;
    // standing around, she waves now and then
    if (!walk && !talking && t % 9 < 1.5) arms[1].rotation.z = .42 + Math.sin(t % 9 / 1.5 * Math.PI) * 1.9 + Math.sin(t * 11) * .18;
  };
  return root;
}

const FISH = ['#5fb4d9', '#f08a4b', '#8fcf6a', '#e8c14f', '#c98bd6'];
export function fish(i = 0) {
  const g = new THREE.Group(), m = gloss(FISH[i % FISH.length], { roughness: .3 });
  ball(.17, m, 0, 0, 0, g, 1.35, .8, .5);
  const tail = mesh(new THREE.ConeGeometry(.13, .17, 4), m, -.29, 0, 0, g); tail.rotation.z = -Math.PI / 2; tail.scale.z = .3;
  ball(.035, gloss('#fff'), .13, .035, .075, g); ball(.018, gloss('#111'), .14, .035, .105, g);
  return g;
}

export function sign(text, w, h, bg = '#f6e7cf', fg = '#2a1a3a') {
  const res = 200;
  const tex = paint(Math.round(w * res), Math.round(h * res), (g, cw, ch) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(3, 3, cw - 6, ch - 6, ch * .2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 6; g.stroke();
    let size = ch * .66;
    do g.font = `800 ${size}px Baloo, "Baloo 2", Verdana, sans-serif`; while (g.measureText(text).width > cw * .86 && (size -= 4) > 8);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2 + size * .06);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
}

export function block(letter, color = '#f0b429') {
  const g = new THREE.Group();
  rbox(.56, .56, .56, felt(color, { bumpScale: .25 }), 0, 0, 0, g, .09);
  const face = sign(letter, .44, .44); face.position.z = .286; g.add(face);
  return g;
}
