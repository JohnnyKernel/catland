// The progress is also kept in Firestore, under a long random family code. Only XP, lessons,
// coins, the cat's things and places in books go there: no name, no voice, no device settings.
const BASE = 'https://firestore.googleapis.com/v1/projects/catland-f025e/databases/(default)/documents/saves/';
const SAVE = 'catland-v1', READ = 'catland-read', CODE = 'catland-code', SENT = 'catland-sent', AT = 'catland-at';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
const json = text => { try { return JSON.parse(text) ?? {}; } catch { return {}; } };

export let state = 'wait';   // 'ok' or 'off' once the cloud has been tried
let adopted = () => {};
export const onAdopt = f => adopted = f;   // the running game reads the save again
export function code() {
  let c = store.get(CODE);
  if (!c) store.set(CODE, c = Array.from(crypto.getRandomValues(new Uint8Array(24)), n => LETTERS[n % 32]).join(''));
  return c;
}
export const shown = () => code().match(/.{4}/g).join('-');

function snapshot() {
  const { muted, micOk, ...s } = json(store.get(SAVE));
  return JSON.stringify({ s, read: json(store.get(READ)) });
}
const xp = snap => json(snap).s?.j?.xp ?? 0;
const played = snap => Object.keys(json(snap).s?.done ?? {}).length + xp(snap) > 0;

async function get(c) {
  const r = await fetch(BASE + c, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
  if (r.status === 404) return null;
  if (!r.ok) throw Error(r.status);
  const f = (await r.json()).fields;
  return { data: f.data.stringValue, at: +f.at.integerValue };
}

function adopt({ data, at }) {
  const { s, read } = json(data), { muted, micOk } = json(store.get(SAVE));
  store.set(SAVE, JSON.stringify({ ...s, muted, micOk })); store.set(READ, JSON.stringify(read ?? {}));
  store.set(SENT, snapshot()); store.set(AT, at);
}

async function send(data) {
  const at = Date.now();
  const r = await fetch(BASE + code(), {
    method: 'PATCH', keepalive: data.length < 60000, signal: AbortSignal.timeout(8000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { data: { stringValue: data }, at: { integerValue: String(at) } } }),
  });
  if (!r.ok) throw Error(r.status);
  store.set(SENT, data); store.set(AT, at);
}

// Brings both sides together. Where both have moved since the last meeting, more XP wins,
// so an empty or older phone can never wipe out what the child has earned.
export async function sync() {
  try {
    const there = await get(code()), here = snapshot(), moved = here !== store.get(SENT);
    if (there && there.at > +store.get(AT) && (!moved || xp(there.data) > xp(here))) { adopt(there); adopted(); }
    else if (moved && (there || played(here))) await send(here);
    state = 'ok';
  } catch { state = 'off'; }
}

let timer = 0, busy = Promise.resolve();
const flush = () => { clearTimeout(timer); busy = busy.then(() => snapshot() === store.get(SENT) ? 0 : sync()); return busy; };
export function changed() { clearTimeout(timer); timer = setTimeout(flush, 2500); }
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
addEventListener('online', flush);

// A one-off number that gives back the progress lost on 31 December 2026. It is not a door to the
// database: the progress itself is written here.
const BACK = { '483915': {
  done: Object.fromEntries('cz-0 cz-1 cz-2 cz-3 cz-4 cz-5 p1 p2 p3 p4 m1 m2 m3 m4'.split(' ').map(id => [id, true])), tries: {},
  j: { xp: 360, coins: 9, goal: 20, streak: 1, best: 1, last: '2026-12-31', freeze: 1, history: { '2026-12-31': 360 }, quests: null,
    owned: { post: true, party: true }, worn: { post: 'post', hat: 'party' } },
} };

// a second phone: take over the progress kept under a code typed in by a parent
export async function join(typed) {
  const c = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (BACK[c]) {
    const { muted, micOk } = json(store.get(SAVE));
    clearTimeout(timer); store.set(SAVE, JSON.stringify({ ...BACK[c], muted, micOk })); store.set(SENT, '');
    location.reload();
    return 'Wczytuję postęp…';
  }
  if (c.length !== 24) return 'Kod ma 24 znaki.';
  try {
    const there = await get(c);
    if (!there) return 'Nie ma zapisu pod tym kodem.';
    clearTimeout(timer); store.set(CODE, c); adopt(there);
    location.reload();
    return 'Wczytuję postęp…';
  } catch { return 'Nie udało się połączyć. Sprawdź internet.'; }
}

// A link ending in #kod=... saves a parent from retyping the code on a phone.
export async function fromLink() {
  addEventListener('hashchange', () => /^#kod=/i.test(location.hash) && location.reload());
  const typed = location.hash.match(/^#kod=([a-z0-9-]+)/i)?.[1];
  if (!typed) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (!confirm('Wczytać postęp z tego linku? Zastąpi ten, który jest teraz na tym telefonie.')) return;
  const message = await join(typed);
  if (message !== 'Wczytuję postęp…') alert(message);
}
