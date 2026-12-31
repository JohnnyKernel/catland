// The island at dusk: square with the school, the fish market and the library. Lanterns light up with progress.
import * as THREE from './lib/three.module.js';
import { felt, gloss, glow, mesh, ball, cyl, capsule, rbox, cat, girl, fish, sign, block, paint, rnd } from './toys.js';
import { makePet, makePost, makeToys } from './pet.js';
import { dressSquare, dressShop } from './decor.js';

const V = THREE.Vector3;
const AT = { square: 0, targ: -16, lib: 16, stage: 32 };

export function createWorld(host, total) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 300);
  scene.fog = new THREE.Fog('#4a4f86', 14, 55);

  const sky = mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, depthWrite: false, uniforms: { warm: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float warm; varying vec3 d;
      void main(){ float h=clamp(d.y*2.2,0.,1.);
        vec3 low=mix(vec3(.29,.31,.52),vec3(.95,.58,.42),warm), high=vec3(.07,.07,.22);
        gl_FragColor=vec4(mix(low,high,pow(h,.7)),1.);
        #include <colorspace_fragment>
      }`
  }), 0, 0, 0, scene);
  const moon = mesh(new THREE.SphereGeometry(2.4, 32, 32), new THREE.MeshBasicMaterial({ color: '#fff0c9', fog: false }), 20, 19, -75, scene);
  const starGeo = new THREE.BufferGeometry(), stars = [];
  for (let i = 0; i < 500; i++) { const a = rnd() * 6.28, b = .08 + rnd() * 1.3; stars.push(Math.cos(a) * Math.cos(b) * 120, Math.sin(b) * 120, Math.sin(a) * Math.cos(b) * 120); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#dfe4ff', size: .45, fog: false })));

  const hemi = new THREE.HemisphereLight('#b9c4ff', '#3a2b4a', 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe3bd', 2.1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 40 });
  scene.add(sun, sun.target);

  // cobbled ground
  const cobbles = paint(512, 512, (g, n) => {
    g.fillStyle = '#4a3f63'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
      g.fillStyle = `hsl(${252 + rnd() * 24} ${18 + rnd() * 10}% ${37 + rnd() * 13}%)`;
      g.beginPath(); g.roundRect((x + (y % 2) * .5) * n / 10 + 3, y * n / 10 + 3, n / 10 - 7, n / 10 - 7, 16); g.fill();
    }
  });
  cobbles.wrapS = cobbles.wrapT = THREE.RepeatWrapping; cobbles.repeat.set(16, 8);
  mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ map: cobbles, roughness: .95 }), 0, 0, -4, scene).rotation.x = -Math.PI / 2;

  // houses behind, their windows wake up with the lanterns
  const windows = [];
  for (let i = 0; i < 34; i++) {
    const x = -28 + i * 1.7 + rnd(), h = 1.6 + rnd() * 2.6, w = 1.3 + rnd() * .6, z = -7.5 - rnd() * 3;
    const house = new THREE.Group(); house.position.set(x, 0, z); scene.add(house);
    rbox(w, h, 1.2, felt(['#6c5a8c', '#8a6478', '#5b6f8f', '#7d6a66'][i % 4]), 0, h / 2, 0, house);
    const roof = mesh(new THREE.ConeGeometry(w * .82, 1.1, 4), felt(['#a8455c', '#c96a3f', '#46668a'][i % 3]), 0, h + .52, 0, house); roof.rotation.y = Math.PI / 4;
    for (let k = 0; k < 2; k++) {
      const m = new THREE.MeshStandardMaterial({ color: '#2b2648', emissive: '#ffc46b', emissiveIntensity: 0 });
      rbox(.3, .36, .05, m, (k - .5) * .55, h * .55, .63, house); windows.push(m);
    }
  }

  const lanterns = [];
  function lantern(x, y, z, parent) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const paper = new THREE.MeshStandardMaterial({ color: '#6a648c', emissive: '#ffb347', emissiveIntensity: 0, roughness: .6 });
    ball(.2, paper, 0, 0, 0, g, 1, 1.2, 1);
    for (const dy of [.23, -.23]) cyl(.09, .09, .05, gloss('#2a2038'), 0, dy, 0, g);
    cyl(.008, .008, .4, gloss('#2a2038'), 0, .44, 0, g, 6);
    g.traverse(o => o.castShadow = false);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffb347', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    halo.scale.setScalar(1.3); g.add(halo);
    return { g, paper, halo, k: 0 };
  }
  const soft = paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

  // ---------- places ----------
  const place = x => { const g = new THREE.Group(); g.position.x = x; scene.add(g); return g; };
  const actors = [];
  // narrow: where the character stands on a phone held upright
  const actor = (obj, x, y, z, turn, parent, who, narrow) => { obj.position.set(x, y, z); obj.rotation.y = turn; parent.add(obj); actors.push({ obj, who, wide: new V(x, y, z), narrow: new V(...(narrow ?? [x, y, z])) }); return obj; };
  const string = (parent, y, z, width, n) => {
    const curve = new THREE.QuadraticBezierCurve3(new V(-width / 2, y + .5, z), new V(0, y - .1, z), new V(width / 2, y + .5, z));
    mesh(new THREE.TubeGeometry(curve, 40, .012, 6), gloss('#2a2038'), 0, 0, 0, parent).castShadow = false;
    return Array.from({ length: n }, (_, i) => { const p = curve.getPoint((i + 1) / (n + 1)); return lantern(p.x, p.y - .55, p.z, parent); });
  };

  // square with the school under seven whiskers
  const square = place(AT.square);
  rbox(4.4, 2.7, 1.4, felt('#d9b48a'), 0, 1.35, -3.2, square, .12);
  const roof = mesh(new THREE.ConeGeometry(3.3, 1.5, 4), felt('#8c3f5c'), 0, 3.4, -3.2, square); roof.rotation.y = Math.PI / 4; roof.scale.z = .42;
  for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(.36, .7, 4), felt('#8c3f5c'), s * 1.45, 4, -3.2, square).rotation.y = Math.PI / 4;
  rbox(1, 1.5, .1, felt('#5a3550'), 0, .75, -2.46, square, .45);
  for (const x of [-1.45, 1.45]) { const m = new THREE.MeshStandardMaterial({ color: '#2b2648', emissive: '#ffc46b', emissiveIntensity: .35 }); mesh(new THREE.CircleGeometry(.34, 32), m, x, 1.5, -2.44, square); mesh(new THREE.TorusGeometry(.36, .05, 8, 32), felt('#f6e7cf'), x, 1.5, -2.44, square); windows.push(m); }
  const board = sign('Szkoła pod Siedmioma Wąsami', 3.4, .46); board.position.set(0, 2.3, -2.43); square.add(board);
  lanterns.push(...string(square, 3.5, -1.4, 6.4, total));
  actor(girl(), -.2, 0, .5, .12, square, 'alicja');
  actor(cat({ base: '#e8862f', mark: '#a8521b', kind: 'stripes', size: .9, scarf: '#2f8f7a', plump: 1.14 }), -1.75, 0, -.1, .45, square, 'liczydlo');
  actor(cat({ base: '#f1e2c8', mark: '#d9772c', kind: 'patches', size: .86, glasses: true }), 1.55, 0, -.1, -.4, square, 'literka');

  // fish market
  const targ = place(AT.targ);
  for (const x of [-2.1, 2.1]) cyl(.07, .07, 3.1, felt('#7a5236'), x, 1.55, -1.15, targ);
  for (let i = 0; i < 10; i++) { const s = rbox(.46, .08, 1.7, felt(i % 2 ? '#f6e7cf' : '#c8385a'), -2.07 + i * .46, 3.08, -.7, targ, .03); s.rotation.x = .28; }
  const stallSign = sign('RYBNY TARG', 1.9, .44); stallSign.position.set(0, 2.62, .05); targ.add(stallSign);
  rbox(3.9, .16, 1.15, felt('#a8713f'), 0, .86, .15, targ);
  for (const x of [-1.75, 1.75]) rbox(.16, .8, .9, felt('#7a5236'), x, .4, .15, targ);
  rbox(3.6, .55, .08, felt('#8c5c36'), 0, .45, .66, targ);
  actor(cat({ base: '#e8862f', mark: '#a8521b', kind: 'stripes', size: 1, scarf: '#2f8f7a', plump: 1.14 }), -1.25, .1, -.95, .18, targ, 'liczydlo', [-1.15, .1, -.95]);
  actor(girl(), 2.75, 0, .35, -.45, targ, 'alicja', [1.25, .1, -.9]);
  const basket = new THREE.Group(); basket.position.set(1.05, 0, 1.55); targ.add(basket);
  cyl(.75, .56, .5, felt('#c79a55'), 0, .25, 0, basket, 24);
  for (const y of [.12, .3, .5]) mesh(new THREE.TorusGeometry(.6 + y * .28, .04, 8, 40), felt('#a87b3c'), 0, y, 0, basket).rotation.x = Math.PI / 2;
  const targLamps = [lantern(-2.1, 2.4, -.2, targ), lantern(2.1, 2.4, -.2, targ)];

  // library
  const lib = place(AT.lib);
  rbox(6.6, 3.4, .3, felt('#6b4632'), 0, 1.7, -1.9, lib);
  for (let r = 0; r < 4; r++) {
    rbox(6.3, .09, .5, felt('#8c5c36'), 0, .5 + r * .72, -1.62, lib, .02);
    for (let x = -3; x < 3; ) {
      const w = .09 + rnd() * .13, h = .34 + rnd() * .26;
      rbox(w, h, .3, felt(['#c8385a', '#2f8f7a', '#f0b429', '#5a6fb5', '#e8862f', '#8a5aa8'][Math.floor(rnd() * 6)]), x + w / 2, .55 + r * .72 + h / 2, -1.6, lib, .025).rotation.z = rnd() < .08 ? .22 : 0;
      x += w + (rnd() < .1 ? .22 : .012);
    }
  }
  const libSign = sign('BIBLIOTEKA MRUCZANKA', 2.8, .42); libSign.position.set(0, 3.42, -1.6); lib.add(libSign);
  rbox(3.9, .14, 1.1, felt('#a8713f'), 0, .72, .35, lib);
  for (const x of [-1.75, 1.75]) rbox(.16, .68, .8, felt('#7a5236'), x, .34, .35, lib);
  actor(cat({ base: '#f1e2c8', mark: '#d9772c', kind: 'patches', size: 1, glasses: true }), -2.55, 0, .25, .4, lib, 'literka', [-1.35, 0, -.65]);
  actor(girl(), 2.6, 0, .35, -.45, lib, 'alicja', [1.35, 0, -.65]);
  const libLamps = [lantern(-2.9, 2.5, -.9, lib), lantern(2.9, 2.5, -.9, lib)];

  // one stage, dressed for each of the other six teachers
  const stage = place(AT.stage), sets = {};
  const theme = (key, title, wall, trim, coat, build) => {
    const g = new THREE.Group(); g.visible = false; stage.add(g); sets[key] = g;
    rbox(5.8, 3.2, .3, felt(wall), 0, 1.6, -1.9, g, .14);
    rbox(6, .22, .6, felt(trim), 0, 3.22, -1.82, g);
    const s = sign(title, 3.2, .46); s.position.set(0, 2.72, -1.7); g.add(s);
    actor(cat(coat), -1.6, 0, -.2, .4, g, key, [-1.2, 0, -.5]);
    actor(girl(), 1.65, 0, .1, -.42, g, 'alicja', [1.2, 0, -.55]);
    build(g);
  };
  const ring = (r, t, color, x, y, z, g) => mesh(new THREE.TorusGeometry(r, t, 10, 40), felt(color), x, y, z, g);
  theme('przyroda', 'OGRÓD KOCIMIĘTKI', '#4f7a52', '#35593a', { base: '#8f8f9c', mark: '#5d5d6b', kind: 'stripes', scarf: '#6fae4f' }, g => {
    for (let i = 0; i < 9; i++) {
      const x = -2.5 + i * .62, h = .4 + rnd() * .7;
      cyl(.04, .05, h, felt('#3f8a45'), x, h / 2, -1.25, g, 8);
      ball(.17, felt(['#f0b429', '#e8646e', '#b98ad6', '#f6e7cf'][i % 4]), x, h + .08, -1.25, g);
    }
  });
  theme('spol', 'RATUSZOWY PLACYK', '#8a6a8f', '#5d4468', { base: '#6b4a34', mark: '#3f2a1d', kind: 'patches', scarf: '#c8385a', plump: 1.16, glasses: true }, g => {
    for (const x of [-2.2, -.8, .8, 2.2]) cyl(.14, .16, 2.2, felt('#f6e7cf'), x, 1.1, -1.55, g);
    cyl(.03, .03, 1.5, gloss('#d9a441'), 2.6, .75, -.9, g, 8);
    rbox(.6, .2, .04, felt('#f6f2ea'), 2.28, 1.4, -.9, g, .02); rbox(.6, .2, .04, felt('#c8283c'), 2.28, 1.2, -.9, g, .02);
  });
  theme('art', 'TEATR NA DACHU', '#3b2a5c', '#7a2f4f', { base: '#f4f0ea', mark: '#f4f0ea', scarf: '#8a5aa8' }, g => {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) capsule(.17, 2.5, felt('#b02f4c'), s * (2.75 - i * .25), 1.6, -1.55 + (i % 2) * .08, g);
    for (let i = 0; i < 9; i++) ball(.09, glow(['#ffd678', '#5fd0b0', '#ff8f7a'][i % 3], .9), -2 + i * .5, 2.3 - Math.sin(i / 8 * Math.PI) * .25, -1.65, g);
  });
  theme('tech', 'WARSZTAT TRYBIKÓW', '#56657d', '#374257', { base: '#2f2b33', mark: '#2f2b33', belly: '#d8d2da', scarf: '#f0b429' }, g => {
    for (const [x, y, r, c] of [[-.6, 1.5, .55, '#f0b429'], [.35, 1.05, .38, '#e8862f'], [.9, 1.75, .46, '#5fb4d9']]) {
      ring(r, .09, c, x, y, -1.65, g);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; rbox(.16, .16, .14, felt(c), x + Math.cos(a) * (r + .11), y + Math.sin(a) * (r + .11), -1.65, g, .03).rotation.z = a; }
    }
  });
  theme('ang', 'PORT WIELU GŁOSÓW', '#3f6f96', '#2b4c6b', { base: '#d98a3d', mark: '#8c521d', kind: 'stripes', scarf: '#2b4c8f', plump: 1.1 }, g => {
    for (let i = 0; i < 12; i++) ball(.34, felt(i % 2 ? '#5fb4d9' : '#4a93c4'), -2.75 + i * .5, .05, -1.35, g, 1, .7, .6);
    cyl(.05, .05, 1.9, felt('#7a5236'), .1, 1.25, -1.6, g, 10);
    mesh(new THREE.ConeGeometry(.75, 1.4, 3), felt('#f6e7cf'), .55, 1.45, -1.62, g).scale.z = .08;
    rbox(1.7, .4, .3, felt('#a8455c'), .2, .42, -1.55, g);
  });
  theme('ruch', 'ŁĄKA SKOKÓW', '#5f9fae', '#4d7f3f', { base: '#f2b441', mark: '#b97a12', kind: 'stripes', scarf: '#e8646e', plump: .9 }, g => {
    for (let i = 0; i < 7; i++) ball(.5, felt('#5f9a47'), -2.6 + i * .87, 0, -1.5, g, 1, .75, .5);
    ball(.26, gloss('#e8646e', { roughness: .4 }), .55, .26, -.2, g);
    for (const [x, c] of [[-.55, '#f0b429'], [.05, '#5fb4d9']]) ring(.3, .04, c, x, .06, .2, g).rotation.x = Math.PI / 2;
  });

  theme('szkola', 'KLASA', '#d9b48a', '#8c3f5c', { base: '#f1e2c8', mark: '#d9772c', kind: 'patches', glasses: true }, g => {
    rbox(2.6, 1.35, .1, felt('#8c5c36'), 0, 1.55, -1.7, g); rbox(2.4, 1.15, .1, felt('#2f5d4a'), 0, 1.55, -1.66, g);
    const chalk = sign('Aa Bb Cc  1 2 3', 2, .42, '#2f5d4a', '#f6f2ea'); chalk.position.set(0, 1.7, -1.6); g.add(chalk);
    for (const x of [-.75, .75]) {
      rbox(.95, .08, .6, felt('#c9a06a'), x, .62, .5, g);
      for (const s of [-.38, .38]) rbox(.08, .6, .45, felt('#7a5236'), x + s, .3, .5, g);
      rbox(.34, .05, .26, felt(x < 0 ? '#5a6fb5' : '#c8385a'), x, .69, .5, g);
    }
  });

  // ---------- things that tasks move ----------
  const props = new THREE.Group(); scene.add(props);
  let items = [];
  function clearProps() { props.clear(); items = []; tweens.length = 0; }
  function put(obj, pos, key, parent = props) {
    obj.position.copy(pos); parent.add(obj);
    const it = { obj, key, home: pos.clone() }; obj.traverse(o => o.userData.item = it); items.push(it); return it;
  }
  const tweens = [];
  function move(it, to, dur = .5, arc = .8, delay = 0) {
    const from = it.obj.position.clone();
    return new Promise(done => tweens.push({ t: -delay, dur, done, fn: k => { it.obj.position.lerpVectors(from, to, k); it.obj.position.y += Math.sin(k * Math.PI) * arc; } }));
  }
  // spots on the counter, in the basket, on the desk (world coordinates)
  const spot = {
    counter: (i) => new V(AT.targ - 1.45 + (i % 8) * .42 + (i > 7 ? .21 : 0), 1.1, i > 7 ? .45 : -.12),
    basket: (i) => new V(AT.targ + 1.05 + ((i % 4) - 1.5) * .3, .62 + Math.floor(i / 4) * .14, 1.55 + ((Math.floor(i / 4) % 2) - .5) * .28),
    desk: (i, n, z = .45) => new V(AT.lib + (i - (n - 1) / 2) * .72, 1.09, z),
  };

  // the child's cat lives on the square and in the shop
  const shop = new THREE.Group(); shop.visible = false; stage.add(shop); sets.shop = shop;
  rbox(5.8, 3.2, .3, felt('#7a4f7a'), 0, 1.6, -1.9, shop, .14);
  rbox(6, .22, .6, felt('#f3a51f'), 0, 3.22, -1.82, shop);
  const shopSign = sign('CAT SHOP', 2.4, .46); shopSign.position.set(0, 2.72, -1.7); shop.add(shopSign);
  for (let i = 0; i < 3; i++) rbox(5, .08, .34, felt('#c9a06a'), 0, .75 + i * .6, -1.62, shop);
  for (let i = 0; i < 12; i++) ball(.15, felt(['#e8646e', '#5fb4d9', '#ffd678', '#5fd0b0'][i % 4]), -2.2 + i * .4, [.94, 1.54, 2.14][i % 3], -1.6, shop);
  actor(girl(), -1.7, 0, -.1, .4, shop, 'alicja', [-1.25, 0, -.7]);
  const homes = [
    { parent: square, cat: [.85, 0, 1.15, -.25], size: .55, post: [1.55, 0, 1.0], narrow: [.6, 0, 1.25] },
    { parent: shop, cat: [0, 0, .35, .25], size: .85, post: [1.0, 0, .2], narrow: [-.1, 0, .5] },
  ];
  let outfit = '', pets = [];
  function wear(worn) {
    const next = JSON.stringify(worn);
    if (next === outfit) return;
    outfit = next;
    for (const p of pets) {
      p.parent.remove(p.pet, p.extras);
      actors.splice(actors.findIndex(a => a.obj === p.pet), 1);
    }
    pets = homes.map(h => {
      const pet = makePet(worn), extras = new THREE.Group(), [x, y, z, turn] = h.cat;
      pet.scale.setScalar(h.size);
      actor(pet, x, y, z, turn, h.parent, 'pet', h.narrow);
      const toys = makeToys(worn); toys.position.set(x, y, z); toys.scale.setScalar(h.size); extras.add(toys);
      if (worn.post) { const post = makePost(); post.position.set(...h.post); post.scale.setScalar(h.size); extras.add(post); }
      h.parent.add(extras);
      return { parent: h.parent, pet, extras, turn, side: Math.atan2(h.post[0] - x, h.post[2] - z) };
    });
    frame();
  }
  function scratch() {
    for (const p of pets) { p.pet.userData.claw = 1; p.pet.rotation.y = p.side; }
    clearTimeout(scratch.back);
    scratch.back = setTimeout(() => pets.forEach(p => p.pet.rotation.y = p.turn), 900);
  }

  const moving = [];
  dressSquare(square, moving); dressShop(shop, moving);
  let roaming = null;

  // ---------- camera ----------
  const VIEWS = {
    square: { x: AT.square, y: 1.6, w: 6.2, h: 4.4, el: 9 },
    targ: { x: AT.targ, y: 1.45, w: 6, h: 3.6, el: 19 },
    roof: { x: AT.targ, y: 5.2, w: 6.4, h: 2.2, el: 8 },
    lib: { x: AT.lib, y: 1.55, w: 6, h: 3.4, el: 13 },
    stage: { x: AT.stage, y: 1.55, w: 6, h: 3.4, el: 11 },
    shop: { x: AT.stage, y: 1.15, w: 4.6, h: 2.9, el: 12 },
  };
  let view = VIEWS.square, insets = { top: 0, bottom: 0 };
  const goalCam = new V(), goalLook = new V(), look = new V();
  function frame() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h); camera.aspect = w / h;
    camera.fov = roaming ? 50 : 32;
    if (roaming) { camera.clearViewOffset(); camera.updateProjectionMatrix(); return; }
    const free = Math.max(h - insets.top - insets.bottom, h * .34);
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const narrow = w / h < .8;
    for (const a of actors) a.obj.position.copy(narrow ? a.narrow : a.wide);
    const vw = narrow ? view.w * .82 : view.w;                       // phones crop the far edges to keep things large
    const dist = Math.max(vw / 2 / (t * w / h), view.h / 2 / (t * free / h));
    const el = THREE.MathUtils.degToRad(view.el);
    goalLook.set(view.x, view.y, 0);
    goalCam.set(view.x, view.y + Math.sin(el) * dist, Math.cos(el) * dist);
    camera.clearViewOffset();
    camera.setViewOffset(w, h, 0, h / 2 - (insets.top + free / 2), w, h);
    camera.updateProjectionMatrix();
    scene.fog.near = dist + 5; scene.fog.far = dist + 45;
  }

  let lit = 0, speaking = null, time = 0;
  const ray = new THREE.Raycaster();
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    return ray.intersectObjects(props.children, true)[0]?.object.userData.item ?? null;
  }
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .05); time += dt;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i]; t.t += dt; if (t.t < 0) continue;
      const k = Math.min(1, t.t / t.dur); t.fn(k * k * (3 - 2 * k));
      if (k === 1) { tweens.splice(i, 1); t.done(); }
    }
    for (const a of actors) a.obj.userData.tick(time, speaking === a.who);
    const k = lit / total, ease = 1 - Math.exp(-dt * 2.4);
    lanterns.forEach((l, i) => light(l, i < lit, ease, i));
    targLamps.concat(libLamps).forEach((l, i) => light(l, true, ease, i));
    windows.forEach((m, i) => m.emissiveIntensity += ((i % 7) / 7 < k || i >= windows.length - 2 ? 1.2 : 0) * ease - m.emissiveIntensity * ease);
    sky.material.uniforms.warm.value += (k * .7 - sky.material.uniforms.warm.value) * ease;
    let to = goalCam, at = goalLook;
    if (roaming) {
      const r = roaming(dt, time); to = r.position; at = r.look;
      scene.fog.near = r.far + 7; scene.fog.far = r.far + 40;
    } else moving.forEach(f => f(time));
    camera.position.lerp(to, 1 - Math.exp(-dt * 4)); look.lerp(at, 1 - Math.exp(-dt * 4));
    camera.lookAt(look);
    sun.target.position.set(look.x, 0, look.z); sun.position.set(look.x - 5, 9, look.z + 8);
    renderer.render(scene, camera);
  });
  function light(l, on, ease, i) {
    l.k += ((on ? 1 : 0) - l.k) * ease;
    l.paper.emissiveIntensity = l.k * (1.5 + Math.sin(time * 2 + i) * .15);
    l.halo.material.opacity = l.k * .55;
    l.g.rotation.z = Math.sin(time * 1.1 + i * 1.3) * .05;
  }

  return {
    canvas: renderer.domElement, spot, put, move, clearProps, pick, wear, scratch, scene, camera,
    // hands the camera to the walk, and takes it back; either way without a long glide between them
    roam(fn) {
      roaming = fn;
      renderer.setPixelRatio(Math.min(devicePixelRatio, fn ? 1.5 : 2));   // the garden is the heaviest scene
      frame();
      if (fn) { const r = fn(0, time); camera.position.copy(r.position); look.copy(r.look); }
      else { camera.position.copy(goalCam); look.copy(goalLook); }
    },
    get items() { return items; },
    go(name, next) { view = VIEWS[name]; if (next) insets = next; frame(); },
    lights(n) { lit = n; },
    dress(key) { for (const [k, g] of Object.entries(sets)) g.visible = k === key; },
    speak(who) { speaking = who; },
    snap() { camera.position.copy(goalCam); look.copy(goalLook); },
  };
}
export { fish, block, sign, cat, felt, rbox };
