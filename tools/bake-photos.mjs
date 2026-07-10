/* ============================================================
   bake-photos.mjs — fetch free-licensed landmark photographs from
   Wikimedia Commons, cut out their skies, haze them into the
   distance, and bake them as WebP data URIs into js/photos.js.

   Photo sprites override the code-drawn landmark of the same kind
   at runtime; anything not listed here stays hand-drawn.

   Run:  node tools/bake-photos.mjs   (needs Edge for canvas work)
   ============================================================ */

import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';

const MANIFEST = [
  { kind: 'gardengods', file: 'Cosprings.jpg', license: 'CC0', worldW: 16000, haze: 0.20 },
  { kind: 'pulpitrock', file: 'Pulpit Rock from University Village Colorado - panoramio.jpg',
    license: 'CC BY-SA 3.0', worldW: 8000, haze: 0.22, crop: [0, 0.04, 1, 0.80] },
  { kind: 'palmerlake', file: 'Palmer Lake, Colorado, general view.JPG',
    license: 'CC BY 4.0', worldW: 12000, haze: 0.24 },
  { kind: 'castlebutte', file: 'Castle Rock, Colorado (3128934901).jpg',
    license: 'CC BY 2.0', worldW: 7000, haze: 0.24, crop: [0, 0.28, 0.80, 0.80] },
  { kind: 'dome', file: 'Tacome Dome looking south from D & Dock.jpg',
    license: 'Public domain', worldW: 5600, haze: 0.18, crop: [0, 0.05, 1, 0.72] },
  { kind: 'casino', file: 'Primm, Nevada (2).jpg',
    license: 'CC BY-SA 2.0', worldW: 9000, haze: 0.18, crop: [0, 0, 1, 0.85] },
  { kind: 'solar', file: 'Ivanpah Solar Power Facility from Nipton Rd.png',
    license: 'CC BY-SA 4.0', worldW: 15000, haze: 0.22, crop: [0, 0, 1, 0.62] },
  { kind: 'windfarm', file: 'Altamont Pass Wind Turbines (22987679213).jpg',
    license: 'Public domain', worldW: 12500, haze: 0.22 },
  { kind: 'thermometer', file: 'Thermometer Baker California, 2019.jpg',
    license: 'CC BY-SA 4.0', worldW: 1700, haze: 0.10, outW: 900, crop: [0.02, 0.02, 0.98, 0.86] },
];

async function commonsUrl(title, width) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=' +
      encodeURIComponent('File:' + title) + '&prop=imageinfo&iiprop=url&iiurlwidth=' + width,
      { headers: { 'User-Agent': 'greatamerican-bake/1.0 (github.com/robertorenz/greatamericanRemake)' } });
    if (res.ok) {
      const j = await res.json();
      const page = Object.values(j.query.pages)[0];
      return page.imageinfo[0].thumburl;
    }
    if (attempt > 5) throw new Error('commons api ' + res.status);
    await new Promise(r => setTimeout(r, 5000 * (attempt + 1)));
  }
}
async function download(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'greatamerican-bake/1.0' } });
    if (res.ok) return Buffer.from(await res.arrayBuffer()).toString('base64');
    if (attempt > 5) throw new Error('download ' + res.status);
    await new Promise(r => setTimeout(r, 8000 * (attempt + 1)));
  }
}

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: 'new',
});
const page = await browser.newPage();

const entries = [];
for (const item of MANIFEST) {
  const url = await commonsUrl(item.file, 1800);
  const b64 = await download(url);
  console.log(`${item.kind}: fetched ${(b64.length * 3 / 4 / 1024).toFixed(0)} KB`);

  const out = await page.evaluate(async (jpegB64, opts) => {
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res; img.onerror = rej;
      img.src = 'data:image/jpeg;base64,' + jpegB64;
    });
    /* crop (fractions of source) */
    const cr = opts.crop || [0, 0, 1, 1];
    const sx = Math.round(img.width * cr[0]), sy = Math.round(img.height * cr[1]);
    const sw = Math.round(img.width * (cr[2] - cr[0])), sh = Math.round(img.height * (cr[3] - cr[1]));
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const id = g.getImageData(0, 0, sw, sh), d = id.data;

    /* sky cut: per-column flood from the top. A pixel continues the sky if it
       is blue-dominant OR bright-and-desaturated (clouds/pale haze), and stays
       near the running gradient. */
    const isSky = i => {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      return (b > r + 14) || (mx > 168 && mx - mn < 34);
    };
    const stops = new Int32Array(sw);
    const floor = Math.round(sh * 0.82);
    for (let x = 0; x < sw; x++) {
      let r = d[x * 4], gg = d[x * 4 + 1], b = d[x * 4 + 2];
      let y = 0;
      for (; y < floor; y++) {
        const i = (y * sw + x) * 4;
        const dist = Math.abs(d[i] - r) + Math.abs(d[i + 1] - gg) + Math.abs(d[i + 2] - b);
        if (dist > 130 || !isSky(i)) break;
        r = r * 0.9 + d[i] * 0.1; gg = gg * 0.9 + d[i + 1] * 0.1; b = b * 0.9 + d[i + 2] * 0.1;
      }
      stops[x] = y;
    }
    const sm = new Int32Array(sw);
    for (let x = 0; x < sw; x++) {
      let lo = stops[x];
      for (let k = Math.max(0, x - 2); k <= Math.min(sw - 1, x + 2); k++) lo = Math.min(lo, stops[k]);
      sm[x] = lo;
    }
    for (let x = 0; x < sw; x++) {
      const edge = sm[x];
      for (let y = 0; y < Math.min(sh, edge + 2); y++) d[(y * sw + x) * 4 + 3] = 0;
      if (edge + 2 < sh) d[((edge + 2) * sw + x) * 4 + 3] = 120;
      if (edge + 3 < sh) d[((edge + 3) * sw + x) * 4 + 3] = 200;
    }

    /* atmospheric haze: desaturate a little and drift toward pale horizon
       light so the photo sits INTO the scene instead of on top of it */
    const hz = opts.haze, HR = 201, HG = 213, HB = 224;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const lum = 0.3 * r + 0.59 * gg + 0.11 * b;
      const ds = 0.82;                                 // slight desaturation
      d[i] = (lum + (r - lum) * ds) * (1 - hz) + HR * hz;
      d[i + 1] = (lum + (gg - lum) * ds) * (1 - hz) + HG * hz;
      d[i + 2] = (lum + (b - lum) * ds) * (1 - hz) + HB * hz;
    }
    g.putImageData(id, 0, 0);

    /* scale + side feather + encode */
    const OW = opts.outW || 1500, OH = Math.round(sh * OW / sw);
    const oc = document.createElement('canvas');
    oc.width = OW; oc.height = OH;
    const og = oc.getContext('2d', { willReadFrequently: true });
    og.drawImage(c, 0, 0, OW, OH);
    const oid = og.getImageData(0, 0, OW, OH), od = oid.data;
    const F = Math.round(OW * 0.055);
    for (let y = 0; y < OH; y++) {
      for (let x = 0; x < F; x++) {
        const f = x / F;
        od[(y * OW + x) * 4 + 3] *= f;
        od[(y * OW + (OW - 1 - x)) * 4 + 3] *= f;
      }
    }
    og.putImageData(oid, 0, 0);
    return oc.toDataURL('image/webp', 0.72);
  }, b64, item);

  console.log(`  → ${(out.length / 1024).toFixed(0)} KB webp`);
  entries.push({ kind: item.kind, worldW: item.worldW, uri: out,
    credit: `Wikimedia Commons "${item.file}" (${item.license})` });
  await new Promise(r => setTimeout(r, 6000));
}

const body = entries.map(e =>
  `  ${e.kind}: {\n    worldW: ${e.worldW},\n    credit: '${e.credit.replace(/'/g, "\\'")}',\n    uri: '${e.uri}',\n  },`).join('\n');
const out = `/* ============================================================
   Photo-real landmark sprites, baked as data URIs from free-licensed
   Wikimedia Commons photographs (see credit on each entry and the
   README). Skies are cut so the game's weather shows through, and an
   atmospheric haze is baked in so they sit into the distance.
   GENERATED — regenerate with: node tools/bake-photos.mjs
   ============================================================ */

'use strict';

const REAL_PHOTOS = {
${body}
};
`;
writeFileSync(new URL('../js/photos.js', import.meta.url), out);
console.log(`\nWrote js/photos.js (${(out.length / 1024).toFixed(0)} KB, ${entries.length} photos)`);
await browser.close();
