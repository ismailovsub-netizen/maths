// Plays downloaded videos: answers v/<id>.<ext>?saved=<app> from the phone, in the parts that iPhones ask for. sw.js loads this file; offline-videos.js does the downloading.
let film = {};   // the last video read, because a phone asks for one video in many parts
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), app = u.searchParams.get('saved'), m = /\/v\/([^/]+)\.(mp4|vtt|jpg)$/.exec(u.pathname);
  if (app && m && u.href.startsWith(self.registration.scope)) e.respondWith(fromPhone(e.request, app, m[1], m[2], u.searchParams.get('v')).catch(() => fetch(u.pathname)));
});
async function fromPhone(request, app, id, ext, v) {
  const key = id + v;
  if (film.key !== key) film = { key, data: read(app, id) };
  const now = film, data = await now.data.catch(e => { if (film === now) film = {}; throw e; }), buf = data[ext], n = buf.byteLength;
  const h = { 'Content-Type': { mp4: 'video/mp4', vtt: 'text/vtt', jpg: 'image/jpeg' }[ext], 'Accept-Ranges': 'bytes' };
  const r = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  if (!r || (!r[1] && !r[2])) return new Response(buf, { headers: { ...h, 'Content-Length': n } });
  const a = r[1] ? +r[1] : Math.max(0, n - r[2]), z = r[1] && r[2] ? Math.min(+r[2], n - 1) : n - 1;
  if (a > z) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(buf.slice(a, z + 1), { status: 206, headers: { ...h, 'Content-Length': z - a + 1, 'Content-Range': `bytes ${a}-${z}/${n}` } });
}
const read = (app, id) => new Promise((ok, no) => {
  const o = indexedDB.open(app + '-videos', 1);
  o.onupgradeneeded = () => o.transaction.abort();   // nothing was downloaded yet: leave creating it to the page
  o.onerror = () => no(o.error);
  o.onsuccess = () => { const db = o.result, g = db.transaction('films').objectStore('films').get(id); g.onsuccess = () => { db.close(); g.result ? ok(g.result) : no(new Error('not saved')); }; g.onerror = () => { db.close(); no(g.error); }; };
});
