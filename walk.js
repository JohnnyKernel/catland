// A garden to walk around as Alicja, with her kitten following, and a game of catching letters.
// Phone: stick and jump button on the screen. Computer: WASD or arrows, space, or click the ground.
import * as THREE from './lib/three.module.js';
import { felt, gloss, glow, mesh, ball, cyl, rbox, cat, girl, sign, paint, rnd } from './toys.js';
import { makePet } from './pet.js';
import * as deco from './decor.js';
import * as sound from './sound.js';

const V = THREE.Vector3;
const HOME = 80, RIM = 11.2;                       // where the garden stands, and how far one can go
const SHOP = new V(-7, 0, -2);
const WORDS = [['KOT', '🐱'], ['DOM', '🏠'], ['LAS', '🌲'], ['MAMA', '👩'], ['TATA', '👨'], ['RYBA', '🐟'], ['SOWA', '🦉'], ['KURA', '🐔'], ['LODY', '🍦'], ['MLEKO', '🥛'], ['BUTY', '👟'], ['SER', '🧀'], ['OSA', '🐝'], ['PIES', '🐶']];
const PRIZE = 5, PAID = 5;
const mix = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

export function createWalk({ $, world, journey, reset, openShop, square, setCurrent }) {
  let garden, moving, hero, pet, outfit, npcs, balls, blocks, game = null, active = false;
  const solid = [];                                // [x, z, radius]
  const speed = new V(), goal = new V();
  let hasGoal = false, jump = 0, frozen = 0, stick = { x: 0, y: 0 };
  const keys = new Set();

  function build() {
    garden = new THREE.Group(); garden.position.x = HOME; world.scene.add(garden); moving = [];
    const water = mesh(new THREE.CircleGeometry(40, 64), gloss('#24486e', { roughness: .25 }), 0, -.32, 0, garden);
    water.rotation.x = -Math.PI / 2;
    const ripples = [0, 1, 2].map(i => { const r = mesh(new THREE.TorusGeometry(1, .012, 6, 90), glow('#5fa8d0', .6), 0, -.28, 0, garden); r.rotation.x = Math.PI / 2; r.castShadow = false; r.userData.live = true; return r; });
    moving.push(t => ripples.forEach((r, i) => { const k = (t * .06 + i / 3) % 1; r.scale.setScalar(12.6 + k * 5); r.visible = k < .9; }));
    const grass = paint(512, 512, (g, n) => {
      g.fillStyle = '#4c7a55'; g.fillRect(0, 0, n, n);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `hsl(${105 + rnd() * 40} ${28 + rnd() * 18}% ${28 + rnd() * 20}%)`; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, 2, 5 + rnd() * 5, rnd() - .5, 0, 7); g.fill(); }
    });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(9, 9);
    mesh(new THREE.CylinderGeometry(12, 11.4, .5, 72), felt('#6b4a4a'), 0, -.26, 0, garden).castShadow = false;
    const lawn = mesh(new THREE.CircleGeometry(12, 72), new THREE.MeshStandardMaterial({ map: grass, roughness: .97 }), 0, .001, 0, garden);
    lawn.rotation.x = -Math.PI / 2; lawn.castShadow = false;
    // stepping stones from the fountain to the school, the shop and the pond
    const stone = felt('#bcaec6');
    for (const [tx, tz] of [[0, -8], [-6, -1.8], [6, 3.5], [0, 8]]) for (let i = 1; i <= 9; i++) {
      const k = i / 9.6, s = cyl(.3 + rnd() * .08, .34, .05, stone, tx * k + (rnd() - .5) * .3, .02, tz * k + (rnd() - .5) * .3, garden, 9);
      s.castShadow = false;
    }
    deco.fountain(garden, 0, 0, 1.25, moving); solid.push([0, 0, 1.55]);

    // the school
    const school = new THREE.Group(); school.position.set(0, 0, -9.2); garden.add(school);
    rbox(5.2, 2.6, 1.4, felt('#d9b48a'), 0, 1.3, 0, school, .12);
    const roof = mesh(new THREE.ConeGeometry(3.9, 1.6, 4), felt('#8c3f5c'), 0, 3.4, 0, school); roof.rotation.y = Math.PI / 4; roof.scale.z = .38;
    rbox(1, 1.5, .1, felt('#5a3550'), 0, .75, .72, school, .45);
    for (const x of [-1.6, 1.6]) { mesh(new THREE.CircleGeometry(.36, 32), glow('#ffc46b', .9), x, 1.45, .73, school); mesh(new THREE.TorusGeometry(.38, .05, 8, 32), felt('#f6e7cf'), x, 1.45, .73, school); }
    const board = sign('Szkoła pod Siedmioma Wąsami', 3.8, .5); board.position.set(0, 2.2, 1.15); school.add(board);
    deco.smoke(school, 1.3, 4, 0, moving);
    for (let x = -2.2; x <= 2.3; x += 1.1) solid.push([x, -9.2, .95]);

    // the Cat Shop stall
    const stall = new THREE.Group(); stall.position.copy(SHOP); stall.rotation.y = .6; garden.add(stall);
    rbox(2.6, .9, .9, felt('#a8713f'), 0, .45, 0, stall);
    for (const x of [-1.2, 1.2]) cyl(.06, .06, 2.3, felt('#7a5236'), x, 1.15, -.35, stall, 8);
    for (let i = 0; i < 7; i++) rbox(.4, .08, 1.3, felt(i % 2 ? '#f6e7cf' : '#e8646e'), -1.2 + i * .4, 2.35, 0, stall, .03).rotation.x = .25;
    const name = sign('CAT SHOP', 1.8, .44); name.position.set(0, 1.9, .55); stall.add(name);
    deco.yarn(stall, -.7, 0, '#5fb4d9', .2).position.y = 1.1; deco.yarn(stall, 0, 0, '#f0b429', .2).position.y = 1.1; deco.yarn(stall, .7, 0, '#b98ad6', .2).position.y = 1.1;
    solid.push([SHOP.x - .7, SHOP.z + .45, .8], [SHOP.x + .7, SHOP.z - .45, .8], [SHOP.x, SHOP.z, .9]);

    // pond with lilies
    const pond = new THREE.Group(); pond.position.set(6.6, 0, 4); garden.add(pond);
    cyl(2.1, 2.1, .06, gloss('#3f8fc0', { roughness: .1 }), 0, .02, 0, pond, 48).castShadow = false;
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; ball(.24, felt('#a99bb5'), Math.cos(a) * 2.15, .06, Math.sin(a) * 2.15, pond, 1, .6, 1); }
    for (let i = 0; i < 6; i++) {
      const lily = new THREE.Group(); lily.userData.live = true; pond.add(lily);
      cyl(.26, .26, .03, felt('#4f9a5a'), 0, .07, 0, lily, 16); if (i % 2) ball(.09, felt('#ff8fb8'), 0, .16, 0, lily);
      const a = i * 1.1, r = .4 + (i % 3) * .5;
      moving.push(t => lily.position.set(Math.cos(a + t * .08) * r, Math.sin(t * 1.4 + i) * .012, Math.sin(a + t * .08) * r));
    }
    solid.push([6.6, 4, 2.3]);

    for (let i = 0; i < 24; i++) {
      const a = i / 24 * 6.283 + .1, x = Math.cos(a) * 10.9, z = Math.sin(a) * 10.9;
      if (z < -8 && Math.abs(x) < 4) continue;
      if (z > 8 && Math.abs(x) < 6) deco.yarn(garden, x, z, ['#e8646e', '#5fb4d9', '#ffd45e'][i % 3], .3);   // low things in front, so nothing hides Alicja
      else { deco.tree(garden, x, z, .9 + rnd() * .5, moving); solid.push([x, z, .5]); }
    }
    for (const [x, z] of [[-4, -5], [4, -5]]) { deco.tree(garden, x, z, 1.1, moving, '#e58fb0'); solid.push([x, z, .45]); }
    for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-3, 3], [3, 3], [-6, 3.5], [5.5, -2.5]]) { deco.lampPost(garden, x, z, moving); solid.push([x, z, .25]); }
    const beds = [];
    for (const [cx, cz] of [[-6, -6], [6, -6], [-7, 3], [-3, 7], [3, 7], [8, -1], [-2, -7], [2, -7]]) for (let i = 0; i < 16; i++) beds.push([cx + (rnd() - .5) * 1.8, cz + (rnd() - .5) * 1.4]);
    deco.flowers(garden, beds, moving);
    deco.butterflies(garden, 10, [0, 0, 7, 6], moving);
    deco.fireflies(garden, 110, [0, 0, 11, 11], moving);

    deco.bake(garden);

    // balls of yarn to kick about
    balls = [['#e8646e', 3, 1.5], ['#5fd0b0', -3.5, -3.5], ['#ffd45e', -1.5, 4.5]].map(([c, x, z]) => ({ obj: deco.yarn(garden, x, z, c, .34), v: new V() }));

    npcs = [
      [cat({ base: '#e8862f', mark: '#a8521b', kind: 'stripes', size: .85, scarf: '#2f8f7a', plump: 1.14 }), [[-4, 1], [-5, -4], [-2, -5]]],
      [cat({ base: '#f1e2c8', mark: '#d9772c', kind: 'patches', size: .8, glasses: true }), [[4, -1], [3, -6], [7, -4]]],
      [cat({ base: '#2f2b33', mark: '#2f2b33', belly: '#d8d2da', size: .7, scarf: '#f0b429' }), [[2, 4], [-4, 6], [1, 8]]],
    ].map(([obj, path]) => { obj.position.set(path[0][0], 0, path[0][1]); garden.add(obj); return { obj, path, next: 1, rest: 1 + rnd() * 3 }; });

    hero = girl(); garden.add(hero);
  }

  // the kitten wears what it wears in the shop
  function dressPet() {
    const worn = JSON.stringify(journey().state().worn ?? {});
    if (worn === outfit) return;
    outfit = worn;
    const at = pet?.position.clone();
    if (pet) garden.remove(pet);
    pet = makePet(JSON.parse(worn)); pet.scale.setScalar(.6); garden.add(pet);
    pet.position.copy(at ?? hero.position).x += at ? 0 : .9;
  }

  // ---------- the letter game ----------
  const hud = (html, mood = '') => { $('walkText').innerHTML = html; $('walkText').className = mood; };
  const progress = () => `${game.words[game.n][1]} ${[...game.words[game.n][0]].map((c, i) => `<b class="${i < game.got ? 'got' : i === game.got ? 'next' : ''}">${c}</b>`).join('')}`;

  function letter(char, used) {
    const g = new THREE.Group(), lift = new THREE.Group(); g.add(lift);
    rbox(.66, .66, .3, felt('#f0b429', { bumpScale: .25 }), 0, 0, 0, lift, .12);
    for (const s of [1, -1]) { const face = sign(char, .54, .54); face.position.z = s * .161; face.rotation.y = s < 0 ? Math.PI : 0; lift.add(face); }
    deco.halo('#ffd45e', 1.7, .4, lift, 0, 0, -.2);
    let x, z, tries = 0;
    do { const a = rnd() * 6.283, r = 3 + rnd() * 6.5; x = Math.cos(a) * r; z = Math.sin(a) * r; }
    while (++tries < 200 && (solid.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + .9) || used.some(o => Math.hypot(x - o.x, z - o.z) < 2.6) || Math.hypot(x - hero.position.x, z - hero.position.z) < 3));
    g.position.set(x, 0, z); used.push(g.position); garden.add(g);
    return { g, lift, char, phase: rnd() * 6, shake: 0, away: false };
  }

  function clearLetters() { blocks?.forEach(b => garden.remove(b.g)); blocks = []; }

  function deal() {
    clearLetters();
    const word = game.words[game.n][0], used = [];
    const extra = mix([...'ABEGIKLMNOPRSTUWZ'].filter(c => !word.includes(c))).slice(0, 2);
    blocks = [...word, ...extra].map(c => letter(c, used));
    game.got = 0; hud(progress());
    $('walkHint').textContent = `Zbierz po kolei litery słowa ${word}.`;
  }

  function play() {
    game = { words: mix(WORDS).slice(0, 3), n: 0, got: 0 };
    $('walkPlay').hidden = true; deal();
  }

  function finish() {
    const paid = journey().playPrize(PRIZE, PAID);
    if (paid) journey().add(10);
    sound.fx('win'); clearLetters(); game = null; jump = .001;
    hud(paid ? `🎉 Brawo! +${PRIZE} monet i 10 XP` : '🎉 Brawo! Monety za gry wrócą jutro.', 'good');
    $('walkHint').textContent = ''; $('walkPlay').hidden = false; $('walkPlay').textContent = '🔤 Jeszcze raz';
  }

  function touchLetters(t, dt) {
    for (const b of blocks ?? []) {
      b.lift.position.y = .85 + Math.sin(t * 2.2 + b.phase) * .12;
      b.shake = Math.max(0, b.shake - dt);
      b.lift.rotation.y = Math.sin(t * 1.2 + b.phase) * .5 + Math.sin(t * 40) * b.shake * .5;
      const d = Math.hypot(b.g.position.x - hero.position.x, b.g.position.z - hero.position.z);
      if (d > 1.3) b.away = true;                 // a wrong letter counts once per visit
      if (d > .75 || !game || !b.away) continue;
      const word = game.words[game.n][0];
      b.away = false;
      if (b.char !== word[game.got]) {
        sound.fx('no'); b.shake = 1; frozen = 3; hasGoal = false;
        $('walkHint').textContent = `To ${b.char}. Poszukaj litery ${word[game.got]}.`;
        continue;
      }
      sound.fx('tap'); game.got++; hud(progress());
      $('walkHint').textContent = '';
      garden.remove(b.g); blocks.splice(blocks.indexOf(b), 1);
      if (game.got < word.length) break;
      sound.fx('win'); jump = .001; game.n++;
      if (game.n === game.words.length) return finish();
      $('walkHint').textContent = `Dobrze: ${word}!`;
      clearLetters(); frozen = 0;
      const round = game; setTimeout(() => { if (active && game === round) deal(); }, 1400);
      break;
    }
  }

  // ---------- moving ----------
  function push(p, radius) {
    for (const [x, z, r] of solid) {
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), min = r + radius;
      if (d < min && d > .001) { p.x = x + dx / d * min; p.z = z + dz / d * min; }
    }
    const d = Math.hypot(p.x, p.z);
    if (d > RIM) { p.x *= RIM / d; p.z *= RIM / d; }
  }
  const turnTo = (obj, angle, k) => { const d = Math.atan2(Math.sin(angle - obj.rotation.y), Math.cos(angle - obj.rotation.y)); obj.rotation.y += d * k; };
  const look = new V(), camGoal = new V();

  function update(dt, t) {
    moving.forEach(f => f(t));
    const p = hero.position;
    let x = stick.x + (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let z = stick.y + (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    if (x || z) hasGoal = false;
    else if (hasGoal) {
      x = goal.x - p.x; z = goal.z - p.z;
      const d = Math.hypot(x, z);
      if (d < .2) { hasGoal = false; x = z = 0; } else { x /= d; z /= d; }
    }
    const len = Math.hypot(x, z); if (len > 1) { x /= len; z /= len; }
    if (frozen > 0) { frozen -= dt; x = z = 0; }
    speed.x += (x * 3.8 - speed.x) * Math.min(1, dt * 10); speed.z += (z * 3.8 - speed.z) * Math.min(1, dt * 10);
    p.x += speed.x * dt; p.z += speed.z * dt; push(p, .35);
    const pace = Math.min(1, Math.hypot(speed.x, speed.z) / 3);
    if (pace > .15) turnTo(hero, Math.atan2(speed.x, speed.z), Math.min(1, dt * 12));
    else turnTo(hero, 0, Math.min(1, dt * 2));       // standing still she looks at us
    if (jump > 0) { jump += dt / .65; if (jump >= 1) jump = 0; }
    p.y = Math.sin(jump * Math.PI) * 1.1;
    hero.userData.walk = jump ? 0 : pace;
    hero.userData.tick(t, false);

    // the kitten trots after her
    const dx = p.x - pet.position.x, dz = p.z - pet.position.z, far = Math.hypot(dx, dz);
    let trot = 0;
    if (far > 1.3) {
      const step = Math.min(far - 1.3, dt * Math.min(5, far * 1.8));
      pet.position.x += dx / far * step; pet.position.z += dz / far * step; push(pet.position, .25); trot = Math.min(1, step / dt / 2);
      turnTo(pet, Math.atan2(dx, dz), Math.min(1, dt * 8));
    }
    pet.userData.walk = trot; pet.userData.tick(t, false);

    for (const n of npcs) {
      let going = 0;
      if (n.rest > 0) n.rest -= dt;
      else {
        const [gx, gz] = n.path[n.next], ex = gx - n.obj.position.x, ez = gz - n.obj.position.z, d = Math.hypot(ex, ez);
        if (d < .2) { n.next = (n.next + 1) % n.path.length; n.rest = 2 + Math.random() * 4; }
        else {
          n.obj.position.x += ex / d * dt * .9; n.obj.position.z += ez / d * dt * .9; push(n.obj.position, .3); going = .7;
          turnTo(n.obj, Math.atan2(ex, ez), Math.min(1, dt * 5));
        }
      }
      if (!going && Math.hypot(p.x - n.obj.position.x, p.z - n.obj.position.z) < 2.2) turnTo(n.obj, Math.atan2(p.x - n.obj.position.x, p.z - n.obj.position.z), Math.min(1, dt * 4));
      n.obj.userData.walk = going; n.obj.userData.tick(t, false);
    }

    for (const b of balls) {
      const q = b.obj.position;
      for (const [o, r] of [[p, .65], [pet.position, .5]]) {
        const ex = q.x - o.x, ez = q.z - o.z, d = Math.hypot(ex, ez);
        if (d < r && d > .001 && p.y < .4) b.v.set(ex / d * 4.5, 0, ez / d * 4.5);
      }
      const was = q.clone();
      q.x += b.v.x * dt; q.z += b.v.z * dt; push(q, .34);
      b.v.multiplyScalar(Math.exp(-dt * 1.3));
      b.obj.rotation.z -= (q.x - was.x) / .34; b.obj.rotation.x += (q.z - was.z) / .34;
    }

    touchLetters(t, dt);
    $('walkShop').hidden = Math.hypot(p.x - SHOP.x, p.z - SHOP.z) > 2.6;

    // the camera follows from behind, further off on a narrow screen
    const cam = world.camera, far2 = THREE.MathUtils.clamp(3.5 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect), 9, 16);
    look.set(HOME + p.x, .8, p.z);
    camGoal.set(HOME + p.x, .8 + far2 * .6, p.z + far2 * .8);
    return { look, position: camGoal, far: far2 };
  }

  // ---------- controls ----------
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new V(0, 1, 0), 0), hit = new V();
  world.canvas.addEventListener('pointerdown', e => {
    if (!active) return;
    const r = world.canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), world.camera);
    if (!ray.ray.intersectPlane(ground, hit)) return;
    goal.set(hit.x - HOME, 0, hit.z); hasGoal = true;
  });
  const pad = $('stick'), knob = pad.firstElementChild;
  let finger = null;
  const steer = e => {
    const r = pad.getBoundingClientRect(), half = r.width / 2;
    let x = (e.clientX - r.left - half) / (half * .7), y = (e.clientY - r.top - half) / (half * .7);
    const len = Math.hypot(x, y); if (len > 1) { x /= len; y /= len; }
    stick = len < .15 ? { x: 0, y: 0 } : { x, y };
    knob.style.transform = `translate(${x * half * .55}px,${y * half * .55}px)`;
  };
  const release = () => { finger = null; stick = { x: 0, y: 0 }; knob.style.transform = ''; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); finger = e.pointerId; try { pad.setPointerCapture(finger); } catch {} steer(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === finger) steer(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, release);
  const leap = () => { if (active && !jump && frozen <= 0) { jump = .001; sound.fx('jump'); } };
  $('jump').addEventListener('pointerdown', e => { e.preventDefault(); leap(); });
  addEventListener('keydown', e => {
    if (!active || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea')) return;
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); return leap(); }
    if (/^(w|a|s|d|arrow(up|down|left|right))$/.test(k)) { e.preventDefault(); keys.add(k); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => { keys.clear(); release(); });
  $('walkPlay').onclick = play;
  $('walkShop').onclick = () => openShop();
  $('walkExit').onclick = () => square();

  function start() {
    reset(); setCurrent(null); sound.hush();
    if (!garden) { build(); hero.position.set(0, 0, 4); }
    garden.visible = true; dressPet();
    $('card').hidden = true; $('dock').hidden = true; $('walkUI').hidden = false;
    $('walkPlay').hidden = false; $('walkPlay').textContent = '🔤 Złap literki'; $('walkShop').hidden = true;
    hud('Spacer po Catlandii'); $('walkHint').textContent = matchMedia('(pointer: coarse)').matches ? 'Chodź gałką. Pomarańczowy guzik to skok.' : 'Chodź klawiszami WASD albo klikaj na trawie. Spacja to skok.';
    active = true; world.roam(update);
  }

  function stop() {
    if (!active) return;
    active = false; game = null; clearLetters(); keys.clear(); release(); hasGoal = false; frozen = 0; jump = 0; speed.set(0, 0, 0);
    garden.visible = false; $('walkUI').hidden = true;
    world.roam(null);
  }

  return { start, stop, get active() { return active; }, get hero() { return hero; }, get blocks() { return blocks; } };
}
