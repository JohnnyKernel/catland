// Narrator clips (Piper, recorded ahead) and small synthesized effects.
let clips = {}, ctx = null, muted = false, asked = false, queue = [], talking = null;
const voice = new Audio();
const listeners = [];
const tell = id => { talking = id; listeners.forEach(f => f(id)); };
voice.addEventListener('ended', playNext);
function playNext() {
  const id = queue.shift();
  // a speaker button the child presses plays even when the narrator is switched off
  if (!id || (muted && !asked)) return tell(null);
  voice.src = clips[id];
  // Alicja is a child: the same voice, played a little higher
  voice.preservesPitch = !who(id).startsWith('alicja');
  voice.playbackRate = who(id) === 'alicja' ? 1.13 : 1;
  tell(id);
  voice.play().catch(() => tell(null));
}
let lines = {};
const who = id => lines[id]?.who ?? 'narrator';
export async function load() {
  [lines, clips] = await Promise.all(['lines.json', 'voice.json'].map(async f => (await fetch(f)).json()));
  return lines;
}
// lesson voices load only when a place is opened
const packs = {};
export function pack(place, who, tasks) {
  for (const t of tasks) lines[t.id] = { who, text: t.text };
  answers(place, who);
  return packs[place] ??= fetch(`voice/${place}.json`).then(r => r.json()).then(c => Object.assign(clips, c)).catch(() => delete packs[place]);
}
// recordings of answers: loaded in the background, so a lesson does not wait for them
const extra = {};
export function answers(file, who, prefix = `a|${file}|`) {
  return extra[file] ??= fetch(`voice/${file === 'ui' || file === 'czytanie' ? file : 'a-' + file}.json`).then(r => r.json()).then(c => {
    for (const [k, v] of Object.entries(c)) { clips[prefix + k] = v; lines[prefix + k] = { who }; }
  }).catch(() => delete extra[file]);
}
export const onSpeak = f => listeners.push(f);
const play = (ids, byHand) => { asked = byHand; voice.pause(); queue = ids.filter(id => clips[id]); playNext(); };
export function say(...ids) { play(ids, false); }
// for the speaker buttons; the last press wins, also while recordings are still loading
let press = 0;
export async function read(...ids) {
  const mine = ++press;
  answers('ui', 'liczydlo', 'u|');
  await Promise.all(Object.values(extra));
  if (mine !== press) return;
  play(ids, true);
  return ids.some(id => clips[id]);
}
export function hush() { press++; queue = []; voice.pause(); tell(null); }

export function unlock() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
}
function tone(freq, dur, peak, delay = 0, type = 'sine', to = freq) {
  setTimeout(() => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(t + dur);
  }, delay);
}
export function fx(name, pitch) {
  if (!ctx || muted) return;
  if (name === 'note') tone(pitch, .45, .14, 0, 'triangle');
  if (name === 'tap') tone(560, .1, .09, 0, 'triangle', 720);
  if (name === 'jump') tone(260, .28, .08, 0, 'sine', 640);
  if (name === 'no') tone(300, .25, .09, 0, 'sine', 200);
  if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, .11, i * 120, 'triangle'));
}
export function setMuted(m) { muted = m; if (m) { hush(); ctx?.suspend(); } else ctx?.resume(); }
