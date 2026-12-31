// The child's own cat: what it can wear, its scratching post and toys.
import * as THREE from './lib/three.module.js';
import { felt, gloss, mesh, ball, cyl, rbox, cat } from './toys.js';

// slot: one thing of a kind is worn at a time; stars: unlocked only after that many stars
export const ITEMS = [
  { id: 'post', slot: 'post', name: 'Drapak', price: 30 },
  { id: 'party', slot: 'hat', name: 'Czapka urodzinowa', price: 20 },
  { id: 'straw', slot: 'hat', name: 'Słomkowy kapelusz', price: 35 },
  { id: 'wizard', slot: 'hat', name: 'Czapka czarodzieja', price: 80, stars: 1 },
  { id: 'crown', slot: 'hat', name: 'Korona', price: 150, stars: 3 },
  { id: 'flower', slot: 'hat', name: 'Kwiatek na uszko', price: 25 },
  { id: 'chef', slot: 'hat', name: 'Czapka kucharza', price: 45 },
  { id: 'pirate', slot: 'hat', name: 'Kapelusz pirata', price: 70 },
  { id: 'medal', slot: 'neck', name: 'Złoty medal', price: 90, stars: 2 },
  { id: 'cape', slot: 'neck', name: 'Peleryna bohatera', price: 100, stars: 2 },
  { id: 'mustache', slot: 'face', name: 'Śmieszne wąsy', price: 35 },
  { id: 'scarf', slot: 'neck', name: 'Czerwony szalik', price: 25 },
  { id: 'bow', slot: 'neck', name: 'Muszka', price: 30 },
  { id: 'bell', slot: 'neck', name: 'Obróżka z dzwoneczkiem', price: 40 },
  { id: 'glasses', slot: 'face', name: 'Okulary', price: 45 },
  { id: 'shades', slot: 'face', name: 'Okulary słoneczne', price: 60, stars: 2 },
  { id: 'ginger', slot: 'coat', name: 'Rude futerko', price: 50 },
  { id: 'black', slot: 'coat', name: 'Czarne futerko', price: 50 },
  { id: 'white', slot: 'coat', name: 'Białe futerko', price: 50 },
  { id: 'pink', slot: 'coat', name: 'Różowe futerko', price: 80, stars: 1 },
  { id: 'blue', slot: 'coat', name: 'Niebieskie futerko', price: 80 },
  { id: 'mouse', slot: 'toy', name: 'Myszka', price: 20 },
  { id: 'beach', slot: 'toy', name: 'Piłka plażowa', price: 30 },
  { id: 'basket', slot: 'bed', name: 'Wiklinowy koszyk', price: 70 },
  { id: 'royal', slot: 'bed', name: 'Królewskie łoże', price: 200, stars: 4 },
  { id: 'fish', slot: 'friend', name: 'Rybka w akwarium', price: 120, stars: 1 },
  { id: 'yarn', slot: 'toy', name: 'Kłębek włóczki', price: 15 },
  { id: 'pillow', slot: 'bed', name: 'Miękka poduszka', price: 40 },
];
const COATS = {
  grey: { base: '#9a9ab0', mark: '#6a6a86', kind: 'stripes' },
  ginger: { base: '#e8862f', mark: '#a8521b', kind: 'stripes' },
  black: { base: '#2f2b33', mark: '#2f2b33', belly: '#d8d2da' },
  white: { base: '#f4f0ea', mark: '#f4f0ea' },
  pink: { base: '#f2a0bd', mark: '#d9668f', kind: 'stripes' },
  blue: { base: '#6f9fd8', mark: '#44699c', kind: 'stripes' },
};

export function makePet(worn) {
  const root = cat({ ...COATS[worn.coat ?? 'grey'], size: 1, glasses: worn.face === 'glasses', scarf: worn.neck === 'scarf' ? '#c8385a' : null });
  const { head, body } = root.userData, gold = gloss('#e8b84a', { metalness: .8 });
  const cone = (r, h, m, y, parent) => mesh(new THREE.ConeGeometry(r, h, 28), m, 0, y, 0, parent);
  if (worn.hat === 'party') { cone(.2, .46, felt('#e8646e'), .66, head); ball(.07, felt('#ffd678'), 0, .91, 0, head); }
  if (worn.hat === 'straw') { cyl(.46, .46, .04, felt('#d9b45a'), 0, .4, 0, head, 32); cyl(.24, .28, .2, felt('#d9b45a'), 0, .5, 0, head, 32); cyl(.285, .285, .06, felt('#c8385a'), 0, .44, 0, head, 32); }
  if (worn.hat === 'wizard') { cyl(.4, .4, .03, felt('#3b2a7a'), 0, .4, 0, head, 32); cone(.26, .64, felt('#3b2a7a'), .72, head); ball(.06, gold, .02, .7, .2, head); }
  if (worn.hat === 'crown') {
    cyl(.24, .24, .12, gold, 0, .46, 0, head, 32);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; mesh(new THREE.ConeGeometry(.07, .18, 12), gold, Math.cos(a) * .2, .6, Math.sin(a) * .2, head); }
  }
  if (worn.neck === 'bow') { for (const s of [-1, 1]) cone(.1, .2, felt('#2f8f7a'), 0, body).position.set(s * .1, .88, .34), body.children.at(-1).rotation.z = s * Math.PI / 2; ball(.05, felt('#2f8f7a'), 0, .88, .36, body); }
  if (worn.neck === 'bell') { mesh(new THREE.TorusGeometry(.26, .035, 10, 32), felt('#3f7dd5'), 0, .93, .03, body).rotation.x = Math.PI / 2; ball(.085, gold, 0, .84, .33, body); }
  if (worn.hat === 'flower') {
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; ball(.075, felt('#ff8fb8'), .3 + Math.cos(a) * .09, .36 + Math.sin(a) * .09, .3, head); }
    ball(.06, gold, .3, .36, .36, head);
  }
  if (worn.hat === 'chef') { cyl(.25, .25, .24, felt('#f6f3ee'), 0, .52, 0, head, 32); for (const [x, z] of [[-.16, 0], [.16, 0], [0, .12], [0, -.12], [0, 0]]) ball(.19, felt('#f6f3ee'), x, .7, z, head); }
  if (worn.hat === 'pirate') {
    ball(.34, felt('#26202b'), 0, .45, 0, head, 1.45, .6, .8);
    ball(.075, felt('#f6f3ee'), 0, .5, .28, head);
    for (const s of [-1, 1]) rbox(.22, .03, .03, felt('#f6f3ee'), 0, .43, .29, head, .01).rotation.z = s * .5;
  }
  if (worn.neck === 'medal') {
    for (const s of [-1, 1]) rbox(.07, .3, .03, felt('#d8404f'), s * .08, .84, .34, body, .01).rotation.z = s * .5;
    cyl(.12, .12, .04, gold, 0, .66, .5, body, 28).rotation.x = Math.PI / 2;
  }
  if (worn.neck === 'cape') {
    const cloth = felt('#d8404f').clone(); cloth.side = THREE.DoubleSide;
    mesh(new THREE.CylinderGeometry(.36, .74, .84, 32, 1, true, Math.PI * .5, Math.PI), cloth, 0, .52, -.04, body);
    mesh(new THREE.TorusGeometry(.26, .04, 10, 32), felt('#d8404f'), 0, .93, .03, body).rotation.x = Math.PI / 2;
    ball(.07, gold, 0, .9, .3, body);
  }
  if (worn.face === 'mustache') for (const s of [-1, 1]) { ball(.09, felt('#4a2a1c'), s * .09, -.11, .47, head, 1.3, .6, .6).rotation.z = s * -.3; ball(.045, felt('#4a2a1c'), s * .21, -.08, .45, head); }
  if (worn.face === 'shades') {
    for (const s of [-1, 1]) rbox(.24, .17, .05, gloss('#141018'), s * .17, .06, .49, head, .03);
    rbox(.12, .025, .03, gloss('#141018'), 0, .11, .5, head, .01);
  }
  return root;
}

export function makePost() {
  const g = new THREE.Group();
  rbox(.8, .12, .8, felt('#5a3550'), 0, .06, 0, g);
  cyl(.15, .15, 1.45, felt('#d9b48a'), 0, .82, 0, g, 24);
  for (let i = 0; i < 16; i++) mesh(new THREE.TorusGeometry(.155, .018, 6, 28), felt('#a8835c'), 0, .2 + i * .083, 0, g).rotation.x = Math.PI / 2;
  rbox(.6, .1, .6, felt('#c96a3f'), 0, 1.6, 0, g);
  return g;
}

export function makeToys(worn) {
  const g = new THREE.Group();
  if (worn.toy === 'yarn') {
    ball(.17, felt('#e8646e'), .62, .17, .45, g);
    for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(.172, .01, 6, 28), felt('#a8354c'), .62, .17, .45, g).rotation.set(i, i * 1.7, 0);
  }
  if (worn.toy === 'mouse') {
    ball(.15, felt('#b9b4c2'), .62, .12, .45, g, 1, .8, 1.5);
    for (const s of [-1, 1]) ball(.06, felt('#e89aa8'), .62 + s * .09, .23, .56, g, 1, 1, .4);
    ball(.035, felt('#e4667a'), .62, .12, .68, g);
    mesh(new THREE.TorusGeometry(.14, .012, 6, 20, Math.PI), felt('#e89aa8'), .62, .06, .12, g).rotation.set(Math.PI / 2, 0, 0);
  }
  if (worn.toy === 'beach') {
    ['#e8545c', '#f6f3ee', '#3f7dd5', '#ffd45e', '#f6f3ee', '#3fa56a'].forEach((colour, i) =>
      mesh(new THREE.SphereGeometry(.24, 8, 20, i * Math.PI / 3, Math.PI / 3), gloss(colour), .66, .24, .42, g));
  }
  if (worn.bed === 'basket') {
    for (const [y, r] of [[.05, .66], [.14, .7], [.23, .73]]) mesh(new THREE.TorusGeometry(r, .055, 10, 40), felt(y === .14 ? '#8a5a30' : '#b07c48'), 0, y, .05, g).rotation.x = Math.PI / 2;
    cyl(.66, .66, .05, felt('#c8385a'), 0, .03, .05, g, 36);
  }
  if (worn.bed === 'royal') {
    rbox(1.5, .18, 1.1, felt('#8a2f6a'), 0, .04, .05, g, .08);
    for (const x of [-.72, .72]) for (const z of [-.45, .55]) { cyl(.045, .045, .5, gloss('#e8b84a', { metalness: .8 }), x, .25, z, g); ball(.08, gloss('#e8b84a', { metalness: .8 }), x, .54, z, g); }
  }
  if (worn.friend === 'fish') {
    const glass = gloss('#bfe4ff').clone(); glass.transparent = true; glass.opacity = .35; glass.depthWrite = false;
    cyl(.22, .22, .05, felt('#5a3550'), -.72, .025, .4, g, 28);
    ball(.26, felt('#f08a2c'), -.72, .29, .4, g, .5, .32, .28);
    mesh(new THREE.ConeGeometry(.07, .12, 12), felt('#f08a2c'), -.89, .29, .4, g).rotation.z = -Math.PI / 2;
    ball(.02, felt('#1a1420'), -.64, .31, .47, g);
    ball(.3, glass, -.72, .31, .4, g);
  }
  if (worn.bed === 'pillow') rbox(1.3, .14, 1, felt('#7a5aa8'), 0, .03, .05, g, .07);
  return g;
}

// Pictures for the shop: each thing photographed once, on a grey cat where it is worn.
const pictures = {};
export function thumbnails() {
  if (Object.keys(pictures).length) return pictures;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(128, 128);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // centre height, how much of the picture it fills, how far the camera looks down
  const frame = { hat: [1.62, 1.35, .12], face: [1.3, 1.15, .05], neck: [1.05, 1.35, .1], coat: [.95, 2.05, .15] };
  for (const item of ITEMS) {
    const scene = new THREE.Scene(), worn = { [item.slot]: item.id };
    scene.add(new THREE.HemisphereLight('#ffffff', '#6a5a7a', 1.7));
    const sun = new THREE.DirectionalLight('#ffe3bd', 1.8); sun.position.set(-2, 3, 4); scene.add(sun);
    const thing = item.slot === 'post' ? makePost() : ['toy', 'bed', 'friend'].includes(item.slot) ? makeToys(worn) : makePet(worn);
    scene.add(thing);
    let [y, size, down] = frame[item.slot] ?? [], x = 0, z = 0;
    if (size === undefined) {
      const box = new THREE.Box3().setFromObject(thing), middle = box.getCenter(new THREE.Vector3()), wide = box.getSize(new THREE.Vector3());
      ({ x, y, z } = middle); size = Math.max(wide.x, wide.y, wide.z) * 1.15; down = item.slot === 'post' ? .15 : .6;
    }
    const camera = new THREE.PerspectiveCamera(30, 1, .05, 50), far = size / 2 / Math.tan(Math.PI / 12);
    camera.position.set(x + far * .2, y + Math.sin(down) * far, z + Math.cos(down) * far); camera.lookAt(x, y, z);
    renderer.render(scene, camera);
    pictures[item.id] = renderer.domElement.toDataURL();
  }
  renderer.dispose(); renderer.forceContextLoss();
  return pictures;
}
