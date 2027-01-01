// The river round Catland, the bridge to the new island with its gate, and the cats who live by the water.
import * as THREE from './lib/three.module.js';
import { felt, mesh, paint, rnd } from './toys.js';
import * as deco from './decor.js';
import { has } from './models.js';
import { friend } from './walkcat.js';
import { RIM, RIVER, ISLE, BRIDGE } from './land.js';

export const STREAK = 3;                           // days in a row that open the bridge, for good

const over = p => p.z < -33 && Math.hypot(p.x, p.z) > 33;
const onBridge = p => Math.abs(p.x) < 1.5 && p.z < -29.4 && p.z > -36.6;
export const height = p => onBridge(p) ? .06 + .5 * Math.sin(Math.PI * (p.z + 36.6) / 7.2) : 0;

// keep a point on dry ground: Catland, the bridge once it is open, and the island beyond
export function keep(p, open) {
  const main = Math.hypot(p.x, p.z), isle = Math.hypot(p.x - ISLE.x, p.z - ISLE.z);
  if (main <= RIM || (open && (isle <= ISLE.r || (Math.abs(p.x) <= BRIDGE.w && p.z <= BRIDGE.from && p.z >= BRIDGE.to)))) return;
  const spots = [[p.x * RIM / main, p.z * RIM / main]];
  if (open) spots.push([ISLE.x + (p.x - ISLE.x) * ISLE.r / isle, ISLE.z + (p.z - ISLE.z) * ISLE.r / isle],
    [THREE.MathUtils.clamp(p.x, -BRIDGE.w, BRIDGE.w), THREE.MathUtils.clamp(p.z, BRIDGE.to, BRIDGE.from)]);
  const [x, z] = spots.sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0];
  p.x = x; p.z = z;
}

// from one bank to the other, by way of the bridge
export function way(from, to) {
  if (over(from) === over(to) && !onBridge(from)) return to;
  if (onBridge(from)) return { x: 0, z: over(to) ? -37.6 : onBridge(to) ? to.z : -28.4 };
  const end = { x: 0, z: over(from) ? -36.4 : -29.4 };
  return Math.abs(from.x) < .8 && Math.abs(from.z - end.z) < 1.2 ? { x: 0, z: over(from) ? -28.4 : -37.6 } : end;
}

// where a cat may lap from the river, when she stands near it
export function shore(hero, cat) {
  const r = Math.hypot(hero.x, hero.z);
  if (r < 23 || r > RIM + .5) return null;
  const a = Math.atan2(cat.z, cat.x) + (rnd() - .5) * .16;
  if (Math.abs(Math.atan2(Math.sin(a - Math.PI * 1.5), Math.cos(a - Math.PI * 1.5))) < .12) return null;
  return { x: Math.cos(a) * (RIM - .1), z: Math.sin(a) * (RIM - .1) };
}

function ripplesTexture() {
  const t = paint(512, 512, (g, n) => {
    g.fillStyle = '#2f77a8'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 1500; i++) {
      g.strokeStyle = `rgba(${rnd() < .3 ? '220,245,255' : '20,60,110'},${.18 + rnd() * .3})`; g.lineWidth = 1 + rnd() * 2;
      const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 7, y - 5 * rnd(), x + 14 + rnd() * 10, y); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); return t;
}

export function createRiver(garden, moving, grass, sign) {
  // the water flows round: two thin layers sliding past each other make it glitter
  const layer = (y, opacity, speed) => {
    const m = mesh(new THREE.RingGeometry(RIVER[0] - .3, RIVER[1] + .3, 160), new THREE.MeshStandardMaterial({ map: ripplesTexture(), roughness: .18, metalness: .1, transparent: opacity < 1, opacity, depthWrite: opacity === 1 }), 0, y, 0, garden);
    m.rotation.x = -Math.PI / 2; m.castShadow = false; m.userData.live = true;
    moving.push(t => m.rotation.z = -t * speed);
  };
  layer(-.2, 1, .012); layer(-.17, .35, .03);

  // the far bank and the new island
  const soil = felt('#6b4a4a'), turf = new THREE.MeshStandardMaterial({ map: grass, roughness: .97 });
  const bank = mesh(new THREE.RingGeometry(RIVER[1], 44, 160, 3), turf, 0, -.004, 0, garden); bank.rotation.x = -Math.PI / 2; bank.castShadow = false;
  const wall = mesh(new THREE.CylinderGeometry(RIVER[1], RIVER[1] + .25, .5, 160, 1, true), new THREE.MeshStandardMaterial({ color: '#6b4a4a', side: THREE.DoubleSide, roughness: 1 }), 0, -.26, 0, garden); wall.castShadow = false;
  mesh(new THREE.CylinderGeometry(ISLE.r + 1, ISLE.r + .6, .5, 72), soil, ISLE.x, -.262, ISLE.z, garden).castShadow = false;
  const isle = mesh(new THREE.CircleGeometry(ISLE.r + 1, 72), turf, ISLE.x, .003, ISLE.z, garden); isle.rotation.x = -Math.PI / 2; isle.castShadow = false;

  // stones and reeds along both banks
  const along = (n, r, spread, y, size) => Array.from({ length: n }, (_, i) => {
    const a = (i + rnd() * .8) / n * 6.283, d = r + (rnd() - .5) * spread;
    return Math.abs(Math.atan2(Math.sin(a - Math.PI * 1.5), Math.cos(a - Math.PI * 1.5))) < .11 ? null : [Math.cos(a) * d, y, Math.sin(a) * d, size * (.6 + rnd() * .8)];
  }).filter(Boolean);
  deco.strew(garden, 'rock', [...along(90, RIVER[0] + .1, .25, -.12, .65), ...along(90, RIVER[1] - .1, .25, -.12, .7), ...along(7, 33, 2.6, -.24, .6)]);
  deco.strew(garden, 'reeds', [...along(46, RIVER[0] + .55, .4, -.1, 1), ...along(70, RIVER[1] - .55, .4, -.1, 1.1)]);

  // the bridge and its gate
  let doors = null;
  if (has('bridge')) {
    deco.place(garden, 'bridge', 0, 0, -33);
    deco.place(garden, 'gateposts', 0, 0, -29.3);
    doors = deco.place(garden, 'gatedoors', 0, 0, -29.3);
  }
  const board = sign('Nowa kraina', 2.2, .46, '#6f5fc0', '#fff6e0'); board.position.set(0, 3.5, -29.2); garden.add(board);
  const lock = sign(`🔒 ${STREAK} dni z rzędu`, 2.3, .46); lock.position.set(0, 2.35, -28.9); garden.add(lock);

  // two who live by the water and drink from it all day
  const regulars = [[{ base: '#9a8f9f', mark: '#5b5363', kind: 'stripes', scarf: '#5fb4d9' }, 4.47], [{ base: '#f6efe4', mark: '#b98a50', kind: 'patches', scarf: '#8fe0a0' }, 4.98]].map(([coat, a], i) => {
    const c = friend(coat); c.position.set(Math.cos(a) * (RIM + .25), 0, Math.sin(a) * (RIM + .25)); c.rotation.y = Math.atan2(c.position.x, c.position.z);
    c.traverse(x => x.castShadow = false); garden.add(c);
    let drink = 1, sit = 0;
    moving.push(t => {
      const thirsty = Math.sin(t * .35 + i * 2.6) > -.35, u = c.userData;
      drink += ((thirsty ? 1 : 0) - drink) * .05; sit += ((thirsty ? 0 : 1) - sit) * .05;
      u.drink = drink; u.sit = sit; u.walk = 0; u.look = (1 - drink) * Math.sin(t * .5 + i) * .8; u.tick(t);
    });
    return c;
  });

  const open = on => { if (doors) doors.visible = !on; lock.visible = !on; };
  return { open, regulars };
}
