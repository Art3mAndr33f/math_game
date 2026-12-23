// Независимый пересчёт ответов банка: перебор, моделирование или прямое вычисление.
// Ключ — id задачи, значение — функция, возвращающая ответ в том же виде, что и в банке.

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const sum = (l) => l.reduce((a, b) => a + b, 0);
const count = (l, f) => l.filter(f).length;
const digits = (n) => [...String(n)].map(Number);
const ds = (n) => sum(digits(n));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const prime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const divisors = (n) => { const o = []; for (let i = 1; i * i <= n; i++) if (n % i === 0) { o.push(i); if (i * i !== n) o.push(n / i); } return o; };
const square = (n) => Number.isInteger(Math.sqrt(n));
const first = (f, from = 1) => { for (let i = from; ; i++) if (f(i)) return i; };
const perms = (l) => (l.length ? l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map((p) => [x, ...p])) : [[]]);
const fact = (n) => range(1, n).reduce((a, b) => a * b, 1);
const C = (n, k) => fact(n) / fact(k) / fact(n - k);
const zeros = (s) => /0*$/.exec(s)[0].length;
const bigFact = (n) => range(1, n).reduce((a, b) => a * BigInt(b), 1n);
const near = (x) => Math.round(x * 1e6) / 1e6;
/** Число корней по сменам знака на мелкой сетке (сдвиг, чтобы не попасть в корень). */
const roots = (f, a, b, n = 400000) => {
  let c = 0; let prev = f(a);
  for (let i = 1; i <= n; i++) { const v = f(a + ((b - a) * i) / n); if (v * prev < 0) c++; prev = v; }
  return c;
};
const minOf = (f, a, b, n = 400000) => near(range(0, n).reduce((m, i) => Math.min(m, f(a + ((b - a) * i) / n)), Infinity));
const integral = (f, a, b, n = 200000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h); return near(s * h); };
const bfs = (from, done, next) => {
  const seen = new Set([JSON.stringify(from)]); let layer = [from];
  for (let d = 0; layer.length; d++) {
    const out = [];
    for (const s of layer) { if (done(s)) return d; for (const n of next(s)) { const k = JSON.stringify(n); if (!seen.has(k)) { seen.add(k); out.push(n); } } }
    layer = out;
  }
  return -1;
};
const snail = (h, up, down) => { let x = 0; for (let d = 1; ; d++) { x += up; if (x >= h) return d; x -= down; } };
/** Наибольшее независимое множество клеток доски n × n (профильная динамика). */
const pieces = (n, moves) => {
  // Двудольность/малость не предполагаем: перебор масок по двум строкам.
  const masks = range(0, 2 ** n - 1);
  const pop = (m) => m.toString(2).replace(/0/g, '').length;
  const bad = (upper, lower, dy) => moves.some(([mx, my]) => my === dy && (mx >= 0 ? (upper << mx) & lower : (upper >> -mx) & lower));
  const rows = masks.filter((m) => !bad(m, m, 0));
  const ok1 = new Map(rows.map((a) => [a, rows.filter((b) => !bad(a, b, 1))]));
  let best = new Map(rows.map((r) => [r, pop(r)]));
  for (let y = 1; y < n; y++) { const nb = new Map(); for (const [a, v] of best) for (const b of ok1.get(a)) { const t = v + pop(b); if (t > (nb.get(b) ?? -1)) nb.set(b, t); } best = nb; }
  return Math.max(...best.values());
};

export const VERIFY = {
  // 1 класс
  '1s1': () => 4 + 3, '1s3': () => 9 - 4, '1s4': () => 5 - 2 + 1, '1n2': () => 12 - 5, '1n9': () => 3 + 1 + 4,
  '1n6': () => range(1, 5).reduce((a, d) => a + d, 1),
  '1c1': () => range(0, 10).find((p) => p - (10 - p) === 2),
  '1c2': () => range(0, 4).find((k) => 4 * k + 2 * (4 - k) === 10),
  '1c3': () => count(range(10, 99), (n) => { const [a, b] = digits(n); return a !== b && a < 4 && b < 4 && b > 0; }),
  '1c4': () => 3 * 2, '1c5': () => 2 * 10,
  '1r1': () => 21 - 5, '1r2': () => snail(5, 3, 2),
  '1r4': () => range(1, 20).join('').split('1').length - 1,
  '1r5': () => count(range(1, 4), (m) => 5 - m >= 1),
  '1r6': () => perms(['Яблоко', 'Груша', 'Слива']).filter(([a, b]) => a === 'Слива' && b !== 'Яблоко')[0][2],
  '1v1': () => (3 / 9) * 36, '1v2': () => sum(range(1, 10)), '1v3': () => (4 / 2) * 5,
  '1v4': () => new Set(range(1, 7).map((m) => (m & 1 ? 1 : 0) + (m & 2 ? 2 : 0) + (m & 4 ? 5 : 0))).size,
  // 2 класс
  '2s1': () => 36 + 27, '2s5': () => 3 * 4 + 2 * 2,
  '2n1': () => 2 * (6 + 4), '2n2': () => 72 - 38, '2n3': () => 18 / 3, '2n4': () => first((x) => 3 * x - 4 === 14),
  '2n5': () => first((m) => m - (24 - m) === 6), '2n7': () => count(range(10, 99), (n) => n % 11 === 0), '2n8': () => C(5, 2),
  '2n9': () => first((x) => x === 1 + x / 2),
  '2c1': () => first((k) => 4 * k + 2 * (8 - k) === 22), '2c2': () => range(1, 20).join('').length, '2c4': () => 34 - 21,
  '2c5': () => first((x) => x - (15 - x) === 3),
  '2c6': () => { let c = 0; for (let a = 0; a <= 5; a++) for (let b = 0; b <= 2; b++) for (let d = 0; d <= 1; d++) c += a + 2 * b + 5 * d === 5; return c; },
  '2r1': () => first((x) => 9 - x + 3 * x === 15), '2r2': () => count(range(10, 99), (n) => digits(n).every((d) => d < 3)), '2r3': () => snail(10, 6, 4),
  '2r4': () => first((f) => 5 * f + 2 * (7 - f) === 23), '2r5': () => count(range(1, 50), (n) => String(n).includes('3')), '2r6': () => 8 + 2,
  '2v1': () => 9 + 4 + 1, '2v2': () => sum(range(0, 9).map((i) => 2 * i + 1)), '2v3': () => sum(range(1, 9)) / 3,
  '2v4': () => bfs([0, 0, 0], ([f, s, t]) => f && s && t, ([f, s, t, b = 0]) => {
    const w = [80, 40, 40]; const st = [f, s, t]; const o = [];
    for (let m = 1; m < 8; m++) { const who = [0, 1, 2].filter((i) => m >> i & 1); if (who.every((i) => st[i] === b) && sum(who.map((i) => w[i])) <= 80) o.push([...st.map((v, i) => (who.includes(i) ? 1 - v : v)), 1 - b]); } return o; }),
  '2v5': () => range(10, 99).find((n) => ds(n) === 10 && Number([...String(n)].reverse().join('')) === n + 36),
  '2v6': () => count(perms([0, 1, 2, 3]), (p) => Math.abs(p.indexOf(0) - p.indexOf(1)) === 1),
  // 3 класс
  '3s2': () => 96 / 4, '3s4': () => 54 * 3, '3s5': () => 12 / 3 - 1, '3s7': () => first((x) => x / 5 + 7 === 15), '3s9': () => 9 * 4,
  '3n1': () => 45 * 6, '3n2': () => (240 / 3) * 5, '3n3': () => ((36 + 18) / 6) * 4, '3n4': () => fact(3), '3n5': () => first((t) => 36 + t === 3 * (8 + t)),
  '3n6': () => 4 * (24 / 2 - 4), '3n7': () => 30 - 17 - 15 + 5, '3n9': () => C(4, 2),
  '3c1': () => range(1, 100).join('').split('7').length - 1, '3c2': () => first((p) => 4 * p + 2 * (11 - p) === 30), '3c3': () => (50 - 26) / 2, '3c4': () => (40 / 2) * 5,
  '3c5': () => count(range(10, 99), (n) => { const [a, b] = digits(n); return a * b === 12; }),
  '3c6': () => { const w = []; for (const a of [true, false]) for (const b of [true, false]) if (a === (!a && !b)) w.push(b); return w.length === 1 && w[0] ? 'Рыцарь' : 'Лжец'; },
  '3r1': () => first((x) => x % 10 === 0 && x + x / 10 === 462), '3r2': () => first((x) => x - (x / 2 + 0.5) === 5), '3r3': () => C(3, 2) * C(4, 2),
  '3r4': () => first((k) => 3 ** k >= 9), '3r5': () => count(range(100, 999), (n) => ds(n) === 3), '3r6': () => 19 + 21 - 30,
  '3v1': () => sum(range(10, 99).filter((n) => n % 11 === 0 && n % 2)), '3v2': () => first((n) => range(1, n).join('').length === 129), '3v3': () => sum(range(1, 4).map((k) => k * k)),
  '3v4': () => 1 + sum(range(1, 3)),
  '3v5': () => { const w = ['Аня', 'Боря', 'Вова'].filter((x) => count([x === 'Боря', x !== 'Боря', x !== 'Вова'], Boolean) === 1); return w.length === 1 && w[0]; },
  '3v6': () => first((n) => ds(n) === 20),
  // 4 класс
  '4s2': () => 240 / 3, '4s3': () => 1000 - 357, '4s5': () => 999 - 99, '4s6': () => first((x) => 3 * x - 15 === 30), '4s7': () => first((x) => 8 * x === 48), '4s8': () => (6 * 4) / 3,
  '4s9': () => Math.max(...perms([1, 2, 3, 4]).map((p) => Number(p.join(''))).filter((n) => n % 2 === 0)),
  '4n1': () => 420 / 140, '4n2': () => (56 * 3) / 8, '4n3': () => (36 / 4) ** 2, '4n4': () => 40 - 25 - 20 + 8, '4n5': () => zeros(String(fact(10))),
  '4n6': () => first((k) => (14 - 3 * k) / 2 * 3 + 2 * k === 11), '4n7': () => count(range(10, 99), (n) => { const [a, b] = digits(n); return a > b; }), '4n8': () => 7 + 7 + 3 + 3 + 10 + 10,
  '4c1': () => first((x) => (2 * x + 3 - 4) / 5 === 11), '4c2': () => first((m) => 3 * m + 5 * (25 - m) === 95), '4c3': () => range(1900, 2100).filter((y) => y % 4 === 0 && y !== 1900 && y !== 2100 && new Date(Date.UTC(y, 1, 29)).getUTCDay() === 0).map((y) => ['Воскресенье', 'Понедельник'][new Date(Date.UTC(y, 1, 23)).getUTCDay()])[0],
  '4c4': () => { let have = 0; for (let d = 1; ; d++) { have += 100 - 10 * d; if (have < 0) return d; } }, '4c5': () => 20 / 5,
  '4c6': () => first((n) => ds(n) === 32 && new Set(String(n)).size === String(n).length),
  '4r1': () => { for (let g = 0; g <= 240; g++) for (let b = 0; b + g <= 240; b++) { const p = 240 - g - b; if (g + b / 3 === 5 * p && g + b / 3 + 5 * p === 240) return g; } return -1; },
  '4r2': () => { const o = new Set(); for (let a = 10; a < 30; a++) for (let g = 10; g < 30; g++) for (let p = 10; p < 30; p++) if ([[a === 18, a === g - 2, a === p + 1], [g > Math.min(a, p), Math.abs(g - p) === 3, p === 21], [p < a, p === 19, g === a + 3]].every((l) => count(l, Boolean) === 2)) o.add(a); return o.size === 1 && [...o][0]; },
  '4r3': () => count(range(100, 999), (n) => digits(n).every((d) => d % 2 === 0)), '4r4': () => sum(range(1, 99).map((n) => (n % 2 ? n : -n))),
  '4r5': () => { // перебор укладок уголков
    let best = 0; const L = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const q = [y * 4 + x, y * 4 + x + 1, y * 4 + x + 4, y * 4 + x + 5]; for (const s of q) L.push(sum(q.filter((c) => c !== s).map((c) => 1 << c))); }
    const go = (i, m, n) => { best = Math.max(best, n); for (let j = i; j < L.length; j++) if (!(m & L[j])) go(j + 1, m | L[j], n + 1); }; go(0, 0, 0); return best; },
  '4r6': () => 330 / 55,
  '4v1': () => first((n) => n % 7 === 0 && [2, 3, 4, 5, 6].every((d) => n % d === 1)), '4v2': () => sum(range(1, 100).map(ds)),
  '4v3': () => { let c = 0; for (const x of [0, 1, 2]) for (const y of [0, 1, 2]) for (const z of [0, 1, 2]) c += count([x, y, z], (v) => v !== 1) === 2; return c; },
  '4v4': () => { const o = range(0, 10).filter((k) => (k === 0 ? 0 : 1) === 10 - k); return o.length === 1 && 10 - o[0]; },
  '4v5': () => first((n) => digits(n).reduce((a, b) => a * b, 1) === 120), '4v6': () => count(range(0, 10), (t) => (100 - 10 * t) % 5 === 0),
  // 5 класс
  '5s5': () => C(6, 2) - 6, '5s7': () => snail(12, 4, 2), '5s8': () => Math.floor(100 / 15), '5s9': () => 34 - 2 * (34 - 18),
  '5n4': () => (50 / 10) * 12, '5n6': () => Number(3n ** 20n % 10n), '5n7': () => Math.ceil(35 / 12),
  '5n8': () => { let m = 0; const s = '1234512345'; for (let k = 0; k < 1024; k++) { const t = [...s].filter((_, i) => k >> i & 1).join(''); if (t.length === 5) m = Math.max(m, Number(t)); } return m; }, '5n9': () => (5 / 25) * 100,
  '5c1': () => (630 / 90) * 7 - (630 / 70) * 3, '5c2': () => { const o = range(1, 200).filter((n) => Math.floor(n / 3) === 17 && Math.floor(n / 13) === 3); return o.length === 1 && o[0]; } , '5c3': () => { const o = range(1, 15).filter((a) => 16 - a - 3 > a && (16 - a) % 2 === 0 && a > (16 - a) / 2); return o.length === 1 && o[0]; },
  '5c4': () => { for (let a = 1; a < 19; a++) for (let b = a + 1; b < 19; b++) for (let c = b + 1; c < 19; c++) if (a * b * c === 18 && (a + 1) * (b + 1) * (c + 1) === 60) return b; return -1; },
  '5c6': () => { const go = (s) => { if (s.length === 8) return s; for (let d = 9; d >= 0; d--) { const [a, b] = s.slice(-2); if (s.length < 2 || (new Set([a, b, String(d)]).size === 3 && (a * b * d) % 20 === 0)) { const r = go(s + d); if (r) return r; } } return ''; }; return Number(go('')); },
  '5r1': () => Math.max(...range(4, 50).filter((k) => { const d = 50 - 2 * k; return !(d < 0) && !range(2, k).some((i) => d === i - 2); })),
  '5r2': () => { const p = range(1, 10); const o = p.filter((v) => v !== 4 && p.some((u) => u !== 4 && Math.abs(u - v) === 4 * Math.abs(u - 4)) && p.some((s) => s !== 4 && Math.abs(s - v) === 5 * Math.abs(s - 4))); return o.length === 1 && o[0]; },
  '5r3': () => zeros(String(bigFact(30))), '5r4': () => count(range(10, 99), (n) => n === 4 * ds(n)), '5r5': () => divisors(360).length,
  '5r6': () => bfs([0, 0], ([, b]) => b === 4, ([a, b]) => { const p = Math.min(a, 5 - b); const q = Math.min(b, 3 - a); return [[3, b], [a, 5], [0, b], [a, 0], [a - p, b + p], [a + q, b - q]]; }),
  '5v1': () => count(range(1000, 9999), (n) => n % 5 === 0 && new Set(String(n)).size === 4), '5v2': () => { const k = first((i) => parseInt(i.toString(2), 10) >= 0 && BigInt(i.toString(2)) % 225n === 0n); return Number(k.toString(2)); },
  '5v3': () => ds(String(10n ** 20n - 20n)), '5v4': () => 1 + sum(range(1, 5)), '5v5': () => Math.min(...range(0, 4095).filter((m) => range(0, 11).every((i) => { const k = (j) => m >> ((j + 12) % 12) & 1; return !!k(i) === (!k(i - 1) && !k(i + 1)); })).map((m) => sum([...m.toString(2)].map(Number)))),
  '5v6': () => count(range(0, 40), (k) => (k * 12) / 11 < 24),
  // 6 класс
  '6s4': () => 500 * 1.2 * 0.8, '6s5': () => sum(range(1, 100)), '6s6': () => first((p) => prime(p) && prime(25 - p)), '6s7': () => first((t) => t % 12 === 0 && t % 18 === 0), '6s8': () => range(0, 9).find((d) => (5270 + d) % 9 === 0), '6s9': () => count(range(100, 999), (n) => String(n)[0] === String(n)[2]),
  '6n1': () => range(-50, 50).find((x) => 2 * (x - 3) === 5 * x + 9), '6n4': () => Number(7n ** 2026n % 10n), '6n5': () => 1 / 0.02, '6n6': () => divisors(72).length, '6n8': () => 72 / 3 + 1, '6n9': () => 1 / (1 / 3 + 1 / 6),
  '6c1': () => { const o = range(3, 500).filter((n) => (55 + 13 * (n - 2)) % n === 0); return o.length === 1 && o[0]; }, '6c2': () => first((s) => 7 * s + 5 * 2 * s + 6 * (62 - 3 * s) === 355), '6c3': () => (1000 + 950) / 3, '6c4': () => bfs(1, (x) => x === 51, (x) => [x + 1, 2 * x].filter((y) => y <= 51)),
  '6c5': () => count(range(2, 5000), (n) => { const d = divisors(n).filter((v) => v > 1 && v < n); return d.length && n === 23 * Math.min(...d); }), '6c6': () => 20 * 40,
  '6r1': () => count(range(1, 1000), (n) => n % 5 && n % 7), '6r2': () => first((n) => n % 6 === 0 && square(n / 2) && Math.round(Math.cbrt(n / 3)) ** 3 === n / 3), '6r3': () => Number(2n ** 100n % 7n), '6r4': () => C(9, 2), '6r5': () => count(range(10000, 99999), (n) => n % 9 === 0 && String(n) === [...String(n)].reverse().join('')), '6r6': () => 55 - 9,
  '6v2': () => zeros(String(bigFact(125))), '6v3': () => first((n) => divisors(n).length === 12), '6v4': () => { const o = []; for (const f of [true, false]) { const k = [f]; for (let i = 1; i < 2026; i++) k.push(!k[i - 1]); if (f === k.slice(1).every((v) => !v)) o.push(count(k, Boolean)); } return o.length === 1 && o[0]; },
  '6v5': () => { let c = 0; for (let x = 1; x < 10; x++) for (let y = x; y < 50; y++) for (let z = y; z < 200; z++) c += y * z + x * z + x * y === x * y * z; return c; }, '6v6': () => pieces(8, [[1, 0], [0, 1], [1, 1], [-1, 1]]),
  // 7 класс
  '7s3': () => 180 - 47 - 68, '7s4': () => near(2 / (1 / 40 + 1 / 60)), '7s7': () => String(2 ** 5 * 5 ** 7).length, '7s8': () => { const k = first((b) => b + 1 === 2 * (b - 1)); return 2 * k + 1; }, '7s9': () => (20 + 60) / 5,
  '7n2': () => 57 ** 2 - 43 ** 2, '7n3': () => first((x) => (x + 3) ** 2 - x * x === 33), '7n4': () => Math.max(...range(10, 99).filter((n) => { const [a, b] = digits(n); return 11 * (a + b) === 132 && Math.abs(a - b) === 2; })), '7n5': () => 180 - 2 * 70, '7n6': () => 5050 % 7,
  '7n7': () => count(perms(range(0, 6)), (p) => Math.max(p.indexOf(0), p.indexOf(1), p.indexOf(2)) - Math.min(p.indexOf(0), p.indexOf(1), p.indexOf(2)) === 2), '7n8': () => 60 / 0.12 - 300, '7n9': () => count(range(1, 7), (y) => 15 - 2 * y > 0),
  '7c1': () => (((225 / 5) * 3) / 10) * 2, '7c2': () => sum(range(1, 2025).map((n) => (n * n) % 10)), '7c3': () => C(20, 2) - C(10, 2) - C(5, 2) + 2, '7c4': () => near(1 / (3 / 8 - 1 / 4 - 1 / 24)),
  '7c5': () => { const go = (s, used) => { if (s.length === 7) return s; for (let d = 9; d >= 0; d--) { const p = s ? Number(s.at(-1)) + d : -1; if (!used.includes(p)) { const r = go(s + d, s ? [...used, p] : used); if (r) return r; } } return ''; }; return Number(go('', [])); },
  '7c6': () => Math.min(...range(0, 7).map((m) => Math.abs(4 + (m & 1 ? 7 : -7) + (m & 2 ? 11 : -11) + (m & 4 ? 16 : -16)))),
  '7r1': () => { const v = (n, p) => (n % p ? 0 : 1 + v(n / p, p)); return count(range(1, 1000), (n) => 3 - v(n, 7) < 2 || 2 - v(n, 11) < 2); },
  '7r2': () => count(range(-100, 100), (n) => n !== 2 && Number.isInteger((n + 7) / (n - 2))), '7r3': () => { const o = range(2, 5000).filter((p) => prime(p) && prime(p + 2) && prime(p + 4)); return o.length === 1 && o[0]; },
  '7r4': () => { const c = range(0, 6).map((r) => count(range(1, 50), (n) => n % 7 === r)); return 1 + Math.max(c[1], c[6]) + Math.max(c[2], c[5]) + Math.max(c[3], c[4]); }, '7r5': () => 90 + 35, '7r6': () => ds(String(10n ** 50n - 50n)),
  '7v1': () => sum(range(1, 6).map((n) => n * fact(n))), '7v3': () => count(range(13, 24), (x) => Number.isInteger((12 * x) / (x - 12))),
  '7v4': () => { const o = []; for (let n = 2; n < 300; n++) for (let k = 1; k <= n; k++) if (((n * (n + 1)) / 2 - k) * 17 === 602 * (n - 1)) o.push(k); return o.length === 1 && o[0]; }, '7v5': () => { let [a, b] = [1, 1]; for (let i = 1; i < 10; i++) [a, b] = [b, a + b]; return b; }, '7v6': () => Number(7n ** 2026n % 100n),
  // 8 класс
  '8s3': () => Math.hypot(9, 12), '8s5': () => Math.hypot(5, 12), '8s6': () => 60 - 40, '8s7': () => near(Math.sqrt(6 + 2 * Math.sqrt(5)) - Math.sqrt(5)), '8s8': () => near(1 / ((1 / 3 - 1 / 5) / 2)), '8s9': () => `${count(range(0, 35), (i) => Math.floor(i / 6) + (i % 6) + 2 === 7) / 6}/6`,
  '8n2': () => near((Math.sqrt(12) + Math.sqrt(27)) / Math.sqrt(3)), '8n4': () => 49 - 6, '8n6': () => minOf((x) => x * x - 6 * x + 14, 0, 10), '8n7': () => first((x) => Math.abs(1 / x + 1 / (x + 5) - 1 / 6) < 1e-12), '8n9': () => count(range(1, 100), (n) => n * n - n - 20 < 0),
  '8c1': () => { const x = first((k) => sum(range(k, k + 8)) > sum(range(k + 9, k + 16))); return sum(range(x, x + 16)); }, '8c2': () => 210 - (37 + 55), '8c3': () => range(1, 1000).filter((n) => square(n * n + 492)),
  '8c4': () => { let m = 1e9; for (let a = 1; a < 40; a++) for (let b = a + 1; b < 40; b++) { const c = (b * b) / a; if (Number.isInteger(c) && a + b > c) m = Math.min(m, a + b + c); } return m; }, '8c5': () => (44 - 6) / 2, '8c6': () => (2 * 980 - 1160) / 4,
  '8r1': () => Number(400n ** 5n - 399n ** 2n * (400n ** 3n + 2n * 400n ** 2n + 1204n)), '8r2': () => count(range(0, 999999), (n) => { const s = String(n).padStart(6, '0'); for (let i = 0; i < 5; i++) if (Math.abs(s[i] - s[i + 1]) === 5) return true; return false; }),
  '8r3': () => { const o = new Set(); const go = (l) => { if (l.length > 1) { const s = sum(l), p = l.reduce((a, b) => a * b, 1), r = l.slice(1); if (3 * s * (p / l[0]) === sum(r) * p) o.add(l[0]); } if (l.length < 5) for (let x = (l.at(-1) ?? 0) + 1; x <= 25; x++) go([...l, x]); }; go([]); return o.size === 1 && [...o][0]; },
  '8r4': () => { const free = (l) => l.filter((d) => d <= 37 && d !== 37 && d !== 1); const last = free(divisors(703)); const o = free(divisors(38)).filter((d) => !(last.length === 1 && d === last[0])); return o.length === 1 && o[0]; }, '8r5': () => first((A) => { const d = (A * (A + 1)) / 2 - 1000 * A; return d >= 0 && d < 1000; }), '8r6': () => first((n) => 5 * n >= 70),
  '8v2': () => { const o = []; for (let q = 2; q < 60; q++) if (prime(q)) for (let p = 2; p < 3000; p++) if (prime(p) && p ** 3 - q ** 5 === (p + q) ** 2) o.push(p); return o.length === 1 && o[0]; },
  '8v3': () => { const o = range(4, 60).filter((n) => range(2, n - 1).filter(prime).reduce((a, b) => a * b, 1) === 2 * n + 16); return o.length === 1 && o[0]; }, '8v6': () => { const o = range(1, 5000).filter((n) => square(n * n + 20 * n + 11)); return o.length === 1 && o[0]; },
  '8v5': () => { // координаты: D в начале, угол C = 130°, угол ADC = 50°, диагональ BD — биссектриса (25°)
    const r = Math.PI / 180; const cd = 1; const Cx = Math.cos(50 * r), Cy = Math.sin(50 * r); const Bx = Cy / Math.tan(25 * r); // B на высоте Cy
    const bd = Math.hypot(Bx, Cy); const a = 3; const Yx = a - cd; const Xx = a - Math.sqrt(bd * bd - Cy * Cy);
    const u = [a - Xx, -Cy], v = [Yx - Xx, -Cy]; return near(Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) / r); },
  // 9 класс
  '9s1': () => count(range(-50, 50), (x) => x * x < 25), '9s4': () => sum(range(10, 99).filter((n) => n % 7 === 0)), '9s5': () => sum(range(-5, 5).map((x) => count(range(-5, 5), (y) => x * x + y * y === 25))), '9s7': () => 125 + 8, '9s9': () => roots((x) => Math.abs(x * x - 4) - 3, -5.0123, 5),
  '9n4': () => Math.max(...range(-20, 20).filter((a) => 36 - 4 * a >= 0)), '9n5': () => Math.sqrt(21 * 8 * 7 * 6), '9n7': () => count(perms([1, 2, 3, 4, 5]), (p) => Number(p.join('')) % 4 === 0), '9n8': () => minOf((x) => x + 9 / x, 0.5, 10.5), '9n9': () => (5 + 12 - 13) / 2,
  '9c2': () => { let m = 0; for (let a = 0; a <= 25; a++) for (let b = 0; a + b <= 25; b++) for (let c = 0; a + b + c <= 25; c++) { const d = 25 - a - b - c; m = Math.max(m, (20 + a + c) * (20 + b + d)); } return m; },
  '9c3': () => { // по кругу чередуются места: считаем через пары соседей
    return 15 - (26 - 19); }, '9c4': () => { const h = [6, 8].find((v) => v * v + (14 - v) ** 2 === 100 && 2 * (14 - v) <= 14); return 14 - 2 * (14 - h); }, '9c5': () => sum(range(0, 10).map((r) => Math.ceil(count(range(1, 321), (n) => n % 11 === r) / 2))), '9c6': () => Math.max(...divisors(7200).map((a) => gcd(a, 7200 / a))),
  '9r2': () => { let c = 0; for (let n = 11111 * 90001; n < 1e10; n += 11111) c += n >= 1e9 && new Set(String(n)).size === 10; for (let n = Math.ceil(1e9 / 11111) * 11111; n < 11111 * 90001; n += 11111) c += new Set(String(n)).size === 10; return c; },
  '9r3': () => { const o = new Set(); for (let a = 1; a < 80; a++) for (let b = a; b < 80; b++) if (gcd(a, b) === 1) for (let c = b; c < 160; c++) if (gcd(a, c) === 1 && gcd(b, c) === 1 && ((a + b) * (b + c) * (c + a)) % (a * b * c) === 0) o.add(((a + b) * (b + c) * (c + a)) / (a * b * c)); return [...o]; },
  '9r4': () => { const o = range(1, 3500).filter((n) => { const d = divisors(n); return d.length === 6 && sum(d) === 3500; }); return o.length === 1 && o[0]; }, '9r5': () => range(1, 200000).reduce((b, n) => Math.max(b, count(range(n, n + 4), (m) => prime(ds(m)))), 0),
  '9r6': () => { const o = new Set(); for (let l = 1; l <= 60; l++) for (let x = 1; x < l; x++) { const N = 1024; const p = [0]; for (let i = 0; i < N; i++) p.push(i % 2 ? i * l + l - x : i * l + x); p.push(N * l); const s = new Set(); for (let i = 1; i < p.length; i++) s.add(p[i] - p[i - 1]); if (s.size === 2 && Math.min(...s) === 10) o.add(N * l); } return [...o]; },
  '9v1': () => { const s = new Set(range(1, 511).map((m) => ds(9 * Number(range(1, 9).filter((d) => m >> (d - 1) & 1).join(''))))); return s.size === 1 && [...s][0]; }, '9v3': () => { const o = []; for (let n = 2; n < 1e6; n++) { let p = 2; while (p * p <= n && n % p) p++; const d = n % p === 0 && p < n ? n / p : 1; if (/^10+$/.test(String(n + d))) o.push(n); } return o.length === 1 && o[0]; },
  // 10 класс
  '10s4': () => near((1.44 - 1) / 2), '10s5': () => C(10, 2) - 10, '10s9': () => near(Math.log2(4)),
  '10n2': () => first((x) => x > 2 && x * (x - 2) === 8), '10n4': () => { const c = (d) => Math.cos((d * Math.PI) / 180); return `1/${near(1 / (c(20) * c(40) * c(80)))}`; }, '10n5': () => -minOf((x) => -(3 * Math.sin(x) + 4 * Math.cos(x)), 0, 7), '10n6': () => count(range(1, 100), (x) => x !== 3 && ((x - 1) * (x - 5)) / (x - 3) <= 0), '10n7': () => near(range(1, 89).reduce((a, d) => a * Math.tan((d * Math.PI) / 180), 1)), '10n8': () => fact(5),
  '10c1': () => 3000 / 3, '10c2': () => first((n) => { const d = digits(n); return ds(n) === 32 && !d.includes(0) && d.every((x, i) => i > d.length - 3 || (d[i + 1] + d[i + 2]) % x === 0); }), '10c3': () => range(2, 30).filter((n) => 450 % (n * n) === 0), '10c4': () => { let m = 0; for (let y = 0; y <= 62; y++) { const x = 236 - 100 - 2 * y; if (x >= 0 && 100 - x - y >= 0) m = Math.max(m, x); } return m; },
  '10c5': () => { const f = (n) => { let p = 1; while (3 * p <= n) p *= 3; return n <= 2 * p ? n + p : 3 * n - 3 * p; }; for (let n = 1; n < 2100; n++) if (f(f(n)) !== 3 * n || f(n + 1) <= f(n)) return -1; return f(2024); }, '10c6': () => 180 - 83 - 65,
  '10r1': () => { let m = 0; for (let a = 1; a < 5000; a++) { let k = 0; while (prime((a + 2 * k) ** 2 + 1)) k++; m = Math.max(m, k); } return m; }, '10r2': () => { const o = range(2, 5000).filter((p) => prime(p) && prime(p - 2) && prime(p + 2)); return o.length === 1 && o[0]; }, '10r3': () => { const o = range(-10, 10).map((k) => 1994 + 19 * 94 * k).filter((c) => Math.abs(c) < 1000); return o.length === 1 && o[0]; },
  '10r4': () => { let m = 1e9; for (let b = 1.01; b < 60; b += 0.01) m = Math.min(m, (1 + b + (b * b) / 4) / (b - 1)); return Math.round(m * 1e4) / 1e4; }, '10r5': () => { const N = [1, 1]; while (N.at(-1) < 144) N.push(N.at(-1) + N.at(-2)); return N.length - 1; }, '10r6': () => count(range(0, 100), (k) => { const x = (-3 + Math.sqrt(9 + 12 * k)) / 6; return x >= 0 && x < 1; }),
  '10v1': () => { const n = Number('1'.repeat(10)); return ds(44 * n) === 8 * ds(n) ? 3 * 100 : -1; },
  // 11 класс
  '11s2': () => integral((x) => 3 * x * x, 0, 2), '11s4': () => minOf((x) => x * x + 16 / x, 0.5, 8.5), '11s5': () => `${(6 * 5 * 4) / 24}/${216 / 24}`, '11s7': () => range(-5, 5).filter((x) => 4 ** x - 5 * 2 ** x + 4 === 0), '11s8': () => count(range(-20, 20), (x) => Math.abs(x - 1) + Math.abs(x - 3) === 2), '11s9': () => roots((x) => 4 * x ** 3 - 4 * x, -3.0123, 3),
  '11n1': () => -minOf((x) => -(x ** 3 - 12 * x + 5), -3, 3, 600000), '11n2': () => `${Math.round(3 * integral((x) => 2 * x - x * x, 0, 2))}/3`, '11n3': () => roots((x) => 2 * Math.sin(x) - 1, 0, 2 * Math.PI), '11n4': () => range(-50, 50).filter((a) => a * a - a - 2 === 0), '11n5': () => near(100000 * 1.1 ** 2), '11n6': () => near((6 * Math.SQRT2) ** 3 / (6 * Math.SQRT2)), '11n7': () => sum(range(0, 10).map((k) => C(10, k))), '11n8': () => Math.round(1e3 * (Math.sqrt(1e6 + 2) - 1e3)), '11n9': () => roots((x) => Math.log(x) - x + 2, 0.001, 20),
  '11c1': () => first((x) => x * 2 ** x === 2 ** 11), '11c2': () => { const o = new Set(); for (let a = 1; a <= 240; a++) for (let b = 1; b <= 240; b++) for (let c = 1; c <= 24; c++) { const s = [a * b, a * c, b * c].sort((x, y) => x - y); if (s[0] === 24 && s[2] === 240) o.add(s[1]); } return sum([...o]); }, '11c3': () => [1, Math.sqrt(3) ** 4].map(near), '11c4': () => { const t = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2]; const go = (l) => (l.length ? sum(l.slice(1).map((x, i) => (t[x] !== t[l[0]] ? go(l.slice(1).filter((_, j) => j !== i)) : 0))) : 1); return go(range(0, 11)); },
  '11c5': () => 2 * minOf((t) => Math.hypot(4.5, t) + Math.hypot(6.5, Math.sqrt(48) - t), 0, Math.sqrt(48)), '11c6': () => divisors(2025 ** 2).filter((d) => d < 2025).length,
  '11r1': () => 1995 ** 2, '11r3': () => { const f = (x) => Math.abs(4 - 4 * Math.abs(x)) - 2; return roots((x) => f(f(x)) - x, -5.00123, 5.017); }, '11r4': () => 36 * 35, '11r6': () => { const o = range(1, 60).filter((n) => ds(String(5n ** BigInt(n))) === 2 ** n); return o.length === 1 && o[0]; },
  '11v2': () => sum(range(1, 2000).filter((n) => ds(n) === 10).slice(0, 19)), '11v4': () => sum(range(0, 10).map((k) => Math.floor(2 ** k / 3))),
};
// Прямое моделирование раздела дохода акционеров.
VERIFY['9c1'] = () => {
  for (let k = 2; k < 40; k++) {
    // Последний получает k тысяч ровно, все доли равны k тысячам.
    let rest = k * k * 1000; const got = [];
    for (let i = 1; i <= k; i++) { const g = i * 1000 + (rest - i * 1000) / 10; got.push(g); rest -= g; }
    if (rest === 0 && got.every((g) => g === got[0])) return got[0];
  }
  return -1;
};
/** Флажки вокруг квадрата 3 × 3: все места, кроме середины. */
VERIFY['1v5'] = () => 3 * 3 - 1;
/** Кони: доска двудольна, поэтому ответ = 64 − наибольшее паросочетание ходов. */
VERIFY['7v2'] = () => {
  const moves = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const to = (c) => moves.map(([a, b]) => [(c % 8) + a, Math.floor(c / 8) + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < 8 && y < 8).map(([x, y]) => y * 8 + x);
  const match = new Map();
  const grow = (c, seen) => to(c).some((n) => { if (seen.has(n)) return false; seen.add(n); if (!match.has(n) || grow(match.get(n), seen)) { match.set(n, c); return true; } return false; });
  range(0, 63).filter((c) => ((c % 8) + Math.floor(c / 8)) % 2 === 0).forEach((c) => grow(c, new Set()));
  return 64 - match.size;
};
/** НОД двух разных чисел до 100 не больше 50; цепочки k, 2k, 4k… дают все значения от 1 до 50. */
VERIFY['10v4'] = () => {
  const row = range(1, 100).filter((n) => n % 2).flatMap((k) => { const l = []; for (let x = k; x <= 100; x *= 2) l.push(x); return l; });
  let bound = 0; for (let a = 1; a <= 100; a++) for (let b = 1; b < a; b++) bound = Math.max(bound, gcd(a, b));
  const got = new Set(row.slice(1).map((v, i) => gcd(v, row[i]))).size;
  return got === bound && got;
};
/** Нуль и повтор цифры сразу дают 0 или 11·d, поэтому хватает перебора чисел из разных цифр. */
VERIFY['9r1'] = () => {
  let best = 0;
  const go = (n, used, rest) => {
    best = Math.max(best, n);
    for (let d = 1; d <= 9; d++) {
      if (used >> d & 1) continue;
      const more = new Set(rest); more.add(d); for (const r of rest) more.add((r * 10 + d) % 11);
      if (!more.has(0)) go(n * 10 + d, used | 1 << d, more);
    }
  };
  go(0, 0, new Set());
  return best;
};
/** Слои куба по 9 бит: для каждого среднего слоя крайние выбираются независимо. */
VERIFY['11v3'] = () => {
  const pop = (m) => { let c = 0; for (; m; m &= m - 1) c++; return c; };
  const blocks = [0, 1, 3, 4].map((c) => 1 << c | 1 << (c + 1) | 1 << (c + 3) | 1 << (c + 4));
  let best = 0;
  for (let mid = 0; mid < 512; mid++) {
    let side = 0;
    for (let top = 0; top < 512; top++) if (blocks.every((b) => pop(mid & b) + pop(top & b) <= 4)) side = Math.max(side, pop(top));
    best = Math.max(best, pop(mid) + 2 * side);
  }
  return best;
};
/** Интерполяция Лагранжа. */
VERIFY['11v6'] = () => {
  const v = sum(range(0, 10).map((k) => (k / (k + 1)) * range(0, 10).reduce((a, j) => (j === k ? a : (a * (11 - j)) / (k - j)), 1)));
  return `${Math.round(v * 6)}/6`;
};
