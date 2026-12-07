// Question generators. Number ranges follow the Malaysian KSSR syllabus, Standard (Tahun) 1–6.
// Each generator returns { q, full, ans, cands, spread, hint, timeMul }:
//   q     – question HTML shown at the top ("6 × 7 = ?")
//   full  – the worked answer HTML ("6 × 7 = 42")
//   ans   – the answer as { n, d } (d = 1 for whole numbers)
//   cands – likely wrong answers (common mistakes) used for the other targets
import { t } from './i18n.js';

export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const F = (n, d = 1) => { const g = gcd(n, d) || 1; return { n: n / g, d: d / g }; };
export const I = (n) => ({ n, d: 1 });
export const vKey = (v) => `${v.n}/${v.d}`;
export const vText = (v) => (v.d === 1 ? String(v.n) : `${v.n}/${v.d}`);
export const fr = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
export const vHTML = (v) => (v.d === 1 ? String(v.n) : fr(v.n, v.d));

// Default times tables for each school year
export const YEAR_TABLES = {
  1: [2, 5, 10],
  2: [2, 3, 4, 5, 10],
  3: [2, 3, 4, 5, 6, 7, 8, 9, 10],
  4: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  5: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  6: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
};

function addPair(Y) {
  const r = Math.random();
  if (Y <= 1) {
    if (r < 0.45) { const a = randInt(1, 9); return [a, randInt(1, 10 - a)]; }          // within 10
    if (r < 0.8) { const a = randInt(2, 15); return [a, randInt(1, 20 - a)]; }          // within 20
    const a = randInt(1, 8) * 10; return [a, randInt(1, 9 - a / 10) * 10];               // tens within 100
  }
  if (Y === 2) {
    if (r < 0.7) { const a = randInt(10, 89); return [a, randInt(2, 99 - a)]; }
    return [randInt(1, 6) * 100, randInt(1, 30) * 10];
  }
  if (Y === 3) {
    if (r < 0.6) return [randInt(15, 89), randInt(11, 89)];
    return [randInt(1, 9) * 100 + randInt(1, 9) * 10, randInt(1, 9) * 10];
  }
  if (r < 0.5) return [randInt(101, 899), randInt(11, 99)];
  const u = Y >= 5 ? 500 : 100;
  return [randInt(2, Y >= 5 ? 40 : 60) * u, randInt(1, 20) * u];
}

export const GEN = {
  darab(Y, tables) {
    if (Y <= 1) { // Standard 1: multiplication as repeated addition
      const a = pick(tables.filter((x) => x <= 10)) || pick([2, 5, 10]); const k = randInt(2, 4); const ans = a * k;
      const sum = Array(k).fill(a).join(' + ');
      const list = Array.from({ length: k }, (_, i) => a * (i + 1)).join(', ');
      return { q: `${sum} = ?`, full: `${sum} = ${ans}`, ans: I(ans), cands: [ans + a, ans - a, ans + 1, ans - 1, ans + 10, a + k],
        spread: 4, hint: t('h_count', { a, list }), timeMul: 1.3 };
    }
    let a, b; const r = Math.random();
    if (Y >= 5 && r < 0.12) { a = randInt(11, 99); b = pick([10, 100]); }
    else if (Y >= 4 && r < 0.3) { a = randInt(11, Y >= 5 ? 99 : 30); b = randInt(2, 9); }
    else { a = pick(tables) || randInt(2, 9); b = randInt(1, Y <= 2 ? 10 : 12); if (Math.random() < 0.5) [a, b] = [b, a]; }
    const ans = a * b;
    return {
      q: `${a} × ${b} = ?`, full: `${a} × ${b} = ${ans}`, ans: I(ans),
      cands: [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ans + 1, ans - 1, ans + 10, ans - 10, a + b, ans + a, ans - b],
      spread: Math.max(5, Math.round(ans * 0.15)),
      hint: b > 1 ? t('h_times', { a, b1: b - 1, p: a * (b - 1) }) : t('h_times1'),
      timeMul: ans > 150 ? 1.5 : 1,
    };
  },
  bahagi(Y, tables) {
    let tt, q; const r = Math.random();
    if (Y <= 1) { tt = pick([2, 2, 5]); q = randInt(1, 5); }
    else if (Y >= 4 && r < 0.3) { tt = randInt(2, 9); q = randInt(11, Y >= 5 ? 99 : 30); }
    else { tt = pick(tables.filter((x) => x > 1)) || randInt(2, 9); q = randInt(1, Y <= 2 ? 10 : 12); }
    const a = tt * q;
    return {
      q: `${a} ÷ ${tt} = ?`, full: `${a} ÷ ${tt} = ${q}`, ans: I(q),
      cands: [q + 1, q - 1, q + 2, q - 2, tt, q + 10, q * 2, a - tt], spread: 3,
      hint: Y <= 2 ? t('h_share', { a, t: tt }) : t('h_think', { t: tt, a }), timeMul: a > 100 ? 1.6 : Y <= 1 ? 1.4 : 1.15,
    };
  },
  tambah(Y) {
    const [a, b] = addPair(Y); const ans = a + b; const step = ans >= 1000 ? 100 : 10;
    let hint;
    if (ans <= 20) hint = t('h_countOn', { a });
    else if (b > 10 && b % 10) hint = t('h_addTens', { a, tens: b - (b % 10), x: a + b - (b % 10), ones: b % 10 });
    else hint = t('h_place');
    return {
      q: `${a} + ${b} = ?`, full: `${a} + ${b} = ${ans}`, ans: I(ans),
      cands: ans <= 20 ? [ans + 1, ans - 1, ans + 2, ans - 2, ans + 10] : [ans + 1, ans - 1, ans + 10, ans - 10, ans + step, ans - step, ans + 100, ans - 100],
      spread: ans <= 20 ? 3 : step * 2, hint, timeMul: ans > 100 ? 1.4 : Y <= 1 ? 1.3 : 1.1,
    };
  },
  tolak(Y) {
    const [x, b] = addPair(Y); const a = x + b; const ans = x; const step = a >= 1000 ? 100 : 10;
    return {
      q: `${a} − ${b} = ?`, full: `${a} − ${b} = ${ans}`, ans: I(ans),
      cands: a <= 20 ? [ans + 1, ans - 1, ans + 2, ans - 2, a + b] : [ans + 1, ans - 1, ans + 10, ans - 10, ans + step, ans - step, a + b, ans + 100, ans - 100],
      spread: a <= 20 ? 3 : step * 2,
      hint: t('h_countUp', { b, a }), timeMul: a > 100 ? 1.5 : Y <= 1 ? 1.3 : 1.15,
    };
  },
  pecahan(Y) {
    const types = ['of'];
    if (Y >= 3) types.push('equiv', 'simplify');
    if (Y >= 4) types.push('addSame', 'subSame', 'of');
    if (Y >= 5) types.push('addDiff', 'mulWhole');
    if (Y >= 6) types.push('subDiff', 'divWhole');
    const ty = pick(types);
    if (ty === 'of') {
      const d = Y <= 1 ? pick([2, 2, 4]) : Y === 2 ? pick([2, 4]) : pick([2, 3, 4, 5, 10]);
      const n = Y >= 3 && Math.random() < 0.5 ? randInt(1, d - 1) : (Y === 2 && d === 4 && Math.random() < 0.3 ? 3 : 1);
      const k = randInt(Y <= 1 ? 1 : 2, Y <= 1 ? 5 : Y === 2 ? 5 : 10); const X = d * k; const ans = n * k;
      return { q: `${fr(n, d)} ${t('of')} ${X} = ?`, full: `${fr(n, d)} ${t('of')} ${X} = ${ans}`, ans: I(ans),
        cands: [k + 1, ans + 1, ans - 1, X - ans, ans + k, ans - k, X / 2, X], spread: 3,
        hint: t('h_of', { X, d, k }) + (n > 1 ? t('h_ofThen', { n }) : ''), timeMul: 1.5 };
    }
    if (ty === 'equiv') {
      const d = randInt(2, 6), n = randInt(1, d - 1), m = randInt(2, 5), D = d * m, ans = n * m;
      return { q: `${fr(n, d)} = ${fr('?', D)}`, full: `${fr(n, d)} = ${fr(ans, D)}`, ans: I(ans),
        cands: [ans + 1, ans - 1, n + m, D - ans, ans + m, m, n], spread: 3,
        hint: t('h_equiv', { d, m, D, n }), timeMul: 1.5 };
    }
    if (ty === 'simplify') {
      let n, d; do { d = randInt(2, 6); n = randInt(1, d - 1); } while (gcd(n, d) !== 1);
      const m = randInt(2, 5), N = n * m, D = d * m;
      return { q: `${t('simplify')} ${fr(N, D)} = ?`, full: `${fr(N, D)} = ${fr(n, d)}`, ans: F(n, d),
        cands: [F(n + 1, d), F(n, d + 1), F(N - 1, D), F(N, D + 1), F(m, d), F(n, D)], spread: 2,
        hint: t('h_simplify', { m }), timeMul: 1.6 };
    }
    if (ty === 'addSame') {
      const d = randInt(3, 10), n1 = randInt(1, d - 2), n2 = randInt(1, d - n1 - 1), ans = F(n1 + n2, d);
      return { q: `${fr(n1, d)} + ${fr(n2, d)} = ?`, full: `${fr(n1, d)} + ${fr(n2, d)} = ${vHTML(ans)}`, ans,
        cands: [F(n1 + n2, d + d), F(n1 + n2 + 1, d), F(n1 + n2 - 1, d), F(n1 * n2, d), F(n1 + n2, d + 1)], spread: 2,
        hint: t('h_addSame', { n1, n2 }), timeMul: 1.6 };
    }
    if (ty === 'subSame') {
      const d = randInt(3, 10), n1 = randInt(2, d - 1), n2 = randInt(1, n1 - 1), ans = F(n1 - n2, d);
      return { q: `${fr(n1, d)} − ${fr(n2, d)} = ?`, full: `${fr(n1, d)} − ${fr(n2, d)} = ${vHTML(ans)}`, ans,
        cands: [F(n1 - n2 + 1, d), F(n1 - n2 - 1, d), F(n1 - n2, d + 1), F(n1 + n2, d), F(n1 - n2, 2 * d)], spread: 2,
        hint: t('h_subSame', { n1, n2 }), timeMul: 1.6 };
    }
    if (ty === 'addDiff' || ty === 'subDiff') {
      let d1, m, d2, n1, n2, top, guard = 0;
      do {
        d1 = randInt(2, 5); m = randInt(2, 3); d2 = d1 * m; n1 = randInt(1, d1 - 1); n2 = randInt(1, d2 - 1);
        top = ty === 'addDiff' ? n1 * m + n2 : n1 * m - n2;
      } while ((top <= 0 || top > d2) && guard++ < 50);
      if (top <= 0 || top > d2) { n1 = 1; n2 = 1; top = ty === 'addDiff' ? m + 1 : m - 1; }
      const op = ty === 'addDiff' ? '+' : '−', ans = F(top, d2);
      const naive = ty === 'addDiff' ? n1 + n2 : Math.abs(n1 - n2) || 1;
      return { q: `${fr(n1, d1)} ${op} ${fr(n2, d2)} = ?`, full: `${fr(n1, d1)} ${op} ${fr(n2, d2)} = ${vHTML(ans)}`, ans,
        cands: [F(naive, d1 + d2), F(naive, d2), F(top + 1, d2), F(top, d2 + 1), F(Math.max(1, top - 1), d2)],
        spread: 2, hint: t('h_diff', { f: fr(n1, d1), g: fr(n1 * m, d2) }), timeMul: 2 };
    }
    if (ty === 'mulWhole') {
      const d = randInt(2, 6), n = randInt(1, d - 1), W = d * randInt(2, 6), ans = (n * W) / d;
      return { q: `${fr(n, d)} × ${W} = ?`, full: `${fr(n, d)} × ${W} = ${ans}`, ans: I(ans),
        cands: [n * W, W / d, ans + 1, ans - 1, ans + n, W - ans], spread: 3,
        hint: t('h_mulWhole', { W, d, k: W / d, n }), timeMul: 1.7 };
    }
    const d = randInt(2, 6), n = randInt(1, d - 1), W = randInt(2, 4), ans = F(n, d * W);
    return { q: `${fr(n, d)} ÷ ${W} = ?`, full: `${fr(n, d)} ÷ ${W} = ${vHTML(ans)}`, ans,
      cands: [F(n * W, d), F(n, d + W), F(n + W, d * W), F(n, d * W + 1), F(1, d * W + 1)], spread: 2,
      hint: t('h_divWhole', { W, f: fr(1, W) }), timeMul: 1.8 };
  },
};

// The answer plus (n - 1) believable wrong answers, shuffled
export function buildChoices(g, n) {
  const out = new Map([[vKey(g.ans), g.ans]]);
  const cands = g.cands.map((c) => (typeof c === 'number' ? I(c) : c))
    .filter((c) => c && Number.isInteger(c.n) && Number.isInteger(c.d) && c.n > 0 && c.d > 0);
  for (const c of shuffle(cands)) { if (out.size >= n) break; if (!out.has(vKey(c))) out.set(vKey(c), c); }
  let guard = 0;
  while (out.size < n && guard++ < 300) {
    const c = g.ans.d === 1
      ? I(g.ans.n + randInt(-g.spread, g.spread + Math.floor(guard / 15)))
      : F(Math.max(1, g.ans.n + randInt(-2, 2)), Math.max(2, g.ans.d + randInt(-2, 3)));
    if (c.n > 0 && !out.has(vKey(c))) out.set(vKey(c), c);
  }
  return shuffle([...out.values()]);
}

// Turn question HTML into words for text-to-speech ("6 × 7 = ?" → "6 times 7 equals what?")
export function speakable(html) {
  return html
    .replace(/<span class="fr"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, (m, n, d) => ` ${n} ${t('sp_over')} ${d} `)
    .replace(/<[^>]+>/g, '')
    .replace(/×/g, ` ${t('sp_times')} `).replace(/÷/g, ` ${t('sp_div')} `)
    .replace(/\+/g, ` ${t('sp_plus')} `).replace(/−/g, ` ${t('sp_minus')} `)
    .replace(/= \?/g, ` ${t('sp_eq')}`).replace(/\?/g, '').replace(/\s+/g, ' ').trim();
}
