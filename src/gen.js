// Drill generators for the maths course. Each make() returns
// {q: question HTML, f: answer fields, set?: answers in any order, sol: worked steps, chk?: independent check}.
// Field: {l: label, v: value (null = should stay blank), s: typed exact form, h: HTML form, tol?: 'sf' (3 s.f.)}.

// ---------- notation ----------
const N = x => typeof x === 'number' ? (x < 0 ? '−' + (-x) : String(x)) : x;
const P = x => x < 0 ? `(${N(x)})` : N(x);
const fr = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
const sup = x => `<sup>${x}</sup>`, sub = x => `<sub>${x}</sub>`;
const sqH = x => `√<span class="pbsq">${x}</span>`;
const cv = v => `<span class="pbcv">${v.map(x => `<span>${N(x)}</span>`).join('')}</span>`;
const INT = (lo, hi) => `<span class="pbint"><span class="s">∫</span><span class="pblim"><span>${hi}</span><span>${lo}</span></span></span>`;
const BIN = (n, k) => `<span class="pbbin">(<span class="fr nb"><span>${n}</span><span>${k}</span></span>)</span>`;
const LIM = u => `<span class="pbl"><span>lim</span><span>${u}</span></span>`;
const ARR = s => `<span class="pbar">${s}</span>`;
const ePow = k => k === 1 ? 'x' : k === -1 ? '−x' : N(k) + 'x';
const ex = k => `e${sup(ePow(k))}`;
const coef = k => k === 1 ? '' : k === -1 ? '−' : N(k);          // 3e^x, e^x, −e^x
const kterm = (k, t) => k === 1 ? t : k === -1 ? '−' + t : N(k) + ' ' + t;   // 3 ln 2

// ---------- exact fractions ----------
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
class Q {
  constructor(n, d = 1) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); this.n = n / g; this.d = d / g; }
  add(o) { o = q(o); return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = q(o); return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = q(o); return new Q(this.n * o.n, this.d * o.d); }
  div(o) { o = q(o); return new Q(this.n * o.d, this.d * o.n); }
  pow(k) { return new Q(this.n ** k, this.d ** k); }
  get v() { return this.n / this.d; }
  get s() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
  get h() { const a = Math.abs(this.n); return (this.n < 0 ? '−' : '') + (this.d === 1 ? a : fr(a, this.d)); }
}
const q = x => x instanceof Q ? x : new Q(x);

// polynomial-style sum: lin([[3,'x²'],[-2,'x'],[5,'']]) → "3x² − 2x + 5"
function lin(terms) {
  let out = '';
  for (const [c0, x] of terms) {
    const c = q(c0); if (c.n === 0) continue;
    const a = new Q(Math.abs(c.n), c.d), one = a.n === 1 && a.d === 1 && x;
    const body = one ? x : a.h + (x && /^[a-z]{2}/.test(x) ? ' ' : '') + x;
    out += out ? (c.n < 0 ? ' − ' : ' + ') + body : (c.n < 0 ? '−' : '') + body;
  }
  return out || '0';
}
const factor = a => a === 0 ? 'x' : `(${lin([[1, 'x'], [-a, '']])})`;
function surd(n) { let k = 1, m = n; for (let i = 2; i * i <= m; i++) while (m % (i * i) === 0) { m /= i * i; k *= i; } return [k, m]; }
const surdH = n => { const [k, m] = surd(n); return m === 1 ? String(k) : (k === 1 ? '' : k) + sqH(m); };

// ---------- random ----------
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const nz = (a, b) => { let x; do x = ri(a, b); while (!x); return x; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const F = (l, v, s, h, o) => {
  const isQ = v instanceof Q;
  return { l, v: isQ ? v.v : v, s: s ?? (isQ ? v.s : String(v)), h: h ?? (isQ ? v.h : N(v)), ...o };
};
const dec = x => N(+x.toFixed(6));
const vsub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const randv = () => { let v; do v = [ri(-4, 5), ri(-4, 5), ri(-4, 5)]; while (!v[0] && !v[1] && !v[2]); return v; };
const randp = () => [ri(-3, 5), ri(-3, 5), ri(-3, 5)];
const pt = p => `(${p.map(N).join(', ')})`;
const close = (a, b, t = 1e-6) => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
const simpson = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
const deriv = (f, x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5;
const series = ts => ts.map((t, i) => i ? (t < 0 ? ' − ' : ' + ') + Math.abs(t) : N(t)).join('') + ' + …';

// ---------- generators ----------
const GEN = [
// Sequences
{ id: 'ap2', t: 'seq', name: 'Arithmetic sequence from two terms', make() {
  const u1 = ri(-8, 15), d = nz(-5, 6), p = ri(2, 5), r = ri(p + 2, 10), up = u1 + (p - 1) * d, ur = u1 + (r - 1) * d;
  return { q: `An arithmetic sequence has u${sub(p)} = ${N(up)} and u${sub(r)} = ${N(ur)}. Find the common difference d and the first term u${sub(1)}.`,
    f: [F('d =', d), F(`u${sub(1)} =`, u1)],
    sol: [`u${sub(r)} − u${sub(p)} = (${r} − ${p})d, so ${N(ur)} − ${P(up)} = ${r - p}d.`,
      `${N(ur - up)} = ${r - p}d, so <b>d = ${N(d)}</b>.`,
      `u${sub(p)} = u${sub(1)} + ${p - 1}d, so u${sub(1)} = ${N(up)} − ${p - 1} × ${P(d)} = <b>${N(u1)}</b>.`] };
} },
{ id: 'apsum', t: 'seq', name: 'Sum of an arithmetic series', make() {
  const a = ri(-5, 12), d = nz(-4, 6), n = ri(8, 30), S = n * (2 * a + (n - 1) * d) / 2;
  return { q: `Find the sum of the first ${n} terms of the arithmetic sequence ${N(a)}, ${N(a + d)}, ${N(a + 2 * d)}, …`,
    f: [F(`S${sub(n)} =`, S)],
    sol: [`d = ${N(a + d)} − ${P(a)} = ${N(d)}.`,
      `S${sub('n')} = ${fr('n', 2)}(2u${sub(1)} + (n − 1)d) = ${fr(n, 2)}(2 × ${P(a)} + ${n - 1} × ${P(d)})`,
      `= ${fr(n, 2)} × ${P(2 * a + (n - 1) * d)} = <b>${N(S)}</b>`],
    chk: () => { let s = 0; for (let i = 0; i < n; i++) s += a + i * d; return s === S; } };
} },
{ id: 'sinf', t: 'seq', name: 'Sum to infinity of a geometric series', make() {
  const [p, d] = pick([[1, 2], [-1, 2], [1, 3], [-1, 3], [2, 3], [-2, 3], [3, 4], [-3, 4], [1, 4], [2, 5], [-2, 5], [3, 5]]);
  const k = pick([1, 2, 3, -1, -2]), u1 = k * d * d, r = new Q(p, d), S = new Q(u1).div(new Q(1).sub(r));
  return { q: `Find the sum to infinity of the geometric series ${series([u1, k * p * d, k * p * p])}`,
    f: [F(`S${sub('∞')} =`, S)],
    sol: [`r = ${fr(N(k * p * d), N(u1))} = ${r.h}.`, `|r| < 1, so the sum to infinity exists.`,
      `S${sub('∞')} = ${fr(`u${sub(1)}`, '1 − r')} = ${fr(N(u1), `1 − ${p < 0 ? `(${r.h})` : r.h}`)} = ${fr(N(u1), new Q(1).sub(r).h)} = <b>${S.h}</b>`],
    chk: () => { let s = 0, t = u1; for (let i = 0; i < 400; i++) { s += t; t *= r.v; } return close(s, S.v); } };
} },
{ id: 'arigeo', t: 'seq', name: 'u(n+1) = a·u(n) + b: limit and geometric v(n)', make() {
  const [p, d] = pick([[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [4, 5], [2, 5], [-1, 2]]);
  const a = new Q(p, d), l = d * nz(-4, 6), b = new Q(l).mul(new Q(1).sub(a)).v, u0 = ri(-5, 12);
  return { q: `u${sub('n+1')} = ${lin([[a, `u${sub('n')}`], [b, '']])} and u${sub(0)} = ${N(u0)}. Find the constant ℓ for which v${sub('n')} = u${sub('n')} − ℓ is geometric, and the common ratio of (v${sub('n')}).`,
    f: [F('ℓ =', l), F('ratio =', a)],
    sol: [`For (v${sub('n')}) to be geometric, ℓ must be the fixed point: ℓ = ${a.h}ℓ ${b < 0 ? '−' : '+'} ${Math.abs(b)}.`,
      `${new Q(1).sub(a).h}ℓ = ${N(b)}, so <b>ℓ = ${N(l)}</b>.`,
      `v${sub('n+1')} = u${sub('n+1')} − ${P(l)} = ${lin([[a, `u${sub('n')}`], [b - l, '']])} = ${a.h}(u${sub('n')} ${l < 0 ? '+' : '−'} ${Math.abs(l)}) = ${a.h}v${sub('n')}.`,
      `The ratio <b>${a.h}</b> is constant, so (v${sub('n')}) is geometric. Since |${a.h}| < 1, u${sub('n')} → ${N(l)}.`],
    chk: () => { let u = u0; for (let i = 0; i < 300; i++) u = a.v * u + b; return close(u, l) && close(b - l, -a.v * l); } };
} },
// Exponentials and logs
{ id: 'expq', t: 'exp', name: 'Quadratic in eˣ', make() {
  const POS = [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [1, 2], [1, 3], [3, 2], [2, 3]], NEG = [[-1, 1], [-2, 1], [-3, 1], [-1, 2], [-4, 1]];
  const r1 = pick(POS); let r2;
  if (Math.random() < .55) r2 = pick(NEG); else do r2 = pick(POS); while (r2[0] * r1[1] === r1[0] * r2[1]);
  const A = r1[1] * r2[1], B = -(r1[1] * r2[0] + r2[1] * r1[0]), C = r1[0] * r2[0];
  const Qr = r => new Q(r[0], r[1]);
  const lnS = r => r[0] === r[1] ? '0' : `ln(${Qr(r).s})`, lnH = r => r[0] === r[1] ? '0' : `ln ${Qr(r).h}`;
  const fld = (r, i) => F(i ? 'second x = (blank if none)' : 'x =', r[0] > 0 ? Math.log(r[0] / r[1]) : null, r[0] > 0 ? lnS(r) : '', r[0] > 0 ? lnH(r) : '(none)');
  const one = r => r[0] > 0 ? `e${sup('x')} = ${Qr(r).h}, so x = ${lnH(r)}.` : `e${sup('x')} = ${Qr(r).h} is impossible, since e${sup('x')} > 0: rejected.`;
  const sols = [r1, r2].filter(r => r[0] > 0).map(lnH).join(' or ');
  return { q: `Solve ${lin([[A, `e${sup('2x')}`], [B, `e${sup('x')}`], [C, '']])} = 0. Give exact answers.`,
    f: [fld(r1, 0), fld(r2, 1)], set: true,
    sol: [`Let X = e${sup('x')}, with X > 0: ${lin([[A, 'X²'], [B, 'X'], [C, '']])} = 0.`,
      `(${lin([[r1[1], 'X'], [-r1[0], '']])})(${lin([[r2[1], 'X'], [-r2[0], '']])}) = 0, so X = ${Qr(r1).h} or X = ${Qr(r2).h}.`,
      one(r1), one(r2), `<b>x = ${sols}</b>`],
    chk: () => [r1, r2].filter(r => r[0] > 0).every(r => { const X = r[0] / r[1]; return close(A * X * X + B * X + C, 0); }) };
} },
{ id: 'lnq', t: 'exp', name: 'Quadratic in ln x', make() {
  const m = ri(-3, 4); let n; do n = ri(-3, 4); while (n === m);
  const eS = k => k === 0 ? '1' : k === 1 ? 'e' : `e^(${k})`, eH = k => k === 0 ? '1' : k === 1 ? 'e' : `e${sup(N(k))}`;
  return { q: `Solve ${lin([[1, '(ln x)²'], [-(m + n), 'ln x'], [m * n, '']])} = 0. Give exact answers.`,
    f: [F('x =', Math.exp(m), eS(m), eH(m)), F('second x =', Math.exp(n), eS(n), eH(n))], set: true,
    sol: [`Domain x > 0. Let X = ln x: ${lin([[1, 'X²'], [-(m + n), 'X'], [m * n, '']])} = 0.`,
      `${factor(m).replace(/x/g, 'X')}${factor(n).replace(/x/g, 'X')} = 0, so X = ${N(m)} or X = ${N(n)}.`,
      `ln x = ${N(m)} gives x = ${eH(m)}; ln x = ${N(n)} gives x = ${eH(n)}. Both are positive, so both are valid.`,
      `<b>x = ${eH(m)} or x = ${eH(n)}</b>`],
    chk: () => [m, n].every(k => close(k * k - (m + n) * k + m * n, 0)) };
} },
{ id: 'logdom', t: 'exp', name: 'Log equation with a domain check', make() {
  let r1, r2, c, a, k, base2 = Math.random() < .5;
  if (base2) { [r1, r2, c] = pick([[4, -2, 3], [8, -2, 4], [8, -4, 5], [4, -1, 2], [2, -1, 1], [8, -1, 3], [16, -1, 4]]); k = 2 ** c; }
  else { r1 = ri(3, 9); r2 = -ri(1, r1 - 1); k = -r1 * r2; }
  a = r1 + r2;
  const L = base2 ? `log${sub(2)}` : 'ln';
  return { q: base2 ? `Solve ${L} x + ${L}(x − ${a}) = ${c}.` : `Solve ln x + ln(x − ${a}) = ln ${k}.`,
    f: [F('x =', r1), F('second x = (blank if none)', null, '', '(none)')], set: true,
    sol: [`Domain: x > 0 and x − ${a} > 0, so x > ${a}.`,
      base2 ? `${L}(x(x − ${a})) = ${c}, so x(x − ${a}) = 2${sup(c)} = ${k}.` : `ln(x(x − ${a})) = ln ${k}, so x(x − ${a}) = ${k}.`,
      `x² − ${a === 1 ? '' : a}x − ${k} = 0, so (x − ${r1})(x + ${-r2}) = 0: x = ${r1} or x = ${N(r2)}.`,
      `x = ${N(r2)} is not in the domain (x > ${a}): rejected. <b>x = ${r1}</b>`],
    chk: () => r1 * (r1 - a) === k && r2 * (r2 - a) === k };
} },
{ id: 'expsolve', t: 'exp', name: 'Solve an exponential equation exactly', make() {
  if (Math.random() < .65) {
    const k = pick([2, 3, 4, -1, -2]), m = ri(-3, 3), c = pick([2, 3, 5, 6, 7, 10]), x = (Math.log(c) - m) / k;
    const num = k > 0 ? (m === 0 ? `ln ${c}` : `ln ${c} ${m > 0 ? '−' : '+'} ${Math.abs(m)}`) : (m === 0 ? `−ln ${c}` : `${N(m)} − ln ${c}`);
    const h = Math.abs(k) === 1 ? num : fr(num, Math.abs(k));
    return { q: `Solve e${sup(lin([[k, 'x'], [m, '']]))} = ${c}. Give the exact answer.`,
      f: [F('x =', x, `(ln(${c})-(${m}))/(${k})`, h)],
      sol: [`Take ln of both sides: ${lin([[k, 'x'], [m, '']])} = ln ${c}.`,
        ...(m ? [`${coef(k)}x = ln ${c} ${m > 0 ? '−' : '+'} ${Math.abs(m)}.`] : []), `<b>x = ${h}</b>`],
      chk: () => close(Math.exp(k * x + m), c) };
  }
  const a = pick([2, 3, 5]), c = pick([5, 7, 10, 11, 13]), x = Math.log(c) / Math.log(a);
  return { q: `Solve ${a}${sup('x')} = ${c}. Give the exact answer.`,
    f: [F('x =', x, `ln(${c})/ln(${a})`, fr(`ln ${c}`, `ln ${a}`))],
    sol: [`Take ln of both sides: ln(${a}${sup('x')}) = ln ${c}, so x ln ${a} = ln ${c}.`, `<b>x = ${fr(`ln ${c}`, `ln ${a}`)}</b>`],
    chk: () => close(a ** x, c) };
} },
{ id: 'loglaws', t: 'exp', name: 'Log laws', make() {
  if (Math.random() < .6) {
    const a = ri(2, 9), b = ri(2, 5), M = a * b * b, divs = []; for (let i = 2; i < M; i++) if (M % i === 0 && i !== a) divs.push(i);
    const c = pick(divs), R = new Q(M, c);
    return { q: `Write ln ${a} + 2 ln ${b} − ln ${c} as ln N. Find N.`, f: [F('N =', R)],
      sol: [`2 ln ${b} = ln ${b}² = ln ${b * b}.`, `ln ${a} + ln ${b * b} − ln ${c} = ln ${fr(`${a} × ${b * b}`, c)} = <b>ln ${R.h}</b>`],
      chk: () => close(Math.log(a) + 2 * Math.log(b) - Math.log(c), Math.log(R.v)) };
  }
  const m = ri(2, 6), n = ri(2, 7), R = new Q(m * m, n);
  return { q: `Simplify e${sup(`2 ln ${m} − ln ${n}`)} to an exact number.`, f: [F('value =', R)],
    sol: [`2 ln ${m} − ln ${n} = ln ${m * m} − ln ${n} = ln ${fr(m * m, n)}.`, `e${sup('ln A')} = A, so the value is <b>${R.h}</b>.`],
    chk: () => close(Math.exp(2 * Math.log(m) - Math.log(n)), R.v) };
} },
// Real functions
{ id: 'liminf', t: 'rf', name: 'Limits at infinity', make() {
  const v = ri(0, 3), to = pick(['+∞', '−∞']), s = to === '+∞' ? 1 : -1;
  if (v === 0 || v === 1) {
    const a = nz(-5, 6), b = ri(-6, 6), c = ri(-6, 6), d = nz(-5, 6), e = ri(-6, 6), f = ri(-6, 6);
    const top = v ? lin([[a, 'x'], [b, '']]) : lin([[a, 'x²'], [b, 'x'], [c, '']]), L = v ? new Q(0) : new Q(a, d);
    const fn = x => (v ? a * x + b : a * x * x + b * x + c) / (d * x * x + e * x + f);
    return { q: `Find ${LIM('x → ' + to)} ${fr(top, lin([[d, 'x²'], [e, 'x'], [f, '']]))}.`, f: [F('limit =', L)],
      sol: v ? [`The denominator has the higher degree. Divide top and bottom by x²: the top tends to 0, the bottom to ${N(d)}.`, `Limit = <b>0</b>.`]
        : [`Same degree on top and bottom: keep the leading terms, ${fr(`${coef(a)}x²`, `${coef(d)}x²`)} = ${fr(N(a), N(d))}.`, `Limit = <b>${L.h}</b>.`],
      chk: () => close(fn(s * 1e6), L.v, 1e-4) };
  }
  if (v === 2) {
    const a = nz(-5, 6), b = nz(-6, 6), c = nz(-5, 6), d = nz(-6, 6), L = s > 0 ? new Q(a, c) : new Q(b, d);
    return { q: `Find ${LIM('x → ' + to)} ${fr(lin([[a, `e${sup('x')}`], [b, '']]), lin([[c, `e${sup('x')}`], [d, '']]))}.`, f: [F('limit =', L)],
      sol: s > 0 ? [`Divide top and bottom by e${sup('x')}: ${fr(`${N(a)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}e${sup('−x')}`, `${N(c)} ${d < 0 ? '−' : '+'} ${Math.abs(d)}e${sup('−x')}`)}, and e${sup('−x')} → 0.`, `Limit = <b>${L.h}</b>.`]
        : [`As x → −∞, e${sup('x')} → 0, so the limit is ${fr(N(b), N(d))} = <b>${L.h}</b>.`],
      chk: () => close((a * Math.exp(s * 40) + b) / (c * Math.exp(s * 40) + d), L.v, 1e-4) };
  }
  const a = nz(-5, 6), b = nz(-4, 5), n = ri(1, 3);
  return { q: `Find ${LIM('x → +∞')} (${lin([[a, ''], [b, `x${n > 1 ? sup(n) : ''}e${sup('−x')}`]])}).`, f: [F('limit =', a)],
    sol: [`x${n > 1 ? sup(n) : ''}e${sup('−x')} = ${fr(`x${n > 1 ? sup(n) : ''}`, `e${sup('x')}`)} → 0 as x → +∞ (the exponential grows faster than any power).`, `Limit = <b>${N(a)}</b>.`],
    chk: () => close(a + b * 60 ** n * Math.exp(-60), a, 1e-4) };
} },
{ id: 'prodexp', t: 'rf', name: 'Derivative of (ax + b)eᶜˣ and its stationary point', make() {
  const a = nz(-3, 4), b = ri(-4, 5), c = pick([1, -1, 2, -2, 3]), d0 = a + b * c, xs = new Q(-d0, a * c);
  const f = x => (a * x + b) * Math.exp(c * x);
  return { q: `f(x) = (${lin([[a, 'x'], [b, '']])})${ex(c)}. Find f′(0) and the x-coordinate of the stationary point.`,
    f: [F('f′(0) =', d0), F('x =', xs)],
    sol: [`Product rule: u = ${lin([[a, 'x'], [b, '']])}, v = ${ex(c)}, so u′ = ${N(a)}, v′ = ${coef(c)}${ex(c)}.`,
      `f′(x) = ${coef(a)}${ex(c)} ${c < 0 ? '−' : '+'} ${coef(Math.abs(c))}(${lin([[a, 'x'], [b, '']])})${ex(c)} = (${lin([[a * c, 'x'], [d0, '']])})${ex(c)}.`,
      `f′(0) = ${N(d0)} × e${sup(0)} = <b>${N(d0)}</b>.`,
      `f′(x) = 0 ⇔ ${lin([[a * c, 'x'], [d0, '']])} = 0 (since ${ex(c)} > 0) ⇔ <b>x = ${xs.h}</b>.`],
    chk: () => close(deriv(f, 0), d0, 1e-5) && Math.abs(deriv(f, xs.v)) < 1e-5 * Math.max(1, Math.abs(f(xs.v))) };
} },
{ id: 'tangent', t: 'rf', name: 'Equation of a tangent', make() {
  const v = ri(0, 3); let f, k, m, p, ps, ph, qh, steps;
  if (v === 0) {
    const a = nz(-3, 3), b = ri(-4, 4), c = ri(-5, 5); k = ri(-2, 2);
    f = x => a * x ** 3 + b * x * x + c; const fk = f(k); m = 3 * a * k * k + 2 * b * k; p = fk - m * k;
    qh = `f(x) = ${lin([[a, 'x³'], [b, 'x²'], [c, '']])}, at x = ${N(k)}`;
    steps = [`f(${N(k)}) = ${N(fk)}.`, `f′(x) = ${lin([[3 * a, 'x²'], [2 * b, 'x']])}, so f′(${N(k)}) = ${N(m)}.`,
      `y = ${N(m)}(x − ${P(k)}) + ${P(fk)}, so <b>y = ${lin([[m, 'x'], [p, '']])}</b>.`];
  } else if (v === 1) {
    const a = nz(-4, 5), b = nz(-3, 4); k = 1; f = x => a * Math.log(x) + b * x; m = a + b; p = -a;
    qh = `f(x) = ${lin([[a, 'ln x'], [b, 'x']])}, at x = 1`;
    steps = [`f(1) = ${kterm(a, 'ln 1')} + ${P(b)} = ${N(b)}.`, `f′(x) = ${fr(N(a), 'x')} ${b < 0 ? '−' : '+'} ${Math.abs(b)}, so f′(1) = ${N(m)}.`,
      `y = ${N(m)}(x − 1) + ${P(b)}, so <b>y = ${lin([[m, 'x'], [p, '']])}</b>.`];
  } else if (v === 2) {
    const a = nz(-4, 5), c = nz(-3, 3), b = ri(-4, 4); k = 0; f = x => a * Math.exp(c * x) + b; m = a * c; p = a + b;
    qh = `f(x) = ${lin([[a, ex(c)], [b, '']])}, at x = 0`;
    steps = [`f(0) = ${N(a)} + ${P(b)} = ${N(a + b)}.`, `f′(x) = ${coef(a * c)}${ex(c)}, so f′(0) = ${N(m)}.`,
      `y = ${N(m)}x + ${P(a + b)}, so <b>y = ${lin([[m, 'x'], [p, '']])}</b>.`];
  } else {
    const a = nz(-3, 4); k = 1; f = x => a * Math.log(x * x + 1); m = a; p = a * Math.log(2) - a;
    ps = `${a}*ln(2)-(${a})`; ph = `${kterm(a, 'ln 2')} ${a > 0 ? '−' : '+'} ${Math.abs(a)}`;
    qh = `f(x) = ${kterm(a, 'ln(x² + 1)')}, at x = 1`;
    steps = [`f(1) = ${kterm(a, 'ln 2')}.`, `f′(x) = ${coef(a)}${fr('2x', 'x² + 1')}, so f′(1) = ${coef(a)}${fr(2, 2)} = ${N(m)}.`,
      `y = ${N(m)}(x − 1) ${a < 0 ? '−' : '+'} ${kterm(Math.abs(a), 'ln 2')}, so <b>y = ${coef(m)}x ${a < 0 ? '−' : '+'} ${kterm(Math.abs(a), 'ln 2')} ${a > 0 ? '−' : '+'} ${Math.abs(a)}</b>.`];
  }
  return { q: `Find the equation y = mx + p of the tangent to ${qh}.`,
    f: [F('m =', m), F('p =', p, ps, ph)], sol: [`Tangent: y = f′(a)(x − a) + f(a).`, ...steps],
    chk: () => close(deriv(f, k), m, 1e-5) && close(f(k) - m * k, p) };
} },
{ id: 'quot', t: 'rf', name: 'Quotient rule', make() {
  let a, b, c, d, k; do { a = nz(-4, 5); b = ri(-5, 5); c = nz(-3, 3); d = nz(-5, 5); k = ri(-2, 2); } while (a * d - b * c === 0 || c * k + d === 0);
  const D = a * d - b * c, R = new Q(D, (c * k + d) ** 2), f = x => (a * x + b) / (c * x + d);
  return { q: `f(x) = ${fr(lin([[a, 'x'], [b, '']]), lin([[c, 'x'], [d, '']]))}. Find f′(${N(k)}).`, f: [F(`f′(${N(k)}) =`, R)],
    sol: [`u = ${lin([[a, 'x'], [b, '']])}, v = ${lin([[c, 'x'], [d, '']])}, u′ = ${N(a)}, v′ = ${N(c)}.`,
      `f′(x) = ${fr(`${N(a)}(${lin([[c, 'x'], [d, '']])}) − ${P(c)}(${lin([[a, 'x'], [b, '']])})`, `(${lin([[c, 'x'], [d, '']])})²`)} = ${fr(N(D), `(${lin([[c, 'x'], [d, '']])})²`)}.`,
      `f′(${N(k)}) = ${fr(N(D), `${P(c * k + d)}²`)} = <b>${R.h}</b>`],
    chk: () => close(deriv(f, k), R.v, 1e-5) };
} },
{ id: 'lim00', t: 'rf', name: 'Limits of the form 0/0', make() {
  const v = ri(0, 2);
  if (v < 2) {
    const a = nz(-3, 4), b = nz(-3, 5), L = new Q(a, b), top = v ? `ln(1 ${a < 0 ? '−' : '+'} ${coef(Math.abs(a))}x)` : `e${sup(ePow(a))} − 1`;
    const fn = x => (v ? Math.log(1 + a * x) : Math.exp(a * x) - 1) / (b * x);
    return { q: `Find ${LIM('x → 0')} ${fr(top, `${coef(b)}x`)}.`, f: [F('limit =', L)],
      sol: [`At x = 0 we get ${fr(0, 0)}: indeterminate, so use L'Hôpital's rule.`,
        `Derivative of the top: ${v ? fr(N(a), `1 ${a < 0 ? '−' : '+'} ${coef(Math.abs(a))}x`) : `${coef(a)}${ex(a)}`}; derivative of the bottom: ${N(b)}.`,
        `At x = 0: ${fr(N(a), N(b))} = <b>${L.h}</b>.`],
      chk: () => close(fn(1e-7), L.v, 1e-5) };
  }
  const r = nz(-4, 4); let s; do s = ri(-4, 4); while (s === r);
  return { q: `Find ${LIM('x → ' + N(r))} ${fr(lin([[1, 'x²'], [-(r + s), 'x'], [r * s, '']]), lin([[1, 'x'], [-r, '']]))}.`, f: [F('limit =', r - s)],
    sol: [`At x = ${N(r)} we get ${fr(0, 0)}: indeterminate.`, `Factorise the top: ${factor(r)}${factor(s)}. Cancel ${factor(r)}.`, `Limit = ${N(r)} − ${P(s)} = <b>${N(r - s)}</b>.`],
    chk: () => close(((r + 1e-7) ** 2 - (r + s) * (r + 1e-7) + r * s) / 1e-7, r - s, 1e-5) };
} },
// Integration
{ id: 'intpoly', t: 'int', name: 'Definite integral of a polynomial', make() {
  const a = nz(-3, 4), b = ri(-4, 4), c = ri(-5, 5), lo = ri(-2, 1), hi = ri(lo + 1, 3);
  const Fx = x => new Q(a * x ** 3, 3).add(new Q(b * x * x, 2)).add(c * x), R = Fx(hi).sub(Fx(lo));
  return { q: `Calculate ${INT(N(lo), N(hi))}(${lin([[a, 'x²'], [b, 'x'], [c, '']])}) dx exactly.`, f: [F('value =', R)],
    sol: [`A primitive: F(x) = ${lin([[new Q(a, 3), 'x³'], [new Q(b, 2), 'x²'], [c, 'x']])}.`,
      `F(${N(hi)}) = ${Fx(hi).h} and F(${N(lo)}) = ${Fx(lo).h}.`, `Integral = F(${N(hi)}) − F(${N(lo)}) = <b>${R.h}</b>`],
    chk: () => close(simpson(x => a * x * x + b * x + c, lo, hi), R.v) };
} },
{ id: 'intexp', t: 'int', name: 'Integrals with e and ln', make() {
  const v = ri(0, 4); let lo, hi, f, val, s, h, q, sol;
  if (v === 0) {
    const k = pick([2, 3, -1, -2]); lo = 0; hi = 1; f = x => Math.exp(k * x); val = (Math.exp(k) - 1) / k; s = `(e^(${k})-1)/(${k})`;
    h = k > 0 ? fr(`e${sup(k)} − 1`, k) : (k === -1 ? `1 − e${sup('−1')}` : fr(`1 − e${sup(N(k))}`, -k));
    q = `${INT(0, 1)} ${ex(k)} dx`;
    const c1 = k === -1 ? '−' : k < 0 ? '−' + fr(1, -k) : fr(1, k);
    sol = [`A primitive of ${ex(k)} is ${c1}${ex(k)}.`, `[${c1}${ex(k)}]${sub(0)}${sup(1)} = ${c1}(e${sup(N(k))} − 1) = <b>${h}</b>`];
  } else if (v === 1) {
    const a = ri(2, 6), m = pick([2, 3, 5]); lo = 1; hi = m; f = x => a / x; val = a * Math.log(m); s = `${a}*ln(${m})`; h = `${a} ln ${m}`;
    q = `${INT(1, m)} ${fr(a, 'x')} dx`; sol = [`A primitive of ${fr(a, 'x')} is ${a} ln x.`, `${a} ln ${m} − ${a} ln 1 = <b>${h}</b> (ln 1 = 0)`];
  } else if (v === 2) {
    const k = ri(1, 3); lo = 0; hi = k; f = x => 2 * x / (x * x + 1); val = Math.log(k * k + 1); s = `ln(${k * k + 1})`; h = `ln ${k * k + 1}`;
    q = `${INT(0, k)} ${fr('2x', 'x² + 1')} dx`; sol = [`The top is the derivative of the bottom: ${fr("u′", 'u')} with u = x² + 1, so a primitive is ln(x² + 1).`, `ln ${k * k + 1} − ln 1 = <b>${h}</b>`];
  } else if (v === 3) {
    const a = ri(1, 5), c = ri(1, 4); lo = 0; hi = 1; f = x => a / (x + c); val = a * Math.log((c + 1) / c); s = `${a}*ln(${c + 1}/${c})`; h = kterm(a, `ln ${fr(c + 1, c)}`);
    q = `${INT(0, 1)} ${fr(a, `x + ${c}`)} dx`; sol = [`A primitive is ${kterm(a, `ln(x + ${c})`)}.`, `${kterm(a, `ln ${c + 1}`)} − ${kterm(a, `ln ${c}`)} = <b>${h}</b>`];
  } else {
    const a = ri(1, 4), k = pick([1, 2]); lo = 0; hi = k; f = x => 2 * a * x * Math.exp(x * x); val = a * (Math.exp(k * k) - 1); s = `${a}*(e^(${k * k})-1)`;
    h = `${a === 1 ? '' : a}${a === 1 ? '' : '('}e${k === 1 ? '' : sup(4)} − 1${a === 1 ? '' : ')'}`;
    q = `${INT(0, k)} ${2 * a}xe${sup('x²')} dx`; sol = [`${2 * a}xe${sup('x²')} = ${coef(a)}u′e${sup('u')} with u = x², so a primitive is ${coef(a)}e${sup('x²')}.`, `${coef(a)}(e${k === 1 ? '' : sup(4)} − e${sup(0)}) = <b>${h}</b>`];
  }
  return { q: `Calculate ${q} exactly.`, f: [F('value =', val, s, h)], sol, chk: () => close(simpson(f, lo, hi), val) };
} },
{ id: 'area', t: 'int', name: 'Area enclosed by curves', make() {
  const v = ri(0, 4), k = ri(2, 6), a = ri(1, 4); let q, R, top, lo, hi, sol;
  if (v === 0 || v === 1 || v === 3) {
    R = new Q(k ** 3, 6); lo = 0; hi = k;
    q = v === 0 ? `the curve y = ${k}x − x² and the x-axis` : v === 1 ? `the curves y = x² and y = ${k}x` : `the curve y = x² − ${k}x and the x-axis`;
    top = x => Math.abs(k * x - x * x);
    sol = [v === 1 ? `x² = ${k}x ⇔ x(x − ${k}) = 0 ⇔ x = 0 or x = ${k}. On [0; ${k}], ${k}x ≥ x².` : `Roots: x(${v === 3 ? `x − ${k}` : `${k} − x`}) = 0, so x = 0 or x = ${k}.`,
      v === 3 ? `${INT(0, k)}(x² − ${k}x) dx = [${fr('x³', 3)} − ${fr(`${k}x²`, 2)}]${sub(0)}${sup(k)} = −${R.h}. It is negative because the region is below the x-axis.`
        : `Area = ${INT(0, k)}(${k}x − x²) dx = [${fr(`${k}x²`, 2)} − ${fr('x³', 3)}]${sub(0)}${sup(k)} = ${fr(k ** 3, 2)} − ${fr(k ** 3, 3)}.`,
      `Area = <b>${R.h}</b> units².`];
  } else {
    R = new Q(4 * a ** 3, 3); lo = -a; hi = a; top = x => a * a - x * x;
    q = v === 2 ? `the curve y = ${a * a} − x² and the x-axis` : `the curve y = x² and the line y = ${a * a}`;
    sol = [`${v === 2 ? `${a * a} − x² = 0` : `x² = ${a * a}`} ⇔ x = −${a} or x = ${a}.`,
      `Area = ${INT('−' + a, a)}(${a * a} − x²) dx = [${a * a}x − ${fr('x³', 3)}]${sub('−' + a)}${sup(a)} = 2(${a ** 3} − ${fr(a ** 3, 3)}).`, `Area = <b>${R.h}</b> units².`];
  }
  return { q: `Find the exact area enclosed by ${q}.`, f: [F('area =', R)], sol, chk: () => close(simpson(top, lo, hi), R.v) };
} },
{ id: 'pf', t: 'int', name: 'Partial fractions', make() {
  const A = nz(-4, 5), B = nz(-4, 5), a = ri(-4, 4); let b; do b = ri(-4, 4); while (b === a);
  const p = A + B, c = -(A * b + B * a), top = lin([[p, 'x'], [c, '']]), den = factor(a) + factor(b);
  return { q: `Find A and B such that ${fr(top, den)} = ${fr('A', lin([[1, 'x'], [-a, '']]))} + ${fr('B', lin([[1, 'x'], [-b, '']]))}.`,
    f: [F('A =', A), F('B =', B)],
    sol: [`Multiply by ${den}: ${top} = A${factor(b)} + B${factor(a)}.`,
      `Put x = ${N(a)}: ${N(p * a + c)} = ${N(a - b)}A, so <b>A = ${N(A)}</b>.`,
      `Put x = ${N(b)}: ${N(p * b + c)} = ${N(b - a)}B, so <b>B = ${N(B)}</b>.`,
      `So a primitive is ${kterm(A, `ln|${lin([[1, 'x'], [-a, '']])}|`)} ${B < 0 ? '−' : '+'} ${kterm(Math.abs(B), `ln|${lin([[1, 'x'], [-b, '']])}|`)} + c.`],
    chk: () => { const x = 0.37; return close((p * x + c) / ((x - a) * (x - b)), A / (x - a) + B / (x - b)); } };
} },
// Geometry
{ id: 'dot', t: 'geo', name: 'Dot product and angle', make() {
  const u = randv(); let v = randv();
  if (Math.random() < .25) { const w = cross(u, randv()); if (w.some(x => x)) v = w.map(x => x / gcd(gcd(w[0], w[1]), w[2])); }
  const d = dot(u, v), uu = dot(u, u), vv = dot(v, v), c = d / Math.sqrt(uu * vv);
  const [k2, m2] = surd(uu * vv), ch = d === 0 ? '0' : m2 === 1 ? new Q(d, k2).h : fr(N(d), surdH(uu * vv));
  return { q: `${ARR('u')} = ${cv(u)} and ${ARR('v')} = ${cv(v)}. Find ${ARR('u')} · ${ARR('v')} and the exact value of cos θ, where θ is the angle between them.`,
    f: [F(`${ARR('u')} · ${ARR('v')} =`, d), F('cos θ =', c, d === 0 ? '0' : `${d}/sqrt(${uu * vv})`, ch)],
    sol: [`${ARR('u')} · ${ARR('v')} = ${u.map((x, i) => `${P(x)} × ${P(v[i])}`).join(' + ')} = <b>${N(d)}</b>.`,
      `|${ARR('u')}| = ${sqH(uu)}, |${ARR('v')}| = ${sqH(vv)}.`,
      d === 0 ? `cos θ = <b>0</b>: the vectors are perpendicular (θ = 90°).` : `cos θ = ${fr(N(d), `${sqH(uu)} × ${sqH(vv)}`)} = <b>${ch}</b>`],
    chk: () => close(c, d / Math.sqrt(uu) / Math.sqrt(vv)) && Math.abs(c) <= 1 };
} },
{ id: 'cross', t: 'geo', name: 'Cross product', make() {
  const u = randv(), v = randv(), c = cross(u, v);
  return { q: `Find ${cv(u)} × ${cv(v)}.`, f: [F('x =', c[0]), F('y =', c[1]), F('z =', c[2])],
    sol: [`x: ${P(u[1])} × ${P(v[2])} − ${P(u[2])} × ${P(v[1])} = ${N(c[0])}`,
      `y: ${P(u[2])} × ${P(v[0])} − ${P(u[0])} × ${P(v[2])} = ${N(c[1])}`,
      `z: ${P(u[0])} × ${P(v[1])} − ${P(u[1])} × ${P(v[0])} = ${N(c[2])}`,
      `Result: <b>${cv(c)}</b>. Check: its dot product with each vector is 0.`],
    chk: () => dot(c, u) === 0 && dot(c, v) === 0 };
} },
{ id: 'tri', t: 'geo', name: 'Area of a triangle', make() {
  let A, B, C, n; do { A = randp(); B = randp(); C = randp(); n = cross(vsub(B, A), vsub(C, A)); } while (!dot(n, n));
  const s = dot(n, n), [k, m] = surd(s), area = Math.sqrt(s) / 2;
  const h = m === 1 ? new Q(k, 2).h : (k % 2 ? fr(surdH(s), 2) : `${k / 2 === 1 ? '' : k / 2}${sqH(m)}`);
  return { q: `A${pt(A)}, B${pt(B)}, C${pt(C)}. Find the exact area of triangle ABC.`, f: [F('area =', area, `sqrt(${s})/2`, h)],
    sol: [`${ARR('AB')} = ${cv(vsub(B, A))}, ${ARR('AC')} = ${cv(vsub(C, A))}.`, `${ARR('AB')} × ${ARR('AC')} = ${cv(n)}, with length ${sqH(s)}.`,
      `Area = ${fr(1, 2)}|${ARR('AB')} × ${ARR('AC')}| = ${fr(sqH(s), 2)} = <b>${h}</b> units².`],
    chk: () => { const L = (p, r) => Math.hypot(...vsub(p, r)), a = L(B, C), b = L(A, C), c = L(A, B), S = (a + b + c) / 2; return close(Math.sqrt(Math.max(0, S * (S - a) * (S - b) * (S - c))), area, 1e-5); } };
} },
{ id: 'lineplane', t: 'geo', name: 'Where a line meets a plane', make() {
  const A = randp(), d = randv(); let n; do n = randv(); while (!dot(n, d));
  const l = nz(-3, 3), Pp = A.map((x, i) => x + l * d[i]), e = dot(n, Pp), nA = dot(n, A), nd = dot(n, d);
  return { q: `Line: ${ARR('r')} = ${cv(A)} + λ${cv(d)}. Plane: ${lin([[n[0], 'x'], [n[1], 'y'], [n[2], 'z']])} = ${N(e)}. Find their point of intersection.`,
    f: [F('x =', Pp[0]), F('y =', Pp[1]), F('z =', Pp[2])],
    sol: [`General point of the line: (${A.map((x, i) => lin([[x, ''], [d[i], 'λ']])).join(', ')}).`,
      `Substitute into the plane: ${N(nA)} ${nd < 0 ? '−' : '+'} ${Math.abs(nd)}λ = ${N(e)}, so λ = ${N(l)}.`,
      `Point: <b>${pt(Pp)}</b>.`],
    chk: () => dot(n, Pp) === e };
} },
{ id: 'plane3', t: 'geo', name: 'Plane through three points', make() {
  let A, B, C, n; do { A = randp(); B = randp(); C = randp(); n = cross(vsub(B, A), vsub(C, A)); } while (!dot(n, n));
  const d = dot(n, A);
  return { q: `A${pt(A)}, B${pt(B)}, C${pt(C)}. Using ${ARR('n')} = ${ARR('AB')} × ${ARR('AC')}, find ${ARR('n')} and the equation n${sub(1)}x + n${sub(2)}y + n${sub(3)}z = d of plane ABC.`,
    f: [F(`n${sub(1)} =`, n[0]), F(`n${sub(2)} =`, n[1]), F(`n${sub(3)} =`, n[2]), F('d =', d)],
    sol: [`${ARR('AB')} = ${cv(vsub(B, A))}, ${ARR('AC')} = ${cv(vsub(C, A))}.`, `${ARR('n')} = ${ARR('AB')} × ${ARR('AC')} = ${cv(n)}.`,
      `d = ${ARR('n')} · ${ARR('OA')} = ${N(d)}, so the plane is <b>${lin([[n[0], 'x'], [n[1], 'y'], [n[2], 'z']])} = ${N(d)}</b>.`,
      `Check with B: ${N(dot(n, B))} ✓.`],
    chk: () => dot(n, B) === d && dot(n, C) === d };
} },
{ id: 'tetra', t: 'geo', name: 'Volume of a tetrahedron', make() {
  let A, B, C, D, t; do { A = randp(); B = randp(); C = randp(); D = randp(); t = dot(vsub(B, A), cross(vsub(C, A), vsub(D, A))); } while (t === 0 && Math.random() < .85);
  const V = new Q(Math.abs(t), 6), c = cross(vsub(C, A), vsub(D, A));
  return { q: `A${pt(A)}, B${pt(B)}, C${pt(C)}, D${pt(D)}. Find the volume of tetrahedron ABCD.`, f: [F('volume =', V)],
    sol: [`${ARR('AB')} = ${cv(vsub(B, A))}, ${ARR('AC')} = ${cv(vsub(C, A))}, ${ARR('AD')} = ${cv(vsub(D, A))}.`,
      `${ARR('AC')} × ${ARR('AD')} = ${cv(c)}; ${ARR('AB')} · (${ARR('AC')} × ${ARR('AD')}) = ${N(t)}.`,
      t ? `V = ${fr(1, 6)} × |${N(t)}| = <b>${V.h}</b> units³.` : `The triple product is 0: the four points are coplanar, so <b>V = 0</b>.`],
    chk: () => { const [u, v, w] = [vsub(B, A), vsub(C, A), vsub(D, A)]; return t === u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0]); } };
} },
// Conditional probability
{ id: 'bayes', t: 'cp', name: 'Tree diagram and Bayes', make() {
  const ctx = pick([['a person has the illness', 'the test is positive'], ['a part was made by machine M', 'the part is faulty'], ['it rains', 'the bus is late'], ['a student revised', 'the student passes']]);
  const a = ri(1, 6), b = ri(5, 9), c = ri(1, b - 1), tot = a * b + (10 - a) * c, PB = new Q(tot, 100), PAB = new Q(a * b, tot);
  return { q: `A = "${ctx[0]}", B = "${ctx[1]}". P(A) = 0.${a}, P(B|A) = 0.${b}, P(B|A′) = 0.${c}. Find P(B) and P(A|B) exactly.`,
    f: [F('P(B) =', PB), F('P(A|B) =', PAB)],
    sol: [`P(A′) = 1 − 0.${a} = 0.${10 - a}.`, `P(B) = P(A)P(B|A) + P(A′)P(B|A′) = 0.${a} × 0.${b} + 0.${10 - a} × 0.${c} = ${dec(tot / 100)} = <b>${PB.h}</b>.`,
      `P(A|B) = ${fr('P(A ∩ B)', 'P(B)')} = ${fr(dec(a * b / 100), dec(tot / 100))} = <b>${PAB.h}</b>.`],
    chk: () => close(PAB.v, (a / 10) * (b / 10) / ((a / 10) * (b / 10) + (1 - a / 10) * (c / 10))) };
} },
{ id: 'norepl', t: 'cp', name: 'Two draws without replacement', make() {
  const r = ri(2, 7), b = ri(2, 7), n = r + b, v = ri(0, 2), D = n * (n - 1);
  const R = [new Q(r * (r - 1) + b * (b - 1), D), new Q(2 * r * b, D), new Q(D - b * (b - 1), D)][v];
  const what = ['both balls are the same colour', 'the balls are different colours', 'at least one ball is red'][v];
  const RR = `${fr(r, n)} × ${fr(r - 1, n - 1)}`, BB = `${fr(b, n)} × ${fr(b - 1, n - 1)}`, RB = `${fr(r, n)} × ${fr(b, n - 1)}`, BR = `${fr(b, n)} × ${fr(r, n - 1)}`;
  return { q: `A bag holds ${r} red and ${b} blue balls. Two are taken without replacement. Find the probability that ${what}.`, f: [F('P =', R)],
    sol: [[`P(RR) + P(BB) = ${RR} + ${BB}`, `P(RB) + P(BR) = ${RB} + ${BR}`, `1 − P(BB) = 1 − ${BB}`][v], `= <b>${R.h}</b>`],
    chk: () => { let ok = 0, all = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { all++; const x = i < r, y = j < r; if ([x === y, x !== y, x || y][v]) ok++; } return close(ok / all, R.v); } };
} },
// Binomial
{ id: 'binexact', t: 'bin', name: 'Binomial probability (exact)', make() {
  const n = ri(3, 6), [p1, p2] = pick([[1, 2], [1, 3], [1, 4], [2, 3], [1, 5], [1, 6]]), k = ri(0, n), p = new Q(p1, p2), qq = new Q(1).sub(p);
  const C = [...Array(k).keys()].reduce((s, i) => s * (n - i) / (i + 1), 1), R = p.pow(k).mul(qq.pow(n - k)).mul(C);
  const ctx = p2 === 6 && p1 === 1 ? `A fair die is rolled ${n} times. X is the number of sixes.` : p2 === 2 ? `A fair coin is tossed ${n} times. X is the number of heads.` : `Each of ${n} independent trials succeeds with probability ${p.h}. X is the number of successes.`;
  return { q: `${ctx} Find P(X = ${k}) exactly.`, f: [F(`P(X = ${k}) =`, R)],
    sol: [`X ~ B(${n}, ${p.h}).`, `P(X = ${k}) = ${BIN(n, k)}(${p.h})${sup(k)}(${qq.h})${sup(n - k)} = ${C} × ${p.pow(k).h} × ${qq.pow(n - k).h} = <b>${R.h}</b>`],
    chk: () => { let s = 0; for (let j = 0; j <= n; j++) { const c = [...Array(j).keys()].reduce((t, i) => t * (n - i) / (i + 1), 1); s += c * p.v ** j * qq.v ** (n - j); } return close(s, 1) && close(R.v, C * p.v ** k * qq.v ** (n - k)); } };
} },
{ id: 'binmean', t: 'bin', name: 'Mean, variance and SD of B(n, p)', calc: true, make() {
  const n = pick([10, 20, 25, 40, 50, 60, 80, 100, 120, 200]), p = pick([0.05, 0.1, 0.2, 0.25, 0.3, 0.4, 0.45, 0.6, 0.75, 0.8]);
  const E = +(n * p).toFixed(6), V = +(n * p * (1 - p)).toFixed(6), sd = Math.sqrt(V);
  return { q: `X ~ B(${n}, ${p}). Find E(X), Var(X) and the standard deviation σ (3 s.f.).`,
    f: [F('E(X) =', E), F('Var(X) =', V), F('σ =', sd, `sqrt(${V})`, sd.toPrecision(3), { tol: 'sf' })],
    sol: [`E(X) = np = ${n} × ${p} = <b>${E}</b>.`, `Var(X) = np(1 − p) = ${n} × ${p} × ${+(1 - p).toFixed(2)} = <b>${V}</b>.`, `σ = ${sqH(V)} ≈ <b>${sd.toPrecision(3)}</b>.`],
    chk: () => close(sd * sd, n * p * (1 - p)) };
} },
{ id: 'atleast1', t: 'bin', name: 'P(at least one)', make() {
  const k = pick([2, 3, 4, 5, 6, 10]), n = ri(2, 4), none = new Q(k - 1, k).pow(n), R = new Q(1).sub(none);
  const ctx = k === 6 ? `A fair die is rolled ${n} times. Find the probability of at least one six.` : k === 2 ? `A fair coin is tossed ${n} times. Find the probability of at least one head.` : `Each of ${n} independent trials succeeds with probability ${fr(1, k)}. Find the probability of at least one success.`;
  return { q: ctx, f: [F('P =', R)],
    sol: [`P(none) = (${fr(k - 1, k)})${sup(n)} = ${none.h}.`, `P(at least one) = 1 − P(none) = 1 − ${none.h} = <b>${R.h}</b>.`],
    chk: () => close(R.v, 1 - ((k - 1) / k) ** n) };
} },
{ id: 'drv', t: 'bin', name: 'Probability table: missing value and E(X)', make() {
  const D = pick([10, 12, 20]); let ps; do ps = [ri(1, D / 2), ri(1, D / 2), ri(1, D / 2)]; while (ps[0] + ps[1] + ps[2] >= D);
  const xs = []; while (xs.length < 4) { const x = ri(-3, 6); if (!xs.includes(x)) xs.push(x); } xs.sort((a, b) => a - b);
  const last = D - ps[0] - ps[1] - ps[2], a = new Q(last, D), all = [...ps, last], E = new Q(xs.reduce((s, x, i) => s + x * all[i], 0), D);
  const tbl = `<table class="small dtab"><tr><th>x</th>${xs.map(x => `<td>${N(x)}</td>`).join('')}</tr><tr><th>P(X = x)</th>${ps.map(p => `<td>${fr(p, D)}</td>`).join('')}<td>a</td></tr></table>`;
  return { q: `The table gives the distribution of X. Find a and E(X).${tbl}`, f: [F('a =', a), F('E(X) =', E)],
    sol: [`The probabilities add up to 1: a = 1 − ${fr(ps[0] + ps[1] + ps[2], D)} = <b>${a.h}</b>.`,
      `E(X) = Σ x P(X = x) = ${fr(xs.map((x, i) => `${P(x)} × ${all[i]}`).join(' + '), D)} = <b>${E.h}</b>.`],
    chk: () => close(all.reduce((s, p) => s + p, 0), D) };
} },
// Bivariate statistics
{ id: 'regmean', t: 'biv', name: 'Regression line through the mean point', calc: true, make() {
  const xb = ri(40, 160) / 10, yb = ri(200, 900) / 10, a = pick([1.2, 2.4, -0.8, 3.5, 0.6, -1.5, 4.2]), b = +(yb - a * xb).toFixed(6);
  const lo = Math.floor(xb - 6), hi = Math.ceil(xb + 6), x0 = +(xb + pick([-3, -2, 2, 3]) + .5).toFixed(1), y0 = +(a * x0 + b).toFixed(6);
  return { q: `For data with x from ${lo} to ${hi}: x̄ = ${xb}, ȳ = ${yb}, and the regression line of y on x is y = ${a}x + b. Find b, then predict y when x = ${x0}.`,
    f: [F('b =', b), F('y =', y0)],
    sol: [`The line passes through the mean point (x̄, ȳ): b = ȳ − ax̄ = ${yb} − ${P(a)} × ${xb} = <b>${dec(b)}</b>.`,
      `y = ${a} × ${x0} ${b < 0 ? '−' : '+'} ${dec(Math.abs(b))} = <b>${dec(y0)}</b>.`,
      `x = ${x0} lies inside the data range (interpolation), so the prediction is reliable if the correlation is strong.`],
    chk: () => close(a * xb + b, yb) };
} },
{ id: 'linmodel', t: 'biv', name: 'Back from a ln model', calc: true, make() {
  const m = pick([0.12, 0.35, -0.21, 0.08, -0.45, 0.6]), c = pick([1.5, 2.3, 0.7, 3.1, 4.2]), A = Math.exp(c), x0 = ri(2, 10), pw = Math.random() < .4;
  const y0 = pw ? A * x0 ** m : A * Math.exp(m * x0);
  return { q: pw ? `A power model was fitted: ln y = ${m} ln x + ${c}. Write it as y = Ax${sup('b')} and find y when x = ${x0}.` : `An exponential model was fitted: ln y = ${m}x + ${c}. Write it as y = Ae${sup('kx')} and find y when x = ${x0}.`,
    f: [F('A =', A, `e^${c}`, A.toPrecision(3), { tol: 'sf' }), F('y =', y0, pw ? `e^${c}*${x0}^(${m})` : `e^${c}*e^(${m}*${x0})`, y0.toPrecision(3), { tol: 'sf' })],
    sol: [pw ? `y = e${sup(`${m} ln x + ${c}`)} = e${sup(c)} · (e${sup('ln x')})${sup(m)} = e${sup(c)}x${sup(m)}.` : `y = e${sup(`${m}x + ${c}`)} = e${sup(c)} · e${sup(`${m}x`)}.`,
      `A = e${sup(c)} ≈ <b>${A.toPrecision(3)}</b>.`, `x = ${x0}: y ≈ <b>${y0.toPrecision(3)}</b> (use the stored value of A, not the rounded one).`],
    chk: () => close(Math.log(y0), pw ? m * Math.log(x0) + c : m * x0 + c) };
} },
{ id: 'r2', t: 'biv', name: 'r and r²', calc: true, make() {
  const r2 = ri(50, 98) / 100, neg = Math.random() < .5, r = (neg ? -1 : 1) * Math.sqrt(r2);
  return { q: `A regression gives r² = ${r2}, and the scatter diagram shows a ${neg ? 'negative' : 'positive'} correlation. Find r (3 s.f.) and the percentage of the variation in y explained by x.`,
    f: [F('r =', r, `${neg ? '-' : ''}sqrt(${r2})`, r.toPrecision(3).replace('-', '−'), { tol: 'sf' }), F('% =', +(r2 * 100).toFixed(4))],
    sol: [`r = ${neg ? '−' : '+'}${sqH(r2)} ≈ <b>${r.toPrecision(3).replace('-', '−')}</b>: the sign comes from the direction of the correlation.`,
      `r² = ${r2}, so <b>${+(r2 * 100).toFixed(4)}%</b> of the variation in y is explained by the variation in x.`],
    chk: () => close(r * r, r2) };
} },
];

// ---------- answer parser: numbers, + − × ÷ ^ ( ), ln, log, sqrt, √, exp, e, π; implicit × ----------
function evalExpr(src) {
  const s = String(src).toLowerCase().replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt')
    .replace(/(\d),(\d)/g, '$1.$2').replace(/\*\*/g, '^');
  const t = s.match(/\d+\.?\d*|\.\d+|ln|log|sqrt|exp|pi|e|[-+*/^()]|\S/g) || [];
  const FN = { ln: Math.log, log: Math.log10, sqrt: Math.sqrt, exp: Math.exp };
  let i = 0;
  const peek = () => t[i], next = () => t[i++];
  const starts = x => x !== undefined && (/^[\d.]/.test(x) || x in FN || x === 'pi' || x === 'e' || x === '(');
  const expr = () => { let v = term(); while (peek() === '+' || peek() === '-') { const o = next(), w = term(); v = o === '+' ? v + w : v - w; } return v; };
  const term = () => { let v = unary(); for (;;) { const x = peek(); if (x === '*' || x === '/') { next(); const w = unary(); v = x === '*' ? v * w : v / w; } else if (starts(x)) v *= power(); else return v; } };
  const unary = () => { if (peek() === '-') { next(); return -unary(); } if (peek() === '+') { next(); return unary(); } return power(); };
  const power = () => { const b = primary(); if (peek() === '^') { next(); return b ** unary(); } return b; };
  const primary = () => {
    const x = next();
    if (x === undefined) throw new Error('end');
    if (/^[\d.]/.test(x)) return parseFloat(x);
    if (x === 'pi') return Math.PI;
    if (x === 'e') return Math.E;
    if (x in FN) return FN[x](power());
    if (x === '(') { const v = expr(); if (next() !== ')') throw new Error(')'); return v; }
    throw new Error('token ' + x);
  };
  if (!t.length) throw new Error('empty');
  const v = expr(); if (i < t.length) throw new Error('trailing'); return v;
}

// 'ok' | 'dec' (right value as a decimal, exact form wanted) | 'no' | 'bad' (unreadable) | 'blank'
function judge(f, raw) {
  if (!raw.trim()) return f.v == null ? 'ok' : 'blank';
  if (f.v == null) return 'no';
  let x; try { x = evalExpr(raw); } catch (e) { return 'bad'; }
  if (!isFinite(x)) return 'no';
  const err = Math.abs(x - f.v);
  if (f.tol === 'sf') return err <= 5e-3 * Math.abs(f.v) + 1e-12 ? 'ok' : 'no';
  if (err <= 1e-9 * Math.max(1, Math.abs(f.v))) return 'ok';
  if (err <= 5e-3 * Math.max(1e-9, Math.abs(f.v)) && /\d\.\d/.test(raw)) return 'dec';
  return 'no';
}
// answers in any order (solutions of an equation); blanks allowed where there is no solution
function judgeSet(fs, raws) {
  const exp = fs.map(f => f.v).filter(v => v != null), used = exp.map(() => false);
  const res = raws.map(r => {
    if (!r.trim()) return 'blank';
    let x; try { x = evalExpr(r); } catch (e) { return 'bad'; }
    const i = exp.findIndex((v, j) => !used[j] && Math.abs(x - v) <= 1e-9 * Math.max(1, Math.abs(v)));
    if (i >= 0) { used[i] = true; return 'ok'; }
    if (/\d\.\d/.test(r) && exp.some(v => Math.abs(x - v) <= 5e-3 * Math.max(1e-9, Math.abs(v)))) return 'dec';
    return 'no';
  });
  return { res, all: used.every(Boolean) && res.every(r => r === 'ok' || r === 'blank') };
}

if (typeof module !== 'undefined') module.exports = { GEN, evalExpr, judge, judgeSet, Q };
