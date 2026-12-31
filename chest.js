// A chest of coins for work done. The rarer the chest, the more is inside. Nothing here can be
// bought: a chest comes only from finishing a task.
import * as sound from './sound.js';

const COIN = '<i class="coin"></i>';
// name, chance out of 100, least and most coins, wood, its shade, metal
export const KINDS = [
  { id: 'common', name: 'Zwykła skrzynka', chance: 60, coins: [3, 6], wood: '#b8773c', dark: '#7a4a20', metal: '#c9c2d6' },
  { id: 'rare', name: 'Rzadka skrzynka', chance: 27, coins: [8, 15], wood: '#3f7dd5', dark: '#244f91', metal: '#e8eefc' },
  { id: 'epic', name: 'Epicka skrzynka', chance: 10, coins: [20, 30], wood: '#8a4fc0', dark: '#54287d', metal: '#ffd45e' },
  { id: 'legend', name: 'Legendarna skrzynka', chance: 3, coins: [50, 80], wood: '#f3a51f', dark: '#a8660a', metal: '#fff3c4' },
];

// work without a single mistake gets two draws and keeps the better one
export function roll(flawless) {
  const draw = () => { let n = Math.random() * 100; return KINDS.findIndex(k => (n -= k.chance) < 0); };
  const kind = KINDS[Math.max(draw(), flawless ? draw() : 0)], [a, b] = kind.coins;
  return { kind, coins: a + Math.floor(Math.random() * (b - a + 1)) };
}

const picture = k => `<svg viewBox="0 0 160 140" aria-hidden="true">
  <g class="inside"><ellipse cx="80" cy="68" rx="52" ry="16" fill="#2a1a10"/>
    ${[[52, 66], [68, 60], [86, 64], [104, 62], [76, 70], [96, 72], [60, 73]].map(([x, y]) => `<g><circle cx="${x}" cy="${y}" r="11" fill="#f3b51f" stroke="#b97a06" stroke-width="3"/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#fff0b0"/></g>`).join('')}</g>
  <path d="M24 70h112v52q0 8-8 8H32q-8 0-8-8z" fill="${k.wood}" stroke="${k.dark}" stroke-width="5"/>
  <path d="M24 94h112" stroke="${k.dark}" stroke-width="4"/>
  <g fill="${k.metal}"><rect x="38" y="70" width="11" height="60"/><rect x="111" y="70" width="11" height="60"/></g>
  <g class="lid"><path d="M22 72V52q0-30 58-30t58 30v20z" fill="${k.wood}" stroke="${k.dark}" stroke-width="5"/>
    <g fill="${k.metal}"><path d="M38 72V34q5-3 11-5v43zM111 72V29q6 2 11 5v38z"/></g>
    <rect x="68" y="58" width="24" height="24" rx="6" fill="${k.metal}" stroke="${k.dark}" stroke-width="4"/><circle cx="80" cy="68" r="4" fill="${k.dark}"/></g>
</svg>`;

let after = null;
const $ = id => document.getElementById(id);

export function closeChest() {
  if ($('chest').hidden) return;
  $('chest').hidden = true;
  const next = after; after = null; next?.();
}

export function showChest({ kind, coins }, opened, next) {
  after = next;
  const box = $('chestBox'), button = $('chestButton');
  $('chest').dataset.kind = 'closed';
  $('chestName').textContent = 'Masz skrzynkę!';
  $('chestCoins').textContent = '';
  box.className = 'idle'; box.innerHTML = picture(KINDS[0]);          // the kind stays a secret until it opens
  button.textContent = 'Otwórz'; button.disabled = false;
  const open = () => {
    button.disabled = true; box.onclick = null; box.className = 'shake'; sound.fx('jump');
    setTimeout(() => {
      box.innerHTML = picture(kind); box.className = 'open';
      $('chest').dataset.kind = kind.id;
      $('chestName').textContent = kind.name;
      $('chestCoins').innerHTML = `+${coins} ${COIN}`;
      sound.fx('win'); opened();
      button.textContent = 'Super!'; button.disabled = false; button.onclick = closeChest;
    }, 900);
  };
  button.onclick = open; box.onclick = open;
  $('chest').hidden = false;
}
