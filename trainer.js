// Endless practice: fresh sums every time, matched to the class.
const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = list => list[r(0, list.length - 1)];

function wrongs(answer, step = 1, min = 0) {
  const out = new Set();
  for (let guard = 0; out.size < 2 && guard < 200; guard++) {
    const x = +(answer + pick([-10, -2, -1, 1, 2, 10]) * step).toFixed(3);
    if (x !== answer && x >= min) out.add(x);
  }
  return [...out];
}
const n = x => String(x).replace('.', ',');
const sum = (show, answer, step, min) => ({ show, options: [answer, ...wrongs(answer, step, min)].map(n) });

const KINDS = {
  0: [() => { const a = r(2, 9); return sum('● '.repeat(a).trim(), a, 1, 1); }, () => { const a = r(1, 5), b = r(1, 4); return sum(`${a} + ${b}`, a + b); }],
  1: [() => { const a = r(2, 12), b = r(2, 8); return sum(`${a} + ${b}`, a + b); }, () => { const a = r(8, 20), b = r(2, 7); return sum(`${a} - ${b}`, a - b); }],
  2: [() => { const a = r(12, 68), b = r(9, 30); return sum(`${a} + ${b}`, a + b); }, () => { const a = r(30, 99), b = r(7, 28); return sum(`${a} - ${b}`, a - b); }, () => { const a = r(2, 5), b = r(2, 10); return sum(`${a} · ${b}`, a * b); }],
  3: [() => { const a = r(3, 10), b = r(3, 10); return sum(`${a} · ${b}`, a * b); }, () => { const b = r(2, 10), q = r(2, 10); return sum(`${b * q} : ${b}`, q, 1, 1); },
      () => { const a = r(120, 640), b = r(110, 350); return sum(`${a} + ${b}`, a + b, 10); }, () => { const a = r(3, 9), x = r(2, 12); return sum(`${a} + ▢ = ${a + x}`, x); }],
  4: [() => { const a = r(2, 9), b = r(2, 9), c = r(2, 9); return sum(`${a} + ${b} · ${c}`, a + b * c); },
      () => { const a = r(11, 89) / 10, b = r(11, 89) / 10; return sum(`${n(a)} + ${n(b)}`, +(a + b).toFixed(1), 0.1); },
      () => { const p = pick([10, 25, 50]), v = r(2, 30) * 20; return sum(`${p}% z ${v}`, v * p / 100, 5); },
      () => { const d = r(5, 12), a = r(1, d - 3), b = r(1, 2); return { show: `${a}/${d} + ${b}/${d}`, options: [`${a + b}/${d}`, `${a + b}/${d * 2}`, `${a + b + 1}/${d}`] }; }],
  5: [() => { const x = r(-9, 9), a = r(2, 9), b = r(-15, 15); return sum(`${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${a * x + b},  x = ?`, x, 1, -99); },
      () => { const a = r(-12, 12), b = r(-12, -2); return sum(`(${a}) · (${b})`, a * b, 1, -999); },
      () => { const a = r(2, 12); return sum(`√${a * a}`, a, 1, 1); },
      () => { const p = pick([5, 15, 20, 30, 40]), v = r(2, 25) * 20; return sum(`Cena ${v} zł, rabat ${p}%. Nowa cena?`, v - v * p / 100, 5); }],
};
export const LEVELS = [['Zerówka', 0], ['Klasa 1', 1], ['Klasa 2', 2], ['Klasa 3', 3], ['Klasy IV–VI', 4], ['Klasy VII–VIII', 5]];
export const exercise = level => pick(KINDS[level])();
