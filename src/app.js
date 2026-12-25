// The course, the lesson player, the maths keypad and saved progress. CARDS, EXAM, LESSONS come from build.py; GEN, judge, judgeSet from gen.js.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const s1 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const DAY = 864e5, utcDay = (y, m, d) => Math.round(Date.UTC(y, m, d) / DAY);
const today = () => { const d = new Date(); return utcDay(d.getFullYear(), d.getMonth(), d.getDate()); };
const isoDay = s => { const [y, m, d] = s.split('-').map(Number); return utcDay(y, m - 1, d); };

// topics in the order they are taught
const TOP = { exp: 'Exponentials and logs', rf: 'Real functions', int: 'Integration', geo: 'Geometry in 3D', seq: 'Sequences', cp: 'Conditional probability', bin: 'Binomial distributions', biv: 'Bivariate statistics', exam: 'Exam technique' };
const ABOUT = { exp: 'e, ln, derivatives, tangents', rf: 'Limits, derivatives, inflection', int: 'Areas under curves', geo: 'Vectors, lines and planes', seq: 'Terms, sums and limits', cp: 'Trees, tables and Bayes', bin: 'Counting successes', biv: 'Correlation and regression', exam: 'How to get the marks' };
const ORDER = Object.keys(TOP);
LESSONS.sort((a, b) => ORDER.indexOf(a.t) - ORDER.indexOf(b.t));   // sort is stable, so lessons keep their order inside a topic
const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));
const lessonsOf = t => LESSONS.filter(l => l.t === t), qsOf = t => EXAM.filter(q => q.t === t);

// ---------- saved progress: lists of whole numbers, so anything damaged is easy to spot and drop ----------
const KEY = 'maths-course';
const S = { lessons: {}, at: {}, cards: {}, drills: {}, qs: {}, videos: {}, exam: {} };   // lessons [1]  at [screens still to do]  cards [box, due day]  drills [tries, right]  qs [marks, out of, retry day or 0]  videos [1] when watched  exam.day [day]
const SIZE = { lessons: 1, videos: 1, cards: 2, drills: 2, qs: 3, exam: 1 };
try {
  const old = JSON.parse(localStorage.getItem(KEY)) || {};
  for (const p in S) for (const [k, v] of Object.entries(old[p] || {})) if (Array.isArray(v) && v.length && v.every(Number.isInteger) && (!SIZE[p] || v.length === SIZE[p])) S[p][k] = v;
} catch (e) {}
let full = false;
const VERSION = 2;   // raise it when the screens inside lessons change: half-finished lessons then start again, all other progress stays
if (S.exam.v?.[0] !== VERSION) { S.at = {}; S.exam.v = [VERSION]; }
function save(part, key, ...v) {
  if (v.length) S[part][key] = v; else delete S[part][key];
  try { localStorage.setItem(KEY, JSON.stringify(S)); full = false; } catch (e) { full = true; }
}
navigator.storage?.persist?.().catch(() => {});

// ---------- progress ----------
const IV = [1, 3, 7, 14, 30];   // days until a card returns: missed, then after each right answer in a row
const isDone = l => !!S.lessons[l.id], nextLesson = () => LESSONS.find(l => !isDone(l)), topicDone = t => lessonsOf(t).every(isDone);
const examOpen = t => true;   // open from the start, like the other subject apps. To unlock them topic by topic again: examOpen = topicDone
const met = () => CARDS.filter(c => S.cards[c.id]), isDue = c => S.cards[c.id]?.[1] <= today();
const metGens = t => { const ids = new Set(LESSONS.filter(l => isDone(l) && (!t || l.t === t)).flatMap(l => l.d)); return GEN.filter(g => ids.has(g.id)); };
const lost = () => EXAM.filter(q => S.qs[q.id]?.[2]), lostDue = () => lost().filter(q => S.qs[q.id][2] <= today());
function pickDrills(pool, n) { // weak types come up more, and never twice in a row
  const out = []; let last;
  while (out.length < n && pool.length) {
    const p = pool.length > 1 ? pool.filter(g => g !== last) : pool, w = p.map(g => { const s = S.drills[g.id]; return s ? 0.5 + 2.5 * (1 - s[1] / s[0]) : 2; });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < p.length - 1 && (r -= w[i]) > 0) i++;
    out.push({ k: 'drill', g: last = p[i] });
  }
  return out;
}
const asCards = cs => cs.map(c => ({ k: 'card', c })), asQs = qs => qs.map(q => ({ k: 'q', q }));
function lesson(l) { // one idea a screen, the facts, a worked example, the usual mistake, questions, then the facts again from memory. The order is saved by position (S.at).
  const items = l.x.map((h, i) => ({ k: 'idea', l, h, i })); items.push({ k: 'facts', l }, { k: 'watch', g: l, o: l.w }, { k: 'trap', l });
  l.d.forEach((id, n) => { const g = GEN.find(g => g.id === id); if (n) items.push({ k: 'watch', g }); for (let i = l.d.length > 1 ? 2 : 3; i--;) items.push({ k: 'drill', g }); });
  if (!l.d.length) items.push(...l.q.map(z => ({ k: 'quiz', l, z })));
  return [...items, ...asCards(l.c.map(c => CARD[c]))].map((x, at) => ({ ...x, at }));
}
const MIN = { idea: .6, facts: .6, watch: 1, trap: .3, drill: 1.2, quiz: .5, card: .25 };
const mins = l => Math.round((S.at[l.id] ? S.at[l.id].map(i => lesson(l)[i]).filter(Boolean) : lesson(l)).reduce((a, x) => a + MIN[x.k], 0)) || 1;

// ---------- pages ----------
const svg = (d, c = 'go') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const GO = svg('M9 5l7 7-7 7'), LOCK = svg('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3'), TICK = svg('M5 12.5l4.5 4.5L19 7.5', 'go tick');
const row = (act, b, small, end = GO, lead = '') => `<li><button class="row" type="button" data-act="${act}">${lead}<span class="tx"><b>${b}</b>${small ? `<small>${small}</small>` : ''}</span>${end}</button></li>`;
const film = (l, name = 'Watch the video', lead) => row('video:' + l.id, name, l.v.replace(':', ' min ') + ' s' + (S.videos[l.id] ? ', watched' : ''), S.videos[l.id] ? TICK : svg('M8 5.5v13l10.5-6.5z'), lead);
const films = t => `<ul class="list">${lessonsOf(t).map((l, i) => l.v && film(l, l.n, `<span class="num" aria-hidden="true">${i + 1}</span>`)).join('')}</ul>`;
const ring = (d, n) => `<svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="${100 * d / n} 100" transform="rotate(-90 22 22)"${d ? '' : ' opacity="0"'}/>${d === n ? '<path d="M14 22.5l5.5 5.5L30 17"/>' : ''}</svg>`;
function curve(p) { // f(x) = eˣ/(1 + eˣ): the point climbs towards the asymptote as lessons are done
  const X = x => 180 + x * 34, Y = y => 124 - y * 96, f = x => 1 / (1 + Math.exp(-x)), q = Math.min(.985, Math.max(.015, p)), x0 = Math.log(q / (1 - q));
  const path = (a, b) => { let d = ''; for (let i = 0; i <= 60; i++) { const x = a + (b - a) * i / 60; d += (d ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(f(x)).toFixed(1); } return d; };
  const px = X(x0), py = Y(f(x0)), [lx, ly, end] = p < .08 ? [px + 12, py - 12, 'start'] : p < .72 ? [px - 12, py - 10, 'end'] : [Math.min(px + 4, 304), py + 30, 'start'];
  return `<svg viewBox="0 0 360 134" role="img" aria-label="${Math.round(100 * p)}% of the course done"><path d="M0 124H360" class="ax"/><path d="M0 28H360" class="ax" stroke-dasharray="5 5"/><text x="0" y="20">whole course</text>
  <path d="${path(-5.3, x0)}L${px} 124L0 124Z" class="area"/><path d="${path(-5.3, 5.3)}" class="cv"/><circle cx="${px}" cy="${py}" r="8"/><text class="pc" x="${lx}" y="${ly}" text-anchor="${end}">${Math.round(100 * p)}%</text></svg>`;
}
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const PAGE = {
  learn() {
    const n = nextLesson(), done = LESSONS.filter(isDone).length, todo = LESSONS.length - done, ex = S.exam.day?.[0], left = ex - today(), going = n && S.at[n.id];
    const pace = left > 7 && todo ? Math.ceil(todo / (left - 7)) : 0;   // keeps the last week for exam questions
    return `<h1>Learn</h1><section id="hero"><p>${n ? `${TOP[n.t]}, lesson ${lessonsOf(n.t).indexOf(n) + 1}` : 'Every lesson is done'}</p><h2>${n ? n.n : 'Course finished'}</h2>${curve(done / LESSONS.length)}
    <div class="go2"><span>${n ? `About ${s1(mins(n), 'minute')}${going ? ' left' : ''}` : 'Now practise exam questions'}</span>${n ? `<button type="button" data-act="lesson:${n.id}">${going ? 'Carry on' : 'Start'}</button>` : '<a href="#exam">Open Exam</a>'}</div></section>
    ${full ? '<p class="fb n" role="alert">This browser is not saving your progress. Its storage is full or blocked.</p>' : ''}
    <h2>Topics</h2><ul class="list">${ORDER.map(t => { const ls = lessonsOf(t), d = ls.filter(isDone).length; return `<li><a class="row" href="#t-${t}">${ring(d, ls.length)}<span class="tx"><b>${TOP[t]}</b><small>${ABOUT[t]}</small><small>${d} of ${ls.length}</small></span>${GO}</a></li>`; }).join('')}</ul>
    <h2>Exam date</h2><div class="field"><label for="day">${left > 0 ? `${s1(left, 'day')} to go` : left === 0 ? 'Today' : 'Set it to see your pace'}</label><input type="date" id="day" value="${ex ? new Date(ex * DAY).toISOString().slice(0, 10) : ''}"></div>
    ${pace ? `<p class="sub">${s1(pace, 'lesson')} a day finishes the course and leaves the last week for exam questions.</p>` : ''}
    ${installed ? '' : `<h2>Put it on your Home Screen</h2><div class="card"><p>It then opens like an app and works without internet. Do this before you start, because the Home Screen app keeps its own progress.</p><p><b>iPhone:</b> open this page in Safari, tap Share, then Add to Home Screen.</p><p><b>Android:</b> open it in Chrome, tap the menu, then Add to Home screen.</p></div>`}`;
  },
  topic(t) {
    const n = nextLesson(), q = qsOf(t);
    return `<a class="back" href="#learn">${svg('M15 5l-7 7 7 7')}Learn</a><h1>${TOP[t]}</h1><ol class="list">${lessonsOf(t).map((l, i) => row('lesson:' + l.id, l.n, isDone(l) ? 'Done. Tap to repeat' : S.at[l.id] ? 'Started' : l === n ? 'Next lesson' : '', isDone(l) ? TICK : l === n ? GO : LOCK, `<span class="num${l === n ? ' now' : ''}" aria-hidden="true">${i + 1}</span>`)).join('')}</ol>
    <h2>Videos</h2>${films(t)}
    ${q.length ? `<h2>Then</h2><ul class="list">${row('qs:' + t, s1(q.length, 'exam question'), examOpen(t) ? 'Open now' : 'Unlocks when the lessons are done', examOpen(t) ? GO : LOCK)}</ul>` : ''}`;
  },
  videos() {
    const all = LESSONS.filter(l => l.v), seen = all.filter(l => S.videos[l.id]).length;
    return `<h1>Video lessons</h1><p>One video for each lesson, with a worked exam question. ${seen} of ${all.length} watched.</p>${ORDER.map(t => `<h2>${TOP[t]}</h2>${films(t)}`).join('')}`;
  },
  practise() {
    const due = CARDS.filter(isDue).length, qd = lostDue().length, miss = met().filter(c => !S.cards[c.id][0]).length, ql = lost().length, some = met().length || LESSONS.some(isDone);
    if (!some && !ql) return `<h1>Practise</h1><p>Finish your first lesson. Its facts and question types then come back here, just before you would forget them.</p><button class="btn main wide" type="button" data-act="lesson:${nextLesson().id}">Start lesson 1</button>`;
    return `<h1>Practise</h1><ul class="list">${row('due', 'Due today', due || qd ? [due && s1(due, 'card'), qd && s1(qd, 'exam question'), metGens().length && 'a few questions'].filter(Boolean).join(', ') : 'Nothing is due. Try a topic instead')}${row('missed', 'Missed', miss || ql ? [miss && s1(miss, 'card'), ql && s1(ql, 'exam question')].filter(Boolean).join(', ') : 'Nothing to put right')}</ul>
    ${some ? `<h2>By topic</h2><ul class="list">${ORDER.filter(t => met().some(c => c.t === t) || metGens(t).length).map(t => { const g = metGens(t).map(g => S.drills[g.id]).filter(Boolean), a = g.reduce((x, s) => x + s[0], 0), r = g.reduce((x, s) => x + s[1], 0); return row('topic:' + t, TOP[t], a ? `${Math.round(100 * r / a)}% right first time` : 'Facts and methods'); }).join('')}</ul>` : ''}
    <p class="sub">What you miss comes back at once and again tomorrow. What you know comes back after 3, 7, 14, then 30 days.</p>`;
  },
  exam() {
    return `<h1>Exam</h1><p>Work each question out on paper. Then open the marks one at a time and give yourself the ones you earned.</p><ul class="list">${row('paper', 'Mixed paper', '4 questions from different topics', ORDER.some(t => examOpen(t) && qsOf(t).length) ? GO : LOCK)}</ul>
    ${ORDER.filter(t => qsOf(t).length).map(t => `<h2>${TOP[t]}</h2><ul class="list">${qsOf(t).map(q => { const s = S.qs[q.id]; return row('q:' + q.id, q.n, `${s1(q.m, 'mark')}, ${q.calc ? 'calculator' : 'no calculator'}`, s ? `<span class="st${s[0] === s[1] ? ' y' : ''}">${s[0] === s[1] ? '✓ ' : ''}${s[0]} of ${s[1]}</span>` : examOpen(t) ? GO : LOCK); }).join('')}</ul>`).join('')}`;
  },
  lookup() {
    return `<h1>Look up</h1><input id="find" type="search" placeholder="Search formulas and methods" aria-label="Search formulas and methods" autocomplete="off" enterkeyhint="search"><p id="none" class="sub" role="status"></p>${ORDER.map(t => `<section><h2>${TOP[t]}</h2><dl class="card">${CARDS.filter(c => c.t === t).map(c => `<div data-s="${esc(plain(TOP[t] + ' ' + c.f + ' ' + c.b))}"><dt>${c.f}</dt><dd>${c.b}</dd></div>`).join('')}</dl></section>`).join('')}`;
  },
};
const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').normalize('NFD').replace(/[\u0300-\u036f\u2060]/g, '').replace(/\s+/g, ' ').toLowerCase();
function find(text) {
  const w = plain(text).split(' ').filter(Boolean); let n = 0;
  $$('#main [data-s]').forEach(e => { const hit = w.every(x => e.dataset.s.includes(x)); e.hidden = !hit; n += hit; });
  $$('#main section').forEach(s => { s.hidden = !$('[data-s]:not([hidden])', s); });
  $('#none').textContent = !w.length ? '' : n ? `${n} found` : 'Nothing found. Try one word, such as tangent, limit or area.';
}
function route() {
  const h = location.hash.slice(1), t = h.startsWith('t-') && TOP[h.slice(2)] ? h.slice(2) : '', page = t ? 'topic' : h !== 'topic' && Object.hasOwn(PAGE, h) ? h : 'learn';
  if (h !== 'session' && !$('#player').hidden) hidePlayer();
  $('#main').innerHTML = `<div>${PAGE[page](t)}</div>`; maths($('#main')); $('#main').scrollTop = 0;
  $$('#tabs a').forEach(a => a.hash === '#' + (t ? 'learn' : page) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}

// ---------- formulas in a serif face: finds the runs of maths inside a sentence and wraps them in <span class="m"> ----------
const ATOM = 'sup,sub,.fr,.pbsq,.pbar,.pbcv,.pbint,.pbl,.pbbin', SKIP = 'svg,.live,.src,button.key,.m,.mk,input,h1,h2,.row,.lname,.where,.btn';
const SURE = /[=<>≤≥≠≈∈∩∪×·→⇔⊥±√∞∫Σ′″λμθσπℓℝ²³|~]|^[−+]$|^[(\[−]*\d[\d.]*[a-zA-Z(]|^[(\[−]*[b-zB-HJ-Z][)\]′]*$|^\(?(ln|log|cos|sin|dx|mx|ax|bx|kx|nd|np|ac|uv)$|[a-zA-Z]\(|^e$/, MAYBE = /^[(\[−]*(\d[\d.,]*|[aAx-z]|∅)[)\],%]*$/, NOT = /^\([a-d]\)$|^\d+(st|nd|rd|th)$|^\d+[A-Za-z]{2,}/;
function maths(root) {
  for (const box of [root, ...$$('*', root)]) {
    if (box.closest(SKIP) || box.closest(ATOM) || ![...box.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
    const words = []; let w = null;   // a word is the text and formula pieces between two spaces
    for (const n of [...box.childNodes]) {
      if (n.nodeType === 3) for (const bit of n.data.split(/(\s+)/)) { if (!bit) continue; const x = document.createTextNode(bit); n.before(x); if (/^\s/.test(bit)) { words.push({ gap: x }); w = null; } else { w ||= words[words.push({ ns: [], s: '' }) - 1]; w.ns.push(x); w.s += bit; } }
      else if (n.nodeType === 1 && n.matches(ATOM)) { w ||= words[words.push({ ns: [], s: '' }) - 1]; w.ns.push(n); w.sure = true; }
      else { words.push({ stop: 1 }); w = null; }
      if (n.nodeType === 3) n.remove();
    }
    let run = [];
    const flush = () => {
      while (run.length && (run.at(-1).gap || !run.at(-1).ok)) { const x = run.pop(); if (x.end) break; }
      if (run.some(x => x.sure)) { const m = document.createElement('span'), ns = run.flatMap(x => x.gap || x.ns); ns[0].before(m); m.append(...ns); m.className = m.textContent.length < 22 ? 'm keep' : 'm'; }
      run = [];
    };
    for (const x of words) {
      if (x.gap) { if (run.length) run.push(x); continue; }
      if (x.stop) { flush(); continue; }
      const s = x.s.replace(/[.,;:?!]+$/, ''); x.sure ||= SURE.test(s) && !NOT.test(s); x.ok = x.sure || MAYBE.test(s);
      if (!x.ok) { flush(); continue; }
      run.push(x); if (/[.;:?!,]$/.test(x.s) && !/[(\[][^)\]]*$/.test(run.map(y => y.s || ' ').join(''))) flush();
    }
    flush();
  }
}

// ---------- opening things ----------
const LS = id => LESSONS.find(l => l.id === id);
const ACT = {
  lesson(id) { const l = LS(id), all = lesson(l), left = (S.at[id] || []).map(i => all[i]).filter(Boolean); return left.length ? left : all; },
  due: () => [...asCards(shuffle(CARDS.filter(isDue)).slice(0, 20)), ...pickDrills(metGens(), 4), ...asQs(lostDue().slice(0, 1))],
  missed: () => [...asCards(shuffle(met().filter(c => !S.cards[c.id][0]))), ...asQs(lost())],
  topic(t) { const m = shuffle(met().filter(c => c.t === t)); return [...asCards([...m.filter(isDue), ...m.filter(c => !isDue(c))].slice(0, 8)), ...pickDrills(metGens(t), 5)]; },
  qs: t => asQs(qsOf(t)), q: id => asQs(EXAM.filter(q => q.id === id)),
  paper() { const open = EXAM.filter(q => examOpen(q.t)); return asQs(shuffle(ORDER).flatMap(t => shuffle(open.filter(q => q.t === t)).slice(0, 1)).concat(shuffle(open)).filter((q, i, a) => a.indexOf(q) === i).slice(0, 4)); },
};
function blocked(a, id) { // what has to be finished first, or null when it is open
  const n = nextLesson(); if (!n) return null;
  if (a === 'lesson') return isDone(LS(id)) || S.at[id] || id === n.id ? null : 'The course builds up to this lesson';
  if (a === 'paper') return EXAM.some(q => examOpen(q.t)) ? null : 'This unlocks when you finish your first topic';
  const t = a === 'qs' ? id : a === 'q' && !S.qs[id] ? EXAM.find(q => q.id === id).t : null;
  return t && !examOpen(t) ? `This unlocks when you finish ${TOP[t]}` : null;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const [a, id] = b.dataset.act.split(':'); if (a === 'video') return watchVideo(LS(id));
  const why = b.closest('dialog') ? null : blocked(a, id), dlg = $('#ask');
  if (why) {
    const n = nextLesson();
    dlg.innerHTML = `<h2>${why}</h2><p>Your next lesson is <b>${n.n}</b>.${a === 'paper' ? '' : ' If you already know this, you can open it now.'}</p><button class="btn main" type="button" data-act="lesson:${n.id}">Go to my next lesson</button>${a === 'paper' ? '' : `<button class="btn" type="button" data-act="${b.dataset.act}">Open it anyway</button>`}<button class="btn clear" type="button" id="no">Cancel</button>`;
    $('#no').addEventListener('click', () => dlg.close()); dlg.showModal(); return;
  }
  if (dlg.open) dlg.close();
  const items = ACT[a](id); if (items.length) play(items, a === 'lesson' ? id : null);
});
function watchVideo(l) {
  const d = $('#video'), f = 'v/' + l.id;
  d.innerHTML = `<header><h2>${l.n}</h2><button class="btn" type="button">Close</button></header><video controls autoplay playsinline poster="${f}.jpg" src="${f}.mp4"><track kind="captions" srclang="en" label="English" src="${f}.vtt"></video><p role="status"></p><a class="btn" href="${f}.mp4" download="${l.id}.mp4">Save to watch offline</a>`;
  $('button', d).addEventListener('click', () => d.close()); $('video', d).addEventListener('error', () => { $('[role=status]', d).textContent = 'The video did not load. It needs internet.'; }); d.showModal();
  $('video', d).addEventListener('timeupdate', e => { const v = e.target; if (v.currentTime > .9 * v.duration && !S.videos[l.id]) save('videos', l.id, 1); });
}
$('#video').addEventListener('close', e => {
  e.target.innerHTML = '';   // stops the sound
  if ($('#player').hidden) { const m = $('#main'), y = m.scrollTop; route(); m.scrollTop = y; }   // shows the new tick
});
$('#ask').addEventListener('click', e => { if (e.target.id === 'ask') e.target.close(); });
$('#main').addEventListener('change', e => { if (e.target.id === 'day') { if (/^\d{4}-\d\d-\d\d$/.test(e.target.value)) save('exam', 'day', isoDay(e.target.value)); else save('exam', 'day'); route(); } });
$('#main').addEventListener('input', e => { if (e.target.id === 'find') find(e.target.value); });
addEventListener('hashchange', route);

// ---------- player ----------
const stage = $('#stage'), dock = $('#dock');
let queue = [], cur = null, count = 0, tally = null, home = 'learn', lid = null;
function play(items, lessonId) {
  lid = lessonId; queue = items; tally = { right: 0, all: 0, got: 0, of: 0 }; count = lid ? Math.max(0, lesson(LS(lid)).length - items.length) : 0;
  if (location.hash !== '#session') home = location.hash.slice(1) || 'learn';
  $('#player').hidden = false; $('#main').inert = $('#tabs').inert = true; location.hash = 'session'; next();
}
function hidePlayer() { $('#player').hidden = true; $('#main').inert = $('#tabs').inert = false; queue = []; cur = null; }
function closePlayer() { hidePlayer(); location.replace('#' + home); route(); $('#main').focus({ preventScroll: true }); }
$('#close').addEventListener('click', closePlayer);
function show(html, foot) { stage.innerHTML = html; maths(stage); dock.innerHTML = foot; maths(dock); }
function next() {
  cur = queue.shift() || null; if (lid && cur) save('at', lid, cur.at, ...queue.map(x => x.at));
  const p = Math.round(100 * count / (count + queue.length + (cur ? 1 : 0) || 1));
  $('#meter i').style.width = p + '%'; $('#meter').setAttribute('aria-valuenow', p);
  (cur ? DRAW[cur.k] : drawEnd)();
  stage.scrollTop = 0; if (!stage.contains(document.activeElement)) stage.focus({ preventScroll: true });
}
const on = (id, fn) => $('#' + id).addEventListener('click', fn);
const cont = () => { count++; next(); }, NEXT = (t = 'Continue') => `<button class="btn main" type="button" id="ok">${t}</button>`;
const where = (t, x) => `<p class="where"><b>${TOP[t]}</b>, ${x}</p>`;
function mark(ok) { tally.all++; if (ok) tally.right++; else if ((cur.back || 0) < 2) queue.push({ ...cur, back: (cur.back || 0) + 1 }); }   // a miss comes back before the end
const steps = list => `<ol class="steps">${list.map(s => `<li>${s}</li>`).join('')}</ol>`;
const facts = cs => `<dl class="card">${cs.map(c => `<div><dt>${c.f}</dt><dd>${c.b}</dd></div>`).join('')}</dl>`;

const DRAW = {
  idea() { const { l, h, i } = cur; show(`${where(l.t, `lesson ${lessonsOf(l.t).indexOf(l) + 1}`)}${i ? `<p class="lname">${l.n}</p>` : `<h1>${l.n}</h1>${l.v ? `<ul class="list film">${film(l)}</ul>` : ''}`}<div class="idea">${h}</div>`, NEXT()); on('ok', cont); $$('[data-slider]', stage).forEach(slider); },
  facts() { const { l } = cur; show(`${where(l.t, 'learn these')}<h1>${l.n}</h1>${facts(l.c.map(c => CARD[c]))}`, NEXT()); on('ok', cont); },
  trap() { const { l } = cur; show(`${where(l.t, 'watch out')}<div class="trap"><h2>Common mistake</h2><p>${l.trap}</p></div>`, NEXT(l.d.length ? 'Now you try' : 'Test me')); on('ok', cont); },
  watch() {
    const { g } = cur, o = cur.o || g.make(); show(`${where(g.t, 'worked example')}${o.src ? `<p class="src">${o.src}</p>` : ''}<div class="sheet qtext">${o.q}</div><p class="sub">Think of the first move before you open each step.</p><ol class="steps" aria-live="polite"></ol>`, '');
    let i = 0; const list = $('.steps', stage);
    const more = () => { list.insertAdjacentHTML('beforeend', `<li>${o.sol[i++]}</li>`); maths(list.lastElementChild); list.lastElementChild.scrollIntoView({ block: 'nearest' }); draw(); };
    const draw = () => { dock.innerHTML = i < o.sol.length ? `<button class="btn main" type="button" id="step">${i ? 'Next step' : 'First step'}</button>` : NEXT(); if (i < o.sol.length) on('step', more); else on('ok', cont); };
    draw();
  },
  quiz() {
    const { l, z } = cur, opts = shuffle([0, 1, 2]);
    show(`${where(l.t, 'question')}<div class="sheet qtext">${z.q}</div><div class="opts">${opts.map(i => `<button type="button" data-o="${i}"><span>${z.a[i]}</span><i></i></button>`).join('')}</div><div id="fb" role="status"></div>`, '');
    $$('[data-o]').forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.o === '0'; mark(ok);
      $$('[data-o]').forEach(x => { x.disabled = true; const r = x.dataset.o === '0'; if (r || x === b) { x.className = r ? 'y' : 'n'; $('i', x).textContent = r ? '✓' : '✗'; } });
      $('#fb').innerHTML = `<p class="fb ${ok ? 'y' : 'n'}"><b>${ok ? 'Correct.' : 'Not this one.'}</b> <span>${z.why}</span></p>`; maths($('#fb'));
      dock.innerHTML = NEXT(); on('ok', cont); $('#fb').scrollIntoView({ block: 'nearest' }); $('#ok').focus({ preventScroll: true });
    }));
  },
  card() {
    const { c } = cur; show(`${where(c.t, { F: 'say it from memory', M: 'say the method', T: 'spot the trap' }[c.k])}<div class="sheet flash" id="flash"><div class="f">${c.f}</div></div>`, NEXT('Show answer'));
    const flip = () => {
      if (cur?.c !== c || $('.b', stage)) return;
      $('#flash').insertAdjacentHTML('beforeend', `<div class="b">${c.b}</div>`); maths($('.b', stage));
      dock.innerHTML = `<div class="two"><button class="btn" type="button" data-r="0">Missed it<small>again soon</small></button><button class="btn main" type="button" data-r="1">Got it<small>in ${s1(cardAfter(c, 1)[1] - today(), 'day')}</small></button></div>`;
      $$('[data-r]', dock).forEach(x => x.addEventListener('click', () => { const ok = x.dataset.r === '1'; save('cards', c.id, ...cardAfter(c, ok)); mark(ok); cont(); }));
    };
    on('ok', flip); on('flash', flip);
  },
  drill: drawDrill, q: drawQ,
};
function cardAfter(c, ok) { // [box, due day]. A card answered before its day keeps its place, so repeating a lesson can't push it back or forward
  const s = S.cards[c.id], t = today(); if (!ok) return [0, t + 1];
  if (s && s[1] > t) return s;
  const b = s ? Math.min(4, s[0] + 1) : 1; return [b, t + IV[b]];
}

// ---------- what the typed answer looks like, set as maths (same grammar as evalExpr) ----------
const close1 = s => s + ')'.repeat(Math.max(0, (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length));
function typeset(src) {
  const t = close1(src).toLowerCase().replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/(\d),(\d)/g, '$1.$2')
    .match(/\d+\.?\d*|\.\d+|ln|log|sqrt|exp|pi|e|[-+*/^()]|\S/g) || [];
  let i = 0; const peek = () => t[i], bare = x => x.in ?? x.h, die = () => { throw 0; };
  const starts = x => x !== undefined && /^([\d.]|ln|log|sqrt|exp|pi|e$|\()/.test(x);
  const expr = () => { let h = term().h; while (peek() === '+' || peek() === '-') h += (t[i++] === '+' ? ' + ' : ' − ') + term().h; return h; };
  const term = () => { let v = unary(); for (;;) { const x = peek(); if (x === '*') { i++; v = { h: v.h + ' × ' + unary().h }; } else if (x === '/') { i++; const w = bare(unary()); v = v.neg ? { h: '−' + fr(bare(v.neg), w) } : { h: fr(bare(v), w) }; } else if (starts(x)) v = { h: v.h + (/^l/.test(x) ? ' ' : '') + power().h }; else return v; } };
  const unary = () => { if (peek() === '-') { i++; const neg = unary(); return { h: '−' + neg.h, neg }; } if (peek() === '+') i++; return power(); };
  const power = () => { const b = primary(); if (peek() === '^') { i++; return { h: b.h + sup(bare(unary())) }; } return b; };
  const primary = () => {
    const x = t[i++] ?? die();
    if (/^[\d.]/.test(x)) return { h: x };
    if (x === 'pi') return { h: 'π' };
    if (x === 'e') return { h: 'e' };
    if (x === 'sqrt') return { h: sqH(bare(power())) };
    if (/^(ln|log|exp)$/.test(x)) return { h: x + ' ' + power().h };
    if (x === '(') { const h = expr(); if (t[i++] !== ')') die(); return { h: `(${h})`, in: h }; }
    return die();
  };
  const h = expr(); if (i < t.length) die(); return h;
}

// ---------- the point of inflection you can move: f(x) = x³ − 3x² + 2 with its tangent, and f′ under it ----------
function slider(box) {
  const f = x => x ** 3 - 3 * x * x + 2, d = x => 3 * x * x - 6 * x, X = x => 12 + (x + 1.4) / 4.8 * 316, Y = y => 125 - y * 30, D = y => 285 - y * 7, r = x => (Math.round(x * 100) / 100 + 0).toString().replace('-', '−');
  const path = (g, h) => Array.from({ length: 97 }, (_, i) => { const x = -1.4 + i * .05; return (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + h(g(x)).toFixed(1); }).join('');
  box.innerHTML = `<svg class="fig" viewBox="0 0 340 320" aria-hidden="true"><path d="M3 125H337M3 285H337" class="ax"/><path d="${path(f, Y)}" class="c1"/><path d="${path(d, D)}" class="c2"/><path id="tan" class="c2"/><path id="up" class="ax"/><circle id="p1" r="7"/><circle id="p2" r="6"/><text x="6" y="20" class="t1">f</text><text x="42" y="222" class="t2">f′, the slope</text></svg>
  <label for="sx">Move the point</label><input id="sx" type="range" min="-1" max="3" step="0.05" value="0"><div class="live" role="status"></div>`;
  const draw = () => {
    const x = +$('#sx').value, m = d(x), w = .75 / Math.hypot(1, m * .45), at = (id, k, v) => $(id, box).setAttribute(k, v), poi = Math.abs(x - 1) < .01, top = Math.abs(x) < .01, low = Math.abs(x - 2) < .01;
    at('#tan', 'd', `M${X(x - w)} ${Y(f(x) - m * w)}L${X(x + w)} ${Y(f(x) + m * w)}`); at('#up', 'd', `M${X(x)} ${Y(f(x))}V${D(m)}`);
    at('#p1', 'cx', X(x)); at('#p1', 'cy', Y(f(x))); at('#p2', 'cx', X(x)); at('#p2', 'cy', D(m));
    $('.live', box).innerHTML = `<p><b>x = ${r(x)}</b>, slope f′ = <b>${r(m)}</b>, f″ = <b>${r(6 * x - 6)}</b></p><p>${poi ? '<b>Point of inflection.</b> f″ changes from − to +. The slope has its smallest value, −3.' : top ? '<b>Maximum.</b> The slope is 0, and it changes from + to −.' : low ? '<b>Minimum.</b> The slope is 0, and it changes from − to +.' : `The graph goes ${m > 0 ? 'up' : 'down'}. ${x < 1 ? 'Concave down: the slope is decreasing.' : 'Concave up: the slope is increasing.'}`}</p>`;
  };
  $('#sx').addEventListener('input', draw); draw();
}

// ---------- questions with typed answers ----------
const KEYS = ['7', '8', '9', '(', ')', '4', '5', '6', '×', '/', '1', '2', '3', '+', '−', '0', '.', 'π', 'e', '^', '√', 'ln', '²', 'next', 'del'];
const KNAME = { '×': 'times', '/': 'divided by', '√': 'square root', '−': 'minus', '^': 'to the power', '²': 'squared', next: 'Next box', del: 'Delete', 'π': 'pi', '.': 'decimal point' };
const KFACE = { '^': 'x<sup>□</sup>', '²': 'x<sup>2</sup>', next: svg('M5 12h13M13 6l6 6-6 6', ''), del: svg('M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4', ''), '/': svg('M5 12h14M9 4h6v4H9zM9 16h6v4H9z', '') };
const KTYPE = { ln: 'ln(', '√': '√(', '−': '-', '²': '^2' };
let field = null, counted = false;
function drawDrill() {
  const { g } = cur, o = cur.o = g.make(); counted = false;
  show(`${where(g.t, g.calc ? 'calculator allowed' : 'no calculator')}<div class="sheet qtext">${o.q}</div>
  <form class="ans" autocomplete="off">${o.f.map((f, i) => `<label for="a${i}">${f.l}</label><input id="a${i}" inputmode="none" autocapitalize="off" autocorrect="off" spellcheck="false"><i></i>`).join('')}<button hidden></button></form><div id="fb" role="status"></div>`,
  `<div id="shown" class="e"></div><div id="pad">${KEYS.map(k => `<button type="button" class="key${/^[\d.]$/.test(k) ? '' : ' fn'}" data-k="${k}"${KNAME[k] ? ` aria-label="${KNAME[k]}"` : ''}>${KFACE[k] || k}</button>`).join('')}</div>
  <div class="two"><button class="btn" type="button" id="sol">Show solution</button><button class="btn main" type="button" id="check">Check</button></div>`);
  const ins = $$('.ans input');
  ins.forEach(x => { x.addEventListener('focus', () => { field = x; preview(); }); x.addEventListener('input', preview); });
  $('.ans').addEventListener('submit', e => { e.preventDefault(); check(); });
  $('#pad').addEventListener('pointerdown', e => e.preventDefault());      // keep the caret in the box
  $('#pad').addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) key(k, ins); });
  on('check', check); on('sol', () => { score(false); solution(''); });
  field = ins[0]; ins[0].focus({ preventScroll: true }); preview();
}
function key(k, ins) {
  if (k === 'next') { ins[(ins.indexOf(field) + 1) % ins.length].focus({ preventScroll: true }); return; }
  let a = field.selectionStart ?? field.value.length, b = field.selectionEnd ?? a;
  if (k === 'del') { if (a === b) a = Math.max(0, a - (/(ln|√)\($/.exec(field.value.slice(0, a))?.[0].length || 1)); field.setRangeText('', a, b, 'end'); }
  else field.setRangeText(KTYPE[k] || k, a, b, 'end');
  field.focus({ preventScroll: true }); preview();
}
function preview() {
  const el = $('#shown'), old = field.nextElementSibling; if (!el) return;
  old.className = old.textContent = '';   // an edited answer has not been checked yet
  let h = ''; try { h = field.value.trim() && typeset(field.value); } catch (e) { h = esc(field.value); }
  el.className = h ? '' : 'e'; el.innerHTML = h || (cur.g.calc ? 'Give 3 significant figures if it is not exact' : 'Give the exact answer, such as ln(3)/2');
}
function score(ok) { // only the first try counts
  if (counted) return; counted = true; mark(ok);
  const s = S.drills[cur.g.id] || [0, 0]; save('drills', cur.g.id, s[0] + 1, s[1] + (ok ? 1 : 0));
}
function check() {
  const { o } = cur, raws = $$('.ans input').map(i => close1(i.value)), fb = $('#fb');
  let res, all; if (o.set) ({ res, all } = judgeSet(o.f, raws)); else { res = o.f.map((f, i) => judge(f, raws[i])); all = res.every(r => r === 'ok'); }
  $$('.ans i').forEach((m, i) => { const r = raws[i].trim() ? res[i] : ''; m.className = r === 'ok' ? 'y' : r ? 'n' : ''; m.textContent = r === 'ok' ? '✓' : r ? '✗' : ''; });
  if (all) { const first = !counted; score(true); return solution(`<p class="fb y"><b>${first ? 'Correct.' : 'Correct this time.'}</b> Compare your method.</p>`); }
  const say = t => { fb.innerHTML = `<p class="fb n">${t}</p>`; fb.scrollIntoView({ block: 'nearest' }); };
  if (res.includes('bad')) return say('One answer can’t be read. Check the brackets and powers above the keypad.');
  if (o.set ? raws.every(r => !r.trim()) : res.includes('blank')) return say(o.set ? 'Type at least one solution first.' : 'Fill in every box first.');
  score(false);
  say(res.includes('dec') ? '<b>Right value, wrong form.</b> Without a calculator the exam wants the exact form: a fraction, ln, e or a root.' : `<b>Not yet.</b> ${o.set ? 'Check that you have every solution, and only valid ones.' : 'Try again, or open the solution.'}`);
}
function solution(head) { // the reason follows every answer, right or wrong, and the keypad makes room for it
  const { o } = cur, ans = o.f.filter(f => f.v != null).map(f => `${f.l.replace(' (blank if none)', '')} ${f.h}`).join(', &nbsp;');
  $('#fb').innerHTML = head + steps([...o.sol, `<b>Answer:</b> ${ans}`]); maths($('#fb'));
  $$('.ans input').forEach(i => { i.readOnly = true; i.blur(); });
  dock.innerHTML = NEXT(); on('ok', cont); $('#ok').focus({ preventScroll: true }); $('#fb').scrollIntoView({ block: head ? 'nearest' : 'start' });
}

// ---------- exam questions: open a line, say how many of its marks you had, and the score is saved ----------
function drawQ() {
  const { q } = cur; let i = 0, got = 0, seen = 0;
  show(`${where(q.t, `${s1(q.m, 'mark')}, ${q.calc ? 'calculator' : 'no calculator'}`)}<h1>${q.n}</h1>${q.src ? `<p class="src">${q.src}</p>` : ''}<div class="sheet qtext">${q.q}</div><p class="sub">Work it out on paper first.</p><ol class="steps" aria-live="polite"></ol>`, '');
  const list = $('.steps', stage);
  const open = () => { list.insertAdjacentHTML('beforeend', `<li>${q.s[i][0]}</li>`); maths(list.lastElementChild); list.lastElementChild.scrollIntoView({ block: 'nearest' }); ask(); };
  const line = () => { if (i < q.s.length) { dock.innerHTML = `<button class="btn main" type="button" id="step">${i ? 'Next line' : 'I have an answer. Open the first line'}</button>`; on('step', open); } else done(); };
  const ask = () => {
    const m = q.s[i++][1]; if (!m) return line();
    dock.innerHTML = `<p class="run">Did you have ${m > 1 ? `these ${m} marks` : 'this mark'}?</p><div class="two${m > 1 ? ' three' : ''}">${Array.from({ length: m + 1 }, (_, n) => `<button class="btn${n === m ? ' main' : ''}" type="button" data-m="${n}">${m > 1 ? (n ? s1(n, 'mark') : 'None') : n ? 'Yes, tick it' : 'No'}</button>`).join('')}</div>`;
    $$('[data-m]').forEach(b => b.addEventListener('click', () => {
      const n = +b.dataset.m; got += n; seen += m;
      list.lastElementChild.insertAdjacentHTML('beforeend', `<span class="tick ${n === m ? 'y' : 'n'}">${n === m ? '✓' : '✗'} ${n} of ${m}</span>`);
      if (i < q.s.length) open(); else done();
    }));
  };
  const done = () => {
    save('qs', q.id, got, q.m, got < q.m ? today() + 1 : 0); tally.got += got; tally.of += q.m;
    list.insertAdjacentHTML('beforeend', `<li class="tip"><b>Exam tip.</b> <span>${q.tip}</span></li>`); maths(list.lastElementChild); list.lastElementChild.scrollIntoView({ block: 'nearest' });
    dock.innerHTML = `<p class="run"><b>${got} of ${q.m} marks.</b> ${got < q.m ? 'It comes back tomorrow.' : 'Full marks.'}</p>${NEXT()}`; on('ok', cont);
  };
  line();
}
function drawEnd() {
  const t = tally, l = lid && LS(lid), was = l && topicDone(l.t);
  if (l) { save('lessons', lid, 1); save('at', lid); }
  const n = l && nextLesson(), opened = l && !was && topicDone(l.t) && qsOf(l.t).length;
  const btn = (act, x, main) => `<button class="btn${main ? ' main' : ''}" type="button" ${act}>${x}</button>`;
  $('#meter i').style.width = '100%'; $('#meter').setAttribute('aria-valuenow', 100);
  show(`<h1>${l ? 'Lesson done' : 'All done'}</h1><p>${opened ? `<b>${TOP[l.t]} is finished. Now try its ${s1(opened, 'exam question')}.</b>` : l ? 'What you missed comes back tomorrow, and the rest in 3 days.' : t.of && t.got < t.of ? 'Questions where you lost marks come back tomorrow.' : 'Each fact comes back on the day it is due.'}</p>
  <div class="score">${t.all ? `<div><b>${t.right} of ${t.all}</b>right first time</div>` : ''}${t.of ? `<div><b>${t.got} of ${t.of}</b>marks</div>` : ''}</div>${n ? `<p>Next: <b>${n.n}</b></p>` : ''}`,
  `<div class="${n && opened ? 'two' : 'one'}">${opened ? btn(`data-act="qs:${l.t}"`, 'Exam questions', !n) : ''}${n ? btn(`data-act="lesson:${n.id}"`, 'Next lesson', true) : ''}</div>${n || opened ? '' : btn('id="ok"', 'Done', true)}`);
  $('#ok')?.addEventListener('click', closePlayer);
}
document.addEventListener('keydown', e => {
  if ($('#player').hidden || $('#ask').open) return;
  if (e.key === 'Escape') closePlayer();
  else if (e.key === 'Tab') { const f = $$('button:not([hidden]):not(:disabled),input', $('#player')), a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});   // no offline copy where the browser refuses it
route();
