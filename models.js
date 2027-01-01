// The walking cat and Alicja, modelled in Blender (tools/models.py) and read from models.bin.
// Fur carries no colour of its own, only how much stripe, patch and pale each point has, so that
// one model serves every coat.
import * as THREE from './lib/three.module.js';

let parts = null;
export async function loadModels() {
  if (parts) return true;
  try {
    const [cats, land] = await Promise.all([read('./models.bin'), read('./scenery.bin').catch(() => [])]);
    if (!cats.length) return false;
    parts = cats.concat(land);
    return true;
  } catch { return false; }
}
async function read(url) {
    const answer = await fetch(url);
    if (!answer.ok) return [];
    const file = await answer.arrayBuffer(), size = new DataView(file).getUint32(0, true), start = 4 + size;
    return JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))).map(p => ({
      ...p,
      position: new Float32Array(file, start + p.pos, p.verts * 3),
      normal: new Int8Array(file, start + p.nor, p.verts * 3),
      paint: new Uint8Array(file, start + p.col, p.verts * 3),
      index: new Uint16Array(file, start + p.idx, p.tris * 3),
    }));
}
export const loaded = () => !!parts;

const smooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
const furry = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93 });
const made = new Map();

function geometry(p, coat) {
  const key = p.model + p.name + (coat ? JSON.stringify(coat) : '');
  if (made.has(key)) return made.get(key);
  const colour = new Float32Array(p.verts * 3);
  if (p.fur) {
    const c = hex => new THREE.Color(hex), base = c(coat.base), mark = c(coat.mark), pale = c(coat.belly ?? '#f6e7cf'), dark = c('#2b2220'), out = new THREE.Color();
    for (let i = 0; i < p.verts; i++) {
      const [stripe, patch, light] = [0, 1, 2].map(k => p.paint[i * 3 + k] / 255);
      out.copy(base);
      if (coat.kind === 'stripes') out.lerp(mark, stripe * .9);
      if (coat.kind === 'patches') out.lerp(['body', 'head', 'sit'].includes(p.name) ? mark : dark, patch);
      out.lerp(pale, light);
      // a little unevenness, as in real fur
      const fleck = .93 + .14 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
      colour.set([out.r * fleck, out.g * fleck, out.b * fleck], i * 3);
    }
  } else for (let i = 0; i < colour.length; i++) colour[i] = p.paint[i] / 255;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(p.normal, 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.setIndex(new THREE.BufferAttribute(p.index, 1));
  made.set(key, g);
  return g;
}

// buildings and plants: fixed colours, leaves seen from both sides, windows that shine
const stonework = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, side: THREE.DoubleSide });
const shining = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
export const has = name => !!parts?.some(p => p.model === name);
export function prop(name) {
  const g = new THREE.Group();
  for (const p of parts.filter(p => p.model === name)) {
    const m = new THREE.Mesh(geometry(p, null), p.name === 'glow' ? shining : stonework);
    m.castShadow = p.name !== 'glow'; m.receiveShadow = true; g.add(m);
  }
  return g;
}

// every part of a model as a group that turns about its own joint
export function assemble(model, coat) {
  const out = {};
  for (const p of parts.filter(p => p.model === model)) {
    const joint = new THREE.Group(); joint.position.set(...p.pivot);
    const m = new THREE.Mesh(geometry(p, p.fur ? coat : null), p.fur ? furry : smooth);
    m.castShadow = m.receiveShadow = true; joint.add(m); out[p.name] = joint;
  }
  return out;
}

// 0 = looked after and happy, 1 = left alone for days; care.js sets it, the figures show it
export const mood = { level: 0 };

export function girlModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const j = assemble('girl');
  body.add(j.body, j.head, j.armL, j.armR, j.legL, j.legR);
  j.mouth.position.sub(j.head.position); j.head.add(j.mouth); j.mouth.scale.y = .01;
  root.userData.walk = 0;
  root.userData.tick = (t, talking) => {
    const walk = root.userData.walk, swing = Math.sin(t * 9.5) * walk;
    j.legL.rotation.x = swing * .6; j.legR.rotation.x = -swing * .6;
    j.armL.rotation.x = -swing * .7; j.armR.rotation.x = swing * .7;
    j.armL.rotation.z = -.04; j.armR.rotation.z = .04;
    body.position.y = Math.abs(Math.cos(t * 9.5)) * .05 * walk;
    body.rotation.x = walk * .07;
    j.head.rotation.z = Math.sin(t * .9) * .04; j.head.rotation.y = Math.sin(t * .47) * .12 * (1 - walk);
    j.head.rotation.x = mood.level * .22;
    j.head.position.y = 1.45;
    j.mouth.scale.y = talking ? .2 + Math.abs(Math.sin(t * 12)) * .8 : .01;
    if (talking) { j.head.position.y = 1.45 + Math.abs(Math.sin(t * 8)) * .025; j.armR.rotation.z = .04 + Math.abs(Math.sin(t * 3)) * .5; }
    else if (!walk && mood.level >= 1 && t % 6 < 1.8) j.head.rotation.y = Math.sin(t * 9) * .3;          // shakes her head
    else if (!walk && !mood.level && t % 9 < 1.5) j.armR.rotation.z = Math.sin(t % 9 / 1.5 * Math.PI) * 2.2 + Math.sin(t * 11) * .15;
    j.legL.rotation.z = j.legR.rotation.z = 0;
    if (root.userData.ride) {                           // astride a carousel horse, hands on the pole
      j.legL.rotation.x = j.legR.rotation.x = -1.25; j.legL.rotation.z = -.32; j.legR.rotation.z = .32;
      j.armL.rotation.x = j.armR.rotation.x = -1.05; j.armL.rotation.z = .22; j.armR.rotation.z = -.22;
      body.position.y = 0; body.rotation.x = .05; j.head.rotation.y = Math.sin(t * .8) * .35;
    }
  };
  return root;
}
