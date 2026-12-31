// The child's own cat: what it can wear, its scratching post and toys.
import * as THREE from './lib/three.module.js';
import { felt, gloss, mesh, ball, cyl, rbox, cat } from './toys.js';

// slot: one thing of a kind is worn at a time; stars: unlocked only after that many stars
export const ITEMS = [
  // holiday costumes are not for sale: they are won during their event
  { id: 's-newyear', slot: 'suit', name: 'Kostium noworoczny' },
  { id: 's-love', slot: 'suit', name: 'Kostium amorka' },
  { id: 's-easter', slot: 'suit', name: 'Kostium zajączka' },
  { id: 's-hero', slot: 'suit', name: 'Kostium superbohatera' },
  { id: 's-pumpkin', slot: 'suit', name: 'Kostium dyni' },
  { id: 's-santa', slot: 'suit', name: 'Kostium Mikołaja' },
  { id: 's-winter', slot: 'suit', name: 'Kostium zimowy' },
  { id: 's-carnival', slot: 'suit', name: 'Kostium klauna' },
  { id: 's-spring', slot: 'suit', name: 'Kostium wiosenny' },
  { id: 's-ladybug', slot: 'suit', name: 'Kostium biedronki' },
  { id: 's-summer', slot: 'suit', name: 'Kostium plażowy' },
  { id: 's-space', slot: 'suit', name: 'Kostium astronauty' },
  { id: 's-school', slot: 'suit', name: 'Kostium prymusa' },
  { id: 's-autumn', slot: 'suit', name: 'Kostium jesienny' },
  { id: 's-flag', slot: 'suit', name: 'Kostium biało-czerwony' },
  { id: 's-galette', slot: 'suit', name: 'Kostium króla galette' },
  { id: 's-crepe', slot: 'suit', name: 'Kostium naleśnikarza' },
  { id: 's-fish', slot: 'suit', name: 'Kostium z rybkami' },
  { id: 's-muguet', slot: 'suit', name: 'Kostium konwaliowy' },
  { id: 's-music', slot: 'suit', name: 'Kostium muzyka' },
  { id: 's-juillet', slot: 'suit', name: 'Kostium paryski' },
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
export const COATS = {
  grey: { base: '#9a9ab0', mark: '#6a6a86', kind: 'stripes' },
  ginger: { base: '#e8862f', mark: '#a8521b', kind: 'stripes' },
  black: { base: '#2f2b33', mark: '#2f2b33', belly: '#d8d2da' },
  white: { base: '#f4f0ea', mark: '#f4f0ea' },
  pink: { base: '#f2a0bd', mark: '#d9668f', kind: 'stripes' },
  blue: { base: '#6f9fd8', mark: '#44699c', kind: 'stripes' },
};

// a whole costume, drawn over the cat
function dress(suit, head, body, gold) {
  const jumper = (colour, trim) => {
    const cloth = felt(colour).clone(); cloth.side = THREE.DoubleSide;
    mesh(new THREE.LatheGeometry([[.6, .42], [.55, .58], [.38, .87], [.23, 1.01]].map(p => new THREE.Vector2(...p)), 40), cloth, 0, 0, 0, body);
    mesh(new THREE.TorusGeometry(.595, .045, 10, 48), felt(trim), 0, .43, 0, body).rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(.24, .045, 10, 32), felt(trim), 0, 1.0, .01, body).rotation.x = Math.PI / 2;
  };
  const cone = (r, h, m, y, parent) => mesh(new THREE.ConeGeometry(r, h, 28), m, 0, y, 0, parent);
  const cape = colour => {
    const cloth = felt(colour).clone(); cloth.side = THREE.DoubleSide;
    mesh(new THREE.CylinderGeometry(.4, .8, .9, 32, 1, true, Math.PI * .5, Math.PI), cloth, 0, .55, -.08, body);
  };
  const flower = (colour, x, y, z, parent) => {
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; ball(.05, felt(colour), x + Math.cos(a) * .055, y + Math.sin(a) * .055, z, parent); }
    ball(.038, felt('#ffd45e'), x, y, z + .03, parent);
  };
  if (suit === 's-winter') {
    jumper('#6fb4e0', '#f7f4ef');
    ball(.34, felt('#c92f3d'), 0, .34, -.02, head, 1.15, .72, 1.05);
    mesh(new THREE.TorusGeometry(.36, .065, 12, 36), felt('#f7f4ef'), 0, .33, -.02, head).rotation.x = Math.PI / 2;
    ball(.12, felt('#f7f4ef'), 0, .64, -.02, head);
    mesh(new THREE.TorusGeometry(.27, .085, 12, 36), felt('#c92f3d'), 0, .97, .02, body).rotation.x = Math.PI / 2;
    rbox(.14, .4, .07, felt('#c92f3d'), .16, .74, .5, body, .03);
    [[-.7, 1.5], [.72, 1.25], [-.62, .9], [.6, 1.85], [-.55, 1.95]].forEach(([x, y]) => ball(.035, gloss('#ffffff'), x, y, .1, body));
  }
  if (suit === 's-carnival') {
    jumper('#8a4fc8', '#ffd45e');
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; ball(.11, felt(i % 2 ? '#f7f4ef' : '#ff6b8a'), Math.sin(a) * .3, .99, Math.cos(a) * .3, body, 1, .6, 1); }
    cone(.24, .52, felt('#3fa56a'), .66, head);
    ball(.08, felt('#ffd45e'), 0, .95, 0, head);
    for (const [y, z] of [[.55, .2], [.72, .14]]) ball(.045, felt('#ff6b8a'), 0, y, z, head);
    ball(.085, gloss('#e8303c'), 0, -.08, .52, head);
  }
  if (suit === 's-spring') {
    jumper('#8fd08a', '#f7f4ef');
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; flower(['#ff8fb8', '#f7f4ef', '#b49aff'][i % 3], Math.sin(a) * .33, .38 + Math.cos(a) * .02, Math.cos(a) * .3, head); }
    for (const s of [-1, 1]) ball(.14, felt('#ffb02e'), .72 + s * .1, 1.45, .1, body, .9, 1.2, .2).rotation.z = s * -.5;
    ball(.03, felt('#26202b'), .72, 1.44, .12, body, 1, 4, 1);
  }
  if (suit === 's-ladybug') {
    jumper('#d8303c', '#26202b');
    for (const [x, y] of [[-.25, .58], [.25, .58], [0, .74], [-.17, .87], [.17, .87]]) ball(.07, felt('#26202b'), x, y, .55 - (y - .58) * .62, body, 1, 1, .4);
    for (const s of [-1, 1]) { cyl(.018, .018, .34, felt('#26202b'), s * .17, .55, 0, head, 8).rotation.z = s * -.35; ball(.07, felt('#26202b'), s * .23, .73, 0, head); }
  }
  if (suit === 's-summer') {
    const ring = mesh(new THREE.TorusGeometry(.56, .14, 16, 48), gloss('#ffd45e'), 0, .5, 0, body); ring.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; ball(.075, felt('#e8545c'), Math.sin(a) * .62, .59, Math.cos(a) * .62, body, 1, .6, 1); }
    cyl(.5, .5, .04, felt('#f2dca0'), 0, .42, 0, head, 32); cyl(.25, .3, .2, felt('#f2dca0'), 0, .52, 0, head, 32); cyl(.305, .305, .06, felt('#2f8fd8'), 0, .46, 0, head, 32);
    for (const s of [-1, 1]) rbox(.24, .17, .05, gloss('#141018'), s * .17, .06, .49, head, .03);
    rbox(.12, .025, .03, gloss('#141018'), 0, .11, .5, head, .01);
  }
  if (suit === 's-space') {
    jumper('#e9edf5', '#3f7dd5');
    rbox(.24, .16, .06, felt('#3f7dd5'), 0, .7, .52, body, .02);
    ['#e8545c', '#ffd45e', '#3fa56a'].forEach((c, i) => ball(.028, gloss(c), -.06 + i * .06, .7, .56, body));
    const glass = gloss('#cfeaff').clone(); glass.transparent = true; glass.opacity = .24; glass.depthWrite = false;
    ball(.68, glass, 0, .05, 0, head);
    mesh(new THREE.TorusGeometry(.42, .07, 12, 40), felt('#e9edf5'), 0, -.47, 0, head).rotation.x = Math.PI / 2;
    cyl(.015, .015, .22, felt('#3f7dd5'), 0, .8, 0, head, 8); ball(.06, gloss('#e8545c'), 0, .94, 0, head);
  }
  if (suit === 's-school') {
    jumper('#2b3a68', '#f7f4ef');
    cone(.075, .34, felt('#d8404f'), 0, body).position.set(0, .78, .52); body.children.at(-1).rotation.set(-.55, 0, Math.PI);
    cyl(.22, .25, .14, felt('#26202b'), 0, .44, 0, head, 32);
    rbox(.66, .05, .66, felt('#26202b'), 0, .54, 0, head, .02).rotation.y = .5;
    cyl(.012, .012, .22, gold, .3, .44, .16, head, 8); ball(.055, gold, .3, .32, .16, head);
    rbox(.62, .6, .26, felt('#3fa56a'), 0, .62, -.56, body, .1);
    for (const s of [-1, 1]) rbox(.09, .4, .05, felt('#2c7a4c'), s * .3, .74, .34, body, .02);
  }
  if (suit === 's-autumn') {
    jumper('#c96a2a', '#6a3d1f');
    [['#e8862f', -.24, .4, .1, .6], ['#ffc23a', 0, .47, .14, 0], ['#a8421c', .24, .4, .1, -.6], ['#d8601f', .1, .44, -.14, -.3]]
      .forEach(([c, x, y, z, turn]) => ball(.17, felt(c), x, y, z, head, .7, 1.25, .25).rotation.z = turn);
    ball(.1, felt('#8a5a30'), .14, .7, .5, body, 1, 1.15, .7); ball(.11, felt('#5a3a1f'), .14, .8, .5, body, 1, .55, .75);
  }
  if (suit === 's-flag') {
    jumper('#f7f4ef', '#d4213d');
    [[.14, '#d4213d'], [.095, '#f7f4ef'], [.05, '#d4213d']].forEach(([r, c], i) => cyl(r, r, .03, felt(c), -.16, .74, .49 + i * .022, body, 28).rotation.x = Math.PI / 2);
    cyl(.022, .022, 1.1, felt('#8a5a30'), .68, .75, .25, body, 8);
    rbox(.42, .14, .03, felt('#f7f4ef'), .9, 1.23, .25, body, .005); rbox(.42, .14, .03, felt('#d4213d'), .9, 1.09, .25, body, .005);
  }
  if (suit === 's-galette') {
    cape('#6a3fa8'); jumper('#f6e8c8', '#e8b84a');
    cyl(.29, .29, .13, gold, 0, .45, 0, head, 32);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; mesh(new THREE.ConeGeometry(.065, .2, 10), gold, Math.sin(a) * .25, .6, Math.cos(a) * .25, head); ball(.035, gloss(i % 2 ? '#d8404f' : '#3f7dd5'), Math.sin(a) * .29, .45, Math.cos(a) * .29, head); }
    cyl(.27, .27, .09, felt('#d99a45'), -.66, .42, .32, body, 32); cyl(.2, .2, .02, felt('#e8b465'), -.66, .475, .32, body, 32);
    for (const turn of [.6, -.6]) rbox(.36, .012, .02, felt('#a86a28'), -.66, .49, .32, body, .004).rotation.y = turn;
  }
  if (suit === 's-crepe') {
    jumper('#f7f4ef', '#2f62c8');
    cyl(.25, .25, .24, felt('#f6f3ee'), 0, .52, 0, head, 32); for (const [x, z] of [[-.16, 0], [.16, 0], [0, .12], [0, -.12], [0, 0]]) ball(.19, felt('#f6f3ee'), x, .7, z, head);
    cyl(.27, .23, .07, felt('#33303a'), .7, .62, .32, body, 32); cyl(.22, .22, .025, felt('#f0c56a'), .7, .675, .32, body, 32);
    cyl(.028, .028, .42, felt('#33303a'), .42, .6, .36, body, 10).rotation.z = Math.PI / 2;
    for (const [x, z] of [[.66, .28], [.76, .38], [.73, .24]]) ball(.028, felt('#c98a3a'), x, .695, z, body, 1, .3, 1);
  }
  if (suit === 's-fish') {
    jumper('#8fd0ee', '#f7f4ef');
    const fish = (colour, x, y, z, tilt, parent) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = tilt; parent.add(g);
      ball(.09, felt(colour), 0, 0, 0, g, 1.3, .75, .3); cone(.06, .09, felt(colour), 0, g).position.set(-.14, 0, 0); g.children.at(-1).rotation.z = -Math.PI / 2;
      ball(.016, felt('#1a1420'), .06, .015, .035, g);
    };
    fish('#ff8a3d', -.2, .7, .53, .3, body); fish('#ffd45e', .22, .6, .56, -.4, body); fish('#ff6b8a', .08, .86, .42, .1, body);
    fish('#ff8a3d', 0, .52, .1, -.2, head); fish('#ffd45e', -.7, 1.45, .1, .4, body); fish('#3fa56a', .72, 1.2, .1, -.3, body);
  }
  if (suit === 's-muguet') {
    jumper('#4f9a5a', '#f7f4ef');
    const bell = (x, y, z, parent) => ball(.055, felt('#fbfaf5'), x, y, z, parent, 1, 1.15, 1);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; bell(Math.sin(a) * .34, .37 + (i % 2) * .05, Math.cos(a) * .31, head); ball(.07, felt('#3f8a4a'), Math.sin(a + .3) * .33, .36, Math.cos(a + .3) * .3, head, .7, .3, 1.2); }
    cyl(.016, .016, .8, felt('#3f8a4a'), .64, .85, .28, body, 8).rotation.z = -.18;
    for (let i = 0; i < 5; i++) bell(.66 + i * .035 + (i % 2 ? .08 : -.06), 1.24 - i * .11, .3, body);
    ball(.13, felt('#3f8a4a'), .54, .78, .27, body, .5, 2.2, .2).rotation.z = .35;
  }
  if (suit === 's-music') {
    jumper('#2b2540', '#ff6b8a');
    mesh(new THREE.TorusGeometry(.5, .04, 10, 40, Math.PI), felt('#ff6b8a'), 0, .05, 0, head);
    for (const s of [-1, 1]) cyl(.15, .15, .14, felt('#ff6b8a'), s * .52, .03, 0, head, 24).rotation.z = Math.PI / 2;
    ball(.22, felt('#d8943a'), -.12, .55, .6, body, 1, 1, .35); ball(.16, felt('#d8943a'), .08, .7, .6, body, 1, 1, .35);
    ball(.065, felt('#3a1f10'), -.06, .59, .67, body, 1, 1, .2);
    rbox(.48, .07, .04, felt('#6a3d1f'), .32, .86, .6, body, .01).rotation.z = .65;
    for (const [x, y] of [[-.72, 1.4], [.7, 1.65], [-.6, 1.9]]) { ball(.065, gloss('#ffd45e'), x, y, .1, body, 1.25, 1, 1); rbox(.02, .2, .02, gloss('#ffd45e'), x + .065, y + .1, .1, body, .004); }
  }
  if (suit === 's-juillet') {
    jumper('#f7f4ef', '#1f2f6a');
    for (const [y, r] of [[.56, .565], [.7, .475], [.84, .39]]) mesh(new THREE.TorusGeometry(r, .022, 8, 48), felt('#1f2f6a'), 0, y, 0, body).rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(.25, .065, 12, 36), felt('#d4213d'), 0, .99, .02, body).rotation.x = Math.PI / 2;
    ball(.36, felt('#232028'), .06, .42, -.02, head, 1.15, .36, 1.1); cyl(.02, .02, .09, felt('#232028'), .06, .56, -.02, head, 8);
    cyl(.022, .022, 1.1, felt('#8a5a30'), .68, .75, .25, body, 8);
    ['#1f4fbf', '#f7f4ef', '#d4213d'].forEach((c, i) => rbox(.14, .27, .03, felt(c), .76 + i * .14, 1.16, .25, body, .004));
  }
  if (suit === 's-santa') {
    jumper('#c92f3d', '#f7f4ef');
    for (const y of [.58, .74]) ball(.05, felt('#26202b'), 0, y, .57 - (y - .58) * .8, body);
    cone(.27, .5, felt('#c92f3d'), .66, head);
    mesh(new THREE.TorusGeometry(.26, .07, 12, 36), felt('#f7f4ef'), 0, .42, 0, head).rotation.x = Math.PI / 2;
    ball(.09, felt('#f7f4ef'), 0, .93, 0, head);
    for (let i = -3; i <= 3; i++) ball(.11, felt('#f7f4ef'), i * .085, -.3 - (3 - Math.abs(i)) * .025, .38 - Math.abs(i) * .03, head);
  }
  if (suit === 's-newyear') {
    jumper('#232a5c', '#e8b84a');
    cyl(.36, .36, .04, felt('#232a5c'), 0, .42, 0, head, 32); cyl(.23, .23, .46, felt('#232a5c'), 0, .66, 0, head, 32); cyl(.238, .238, .09, gold, 0, .49, 0, head, 32);
    for (const s of [-1, 1]) cone(.1, .2, gold, 0, body).position.set(s * .1, .92, .36), body.children.at(-1).rotation.z = s * Math.PI / 2;
    ball(.05, gold, 0, .92, .38, body);
    ['#ff6b8a', '#ffd45e', '#63d6c0', '#8fb4ff', '#ffd45e', '#ff6b8a'].forEach((c, i) => ball(.045, gloss(c), (i % 2 ? 1 : -1) * (.58 + (i % 3) * .1), .95 + i * .17, .1, body));
  }
  if (suit === 's-pumpkin') {
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ball(.25, felt(i % 2 ? '#f08a24' : '#e0741a'), Math.sin(a) * .36, .6, Math.cos(a) * .36, body, 1, 1.45, 1); }
    for (const s of [-1, 1]) cone(.075, .12, felt('#3a1f10'), 0, body).position.set(s * .15, .72, .6);
    mesh(new THREE.TorusGeometry(.14, .025, 8, 20, Math.PI), felt('#3a1f10'), 0, .56, .6, body).rotation.z = Math.PI;
    cyl(.05, .08, .24, felt('#3f8a4a'), 0, .54, 0, head, 12).rotation.z = .3;
    ball(.14, felt('#3f8a4a'), .15, .48, 0, head, 1.3, .25, .8);
  }
  if (suit === 's-love') {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ball(.2 - i * .03, felt('#f7f4ef'), s * (.55 + i * .16), .82 + i * .12, -.3, body, 1.3, .75, .3);
    mesh(new THREE.TorusGeometry(.24, .035, 10, 36), gold, 0, .72, 0, head).rotation.x = Math.PI / 2.3;
    for (const s of [-1, 1]) ball(.1, felt('#e8475f'), s * .075, .76, .5, body);
    cone(.165, .19, felt('#e8475f'), 0, body).position.set(0, .64, .5); body.children.at(-1).rotation.z = Math.PI;
  }
  if (suit === 's-easter') {
    for (const s of [-1, 1]) { ball(.12, felt('#f7f4ef'), s * .17, .72, -.02, head, .85, 2.9, .5).rotation.z = s * -.18; ball(.07, felt('#f4a3b4'), s * .175, .72, .04, head, .8, 3.6, .3).rotation.z = s * -.18; }
    jumper('#9fd8c8', '#ffd45e');
    cone(.1, .34, felt('#f08a24'), 0, body).position.set(.02, .66, .59); body.children.at(-1).rotation.z = Math.PI - .4;
    for (const s of [-1, 0, 1]) ball(.05, felt('#3fa56a'), .09 + s * .04, .86 - Math.abs(s) * .02, .55, body, .6, 1.6, .6);
  }
  if (suit === 's-hero') {
    cape('#d8404f'); jumper('#2f62c8', '#d8404f');
    ball(.13, felt('#ffd45e'), 0, .7, .5, body, 1, 1, .4);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; cone(.035, .09, felt('#d8404f'), 0, body).position.set(Math.sin(a) * .06, .7 + Math.cos(a) * .06, .56), body.children.at(-1).rotation.z = -a; }
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(.14, .045, 8, 28), felt('#d8404f'), s * .17, .06, .44, head);
  }
}

export function makePet(worn) {
  // a costume takes the place of hats, collars and glasses
  if (worn.suit) worn = { coat: worn.coat, suit: worn.suit };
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
  if (worn.suit) dress(worn.suit, head, body, gold);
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
export function thumbnails(only) {
  const wanted = ITEMS.filter(i => (!only || i.id === only) && !pictures[i.id]);
  if (!wanted.length) return pictures;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(128, 128);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // centre height, how much of the picture it fills, how far the camera looks down
  const frame = { hat: [1.62, 1.35, .12], face: [1.3, 1.15, .05], neck: [1.05, 1.35, .1], coat: [.95, 2.05, .15], suit: [1.08, 2.35, .12] };
  for (const item of wanted) {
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
