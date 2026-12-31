// The home menu, drawn as the toys of this world: wooden blocks for the classes and sewn felt
// patches for the places. Flat colours, one stitch line, pictures cut from simple shapes.
// Also: every window that covers the game can be closed by the cross or by touching beside it.
import { thumbnails } from './pet.js';
import { careStrip } from './care.js';

const draw = body => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const ICONS = {
  play: draw('<path d="M14 9v30l26-15z" fill="#2d1800" stroke="#2d1800" stroke-width="6" stroke-linejoin="round"/>'),
  walk: draw('<g fill="#fff4e2"><ellipse cx="15" cy="17" rx="6" ry="8" transform="rotate(-14 15 17)"/><circle cx="17" cy="31" r="4"/><ellipse cx="33" cy="24" rx="6" ry="8" transform="rotate(14 33 24)"/><circle cx="31" cy="38" r="4"/></g>'),
  shop: draw('<path d="M9 19 12 4l9 8h6l9-8 3 15c3 4 3 10 0 15-3 6-9 9-15 9s-12-3-15-9c-3-5-3-11 0-15z" fill="#fff4e2"/><g fill="#2d1a3e"><circle cx="17" cy="24" r="3"/><circle cx="31" cy="24" r="3"/></g><path d="m21 31 3 3 3-3z" fill="#c8385a"/>'),
  reading: draw('<path d="M4 10q11-4 20 3 9-7 20-3v27q-11-3-20 4-9-7-20-4z" fill="#fff4e2"/><path d="M24 13v28" stroke="#4a5da0" stroke-width="3"/><g stroke="#4a5da0" stroke-width="3" stroke-linecap="round"><path d="M10 19h8M10 27h8M30 19h8M30 27h8"/></g>'),
  library: draw('<rect x="7" y="9" width="10" height="31" rx="2" fill="#fff4e2"/><rect x="19" y="15" width="10" height="25" rx="2" fill="#f0b429"/><rect x="29" y="11" width="10" height="30" rx="2" fill="#5fd0b0" transform="rotate(13 34 26)"/><rect x="4" y="40" width="40" height="4" rx="2" fill="#fff4e2"/>'),
  first: draw('<path d="M24 4v7" stroke="#2d1800" stroke-width="4" stroke-linecap="round"/><rect x="13" y="9" width="22" height="6" rx="3" fill="#2d1800"/><ellipse cx="24" cy="27" rx="14" ry="14" fill="#fff4e2"/><rect x="13" y="39" width="22" height="6" rx="3" fill="#2d1800"/><path d="M24 15q-9 12 0 24 9-12 0-24" fill="none" stroke="#c96a1f" stroke-width="3"/>'),
};

export function homeMenu(el, { classes, openClass, carryOn, walk, shop, reading, library, first, solved, event, care }) {
  el.className = 'home'; el.innerHTML = '';
  const make = (parent, cls, html, act, label) => {
    const b = document.createElement('button');
    b.className = cls; b.innerHTML = html; b.onclick = act; if (label) b.setAttribute('aria-label', label);
    parent.appendChild(b); return b;
  };
  const box = cls => el.appendChild(Object.assign(document.createElement('div'), { className: cls }));

  el.appendChild(careStrip(care));
  make(el, 'play', `${ICONS.play}<span>Ucz się dalej</span>`, carryOn);

  const blocks = box('blocks');
  classes.forEach((name, g) => {
    const [big, small] = g === 0 ? ['Z', 'zerówka'] : g < 4 ? [g, 'klasa'] : ['4–8', 'klasy'];
    make(blocks, `cube c${g % 5}`, `<b>${big}</b><small>${small}</small>`, () => openClass(g), name);
  });

  const patches = box('patches');
  make(patches, 'patch teal', `${ICONS.walk}<span>Spacer</span>`, walk);
  make(patches, 'patch berry', `${ICONS.shop}<span>Cat Shop</span>`, shop);
  make(patches, 'patch blue', `${ICONS.reading}<span>Czytanie</span>`, reading);
  make(patches, 'patch plum', `${ICONS.library}<span>Lektury</span>`, library);
  make(patches, 'patch amber', `${ICONS.first}<span>Dzień 1 · ${solved}/8</span>`, first, `Pierwszy dzień, ${solved} z 8`);
  if (event) make(patches, 'patch cream',
    `<img alt="" src="${thumbnails(event.suit)[event.suit]}"><span>${event.won ? 'Kostium zdobyty!' : event.name}</span>${event.won ? '' : `<i><i style="width:${event.xp / event.goal * 100}%"></i></i>`}`,
    shop, event.won ? `${event.name}: kostium wygrany` : `${event.name}: ${event.xp} z ${event.goal} XP`);
}

// `close` says, for each window, what closing it means
export function closable(close) {
  let down = null;
  addEventListener('pointerdown', e => down = e.target, true);
  for (const [id, shut] of Object.entries(close)) {
    const veil = document.getElementById(id);
    veil.addEventListener('click', e => { if (e.target === veil && down === veil) shut(); });
    if (id === 'win') continue;                      // it has its own big button in sight
    const x = document.createElement('button');
    x.className = 'x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Zamknij'); x.onclick = shut;
    veil.firstElementChild.prepend(x);
  }
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    Object.entries(close).find(([id]) => !document.getElementById(id).hidden)?.[1]();
  });
}
