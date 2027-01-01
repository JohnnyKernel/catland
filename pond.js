// The pond: deep water with rings spreading on it, koi, lilies in flower, a frog, ducks and a jetty.
import * as THREE from './lib/three.module.js';
import * as deco from './decor.js';
import { has } from './models.js';

function waterTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const deep = g.createRadialGradient(256, 256, 10, 256, 256, 256);
  deep.addColorStop(0, '#0e4a66'); deep.addColorStop(.55, '#1c7d96'); deep.addColorStop(.86, '#4fc0bd'); deep.addColorStop(1, '#a8e2c8');
  g.fillStyle = deep; g.fillRect(0, 0, 512, 512);
  // the pink evening sky lying on the surface
  const sky = g.createLinearGradient(80, 40, 380, 460);
  sky.addColorStop(0, 'rgba(255,170,215,.5)'); sky.addColorStop(.45, 'rgba(190,150,255,.18)'); sky.addColorStop(1, 'rgba(255,190,220,0)');
  g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = (i * 197) % 480 + 16, y = (i * 131) % 490 + 10;
    g.lineWidth = 1 + i % 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 4, x + 20 + i % 5 * 6, y); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makePond(pond, moving) {
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.12, 64), new THREE.MeshStandardMaterial({ map: waterTexture(), roughness: .18, metalness: .1, emissive: '#0b2c3a', emissiveIntensity: .5 }));
  water.rotation.x = -Math.PI / 2; water.position.y = .03; pond.add(water);
  if (!has('pond')) return;
  deco.place(pond, 'pond', 0, 0, 0, 1, -2.11);             // the jetty towards the path

  const alive = (name, size = 1) => {
    const o = new THREE.Group(); o.userData.live = true; pond.add(o);
    deco.place(o, name, 0, 0, 0, size);
    return o;
  };
  // koi circle just under the surface
  for (let i = 0; i < 7; i++) {
    const fish = alive('koi', .8 + (i % 3) * .2), r = .45 + (i % 4) * .33, pace = (i % 2 ? .34 : -.26) * (1 - i * .04), at = i * 2.3;
    moving.push(t => {
      const a = at + t * pace, wide = r + Math.sin(t * .6 + i) * .14;
      fish.position.set(Math.sin(a) * wide, .04, Math.cos(a) * wide);
      fish.rotation.y = a + Math.sign(pace) * Math.PI / 2 + Math.sin(t * 7 + i) * .16;
    });
  }
  // lilies drift a little, three of them in flower
  [[-1.25, .35], [-.85, .9], [.35, -1.35], [1.3, -.55], [1.05, .85], [-.3, -.6], [-1.5, -.55], [.75, -.95]].forEach(([x, z], i) => {
    const pad = alive('lilypad', .85 + (i % 3) * .18);
    if (i % 3 === 0) deco.place(pad, 'lotus', 0, .02, 0, 1.15);
    if (i === 4) deco.place(pad, 'frog', 0, .01, 0, 1.25, .7);
    moving.push(t => { pad.position.set(x + Math.sin(t * .25 + i) * .07, .05 + Math.sin(t * 1.4 + i) * .008, z + Math.cos(t * .21 + i * 2) * .07); pad.rotation.y = i * 1.7 + Math.sin(t * .18 + i) * .3; });
  });
  // a duck and her duckling paddle round
  for (const [size, back] of [[1.25, 0], [.7, .62]]) {
    const duck = alive('duck', size);
    moving.push(t => {
      const a = t * .16 - back, r = 1.28;
      duck.position.set(Math.sin(a) * r, .02 + Math.sin(t * 2.4 + back * 5) * .012, Math.cos(a) * r);
      duck.rotation.y = a + Math.PI / 2 + Math.sin(t * 1.3 + back) * .07;
    });
  }
  // rings spread where something has touched the water
  const shape = new THREE.RingGeometry(.9, 1, 40);
  [[.5, .4], [-.7, -1.1], [-.4, 1.2], [1.4, .25]].forEach(([x, z], i) => {
    const ring = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: '#dff8ff', transparent: true, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, .037, z); ring.userData.live = true; pond.add(ring);
    moving.push(t => { const k = (t * .34 + i * .27) % 1; ring.scale.setScalar(.06 + k * .5); ring.material.opacity = (1 - k) * .55; });
  });
}
