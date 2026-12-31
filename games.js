// The Cat Shop's mini games. They pay a few coins, only a few times a day, so that learning stays
// the real way to earn.
import * as sound from './sound.js';

const COIN = '<i class="coin"></i>';
const mix = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

export function createGames(ui, { back, show, prize, paid }) {
  // a clean screen; `alive` turns false as soon as the child goes anywhere else
  function stage(title, text) {
    ui.reset(); ui.setCurrent(null); sound.hush();
    show(); ui.world().dress('shop'); ui.go('shop');
    ui.$('who').textContent = title; ui.$('text').textContent = text;
    ui.$('again').hidden = true; ui.$('show').textContent = '';
    const turn = ui.turn();
    return () => turn === ui.turn();
  }
  function grid(cols, list) {
    const keys = ui.buttons('choices', list);
    ui.$('choices').className = 'row grid'; ui.$('choices').style.setProperty('--cols', cols);
    return keys;
  }
  const actions = again => { ui.buttons('actions', [...(again ? [['Jeszcze raz', again, 'lamp']] : []), ['Inna gra', menu, 'quiet'], ['Sklep', back, 'quiet']]); ui.layout(); };

  function won(again) {
    const got = ui.journey.playPrize(prize, paid);
    sound.fx('win');
    ui.note(got ? `Wygrana! +${prize} monet` : 'Wygrana! Monety za gry wrócą jutro.', 'good');
    ui.$('show').innerHTML = `${COIN} ${ui.journey.state().coins}`;
    actions(again);
  }

  function menu() {
    stage('Kocie gry', 'W co się pobawimy?');
    ui.note(`Za wygraną są monety: ${paid} razy dziennie.`);
    ui.buttons('choices', [['🐭 Złap myszkę', mouse, 'lamp'], ['🃏 Kocie pary', pairs, 'lamp'], ['🐾 Powtórz łapki', paws, 'lamp']]);
    ui.buttons('actions', [['Sklep', back, 'quiet']]); ui.layout();
  }

  // the mouse peeps out of a different hole all the time: catch it ten times before the clock stops
  function mouse() {
    const alive = stage('Złap myszkę', 'Złap myszkę 10 razy, zanim skończy się czas.');
    let caught = 0, left = 30, at = -1, hop = 0;
    const keys = grid(3, Array.from({ length: 9 }, (_, i) => ['', () => {
      if (i !== at || left <= 0 || caught >= 10) return;
      caught++; sound.fx('tap'); keys[at].textContent = '✨'; at = -1; tell();
      if (caught === 10) { clearInterval(clock); clearTimeout(hop); return won(mouse); }
      clearTimeout(hop); hop = setTimeout(jump, 250);
    }, 'tile']));
    const tell = () => ui.note(`Złapane: ${caught} z 10 · czas: ${left}`);
    function jump() {
      if (!alive() || left <= 0 || caught >= 10) return;
      keys.forEach(k => k.textContent = '');
      let next; do next = Math.floor(Math.random() * 9); while (next === at);
      at = next; keys[at].textContent = '🐭';
      hop = setTimeout(jump, 1300);
    }
    const clock = setInterval(() => {
      if (!alive()) { clearInterval(clock); return clearTimeout(hop); }
      left--; tell();
      if (left) return;
      clearInterval(clock); clearTimeout(hop);
      ui.note(`Koniec czasu. Masz ${caught} z 10.`, 'bad'); actions(mouse);
    }, 1000);
    actions(); tell(); jump();
  }

  // memory: six pairs
  function pairs() {
    const alive = stage('Kocie pary', 'Znajdź sześć par. Odkrywaj po dwie karty.');
    const cards = mix(['🐱', '🐟', '🧶', '🥛', '🐭', '🦋'].flatMap(x => [x, x]));
    let open = [], found = 0, moves = 0;
    const keys = grid(4, cards.map((card, i) => ['🐾', () => {
      if (open.length === 2 || open.includes(i) || keys[i].classList.contains('won')) return;
      keys[i].textContent = card; open.push(i); sound.fx('tap');
      if (open.length < 2) return;
      ui.note(`Ruchy: ${++moves}`);
      const [a, b] = open;
      if (cards[a] === cards[b]) {
        for (const k of open) keys[k].classList.add('won');
        open = [];
        if (++found === 6) won(pairs);
        return;
      }
      setTimeout(() => { if (!alive()) return; keys[a].textContent = keys[b].textContent = '🐾'; open = []; }, 900);
    }, 'tile']));
    actions();
  }

  // the paws light up in turn; touch them in the same order. One more paw each round, up to six.
  function paws() {
    const alive = stage('Powtórz łapki', 'Patrz, które łapki świecą, i dotknij ich w tej samej kolejności.');
    const colours = ['#e8646e', '#3fa56a', '#3f7dd5', '#f3a51f'];
    const tune = [];
    let at = 0, listening = false, lives = 3;
    const keys = grid(2, colours.map((c, i) => ['🐾', () => {
      if (!listening) return;
      light(i);
      if (i !== tune[at]) {
        listening = false;
        if (--lives) { ui.note(`Ups! Popatrz jeszcze raz. Szanse: ${lives}`, 'bad'); return setTimeout(play, 900); }
        ui.note(`Koniec gry. Doszłaś do ${tune.length} łapek.`, 'bad'); return actions(paws);
      }
      if (++at < tune.length) return;
      listening = false;
      if (tune.length === 6) return won(paws);
      ui.note('Dobrze! Teraz o jedną więcej.', 'good'); setTimeout(grow, 900);
    }, 'tile pad']));
    keys.forEach((k, i) => k.style.setProperty('--c', colours[i]));
    function light(i) { sound.fx('tap'); keys[i].classList.add('on'); setTimeout(() => keys[i].classList.remove('on'), 350); }
    function play() {
      if (!alive()) return;
      at = 0; listening = false;
      tune.forEach((key, n) => setTimeout(() => alive() && light(key), 300 + n * 600));
      setTimeout(() => { if (alive()) { listening = true; ui.note('Twoja kolej!'); } }, 300 + tune.length * 600);
    }
    function grow() { if (!alive()) return; tune.push(Math.floor(Math.random() * 4)); ui.note('Patrz…'); play(); }
    actions(); tune.push(Math.floor(Math.random() * 4)); grow();
  }

  return { menu, mouse, pairs, paws };
}
