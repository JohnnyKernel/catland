// A cat on four paws. It keeps the head of the sitting cat, with whatever that one wears on it,
// and gets a new body that can trot. A costume shows as a coat of the same colour over its back.
import * as THREE from './lib/three.module.js';
import { felt, mesh, ball, capsule, cat } from './toys.js';
import { makePet, COATS } from './pet.js';
import { loaded, assemble } from './models.js';

function quadruped(model, look) {
  return loaded() ? modelled(model, look) : felted(model, look);
}

// the Blender cat; hats, glasses and the like move over from the head of the sitting one
function modelled(model, { base, mark, belly = '#f6e7cf', kind = 'plain', scarf, coat }) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const part = assemble('cat', { base, mark, belly, kind });
  const head = new THREE.Group(); head.add(part.head, part.face); head.scale.setScalar(.72); body.add(head);
  const plain = cat({ base, mark, size: 1 }).userData.head.children.length;
  // they were made for the sitting head, which is a little bigger than this one
  const worn = new THREE.Group(); worn.scale.setScalar(.82); head.add(worn);
  for (const extra of model.userData.head.children.slice(plain)) worn.add(extra);
  body.add(part.body, part.tail, part.legFL, part.legFR, part.legBL, part.legBR);
  if (scarf) mesh(new THREE.TorusGeometry(.14, .035, 10, 28), felt(scarf), 0, .7, .33, body).rotation.x = 1.05;
  if (coat) {
    const cloth = mesh(new THREE.CylinderGeometry(.232, .232, .34, 24, 1, true, -Math.PI * .62, Math.PI * 1.24), felt(coat, { side: THREE.DoubleSide }), 0, .475, -.04, body);
    cloth.rotation.x = -Math.PI / 2;
    for (const z of [.13, -.21]) mesh(new THREE.TorusGeometry(.23, .016, 8, 32), felt(coat), 0, .475, z, body);
  }
  // front left and back right step together, then the other two
  const legs = [[part.legFL, 0], [part.legFR, Math.PI], [part.legBL, Math.PI], [part.legBR, 0]].map(([leg, phase]) => ({ leg, phase, y: leg.position.y }));
  const phase = Math.random() * 6;
  root.userData.walk = 0;
  root.userData.tick = t => {
    const { walk, step = 0, sit = 0, look = 0, drink = 0 } = root.userData;
    const lap = drink * Math.abs(Math.sin(t * 7 + phase)) * .035;
    legs.forEach((l, i) => {
      // sitting down, the front legs stay upright and the back ones fold forward
      l.leg.rotation.x = Math.sin(step + l.phase) * .5 * walk + (i < 2 ? .5 : -.8) * sit;
      l.leg.position.y = l.y + Math.max(0, Math.cos(step + l.phase)) * .07 * walk;
    });
    body.rotation.x = -.5 * sit + .14 * drink;
    body.position.y = Math.abs(Math.sin(step)) * .025 * walk - .09 * sit;
    body.rotation.z = Math.sin(step) * .03 * walk;
    head.position.set(0, .88 + Math.sin(step * 2) * .01 * walk + Math.sin(t * 1.8 + phase) * .006 - .42 * drink - lap, .45 + .14 * drink);
    head.rotation.set(.5 * sit + .6 * drink, look * (1 - drink), Math.sin(t * .7 + phase) * .06 * (1 - walk));
    part.tail.rotation.z = Math.sin(t * (1.6 + walk * 3) + phase) * (.22 + .1 * sit);
    part.tail.rotation.x = -walk * .15 + sit * .2;
  };
  return root;
}

function felted(model, { base, mark, belly = '#f6e7cf', kind = 'plain', scarf, coat }) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = felt(base), dark = felt(mark), pale = felt(belly);
  const trunk = capsule(.215, .36, fur, 0, .46, -.04, body); trunk.rotation.x = Math.PI / 2;
  ball(.245, fur, 0, .46, -.24, body, 1, 1.02, 1);          // hips
  ball(.235, fur, 0, .48, .17, body, 1, 1.05, .95);         // shoulders
  ball(.17, pale, 0, .41, .26, body, 1, 1.1, .8);           // chest
  ball(.16, pale, 0, .34, -.02, body, 1, .6, 1.9);          // belly
  capsule(.13, .14, fur, 0, .62, .3, body).rotation.x = .7; // neck
  if (kind === 'stripes') for (const z of [-.26, -.12, .02, .16]) mesh(new THREE.TorusGeometry(.218, .022, 8, 24, Math.PI), dark, 0, .47, z, body);
  if (kind === 'patches') {
    ball(.14, dark, .1, .6, -.17, body, 1.1, .5, 1.3); ball(.12, felt('#2b2220'), -.11, .6, .1, body, 1, .5, 1.2);
  }
  if (coat) {
    const cloth = felt(coat);
    mesh(new THREE.CylinderGeometry(.255, .255, .34, 24, 1, true, -Math.PI * .65, Math.PI * 1.3), felt(coat, { side: THREE.DoubleSide }), 0, .47, -.05, body).rotation.x = -Math.PI / 2;
    for (const z of [.12, -.22]) mesh(new THREE.TorusGeometry(.252, .02, 8, 32), cloth, 0, .47, z, body);
  }
  if (scarf) mesh(new THREE.TorusGeometry(.15, .045, 10, 28), felt(scarf), 0, .64, .31, body).rotation.x = .9;

  // front left and back right step together, then the other two
  const legs = [[-1, .2, 0], [1, .2, Math.PI], [-1, -.27, Math.PI], [1, -.27, 0]].map(([s, z, phase]) => {
    const leg = new THREE.Group(); leg.position.set(s * .135, .4, z); body.add(leg);
    capsule(.075, .2, fur, 0, -.17, 0, leg);
    ball(.092, pale, 0, -.32, .035, leg, 1, .75, 1.25);
    return { leg, z, phase };
  });

  const tail = [];
  let joint = new THREE.Group(); joint.position.set(0, .56, -.43); joint.rotation.x = -.75; body.add(joint);
  for (let i = 0; i < 9; i++) {
    ball(.07 - i * .002, i === 8 ? pale : i % 2 && kind === 'stripes' ? dark : fur, 0, .03, 0, joint, 1, 1.35, 1);
    const next = new THREE.Group(); next.position.set(0, .078, 0); next.rotation.x = .06; joint.add(next); tail.push(joint); joint = next;
  }

  const { head } = model.userData;
  head.scale.setScalar(.8); body.add(head);
  model.userData.tick(0, false);
  const phase = Math.random() * 6;
  root.userData.walk = 0;
  root.userData.tick = t => {
    model.userData.tick(t, false);                           // blinking
    const { walk, step = 0 } = root.userData;
    head.position.set(0, .86 + Math.sin(step * 2) * .012 * walk + Math.sin(t * 1.8 + phase) * .006, .43);
    for (const l of legs) {
      l.leg.rotation.x = Math.sin(step + l.phase) * .65 * walk;
      l.leg.position.y = .4 + Math.max(0, Math.cos(step + l.phase)) * .07 * walk;
    }
    body.position.y = Math.abs(Math.sin(step)) * .025 * walk;
    tail.forEach((j, i) => j.rotation.z = Math.sin(t * (walk ? 6 : 1.6) + phase - i * .5) * .1);
  };
  return root;
}

export function friend(coat) {
  return quadruped(cat({ ...coat, size: 1, scarf: null }), coat);
}

// the child's kitten, in its own coat and costume
export function walkingPet(worn) {
  const model = makePet(worn), coat = COATS[worn.coat ?? 'grey'];
  let cloth = null;
  if (worn.suit) {
    const plain = cat({ ...coat, size: 1 }).userData.body.children.length;
    cloth = model.userData.body.children.slice(plain).find(o => o.material?.color)?.material.color.getStyle() ?? null;
  }
  return quadruped(model, { ...coat, coat: cloth, scarf: worn.neck && !worn.suit ? '#c8385a' : null });
}
