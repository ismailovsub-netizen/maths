// node check.js [360|390|logic|offline] [folder for screenshots] : walks the built app at phone size. Run the four jobs side by side; none named runs all.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const job = process.argv[2] || 'all', shots = process.argv[3], SITE = path.join(__dirname, '..', 'site'), run = j => job === 'all' || job === j;
const real = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const src = real.replace(/route\(\);\s*\}\s*<\/script>\s*<\/body>/, 'route(); window.M = maths; window.T = { S, LESSONS, EXAM, GEN, CARDS, ORDER, ACT, play, lesson, typeset, cardAfter, blocked, nextLesson, topicDone, today, save, route, drawDrill, get cur() { return cur; }, set cur(x) { cur = x; }, get queue() { return queue; } };\n}\n</script></body>');
let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); if (bad > 40) process.exit(1); };
(async () => {
  const b = await chromium.launch();
  const open = async (w, h, scheme = 'light') => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, colorScheme: scheme, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const p = await c.newPage(); p.setDefaultTimeout(4000); p.on('pageerror', e => fail('js', e.message));
    await p.route('http://app.test/**', r => r.request().url() === 'http://app.test/' ? r.fulfill({ contentType: 'text/html', body: src }) : r.fulfill({ status: 404, body: '' })); await p.goto('http://app.test/');
    if (!await p.evaluate(() => !!window.T)) { fail('test hook missing'); process.exit(1); }
    return p;
  };
  const wide = (p, what) => p.evaluate(w => { const W = innerWidth, out = [], pl = document.querySelector('#player'), st = pl.hidden ? document.querySelector('#main') : pl, sg = document.querySelector('#stage');
    if (st.scrollWidth > W + 1 || sg.scrollWidth > sg.clientWidth + 1) out.push(w + ': page wider than screen');
    for (const e of st.querySelectorAll('button,a,input')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > W + 1 || r.height < 44 || r.width < 44)) out.push(w + ': control ' + (e.id || e.textContent.slice(0, 20)) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
    for (const e of st.querySelectorAll('.sheet,.idea,dd,dt,.steps>li,.opts button,.trap,.fb')) if (e.scrollWidth > e.clientWidth + 1) out.push(w + ': cut off ' + e.className + ' "' + e.textContent.slice(0, 50) + '" by ' + (e.scrollWidth - e.clientWidth));
    if (!pl.hidden && sg.clientHeight < 130) out.push(w + ': stage only ' + sg.clientHeight);
    if (/undefined|NaN|\[object|\\\\(fr|sq)/.test(st.textContent)) out.push(w + ': broken text');
    return out; }, what).then(o => o.slice(0, 4).forEach(x => fail(x)));
  const seen = {}, shot = async (p, n) => { if (shots && !seen[n]) { seen[n] = 1; await p.screenshot({ path: path.join(shots, n + '.png') }); } };
  const type = async (p, i, s) => { await p.focus('#a' + i); await p.evaluate(s => { for (const c of s.replace(/sqrt\(/g, '√').replace(/ln\(?/g, 'ł').replace(/ /g, '')) { const k = { 'ł': 'ln', '*': '×', '-': '−' }[c] || c, e = document.querySelector(`[data-k="${k}"]`); if (!e) throw Error('no key ' + k); e.click(); } }, s); };

  for (const [w, h] of [[360, 640], [390, 844]].filter(x => run(String(x[0])))) {
    const p = await open(w, h); await shot(p, `home-${w}`);
    for (const v of ['learn', 'videos', 'practise', 'exam', 'lookup', 't-exp', 't-geo', 't-exam']) { await p.evaluate(v => { location.hash = v; }, v); await p.waitForTimeout(40); await wide(p, v); await shot(p, `${v}-${w}`); }
    await p.evaluate(() => { location.hash = 't-geo'; }); await p.waitForTimeout(40); await p.click('.list .row >> nth=2'); if (!await p.isVisible('#ask')) fail('lock sheet'); await shot(p, `lock-${w}`); await p.click('#no');
    const n = await p.evaluate(() => T.LESSONS.length), first = {};
    await p.evaluate(() => { location.hash = 'learn'; }); await p.waitForTimeout(40); await p.click('#hero button');
    for (let l = 0; l < n; l++) {
      for (let guard = 0; guard < 60; guard++) {
        const [k, id, left] = await p.evaluate(i => [T.cur && T.cur.k, T.LESSONS[i].id, T.queue.length], l); if (!k) break;
        await wide(p, `${w} ${id} ${k}`); await shot(p, `${k}-${w}`);
        const miss = !first[k]; first[k] = 1;   // the first of each kind is answered wrongly: it has to come back
        const back = async () => { if (await p.evaluate(() => T.queue.length) !== left + 1) fail('a miss does not come back', k); };
        if (k === 'idea' && miss) { await p.click('#ok'); await p.reload(); if (!/Carry on/.test(await p.textContent('#hero'))) fail('no resume'); await p.click('#hero button'); if (await p.evaluate(() => T.cur.i) !== 1) fail('resumed in the wrong place'); await p.click('#ok'); }
        else if (['idea', 'facts', 'trap'].includes(k)) await p.click('#ok');
        else if (k === 'watch') { while (await p.$('#step')) await p.click('#step'); await wide(p, `${w} ${id} worked`); await shot(p, `worked-${w}`); await p.click('#ok'); }
        else if (k === 'card') { await p.click('#flash'); await wide(p, `${w} ${id} back`); await shot(p, `cardback-${w}`); await p.click(`[data-r="${miss ? 0 : 1}"]`); if (miss && await p.evaluate(() => T.queue.length) !== left) fail('missed card does not come back'); }
        else if (k === 'quiz') { await p.click(miss ? '[data-o="1"]' : '[data-o="0"]'); if (miss) await back(); if (!await p.isVisible('.fb')) fail('no reason', id); await wide(p, `${w} ${id} reason`); await shot(p, `reason-${w}`); await p.click('#ok'); }
        else if (k === 'drill') {
          const tag = `${id}-${await p.evaluate(() => T.cur.g.id)}`;
          if (miss) { await type(p, 0, '77'); await p.click('#check'); if (!/Not yet|every box/.test(await p.textContent('#fb'))) fail('wrong answer accepted'); if (/Not yet/.test(await p.textContent('#fb'))) await back(); await shot(p, `wrong-${w}`); await p.click('[data-k="del"]'); await p.click('[data-k="del"]'); if (await p.inputValue('#a0') !== '') fail('delete key'); }
          const ans = await p.evaluate(() => T.cur.o.f.map(f => f.v == null ? '' : f.s));
          for (let i = 0; i < ans.length; i++) await type(p, i, ans[i]);
          await shot(p, `typed-${w}`); await wide(p, `${w} ${tag} typed`); await p.click('#check');
          if (!/Correct/.test(await p.textContent('#fb'))) { fail('right answer refused', tag, JSON.stringify(ans), await p.textContent('#fb')); await p.click('#sol'); }
          await wide(p, `${w} ${tag} solution`); await shot(p, `solution-${w}`); await p.click('#ok');
        }
      }
      if (l === 0 || l === 7 || l === n - 1) await shot(p, `end${l}-${w}`);
      if (l < n - 1) await p.click('#dock [data-act^="lesson:"]').catch(() => fail('no next lesson after', l));
    }
    const st = await p.evaluate(() => [Object.keys(T.S.lessons).length, Object.keys(T.S.cards).length, Object.keys(T.S.at).length]);
    if (st + '' !== [n, await p.evaluate(() => T.CARDS.length), 0] + '') fail('course progress', st);
    await p.click('#ok'); await shot(p, `finished-${w}`); await p.reload(); if (await p.evaluate(() => Object.keys(T.S.lessons).length) !== n) fail('progress lost on reload');
    await p.evaluate(() => T.play(T.EXAM.map(q => ({ k: 'q', q }))));   // every exam question, one mark lost in the first
    for (let i = 0; i < 60; i++) {
      const id = await p.evaluate(() => T.cur?.q?.id); if (!id) break; await wide(p, `${w} ${id}`); if (['seq-3', 'geo-1', 'biv-1'].includes(id)) await shot(p, `q-${id}-${w}`);
      let one = i === 0;
      for (let g = 0; g < 30 && !await p.$('#ok'); g++) { if (await p.$('[data-m]')) { const m = await p.$$('[data-m]'); await m[one ? 0 : m.length - 1].click(); one = false; } else await p.click('#step'); }
      await wide(p, `${w} ${id} marks`); if (id === 'geo-1') await shot(p, `marked-${w}`); await p.click('#ok');
    }
    const q = await p.evaluate(() => [Object.values(T.S.qs).length, Object.values(T.S.qs).reduce((a, s) => a + s[0], 0), Object.values(T.S.qs).reduce((a, s) => a + s[1], 0)]);
    const want = await p.evaluate(() => [T.EXAM.length, T.EXAM.reduce((a, q) => a + q.m, -1), T.EXAM.reduce((a, q) => a + q.m, 0)]);
    if (q + '' !== want + '') fail('exam scores', q);
    await p.click('#ok'); for (const v of ['practise', 'exam']) { await p.evaluate(v => { location.hash = v; }, v); await p.waitForTimeout(40); await wide(p, v + ' later'); await shot(p, `${v}-later-${w}`); }
    await p.context().close();
  }
  if (run('logic')) {
    const p = await open(390, 844);
    const narrow = await open(360, 640);   // random questions differ every time, so lay out many of each on the narrowest screen
    for (const x of await narrow.evaluate(() => { const st = document.querySelector('#stage'), out = new Set; document.querySelector('#player').hidden = false;
      for (const g of T.GEN) for (let i = 0; i < 25; i++) { const o = g.make(); st.innerHTML = `<div class="sheet qtext">${o.q}</div><ol class="steps">${o.sol.map(s => `<li>${s}</li>`).join('')}</ol>`; M(st); for (const e of st.querySelectorAll('.sheet,li')) if (e.scrollWidth > e.clientWidth + 1) out.add(g.id + ' too wide by ' + (e.scrollWidth - e.clientWidth) + ': ' + e.textContent.slice(0, 60)); }
      return [...out].slice(0, 12); })) fail(x);
    for (const x of await p.evaluate(() => {
      const out = [], ok = (c, m) => c || out.push(m), t = T.today(), c = T.CARDS[0];
      for (const g of T.GEN) for (let i = 0; i < 60; i++) for (const f of g.make().f) if (f.v != null) { try { T.typeset(f.s); } catch (e) { out.push('typeset ' + g.id + ' ' + f.s); } }
      const plain = h => h.replace(/<span class="fr"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, '{$1|$2}').replace(/<[^>]+>/g, '');
      for (const [a, b] of [['ln(3)/2', '{ln (3)|2}'], ['(e^2-1)/2', '{e2 − 1|2}'], ['2√(5', '2√5'], ['1/2 ln(3)', '{1|2} ln (3)'], ['-3/4', '−{3|4}'], ['0,5', '0.5']]) { const r = plain(T.typeset(a)); if (r !== b) out.push(`typeset ${a} gives ${r}`); }
      const after = (s, r) => { if (s) T.S.cards[c.id] = s; else delete T.S.cards[c.id]; return T.cardAfter(c, r) + ''; };
      ok(after(0, 1) === [1, t + 3] + '', 'new card'); ok(after([1, t], 1) === [2, t + 7] + '', '7 days'); ok(after([2, t], 1) === [3, t + 14] + '', '14 days'); ok(after([3, t], 1) === [4, t + 30] + '', '30 days'); ok(after([4, t - 9], 1) === [4, t + 30] + '', 'stays at 30'); ok(after([3, t], 0) === [0, t + 1] + '', 'missed'); ok(after([0, t + 1], 1) === [0, t + 1] + '', 'a missed card must stay for tomorrow'); ok(after([3, t + 5], 1) === [3, t + 5] + '', 'early card moved');
      delete T.S.cards[c.id];
      ok(!T.blocked('lesson', T.nextLesson().id) && T.blocked('lesson', 'exam2'), 'lesson locks'); ok(!T.blocked('qs', 'geo') && !T.blocked('paper') && T.EXAM.every(q => !T.blocked('q', q.id)), 'exam questions open from the start');
      const pap = T.ACT.paper().map(x => x.q); ok(pap.length === 4 && new Set(pap.map(q => q.t)).size === 4, 'mixed paper');
      return out; })) fail(x);
    // progress from before the lessons changed: finished lessons, cards and questions stay, a half-finished lesson starts again
    await p.evaluate(() => localStorage.setItem('maths-course', JSON.stringify({ lessons: { exp1: [1] }, cards: { exp1: [1, 20000] }, qs: { 'seq-1': [5, 6, 20000] }, at: { exp2: [5, 6] } }))); await p.reload();
    if (await p.evaluate(() => JSON.stringify([T.S.lessons, T.S.cards, T.S.qs, T.S.at])) !== '[{"exp1":[1]},{"exp1":[1,20000]},{"seq-1":[5,6,20000]},{}]') fail('old progress', await p.evaluate(() => JSON.stringify(T.S)));
    // damaged storage is ignored, good entries survive
    await p.evaluate(() => localStorage.setItem('maths-course', JSON.stringify({ lessons: { exp1: [1], x: '<b>' }, cards: { exp1: [1], exp2: [2, 9] }, at: { exp2: [999, 2] }, exam: { v: [2] } }))); await p.reload();
    if (await p.evaluate(() => JSON.stringify([T.S.lessons, T.S.cards])) !== '[{"exp1":[1]},{"exp2":[2,9]}]') fail('validation of saved progress');
    await p.click('#hero button'); if (await p.evaluate(() => T.cur.at) !== 2) fail('resume with a bad position'); await p.click('#close');
    await p.evaluate(() => localStorage.setItem('maths-course', '{broken')); await p.reload(); if (!await p.isVisible('#hero')) fail('broken storage breaks the app');
    for (const [q, want] of [['tangent', 'f′(a)(x'], ['bayes', 'P(A|B)'], ['L hopital', ''], ["l'hôpital", ''], ['zzz', null]]) { await p.evaluate(() => { location.hash = 'lookup'; }); await p.waitForTimeout(40); await p.fill('#find', q); const r = await p.$$eval('[data-s]', e => e.filter(x => !x.hidden).map(x => x.textContent.replace(/\u2060/g, ""))); if (want === null ? r.length : !r.length || !r.some(x => x.includes(want))) fail('search', q, r.length); }
    await p.fill('#find', 'tangent'); await shot(p, 'search');
    // the video tab lists every lesson, and a video watched to the end gets its tick
    await p.evaluate(() => { location.hash = 'videos'; }); await p.waitForTimeout(40); if (await p.$$eval('#main [data-act^="video:"]', e => e.length) !== 60 || !/Download all videos/.test(await p.textContent('[data-offline]'))) fail('video list');
    await p.click('[data-act="video:exp2"]'); await p.evaluate(() => { const v = document.querySelector('#video video'); Object.defineProperties(v, { currentTime: { value: 95 }, duration: { value: 100 } }); v.dispatchEvent(new Event('timeupdate')); }); await p.click('#video header button'); if (!await p.waitForSelector('[data-act="video:exp2"] .tick', { timeout: 3000 }).catch(() => 0)) fail('watched tick');
    // formulas: what the serif wrapper picks
    for (const [html, want] of [['So if e<sup>x</sup> = 5, then x = ln 5.', 'ex = 5,|x = ln 5.'], ['A coin does not remember a toss.', ''], ['(a) Find f(x) when x = 10 for a train', 'f(x)|x = 10'], ['the 10th term in 1999 is 3 cm', ''], ['A is P(A|B) = 0.3 and more', 'P(A|B) = 0.3']]) { const got = await p.evaluate(h => { const d = document.createElement('div'); d.innerHTML = h; document.querySelector('#stage').replaceChildren(d); return d; }, html).then(() => p.evaluate(() => { const d = document.querySelector('#stage>div'); window.M(d); return [...d.querySelectorAll('.m')].map(x => x.textContent).join('|') + (d.textContent.length ? '' : 'EMPTY'); })).catch(e => e.message); if (got !== want) fail('serif', html, 'gives', got); }
    for (const scheme of ['light', 'dark']) { const q = await open(390, 844, scheme); await q.evaluate(() => { T.LESSONS.slice(0, 9).forEach(l => T.save('lessons', l.id, 1)); T.save('cards', 'exp0', 0, 1); T.save('qs', 'exp-1', 4, 4, 0); T.save('qs', 'exp-2', 2, 5, 1); T.route(); });
      for (const v of ['learn', 'videos', 't-rf', 'practise', 'exam', 'lookup', 'idea', 'trap', 'quiz', 'drill', 'card', 'q', 'ask']) {
        if (/^(idea|trap|quiz|drill|card)$/.test(v)) await q.evaluate(k => { const l = T.LESSONS.map(T.lesson).flat().filter(x => x.k === k); T.play(l.slice(0, 1)); }, v); else if (v === 'q') await q.evaluate(() => T.play([{ k: 'q', q: T.EXAM[0] }]));
        else if (v === 'ask') { await q.click('#close'); await q.evaluate(() => { location.hash = 't-geo'; }); await q.waitForTimeout(40); await q.click('.list .row >> nth=3'); } else { await q.evaluate(v => { location.hash = v; }, v); await q.waitForTimeout(40); }
        if (v === 'quiz') await q.click('[data-o="1"]'); if (v === 'drill') { await q.click('[data-k="7"]'); await q.click('#check'); } if (v === 'card') await q.click('#ok'); if (v === 'q') { await q.click('#step'); while (await q.$('[data-m="0"]')) await q.click('[data-m="0"]').catch(() => {}); }
        await shot(q, `${scheme}-${v}`);
        (await q.evaluate(v => { const lum = c => { const f = c.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
          const root = v === 'ask' ? document.querySelector('#ask') : document.querySelector('#player').hidden ? document.body : document.querySelector('#player'), out = new Set;
          for (const e of root.querySelectorAll('*')) { if (e.closest('svg,[hidden],script,style') || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || !e.getClientRects().length) continue; let b = e, bg; while (b && ((bg = rgb(getComputedStyle(b).backgroundColor)).length > 3 && bg[3] < .5)) b = b.parentElement; const a = lum(rgb(getComputedStyle(e).color)), c = lum((bg || [255, 255, 255]).slice(0, 3)), r = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); if (r < 4.5) out.add(v + ' ' + e.className + ' "' + e.textContent.slice(0, 25) + '" ' + r.toFixed(2)); }
          return [...out]; }, v)).forEach(x => fail('contrast', scheme, x)); }
      await q.context().close(); }
  }
  if (run('offline')) { // the real files from a real address, under a sub-folder like GitHub Pages
    const TYPE = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' }; let up = true, hits = 0;
    const srv = http.createServer((q, r) => { hits++; let f = q.url.split('?')[0].replace(/^\/maths\//, '') || 'index.html'; f = path.join(SITE, path.basename(f)); if (!up || !q.url.startsWith('/maths/') || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0);
    const url = `http://localhost:${srv.address().port}/maths/`, c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.on('pageerror', e => fail('js', e.message)); p.on('console', m => m.type() === 'error' && fail('console', m.text()));
    await p.goto(url); await p.evaluate(async () => { await caches.open('physics-old'); await caches.open('maths-old'); await navigator.serviceWorker.ready; }); await p.waitForFunction(() => navigator.serviceWorker.controller);
    const files = JSON.parse(fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8').match(/FILES = (\[.*?\])/)[1]); const got = await p.evaluate(async () => (await (await caches.open((await caches.keys()).find(k => /^maths-[0-9a-f]{12}$/.test(k)))).keys()).length); if (got !== files.length) fail('cached', got, 'of', files.length);
    up = false; srv.closeAllConnections?.(); await c.setOffline(true); const p2 = await c.newPage(); p2.on('pageerror', e => fail('js', e.message)); await p2.goto(url + '?x=1').catch(e => fail('offline', e.message)); if (!/Start/.test(await p2.textContent('#hero').catch(() => ''))) fail('does not open offline');
    await p2.click('#hero button'); if (!await p2.isVisible('.idea')) fail('lesson offline'); await p2.click('.film button'); if (!await p2.waitForFunction(() => /internet/.test(document.querySelector('#video [role=status]')?.textContent), null, { timeout: 5000 }).catch(() => 0)) fail('no message for a video offline'); await p2.click('#video header button'); if (!await p2.waitForFunction(() => !document.querySelector('#video video'), null, { timeout: 5000 }).catch(() => 0)) fail('the video stays open'); for (const f of ['manifest.webmanifest', 'icon-512.png']) if (!await p2.evaluate(f => fetch(f).then(r => r.ok, () => false), f)) fail('offline file', f);
    for (const m of real.matchAll(/(?:src|href)="(?!#|\$)([^"]+)"/g)) if (/^(https?:)?\/\//.test(m[1])) fail('outside file', m[1]);
    // an older version of this app is cleared, another subject's cache is not
    await c.setOffline(false); up = true; const c2 = await b.newContext(), p3 = await c2.newPage(); await p3.goto(url + 'manifest.webmanifest'); await p3.evaluate(async () => { await caches.open('physics-old'); await caches.open('maths-old'); }); await p3.goto(url); await p3.waitForFunction(() => navigator.serviceWorker.controller); const ks = await p3.evaluate(() => caches.keys()); if (!ks.includes('physics-old') || ks.includes('maths-old')) fail('caches', ks);
    srv.close();
  }
  await b.close(); console.log(job, bad ? bad + ' problems' : 'all checks passed'); process.exit(bad ? 1 : 0);
})();
