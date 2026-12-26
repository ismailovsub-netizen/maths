// Lesson videos on the phone. The same file is used in all five apps; the master copy is standards/offline-videos.js in the school project files.
// The app gives <video data-film="<lesson id>"> without a src, <div data-offline></div> on its Videos page, and FILES {id: [bytes, version]}.
// A download is kept as plain bytes in IndexedDB. offline-videos-sw.js plays it in parts, as the site does, because Safari's engine often fails on a video in a blob: address. A blob is the second try.
function offlineVideos(APP, FILES, MAIN = 'btn', SOFT = 'btn soft') {
  const IDS = Object.keys(FILES), saved = new Map(), urls = [];   // saved: id -> version on this phone
  let folder = false, job = null, note = '', ready = false, usable = true;
  const mb = n => (n / 1e6 < 10 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)) + ' MB';
  const size = ids => mb(ids.reduce((n, id) => n + FILES[id][0], 0)), fresh = id => saved.get(id) === FILES[id][1];
  const phone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

  // ---- storage: 'films' holds the bytes, 'have' the versions, so that opening the app reads no video
  const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  let opened;
  const db = () => opened ||= new Promise((ok, no) => {
    const r = indexedDB.open(APP + '-videos', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('films'); r.result.createObjectStore('have'); };
    r.onsuccess = () => { r.result.onclose = () => { opened = null; }; ok(r.result); }; r.onerror = () => no(r.error);
  }).catch(e => { opened = null; throw e; });
  const write = async f => { const t = (await db()).transaction(['films', 'have'], 'readwrite'); await new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); f(t.objectStore('films'), t.objectStore('have')); }); };
  const read = async id => wait((await db()).transaction('films').objectStore('films').get(id));

  // ---- download: reads the bytes itself, because a dropped mobile connection can go silent without an error
  async function bytes(url, signal, seen = () => {}) {
    const c = new AbortController(), stop = () => c.abort(); let timer; signal?.addEventListener('abort', stop);
    const alive = () => { clearTimeout(timer); timer = setTimeout(stop, 30000); };
    try {
      if (signal?.aborted) throw new Error('stopped');
      alive(); const r = await fetch(url, { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status);
      const parts = [], rd = r.body.getReader(); let n = 0;
      for (let x; !(x = await rd.read()).done;) { alive(); parts.push(x.value); n += x.value.length; seen(n); }
      const want = +r.headers.get('content-length'); if (want && !r.headers.get('content-encoding') && want !== n) throw new Error('incomplete');
      const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all.buffer;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
  }
  async function get(id, signal, seen) {
    const v = '?v=' + FILES[id][1];
    for (let go = 1; ; go++) try {
      const film = { mp4: await bytes(`v/${id}.mp4${v}`, signal, seen) };
      for (const x of ['vtt', 'jpg']) film[x] = await bytes(`v/${id}.${x}${v}`, signal).catch(() => null);   // captions and picture are extras
      if (signal?.aborted) throw new Error('stopped');
      return film;
    } catch (e) { if (go === 3 || signal?.aborted) throw e; await new Promise(r => setTimeout(r, 1500 * go)); }
  }
  const keep = (id, film) => write((f, h) => { f.put(film, id); h.put(FILES[id][1], id); }).then(() => { saved.set(id, FILES[id][1]); navigator.storage?.persist?.().catch(() => {}); });
  const why = e => e?.name === 'QuotaExceededError' ? 'There is no room left on this phone for more videos. Free some space, then carry on.'
    : /^HTTP/.test(e?.message) ? 'A video could not be found on the site. Close the app, open it again and retry.'
    : e?.name && /InvalidState|Unknown|Security|Data(Clone)?Error|NotFound/.test(e.name) ? 'This browser did not let the app keep the video. A private tab cannot keep downloads.' : 'The download stopped. Check your internet, then tap the button to carry on.';
  async function download(ids) {
    if (job) return;
    const j = job = { stop: new AbortController(), ids, k: 0, now: 0, done: 0 }; note = ''; draw();
    let lock; const awake = () => navigator.wakeLock?.request('screen').then(l => { lock = l; if (job !== j) l.release(); }).catch(() => {});   // a locked phone pauses the download
    const back = () => { if (!document.hidden) awake(); }; awake(); document.addEventListener('visibilitychange', back);
    try {
      for (const id of ids) { j.id = id; j.now = 0; await keep(id, await get(id, j.stop.signal, n => { j.now = n; draw(); })); j.k++; j.done += FILES[id][0]; draw(); }
    } catch (e) { if (!j.stop.signal.aborted) note = why(e); }
    job = null; lock?.release(); document.removeEventListener('visibilitychange', back); draw();
  }

  // ---- drawing: runs after every change of the page and only touches what differs
  const put = (el, html) => { if (el.ovHtml !== html) { el.ovHtml = html; el.innerHTML = html; } };
  const progress = () => `<progress aria-label="Download progress"></progress><p class="ov-now"></p><button type="button" class="${SOFT}" data-ov="stop">Stop</button>`;
  function numbers() {   // changes only the numbers: a button that is replaced under the finger misses the tap
    if (!job) return; const all = job.ids.reduce((n, id) => n + FILES[id][0], 0), at = job.done + job.now;
    document.querySelectorAll('.ov-now').forEach(p => { p.previousElementSibling.max = all; p.previousElementSibling.value = at; const t = `${job.ids.length > 1 ? `Video ${job.k + 1} of ${job.ids.length}: ` : ''}${mb(at)} of ${mb(all)}. Keep this app open.`; if (p.textContent !== t) p.textContent = t; });   // an unneeded write would wake the observer for ever
  }
  const alert = () => note ? `<p role="alert">${note}</p>` : '';
  function panel() {
    const left = IDS.filter(id => !fresh(id)), n = saved.size;
    return `<div class="ov-seg" role="group" aria-label="Which videos to show"><button type="button" data-ov="all" aria-pressed="${!folder}">All (${IDS.length})</button><button type="button" data-ov="folder" aria-pressed="${folder}">Downloaded (${n})</button></div>`
      + (!usable ? '<p role="alert">This browser cannot keep videos. A private tab does not allow it. Open the app from its Home Screen icon.</p>'
      : job ? progress() : (left.length ? `<button type="button" class="${MAIN}" data-ov="get">Download ${n ? `the other ${left.length} videos` : 'all videos'} (${size(left)})</button>` : `<p>All ${IDS.length} videos are on this phone and play without internet.</p>`)
        + (n && folder ? `<button type="button" class="${SOFT}" data-ov="clear">Remove the downloaded videos (${size([...saved.keys()].filter(id => FILES[id]))})</button>` : '')) + alert()
      + (phone && !installed && !n ? '<p>Download them in the app that you open from your Home Screen. A browser tab and the Home Screen app keep separate downloads.</p>' : '')
      + (folder && !n ? '<p>Nothing is downloaded yet.</p>' : '');
  }
  const ROWS = '[href^="#video-"],[href^="#v-"],[data-act^="video:"],[data-video]';
  const idOf = el => el.dataset.video || (el.dataset.act || el.hash).replace(/^(#video-|#v-|video:)/, '');
  let queued = false;
  function draw() { if (!queued) { queued = true; setTimeout(() => { queued = false; paint(); }, 60); } }
  function paint() {
    if (!ready) return;
    const box = document.querySelector('[data-offline]'); if (box) put(box, panel());
    const lists = new Set();
    document.querySelectorAll(ROWS).forEach(el => {
      const list = el.closest('.list'), id = idOf(el); if (!list || !FILES[id]) return;
      const has = saved.has(id), tag = el.querySelector('.ov-tag');
      if (has && !tag) el.lastElementChild.insertAdjacentHTML('beforebegin', '<b class="ov-tag" role="img" aria-label="Downloaded">↓</b>'); else if (!has && tag) tag.remove();
      if (box) { const li = el.closest('li') || el; li.style.display = folder && !has ? 'none' : ''; lists.add(list); }
    });
    lists.forEach(l => { const d = folder && ![...l.querySelectorAll(ROWS)].some(el => saved.has(idOf(el))) ? 'none' : ''; l.style.display = l.previousElementSibling.style.display = d; });
    document.querySelectorAll('.ov-one').forEach(el => { const id = el.dataset.id;
      put(el, el.say ? `<p role="status">${el.say}</p>${el.retry ? `<button type="button" class="${SOFT}" data-ov="retry">Try again</button>` : ''}` : !usable ? '' : fresh(id) ? '<p>Downloaded. It plays without internet.</p>'
        : job ? (job.id === id && job.ids.length === 1 ? progress() : '<p>Other videos are downloading.</p>') : `<button type="button" class="${SOFT}" data-ov="one">Download this video (${mb(FILES[id][0])})</button>${alert()}`); });
    numbers();
  }

  // ---- playing: from the phone when it is there, else from the site; if the site's stream fails, fetch the whole file and play that
  const link = (buf, type) => { const u = URL.createObjectURL(new Blob([buf], { type })); urls.push(u); return u; };
  const viaSw = () => !!navigator.serviceWorker?.controller;
  // iOS 27 refuses a video (error 4) that has an English captions track while it loads, so the track comes after the video's own data and does not name its language.
  function captions(v, url) {
    v.querySelector('track')?.remove(); v.ovCap?.abort(); v.ovCap = new AbortController();
    if (url && !v.ovNoCap) v.addEventListener('loadedmetadata', () => { const t = document.createElement('track'); t.kind = 'captions'; t.srclang = 'und'; t.label = 'English'; t.src = url; v.append(t); }, { once: true, signal: v.ovCap.signal });
  }
  function show(v, film) {   // film: the bytes, or nothing to let the service worker read them
    urls.splice(0).forEach(u => URL.revokeObjectURL(u));   // one video is on screen at a time
    const id = v.dataset.film, src = (x, type) => film ? film[x] && link(film[x], type) : `v/${id}.${x}?saved=${APP}&v=${saved.get(id)}`;
    const jpg = src('jpg', 'image/jpeg'); if (jpg) v.poster = jpg; captions(v, src('vtt', 'text/vtt'));
    const going = !v.paused || v.autoplay; v.preload = 'auto'; v.src = src('mp4', 'video/mp4'); v.load();
    if (going) v.play().catch(() => {});   // the tap may have come before the file was read
  }
  async function start(v) {
    const id = v.dataset.film, box = v.ovBox, say = (t, retry) => { box.say = t; box.retry = retry; draw(); };
    let from = '', busy = false, tries = 0, wholes = 0, timer;
    const failed = () => { const e = v.error; say(`This video did not play. Please send a screenshot of this: error ${e ? e.code + ' ' + (e.message || '').replace(/[<>&]/g, '') : 'none'}, ${from} ${tries}, ${(navigator.userAgent.match(/OS [\d_]+|Version\/[\d.]+|CriOS\/[\d.]+/g) || []).join(' ')}. <a href="v/${id}.mp4" target="_blank">Open the video by itself</a>`, true); };
    const whole = async () => {
      if (busy) return; busy = true; wholes++; clearTimeout(timer);
      try {
        say('Loading the whole video first.'); let last = 0;
        const film = await get(id, null, n => { if (n - last > 2e5) { last = n; say(`Loading the whole video first: ${mb(n)} of ${mb(FILES[id][0])}.`); } });
        if (usable) await keep(id, film).catch(() => {});   // it still plays now, even if the phone cannot keep it
        if (!v.isConnected) return; from = 'phone'; tries = 0; show(v, saved.has(id) && viaSw() ? null : film); say(''); v.play().catch(() => {});
      } catch { say(navigator.onLine === false ? 'You have no internet, and this video is not downloaded.' : 'The video did not load. Check your internet.', true); } finally { busy = false; }
    };
    const stream = () => { from = 'site'; captions(v, `v/${id}.vtt?v=${FILES[id][1]}`); v.src = `v/${id}.mp4?v=${FILES[id][1]}`; };
    box.again = () => { wholes = 0; whole(); };
    v.addEventListener('error', async () => {
      if (!v.isConnected || busy) return;
      if (v.querySelector('track')) { v.ovNoCap = true; if (from === 'site') { stream(); return v.play().catch(() => {}); } }   // the next try goes without captions
      if (wholes && tries > 1) return failed();   // every way was tried: stop instead of going round
      if (from === 'phone') { const film = tries++ < 2 && await read(id).catch(() => null); if (!v.isConnected) return; if (film) show(v, film); else stream(); } else if (saved.has(id)) failed(); else whole();
    });
    v.addEventListener('play', () => { clearTimeout(timer); if (from === 'site') timer = setTimeout(() => { if (v.isConnected && !v.readyState) whole(); }, 15000); });
    if (ready && !saved.has(id)) return stream();   // at once, so that the tap still counts as permission to play sound
    await loaded; const has = saved.has(id), film = has && !viaSw() && await read(id).catch(() => null);
    if (!v.isConnected) return;
    if (film || has && viaSw()) { from = 'phone'; show(v, film); } else stream();
  }
  function scan() {
    document.querySelectorAll('video[data-film]').forEach(v => { if (v.ovBox || !FILES[v.dataset.film]) return;
      const box = v.ovBox = document.createElement('div'); box.className = 'ov-one'; box.dataset.id = v.dataset.film; v.after(box); start(v); });
    paint();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-ov]'); if (!b) return; const a = b.dataset.ov, one = b.closest('.ov-one');
    if (a === 'all' || a === 'folder') { folder = a === 'folder'; paint(); }
    else if (a === 'get') download(IDS.filter(id => !fresh(id)));
    else if (a === 'one') download([one.dataset.id]);
    else if (a === 'retry') one.again();
    else if (a === 'stop') job?.stop.abort();
    else if (a === 'clear' && confirm('Remove all downloaded videos from this phone? You can download them again.')) write((f, h) => { f.clear(); h.clear(); }).then(() => { saved.clear(); draw(); });
  });
  document.head.insertAdjacentHTML('beforeend', `<style>
[data-offline]{display:grid;gap:12px;margin:14px 0 18px}[data-offline] p,.ov-one p{margin:0;font-size:.9375rem;line-height:1.4}
.ov-one{display:grid;gap:10px;margin:10px 0;width:100%}[data-offline] .btn,.ov-one .btn{width:100%;margin:0}
.ov-one a{display:inline-block;padding:11px 0;color:inherit}
.ov-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:14px;background:var(--fill)}
.ov-seg button{min-height:44px;border:0;border-radius:11px;background:none;color:inherit;font:inherit;font-weight:600;padding:4px 6px;text-align:center}.ov-seg [aria-pressed=true]{background:var(--ov-on)}
:root{--ov-on:#fff}@media(prefers-color-scheme:dark){:root{--ov-on:#5a5a60}}:root:is([data-mode=dark],[data-theme=dark]){--ov-on:#5a5a60}:root:is([data-mode=light],[data-theme=light]){--ov-on:#fff}
[data-offline] progress,.ov-one progress{width:100%;height:10px;accent-color:var(--accent,var(--acc))}
.ov-tag{flex:none!important;display:grid!important;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--fill);font-size:.875rem;line-height:1}</style>`);
  const loaded = (async () => {
    const late = new Promise((_, no) => setTimeout(no, 4000));   // iPhones sometimes never answer the first time
    try { const t = (await Promise.race([db(), late])).transaction('have').objectStore('have'), [ks, vs] = await Promise.all([wait(t.getAllKeys()), wait(t.getAll())]); ks.forEach((k, i) => saved.set(k, vs[i])); } catch { usable = false; }
    ready = true; folder = navigator.onLine === false && saved.size > 0; paint();
  })();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); scan();
}
