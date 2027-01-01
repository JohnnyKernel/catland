// Reading aloud: the browser's speech recognition says which words it could make out.
// It is a help, not a mark: it often mishears children, so it never says "wrong".
const Recognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = !!Recognition();

const plain = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
// how the same sound is often written back
const sounds = w => plain(w).replace(/^catland$/, 'ketland').replace(/ó/g, 'u').replace(/rz/g, 'ż').replace(/ch/g, 'h');

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
// short words must be exact, longer ones may miss a letter
const same = (a, b) => distance(a, b) <= (a.length > 6 ? 2 : a.length > 3 ? 1 : 0);

// which words of `text` appear, in order, in any of the things the recognizer heard
export function match(text, heard) {
  const want = text.split(/\s+/).filter(w => plain(w));
  let best = want.map(() => false), score = -1;
  for (const option of heard) {
    const got = option.split(/\s+/).map(sounds).filter(Boolean);
    let from = 0;
    const hits = want.map(w => {
      const k = got.findIndex((g, i) => i >= from && same(sounds(w), g));
      if (k < 0) return false;
      from = k + 1; return true;
    });
    const n = hits.filter(Boolean).length;
    if (n > score) { best = hits; score = n; }
  }
  return { words: want, hits: best, share: want.length ? score / want.length : 0 };
}

let active = null;
export function stop() { const r = active; active = null; r?.abort(); }

// Resolves with the list of guesses, or with { error } ; null if it was stopped on purpose.
// The browser's own idea of "finished speaking" takes seconds, so the words are checked as they come:
// all of them heard ends it at once, and a short silence ends it otherwise.
export function listen(text, partial = () => {}, ready = () => {}) {
  stop();
  return new Promise(done => {
    const r = active = new (Recognition())();
    let heard = [], error = null, quiet = 0;
    const finish = () => {
      clearTimeout(quiet);
      if (active !== r) return done(null);
      active = null;
      done(heard.length ? heard : { error: error ?? 'no-speech' });
      r.abort();
    };
    r.lang = 'pl-PL'; r.maxAlternatives = 5; r.interimResults = true; r.continuous = false;
    r.onaudiostart = ready;                          // only now is the microphone really open
    r.onresult = e => {
      if (active !== r) return;
      const parts = Array.from(e.results);
      heard = Array.from({ length: Math.max(...parts.map(p => p.length)) }, (_, k) => parts.map(p => (p[k] ?? p[0]).transcript).join(' '));
      const now = match(text, heard);
      partial(now);
      clearTimeout(quiet);
      if (now.share === 1) return finish();
      quiet = setTimeout(finish, now.share >= .75 ? 700 : 1800);
    };
    r.onerror = e => error = e.error;
    r.onend = finish;
    try { r.start(); } catch { active = null; done({ error: 'start' }); }
  });
}
