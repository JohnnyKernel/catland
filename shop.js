// Cat Shop: coins earned by learning become things for the child's cat. And the scratching game.
import * as sound from './sound.js';
import { ITEMS, thumbnails } from './pet.js';
import { createGames } from './games.js';
import { EVENTS, GOAL, active, nextStart } from './events.js';

const COIN = '<i class="coin"></i>';
const SCRATCHES = 30, PRIZE = 5, PAID_GAMES = 5;

export function createShop(ui) {
  const data = () => ui.journey.state();
  const dressUp = () => ui.world().wear(data().worn);
  const eventOf = item => EVENTS.find(e => e.suit === item.id);
  const eventXp = (j, e) => Math.min(GOAL, j.event?.key === e.key ? j.event.xp : 0);
  // the running event first, then the shop's own things, then the costumes of other holidays
  function shelf() {
    const now = active(), rank = item => item.slot !== 'suit' ? 1 : now?.suit === item.id ? 0 : 2;
    return [...ITEMS].sort((a, b) => rank(a) - rank(b));
  }
  // the button on the square while an event is on
  function banner() {
    const e = active(), j = data();
    if (!e) return null;
    return j.owned[e.suit] ? `${e.icon} ${e.name}: kostium wygrany!` : `${e.icon} ${e.name}: ${eventXp(j, e)}/${GOAL} XP`;
  }
  let game = null, asked = null;
  const games = createGames(ui, { back: () => open(), show: dressUp, prize: PRIZE, paid: PAID_GAMES });

  function open(message = '') {
    ui.reset(); ui.setCurrent(null); sound.hush();
    const j = data(), stars = ui.journey.stars();
    dressUp(); ui.world().dress('shop'); ui.go('shop');
    ui.$('who').textContent = 'Cat Shop'; ui.$('text').textContent = 'Rzeczy dla Twojego kota.';
    ui.$('again').hidden = true;
    ui.$('show').innerHTML = `${COIN} ${j.coins} &nbsp; ⭐ ${stars}`;
    ui.note(message, 'good');
    const list = shelf(), now = active();
    const keys = ui.buttons('choices', list.map(item => [item.name, () => tap(item), 'opt item']));
    const pictures = thumbnails();
    list.forEach((item, i) => {
      const owned = j.owned[item.id], on = j.worn[item.slot] === item.id, locked = !owned && stars < (item.stars ?? 0);
      const event = eventOf(item), running = event && now?.id === event.id;
      const tail = on ? '✔ założone' : owned ? 'załóż' : event ? (running ? `${eventXp(j, now)}/${GOAL} XP` : `od ${nextStart(event)}`) : locked ? `od ${item.stars} ⭐` : asked === item.id ? `kupić? ${COIN} ${item.price}` : `${COIN} ${item.price}`;
      keys[i].innerHTML = `<img src="${pictures[item.id]}" alt=""><span>${item.name}</span><b>${tail}</b>`;
      if (on) keys[i].classList.add('won');
      if (running && !owned) keys[i].classList.add('event');
      if (locked || (!owned && !running && (event || j.coins < item.price))) keys[i].classList.add('poor');
    });
    ui.buttons('actions', [['🎮 Gry', () => games.menu(), 'lamp'], ...(j.owned.post ? [['Drapanie!', scratchGame, 'lamp']] : []), ['Wróć', () => ui.square(), 'quiet']]);
    ui.layout();
  }

  function tap(item) {
    const j = data(), scroll = ui.$('dock').scrollTop;
    const again = message => { open(message); ui.$('dock').scrollTop = scroll; };
    if (j.owned[item.id]) {
      asked = null;
      // the post stays where it is; everything else can be taken off
      if (j.worn[item.slot] !== item.id) j.worn[item.slot] = item.id;
      else if (item.slot !== 'post') delete j.worn[item.slot];
      // a costume hides hats and collars, so putting one of those on takes the costume off
      if (['hat', 'neck', 'face'].includes(item.slot)) delete j.worn.suit;
      ui.save(); sound.fx('tap'); return again();
    }
    const event = eventOf(item);
    if (event) return again(active()?.id === event.id
      ? `${event.icon} Zdobądź ${GOAL} XP, zanim skończy się ${event.name}. Zostało dni: ${active().left}.`
      : `Ten kostium można wygrać od ${nextStart(event)} (${event.name}).`);
    if (ui.journey.stars() < (item.stars ?? 0)) return again(`To odblokuje się od ${item.stars} gwiazdek. Gwiazdka to 100 XP.`);
    if (j.coins < item.price) return again(`Brakuje monet: ${item.price - j.coins}. Zdobędziesz je, ucząc się.`);
    // the first touch asks, the second one buys
    if (asked !== item.id) { asked = item.id; return again(`Dotknij jeszcze raz, żeby kupić: ${item.name}.`); }
    asked = null; j.coins -= item.price; j.owned[item.id] = true; j.worn[item.slot] = item.id;
    if (['hat', 'neck', 'face'].includes(item.slot)) delete j.worn.suit;
    ui.save(); ui.journey.hud(); sound.fx('win');
    again(item.id === 'post' ? 'Masz drapak! Dotknij „Drapanie!”.' : 'Kupione!');
  }

  function scratchGame() {
    ui.reset(); ui.setCurrent(null);
    dressUp(); ui.world().dress('shop'); ui.go('shop');
    ui.$('who').textContent = 'Drapanie drapaka'; ui.$('again').hidden = true;
    ui.$('text').textContent = 'Przesuwaj palcem w górę i w dół albo szybko dotykaj „Drap!”.';
    ui.$('show').textContent = '';
    game = { turn: ui.turn(), n: 0, y: null, dir: 0 };
    ui.buttons('actions', [['Drap!', scratch, 'lamp big'], ['Sklep', () => open(), 'quiet']]);
    ui.journey.progress(0, SCRATCHES); ui.layout();
  }

  function scratch() {
    if (!game || game.turn !== ui.turn() || game.n >= SCRATCHES) return;
    game.n++; ui.world().scratch(); ui.journey.progress(game.n, SCRATCHES);
    if (game.n % 3 === 1) sound.fx('tap');
    if (game.n < SCRATCHES) return ui.note(`${game.n} z ${SCRATCHES}`);
    const j = data(), paid = ui.journey.playPrize(PRIZE, PAID_GAMES);
    sound.fx('win');
    ui.note(paid ? `Kot jest zachwycony! +${PRIZE} monet` : 'Kot jest zachwycony! Monety za drapanie wrócą jutro.', 'good');
    ui.buttons('actions', [['Jeszcze raz', scratchGame, 'lamp'], ['Sklep', () => open(), 'quiet']]); ui.layout();
    ui.$('show').innerHTML = `${COIN} ${j.coins}`;
  }

  // a finger drawn up and down the screen: every change of direction is one scratch
  function swipe(e) {
    if (!game || game.turn !== ui.turn() || !e.buttons) return game && (game.y = null);
    if (game.y === null) return void (game.y = e.clientY);
    const moved = e.clientY - game.y;
    if (Math.abs(moved) < 28) return;
    const dir = Math.sign(moved); game.y = e.clientY;
    if (dir !== game.dir) { game.dir = dir; scratch(); }
  }
  ui.world().canvas.addEventListener('pointermove', swipe);

  return { open, dressUp, scratchGame, games, banner };
}
