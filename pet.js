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
  { id: 'scarf', slot: 'neck', name: 'Czerwony szalik', price: 25 },
  { id: 'bow', slot: 'neck', name: 'Muszka', price: 30 },
  { id: 'bell', slot: 'neck', name: 'Obróżka z dzwoneczkiem', price: 40 },
  { id: 'glasses', slot: 'face', name: 'Okulary', price: 45 },
  { id: 'shades', slot: 'face', name: 'Okulary słoneczne', price: 60, stars: 2 },
  { id: 'ginger', slot: 'coat', name: 'Rude futerko', price: 50 },
  { id: 'black', slot: 'coat', name: 'Czarne futerko', price: 50 },
  { id: 'white', slot: 'coat', name: 'Białe futerko', price: 50 },
  { id: 'yarn', slot: 'toy', name: 'Kłębek włóczki', price: 15 },
  { id: 'pillow', slot: 'bed', name: 'Miękka poduszka', price: 40 },
];
const COATS = {
  grey: { base: '#9a9ab0', mark: '#6a6a86', kind: 'stripes' },
  ginger: { base: '#e8862f', mark: '#a8521b', kind: 'stripes' },
  black: { base: '#2f2b33', mark: '#2f2b33', belly: '#d8d2da' },
  white: { base: '#f4f0ea', mark: '#f4f0ea' },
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
  if (worn.bed === 'pillow') rbox(1.3, .14, 1, felt('#7a5aa8'), 0, .03, .05, g, .07);
  return g;
}
