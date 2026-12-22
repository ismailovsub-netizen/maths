// Draws the app icons: the curve that climbs through the course. Run once: node icons.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); fs.mkdirSync(path.join(__dirname, 'icons'), { recursive: true });
  const f = x => 1 / (1 + Math.exp(-x)), at = x => [256 + x * 42, 376 - 240 * f(x)];
  let d = ''; for (let x = -4.4; x <= 4.41; x += .1) d += (d ? 'L' : 'M') + at(x).map(v => v.toFixed(1)).join(' ');
  const [cx, cy] = at(1.1);
  for (const [name, size, scale] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-180', 180, 1], ['icon-maskable-512', 512, .78]]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0"><svg width="${size}" height="${size}" viewBox="0 0 512 512" style="display:block"><rect width="512" height="512" fill="#5b3fc4"/><g transform="translate(256 256) scale(${scale}) translate(-256 -256)" fill="none" stroke="#fff" stroke-linecap="round"><path d="M72 376H440" stroke-width="12" stroke-opacity=".55"/><path d="M72 136H440" stroke-width="12" stroke-opacity=".55" stroke-dasharray="4 34"/><path d="${d}" stroke-width="30"/><circle cx="${cx}" cy="${cy}" r="38" fill="#5b3fc4" stroke-width="26"/></g></svg>`);
    await p.screenshot({ path: path.join(__dirname, 'icons', name + '.png') });
  }
  await b.close();
})();
