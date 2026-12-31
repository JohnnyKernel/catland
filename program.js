// The whole programme: eight places for the youngest, school subjects for grades 4–8, endless sums, a map of every requirement.
import * as sound from './sound.js';
import { exercise, LEVELS } from './trainer.js';

export const PLACES = {
  polski: { name: 'Biblioteka Mruczanka', subject: 'język polski', teacher: 'Pani Literka', who: 'literka', scene: 'lib' },
  mat: { name: 'Rybny Targ', subject: 'matematyka', teacher: 'Liczydło', who: 'liczydlo', scene: 'targ' },
  przyroda: { name: 'Ogród Kocimiętki', subject: 'przyroda', teacher: 'Zielona Łapa', who: 'przyroda' },
  spol: { name: 'Ratuszowy Placyk', subject: 'społeczna i etyka', teacher: 'Burmistrz Puchacz', who: 'spol' },
  art: { name: 'Teatr na Dachu', subject: 'plastyka i muzyka', teacher: 'Miaulina', who: 'art' },
  tech: { name: 'Warsztat Trybików', subject: 'technika i informatyka', teacher: 'Śrubka', who: 'tech' },
  ang: { name: 'Port Wielu Głosów', subject: 'angielski', teacher: 'Kapitan Wąsik', who: 'ang' },
  ruch: { name: 'Łąka Skoków', subject: 'ruch', teacher: 'Sprężyna', who: 'ruch' },
};
// grades 4–8: a subject, the cat who teaches it and the room it happens in
const upper = (name, teacher, host, scene) => ({ name, subject: '', teacher, who: PLACES[host].who, scene: scene ?? PLACES[host].scene, dress: host });
const SUBJECTS = {
  's-pol': upper('Język polski', 'Pani Literka', 'polski'), 's-mat': upper('Matematyka', 'Liczydło', 'mat'), 's-ang': upper('Angielski', 'Kapitan Wąsik', 'ang'),
  's-his': upper('Historia', 'Burmistrz Puchacz', 'spol'), 's-obyw': upper('Edukacja obywatelska', 'Burmistrz Puchacz', 'spol'),
  's-prz': upper('Przyroda', 'Zielona Łapa', 'przyroda'), 's-geo': upper('Geografia', 'Zielona Łapa', 'przyroda'), 's-bio': upper('Biologia', 'Zielona Łapa', 'przyroda'),
  's-fiz': upper('Fizyka', 'Śrubka', 'tech'), 's-che': upper('Chemia', 'Śrubka', 'tech'), 's-inf': upper('Informatyka', 'Śrubka', 'tech'), 's-zpt': upper('Zajęcia praktyczno-techniczne', 'Śrubka', 'tech'),
  's-muz': upper('Muzyka', 'Miaulina', 'art'), 's-pla': upper('Plastyka', 'Miaulina', 'art'),
  's-wf': upper('Wychowanie fizyczne', 'Sprężyna', 'ruch'), 's-zdr': upper('Edukacja zdrowotna', 'Sprężyna', 'ruch'), 's-edb': upper('Edukacja dla bezpieczeństwa', 'Sprężyna', 'ruch'),
};
const PRAISE = ['Dobrze!', 'Świetnie!', 'Właśnie tak!'];
const SIZE = 5;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// a sum from the trainer as a list of recorded words and numbers
const WORDS = { '+': 'plus', '-': 'minus', '·': 'razy', ':': 'podzielić przez', '/': 'przez', '√': 'pierwiastek z', '▢': 'ile', '=': 'równa się', x: 'iks', '%': 'procent', '% z': 'procent z', ',': 'przecinek', 'zł, rabat': 'złotych, rabat' };
export const spell = s => (s.replace(/,\s+x = \?/, '').match(/Cena|zł, rabat|Nowa cena\?|% z|\d+|[+\-·:\/√▢=x%,]/g) ?? []).map(w => 'u|' + (WORDS[w] ?? w));

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.length > 1 && a.every((x, i) => x === list[i]) ? a.reverse() : a;
}

export async function createProgram(ui) {
  const data = await (await fetch('lessons.json')).json();
  const classes = ['Zerówka', 'Klasa 1', 'Klasa 2', 'Klasa 3', 'Klasy IV–VIII'];
  const ALL = { ...PLACES, ...SUBJECTS };
  const of = (g, place) => data.tasks.filter(t => t.grade === g && t.place === place);
  const chunk = all => Array.from({ length: Math.ceil(all.length / SIZE) }, (_, i) => all.slice(i * SIZE, i * SIZE + SIZE));
  // younger classes: lessons of five; older ones: lessons follow the sections of the subject
  const lessons = (g, place) => {
    if (g < 4) return chunk(of(g, place));
    const sections = new Map();
    for (const t of of(g, place)) {
      const r = data.req[t.code], key = `${r.area.split(':')[0].split('klasy ')[1]}|${r.section}`;
      if (!sections.has(key)) sections.set(key, []);
      sections.get(key).push(t);
    }
    return [...sections].flatMap(([key, list]) => {
      const [years, section] = key.split('|'), parts = chunk(list);
      const short = section.length > 46 ? section.slice(0, 44).trimEnd() + '…' : section;
      return parts.map((p, i) => Object.assign(p, { title: `${years === 'IV–VIII' ? '' : years + ': '}${short}${parts.length > 1 ? ` (${i + 1}/${parts.length})` : ''}` }));
    });
  };
  const done = t => !!ui.S.done[t.id];
  const count = list => `${list.filter(done).length}/${list.length}`;
  const placesStarted = () => Object.keys(PLACES).filter(p => data.tasks.some(t => t.place === p && done(t))).length;

  function open(g) {
    ui.reset(); ui.setCurrent(null); ui.go('square'); dispatchEvent(new Event('menuscreen'));
    ui.speak('map');
    ui.buttons('choices', Object.entries(ALL).filter(([key]) => of(g, key).length).map(([key, p]) =>
      [`${p.name}${p.subject ? ': ' + p.subject : ''}  ${count(of(g, key))}`, () => visit(g, key), 'opt']));
    ui.buttons('actions', [['Wróć', () => ui.square(), 'quiet']]);
    ui.note(classes[g]); ui.layout();
  }

  function visit(g, key) {
    const p = ALL[key];
    sound.pack(key, p.who, data.tasks.filter(t => t.place === key));
    ui.reset(); ui.setCurrent(null);
    ui.world().dress(p.dress ?? key); ui.go(p.scene ?? 'stage');
    ui.$('who').textContent = p.teacher; ui.$('text').textContent = `${p.name}. ${classes[g]}. Wybierz lekcję.`;
    ui.$('again').hidden = true;
    sound.hush();
    const all = lessons(g, key), now = all.findIndex(list => !list.every(done));
    const keys = ui.buttons('choices', all.map((list, i) => {
      const state = list.every(done) ? 'won' : i === now ? 'now' : '';
      return [list.title ? `${state === 'won' ? '★' : '▶'} ${list.title}  ${count(list)}` : `${state === 'won' ? '★' : i + 1}`, () => lesson(g, key, i),
        list.title ? `opt ${state}` : `node ${state}`, `Lekcja ${i + 1}, ${count(list)}`];
    }));
    requestAnimationFrame(() => keys[now]?.scrollIntoView({ block: 'center' }));
    ui.buttons('actions', [['Inne miejsce', () => open(g), 'quiet'], ...(key === 'mat' || key === 's-mat' ? [['Trening bez końca', () => train(g === 4 ? 4 : g, key), 'lamp']] : [])]);
    ui.layout();
  }

  function lesson(g, key, i, from) {
    const list = lessons(g, key)[i];
    ui.S.last = { g, key }; ui.save(); ui.journey.begin();
    task({ g, key, list: [...list], leave: () => visit(g, key) }, from ?? Math.max(0, list.findIndex(t => !done(t))));
  }

  // up to ten tasks the child once got wrong, from any subject
  function review() {
    const list = data.tasks.filter(t => ui.S.review?.[t.id]).slice(0, 10);
    if (!list.length) return ui.square();
    ui.journey.begin();
    task({ list, leave: () => ui.square(), review: true }, 0);
  }

  async function task(run, n) {
    const { list } = run, t = list[n], key = t.place, p = ALL[key];
    ui.reset(); const turn = ui.turn(); ui.setCurrent(null);
    await sound.pack(key, p.who, data.tasks.filter(x => x.place === key));
    if (turn !== ui.turn()) return;
    ui.world().dress(p.dress ?? key); ui.go(p.scene ?? 'stage');
    ui.speak(t.id);
    ui.$('who').textContent = `${run.review ? 'Powtórka' : p.teacher} · zadanie ${n + 1} z ${list.length}`;
    ui.$('show').textContent = t.show ?? '';
    if (t.show) ui.$('again').onclick = () => sound.read(t.id, `a|${key}|show:${t.id}`);
    ui.journey.progress(n, list.length);
    const next = () => n + 1 < list.length ? task(run, n + 1) : ui.journey.finish(run.leave);
    const leave = ['Lekcje', run.leave, 'quiet'];
    // a question that was guessed at comes back at the end, and then earns less
    const again = (run.again ??= new Set());
    let missed = again.has(t), wrongs = 0;
    const allowed = t.kind === 'c' ? (t.a.length > 2 ? 2 : 1) : 3;

    const solved = () => {
      const repeat = done(t);
      ui.S.done[t.id] = true; if (!missed && ui.S.review) delete ui.S.review[t.id];
      ui.journey.right(missed ? 2 : repeat ? 5 : 10); ui.journey.progress(n + 1, list.length);
      ui.world().lights(ui.lanterns());
      sound.fx('win'); sound.say('right3'); ui.note(PRAISE[n % PRAISE.length], 'good');
      ui.buttons('actions', [[n + 1 < list.length ? 'Dalej' : 'Koniec lekcji', next, 'lamp']]); ui.layout();
    };
    const miss = el => {
      missed = true; ui.journey.wrong();
      ui.S.tries[t.id] = (ui.S.tries[t.id] ?? 0) + 1; (ui.S.review ??= {})[t.id] = true; ui.save();
      sound.fx('no'); ui.shake(el); sound.say('againL');
      if (++wrongs < allowed) return ui.note('Jeszcze nie. Spróbuj jeszcze raz.', 'bad');
      again.add(t); list.push(t);
      ui.buttons('choices', []); ui.note('To pytanie wróci na końcu lekcji.', 'bad');
      ui.buttons('actions', [['Dalej', next, 'lamp'], leave]); ui.layout();
    };

    ui.buttons('actions', [leave]);
    if (t.kind === 'd') {
      ui.note('Misja poza ekranem. Zróbcie ją razem.');
      ui.buttons('actions', [
        ['Zrobione (potwierdza dorosły)', () => { const repeat = done(t); ui.S.done[t.id] = true; ui.journey.right(repeat ? 5 : 15); ui.world().lights(ui.lanterns()); sound.fx('win'); next(); }, 'lamp'],
        ['Później', next, 'quiet'], leave,
      ]);
    } else if (t.kind === 'c') {
      let over = false;
      const short = t.a.every(x => x.length <= 8);
      ui.buttons('choices', shuffle(t.a).map(x => [x, b => {
        if (over) return;
        if (x !== t.a[0]) return miss(b);
        over = true; b.classList.add('lamp'); solved();
      }, short ? 'tile' : 'opt', null, `a|${key}|${x}`]));
    } else {
      // 'o' puts pieces in order, 'b' builds a word letter by letter
      const parts = t.kind === 'b' ? [...t.a[0]] : t.a;
      let placed = 0;
      const line = () => ui.$('show').textContent = parts.slice(0, placed).join(t.kind === 'b' ? '' : parts.every(x => x.length < 9) ? ' ' : '\n') || '…';
      line();
      ui.buttons('choices', shuffle(parts).map(x => [x, b => {
        if (x !== parts[placed]) return miss(b);
        b.hidden = true; placed++; sound.fx('tap'); ui.note(''); line();
        if (placed === parts.length) solved(); else ui.layout();
      }, parts.every(x => x.length <= 8) ? 'tile' : 'opt', null, `a|${key}|${x}`]));
    }
    ui.layout();
  }

  // endless sums: the level can be changed at any time
  function train(level, key, right = 0) {
    const p = ALL[key], e = exercise(level);
    ui.reset(); ui.setCurrent(null); ui.world().dress(p.dress ?? key); ui.go(p.scene ?? 'stage'); sound.hush();
    ui.$('who').textContent = `Trening · ${LEVELS[level][0]} · dobrze: ${right}`;
    const dots = e.show.startsWith('●'), prompt = dots ? 'Ile jest kropek?' : 'Policz.';
    ui.$('text').textContent = prompt;
    // the speaker must not count the dots for the child
    ui.$('again').hidden = false; ui.$('again').onclick = () => sound.read(`u|${prompt}`, ...(dots ? [] : spell(e.show)));
    ui.$('show').textContent = e.show;
    let over = false, missed = false;
    ui.buttons('choices', shuffle(e.options).map(x => [x, b => {
      if (over) return;
      if (x !== e.options[0]) { missed = true; ui.journey.wrong(); sound.fx('no'); ui.shake(b); return ui.note('Jeszcze nie.', 'bad'); }
      over = true; b.classList.add('lamp'); sound.fx('win'); ui.note('Dobrze!', 'good'); if (!missed) ui.journey.right(2);
      const turn = ui.turn();
      setTimeout(() => turn === ui.turn() && train(level, key, right + (missed ? 0 : 1)), 900);
    }, 'tile', null, spell(x)]));
    ui.buttons('actions', [...LEVELS.map(([name, l]) => [name, () => train(l, key), l === level ? 'lamp' : 'quiet']), ['Koniec', () => visit(Math.min(level, 4), key), 'quiet']]);
    ui.layout();
  }

  // every requirement of the official text, with what the child has done for it
  function map() {
    const byArea = new Map();
    for (const [code, r] of Object.entries(data.req)) {
      if (!byArea.has(r.area)) byArea.set(r.area, []);
      byArea.get(r.area).push([code, r.text]);
    }
    const byCode = new Map();
    for (const t of data.tasks) byCode.has(t.code) ? byCode.get(t.code).push(t) : byCode.set(t.code, [t]);
    const tasksOf = code => byCode.get(code) ?? [];
    let html = `<p>${Object.keys(data.req).length} wymagań z rozporządzenia (Dz.U. 2026 poz. 378). Przy każdym jest zadanie w grze albo misja poza ekranem. Podział na klasy 1–3 to nasza propozycja: przepisy mówią tylko, co dziecko ma umieć po klasie III. Pominięte są przedmioty nieobowiązkowe: łacina, języki mniejszości i kaszubski.</p>`;
    for (const [area, items] of byArea) {
      const full = items.filter(([c]) => tasksOf(c).every(done)).length;
      html += `<details><summary>${esc(area)} (${full}/${items.length})</summary><ul>` + items.map(([c, text]) => {
        const list = tasksOf(c), ok = list.every(done), off = list.every(t => t.kind === 'd');
        const where = [...new Set(list.map(t => classes[t.grade]))].join(', ');
        return `<li class="${ok ? 'done' : ''}">${esc(text)} <span class="off">[${where}; ${off ? 'poza ekranem' : 'w grze'}${ok ? '; zrobione' : ''}]</span></li>`;
      }).join('') + '</ul></details>';
    }
    return html;
  }

  return { classes, open, visit, lesson, review, lessons, train, map, placesStarted, data, places: ALL };
}
