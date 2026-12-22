// node selftest.js : runs every generator many times; checks each typed exact answer parses back to its value and each chk() passes
const { GEN, evalExpr, judge, judgeSet } = require('./gen.js');
let bad = 0;
for (const g of GEN) {
  for (let i = 0; i < 400; i++) {
    let o; try { o = g.make(); } catch (e) { console.log('THROW', g.id, e.message); bad++; break; }
    const html = o.q + o.sol.join('') + o.f.map(f => f.l + f.h).join('');
    if (/undefined|NaN|\[object|Infinity|\+ −|− −|\+ \+/.test(html)) { console.log('TEXT', g.id, html.match(/.{0,40}(undefined|NaN|\[object|Infinity|\+ −|− −|\+ \+).{0,40}/)[0]); bad++; break; }
    for (const f of o.f) {
      if (f.v == null) continue;
      if (!isFinite(f.v)) { console.log('VAL', g.id, f.l, f.v); bad++; }
      let x; try { x = evalExpr(f.s); } catch (e) { console.log('PARSE', g.id, f.l, JSON.stringify(f.s), e.message); bad++; continue; }
      if (Math.abs(x - f.v) > 1e-9 * Math.max(1, Math.abs(f.v))) { console.log('MISMATCH', g.id, f.l, f.s, x, f.v); bad++; }
      if (judge(f, f.s) !== 'ok' && !o.set) { console.log('JUDGE', g.id, f.l, f.s); bad++; }
    }
    if (o.set) { const r = judgeSet(o.f, o.f.map(f => f.s).reverse()); if (!r.all) { console.log('SET', g.id, o.f.map(f => f.s)); bad++; } }
    if (o.chk && !o.chk()) { console.log('CHK', g.id, o.q.replace(/<[^>]+>/g, ' ').slice(0, 200), o.f.map(f => f.s)); bad++; if (bad > 20) process.exit(1); }
  }
}
// parser spot checks
const T = [['ln2', Math.log(2)], ['1/2 ln 3', Math.log(3) / 2], ['2ln3', 2 * Math.log(3)], ['-2^2', -4], ['e^-1', 1 / Math.E], ['(e^2-1)/2', (Math.E ** 2 - 1) / 2],
  ['3√5/2', 3 * Math.sqrt(5) / 2], ['2sqrt(5)', 2 * Math.sqrt(5)], ['0,5', 0.5], ['−3/4', -0.75], ['ln(5/2)', Math.log(2.5)], ['e^(-3)', Math.exp(-3)], ['4/sqrt(126)', 4 / Math.sqrt(126)], ['ln 7 / ln 3', Math.log(7) / Math.log(3)], ['2(3)', 6]];
for (const [s, v] of T) { const x = evalExpr(s); if (Math.abs(x - v) > 1e-12) { console.log('PARSER', s, x, v); bad++; } }
for (const s of ['2x', 'abc', '(2', '']) { try { evalExpr(s); console.log('PARSER should fail', s); bad++; } catch (e) {} }
// decimal-instead-of-exact and set behaviour
if (judge({ v: Math.log(2), s: 'ln2' }, '0.693') !== 'dec') { console.log('DEC'); bad++; }
if (judgeSet([{ v: 5 }, { v: null }], ['5', '-2']).all) { console.log('SET reject'); bad++; }
if (!judgeSet([{ v: 5 }, { v: null }], ['', '5']).all) { console.log('SET blank'); bad++; }
if (judgeSet([{ v: 1 }, { v: 2 }], ['1', '']).all) { console.log('SET missing'); bad++; }
console.log(GEN.length, 'generators;', bad ? bad + ' problems' : 'all checks passed');
process.exit(bad ? 1 : 0);
