// Learning to read Polish: new letter, syllables, words, listening, building, sentences, stories.
import * as sound from './sound.js';
import * as mic from './listen.js';

const esc = w => w.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
const shuffle = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const key = text => `cz|${text}`;

export async function createReading(ui) {
  const data = await (await fetch('reading.json')).json();
  const load = () => sound.answers('czytanie', 'literka', 'cz|');
  // the narrator must not be heard as the child
  sound.onSpeak(id => { if (id) mic.stop(); });
  const HELP = {
    'not-allowed': 'Mikrofon jest zablokowany. Rodzic może na niego pozwolić w ustawieniach przeglądarki.',
    'service-not-allowed': 'Ta przeglądarka nie pozwala tu rozpoznawać mowy.',
    'audio-capture': 'Nie widzę mikrofonu.',
    network: 'Do słuchania potrzebny jest internet.',
  };
  // the microphone button next to "Dalej"
  function microphone(text, passed) {
    const b = document.createElement('button');
    b.className = 'lamp mic'; b.textContent = '🎤 Czytam';
    b.onclick = async () => {
      if (!ui.S.micOk) {
        ui.S.micOk = true; ui.save();
        return ui.note('Dla rodzica: przeglądarka może wysłać nagranie głosu do Google lub Apple. Jeśli się zgadzacie, dotknij 🎤 jeszcze raz.');
      }
      sound.hush(); ui.note('Chwileczkę…'); b.classList.add('on');
      const turn = ui.turn(), here = () => turn === ui.turn() && b.isConnected;
      // the words light up while she is still reading
      const paint = (r, missed) => ui.$('show').replaceChildren(...r.words.flatMap((w, i) => {
        const span = document.createElement('span');
        span.textContent = w; span.className = r.hits[i] ? 'done' : missed;
        return [span, ' '];
      }));
      const heard = await mic.listen(text, r => here() && paint(r, ''), () => here() && ui.note('Słucham… czytaj na głos.'));
      b.classList.remove('on');
      if (turn !== ui.turn() || !b.isConnected) return;
      if (!heard) return ui.note('');
      if (heard.error) return ui.note(HELP[heard.error] ?? 'Nic nie usłyszałam. Spróbuj jeszcze raz.');
      const r = mic.match(text, heard);
      paint(r, 'unheard');
      if (r.share >= .75) {
        sound.fx('win'); ui.note('Pięknie przeczytane!', 'good');
        if (b.isConnected) { b.remove(); ui.journey.right(10); passed(); }
      } else ui.note('Nie wszystko usłyszałam. Spróbuj jeszcze raz albo idź dalej.', 'bad');
    };
    ui.$('actions').prepend(b); ui.layout();
  }

  // one screen: what the card says, what the speaker reads, and what is said by itself
  function screen(who, instruction, { show = '', speaker = [key(instruction)], auto = [] } = {}) {
    ui.reset(); ui.setCurrent(null); ui.world().dress('polski'); ui.go('lib');
    ui.$('who').textContent = `Pani Literka · ${who}`; ui.$('text').textContent = instruction; ui.$('show').textContent = show;
    ui.$('again').hidden = false; ui.$('again').onclick = () => sound.read(...speaker);
    sound.hush(); if (auto.length) sound.say(...auto);
  }
  const listen = (items, cls = 'tile') => ui.buttons('choices', items.map(([label, id]) => [label, () => sound.read(key(id)), cls]));
  const actions = (next, label = 'Dalej') => {
    ui.buttons('actions', [[label, next, 'lamp'], ['Lekcje', menu, 'quiet']]); ui.layout();
  };
  const good = () => { sound.fx('win'); ui.note('Dobrze!', 'good'); ui.journey.right(5); };
  const no = b => { ui.journey.wrong(); sound.fx('no'); ui.shake(b); ui.note('Jeszcze nie. Spróbuj jeszcze raz.', 'bad'); };
  // pick one of several; goes on by itself once the child is right
  function pick(options, answer, voiced, next) {
    let over = false;
    ui.buttons('choices', shuffle(options).map(x => [x, b => {
      if (over) return;
      if (x !== answer) return no(b);
      over = true; b.classList.add('lamp'); good();
      const turn = ui.turn(); setTimeout(() => turn === ui.turn() && next(), 1100);
    }, voiced ? 'opt' : 'tile', null, voiced ? key(x) : null]));
  }

  async function menu() {
    ui.reset(); const turn = ui.turn(); dispatchEvent(new Event('menuscreen'));
    await load(); if (turn !== ui.turn()) return;
    screen('Nauka czytania', 'Nauka czytania. Wybierz lekcję.', { auto: [key('Nauka czytania. Wybierz lekcję.')] });
    const name = l => l.letters.map(([g]) => g).join(' ');
    const now = data.lessons.findIndex((l, i) => !ui.S.done[`cz-${i}`]);
    const keys = ui.buttons('choices', [
      ...data.lessons.map((l, i) => [name(l), () => lesson(i), `node ${ui.S.done[`cz-${i}`] ? 'won' : i === now ? 'now' : ''}`, `Lekcja ${i + 1}: ${name(l)}`]),
      ...data.stories.map((s, i) => [`${ui.S.done[`cz-s${i}`] ? '★ ' : ''}Opowiadanie: ${s.title}`, () => story(i), 'opt', null, key(s.title)]),
    ]);
    ui.buttons('actions', [['Wróć', () => ui.square(), 'quiet']]); ui.layout();
    requestAnimationFrame(() => keys[now]?.scrollIntoView({ block: 'center' }));
  }

  function lesson(i) {
    const l = data.lessons[i], who = `Lekcja ${i + 1}`, words = l.words.map(p => p.join(''));
    const steps = [];
    for (const [g] of l.letters) steps.push(next => {
      const id = key(`letter:${g}`), example = l.letters.find(x => x[0] === g)[1];
      screen(who, 'Poznaj nową literę.', { show: `${g.toUpperCase()}  ${g}\n${example}`, speaker: [id], auto: [id] });
      actions(next);
    });
    steps.push(next => { screen(who, 'Czytaj sylaby. Dotknij, żeby posłuchać.'); listen(l.syl.map(s => [s, s])); actions(next); });
    steps.push(next => {
      screen(who, 'Czytaj słowa. Najpierw sam, potem posłuchaj.');
      listen(l.words.map(p => [p.join('-'), p.length > 1 ? p.join('-') : p[0]])); actions(next);
    });
    // one word at a time, read into the microphone
    if (mic.canListen) for (const word of shuffle(words.filter(w => w.length > 2)).slice(0, 3)) steps.push(next => {
      aloud(() => screen(who, 'Przeczytaj słowo na głos.', { show: word, speaker: [key(word)] }), word, next);
    });
    for (const word of shuffle(words).slice(0, 4)) steps.push(next => {
      screen(who, 'Posłuchaj i znajdź to słowo.', { speaker: [key(word)], auto: [key(word)] });
      actions(next, 'Pomiń');
      pick([word, ...shuffle(words.filter(w => w !== word)).slice(0, 2)], word, false, next); ui.layout();
    });
    for (const parts of shuffle(l.words.filter(p => p.length > 1)).slice(0, 3)) steps.push(next => {
      const word = parts.join('');
      screen(who, 'Ułóż słowo z sylab.', { show: '…', speaker: [key(word)], auto: [key(word)] });
      actions(next, 'Pomiń');
      let placed = 0;
      ui.buttons('choices', shuffle(parts).map(x => [x, b => {
        if (x !== parts[placed]) return no(b);
        b.hidden = true; placed++; ui.$('show').textContent = parts.slice(0, placed).join(''); sound.fx('tap'); ui.note('');
        if (placed < parts.length) return ui.layout();
        good(); sound.say(key(word));
        const turn = ui.turn(); setTimeout(() => turn === ui.turn() && next(), 1600);
      }, 'tile']));
      ui.layout();
    });
    for (const s of l.sentences) steps.push(next => sentence(who, 'Przeczytaj zdanie.', s, next));
    ui.S.last = { reading: true }; ui.save(); ui.journey.begin();
    run(steps, `cz-${i}`);
  }

  // With a microphone there is no clicking past: "Dalej" appears only once the text was heard.
  // For a phone that will not listen, a grown-up can pass it by answering a times table.
  function aloud(render, text, next, gate = true) {
    render();
    if (!mic.canListen) return actions(next, 'Przeczytane');
    const leave = ['Lekcje', menu, 'quiet'];
    const unlock = () => { ui.buttons('actions', [['Dalej', next, 'lamp'], leave]); ui.layout(); };
    ui.buttons('actions', [leave, ...(gate ? [['Rodzic: pomiń', () => {
      const x = 6 + Math.floor(Math.random() * 4), y = 6 + Math.floor(Math.random() * 4), right = x * y;
      mic.stop(); ui.note(`Dla rodzica: ile to ${x} × ${y}?`);
      ui.buttons('choices', shuffle([right, right + x, right - y, right + 2]).map(n => [String(n), () =>
        n === right ? next() : (aloud(render, text, next, false), ui.note('Przeczytaj na głos, dasz radę!'))]));
      ui.layout();
    }, 'quiet']] : [])]);
    microphone(text, unlock); ui.layout();
  }

  // the child reads first: nothing is said until a word or the speaker is touched
  function sentence(who, instruction, text, next) {
    aloud(() => {
      screen(who, instruction, { show: text, speaker: [key(text)] });
      listen(text.split(' ').filter(esc).map(w => [w.replace(/[.,!?„”]/g, ''), esc(w)]), 'quiet');
    }, text, next);
  }

  function story(i) {
    const s = data.stories[i];
    const steps = s.sentences.map(text => next => sentence(s.title, 'Przeczytaj opowiadanie.', text, next));
    for (const [q, ...options] of s.questions) steps.push(next => {
      screen(s.title, q, { auto: [key(q)] });
      actions(next, 'Pomiń'); pick(options, options[0], true, next); ui.layout();
    });
    ui.journey.begin();
    run(steps, `cz-s${i}`);
  }

  async function run(steps, id, n = 0) {
    if (n < steps.length) { steps[n](() => run(steps, id, n + 1)); return ui.journey.progress(n, steps.length); }
    ui.S.done[id] = true; ui.save();
    ui.journey.finish(() => end());
  }
  function end() {
    screen('Koniec', 'Brawo! Lekcja przeczytana.', { auto: [key('Brawo! Lekcja przeczytana.')] });
    sound.fx('win'); ui.buttons('actions', [['Lekcje', menu, 'lamp'], ['Plac', () => ui.square(), 'quiet']]); ui.layout();
  }

  return { menu, lesson, story, data };
}
