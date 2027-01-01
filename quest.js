// The games at the eight places. A question hangs in the card; the child walks onto the answer.
import { sign } from './toys.js';
import * as sound from './sound.js';

const ROUND = 3, PRIZE = 4, PAID = 15;
const mix = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

export function createQuests({ $, journey, hud, freeze, leap, done }) {
  let bank = null, game = null;
  const hint = text => $('walkHint').textContent = text;
  // the clock of the question, large and near: the one on the tower is behind the card on a phone
  function face(h) {
    $('walkClock').innerHTML = h === undefined ? '' : `<svg viewBox="-50 -50 100 100" role="img" aria-label="Zegar"><circle r="47" fill="#fff6e0" stroke="#f0b429" stroke-width="5"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = (i + 1) / 12 * 6.283; return `<text x="${(Math.sin(a) * 35).toFixed(1)}" y="${(-Math.cos(a) * 35 + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#2d1a3e">${i + 1}</text>`; }).join('')}
      <path d="M0 0V-21" stroke="#2d1a3e" stroke-width="6" stroke-linecap="round" transform="rotate(${h * 30})"/><path d="M0 0V-29" stroke="#c8385a" stroke-width="3.5" stroke-linecap="round" transform="rotate(${h % 1 * 360})"/><circle r="4" fill="#2d1a3e"/></svg>`;
  }
  const load = async () => bank ??= await (await fetch('./spacer.json')).json();

  function label(pad, text) {
    if (pad.label) { pad.group.remove(pad.label); pad.label.material.map.dispose(); pad.label.material.dispose(); pad.label.geometry.dispose(); pad.label = null; }
    if (!text) return;
    pad.label = sign(text, 1.45, .62); pad.label.position.set(0, 1.55, -.55); pad.group.add(pad.label);
  }

  // French and English words have their own recordings, in a voice of that language
  const word = (q, text) => `w-${q.lang}-${text}`;

  function ask() {
    const q = game.list[game.n], st = game.station;
    const options = mix(q.options);
    game.answer = options.indexOf(q.options[0]); game.options = options; game.missed = false;
    st.pads.forEach((p, i) => { label(p, options[i]); p.away = false; });
    if (q.hour !== undefined) st.clock?.(q.hour);
    face(q.hour);
    hud(`${st.icon} ${game.n + 1} z ${game.list.length}`);
    hint(q.text); $('walkSay').hidden = false;
    sound.say(q.id);
  }

  // the music glade: hear a tune, then step it out
  function play() {
    const st = game.station, tune = game.tune;
    game.got = 0; game.wait = tune.length * .65 + .8; game.shown = -1; game.clock = 0;
    st.pads.forEach(p => p.away = false);
    hud(`${st.icon} ${game.n + 1} z ${ROUND}`); hint('Patrz i słuchaj, a potem przejdź po kółkach w tej samej kolejności.'); $('walkSay').hidden = false;
  }
  const flash = pad => { pad.lit = .45; sound.fx('note', pad.tone); };

  async function begin(station) {
    stop();
    game = { station, n: 0 };
    if (station.id === 'nuty') { game.tune = []; for (let i = 0; i < 3; i++) game.tune.push(Math.floor(Math.random() * 4)); return play(); }
    const mine = game;
    await load(); await sound.pack('spacer', 'alicja', Object.values(bank).flat());
    if (game !== mine) return;
    game.list = mix(bank[station.id]).slice(0, ROUND);
    ask();
  }

  function good() {
    leap(); sound.fx('win'); journey().add(3); game.n++;
    const length = game.tune ? ROUND : game.list.length;
    if (game.n < length) {
      hint('Dobrze!'); const round = game; round.busy = true;
      if (game.tune) { game.tune.push(Math.floor(Math.random() * 4)); setTimeout(() => { if (game === round) { round.busy = false; play(); } }, 1200); }
      else setTimeout(() => { if (game === round) { round.busy = false; ask(); } }, 1400);
      return;
    }
    const paid = journey().playPrize(PRIZE, PAID), name = game.station.name;
    stop();
    hud(paid ? `🎉 Brawo! +${PRIZE} monet` : '🎉 Brawo!', 'good'); hint(`${name} zaliczona. Idź dalej!`);
    done();
  }

  // called every frame with where she stands
  function update(dt, p) {
    if (!game) return;
    const st = game.station;
    for (const pad of st.pads) { pad.lit = Math.max(0, (pad.lit ?? 0) - dt); pad.group.scale.y = 1 + pad.lit * 2.5; pad.top.emissive.set(pad.lit > 0 ? pad.top.color : 0x000000); }
    if (Math.hypot(p.x - st.x, p.z - st.z) > 8) { stop(); hud('Spacer po Catlandii'); hint(''); done(); return; }
    if (game.busy) return;
    if (game.tune) {
      game.clock += dt;
      const at = Math.floor((game.clock - .8) / .65);
      if (at > game.shown && at < game.tune.length) { game.shown = at; flash(st.pads[game.tune[at]]); }
      if ((game.wait -= dt) > 0) return;
    } else if (!game.list) return;
    st.pads.forEach((pad, i) => {
      const d = Math.hypot(p.x - pad.x, p.z - pad.z);
      if (d > 1) pad.away = true;                 // a pad counts when she steps onto it, not while she stays
      if (d > .7 || !pad.away || game?.station !== st || game.busy || p.y > .3) return;
      pad.away = false;
      if (game.tune) {
        flash(pad);
        if (i !== game.tune[game.got]) { sound.fx('no'); freeze(2); hint('Nie ta melodia. Posłuchaj jeszcze raz.'); const round = game; round.busy = true; setTimeout(() => { if (game === round) { round.busy = false; play(); } }, 2000); }
        else if (++game.got === game.tune.length) good();
        return;
      }
      pad.lit = .3;
      const q = game.list[game.n];
      if (q.lang) sound.say(word(q, game.options[i]));       // she hears the word she stands on
      if (i === game.answer) return good();
      sound.fx('no'); freeze(3); game.missed = true;       // guessing until it fits does not pay
      hint(`Jeszcze nie. ${game.list[game.n].text}`);
    });
  }

  function again() {
    if (!game) return;
    if (game.tune) return play();
    if (!game.list) return;
    // the question, then the three words from left to right
    const q = game.list[game.n];
    sound.read(q.id, ...(q.lang ? game.options.map(o => word(q, o)) : []));
  }

  function stop() {
    if (!game) return;
    for (const pad of game.station.pads) { label(pad, null); pad.lit = 0; pad.group.scale.y = 1; pad.top.emissive.set(0); }
    game = null; $('walkSay').hidden = true; face();
  }

  async function gate() {
    await load(); await sound.pack('spacer', 'alicja', [...Object.values(bank).flat(), { id: 'w-most-0', text: '' }]);
    sound.say('w-most-0');
  }

  return { begin, update, stop, again, gate, get game() { return game; } };
}
