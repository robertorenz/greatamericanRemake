/* Turn a photo into a game sprite: cut the sky to transparency (per-column
   flood from the top with adaptive tolerance), scale down, encode WebP+alpha,
   emit a data URI. */
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = 'C:/Users/robir/AppData/Local/Temp/claude/C--ai-greatamerican/308f595d-f74d-4153-922a-98d226c7b734/scratchpad/gg-full.jpg';
const b64 = readFileSync(SRC).toString('base64');

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: 'new',
});
const page = await browser.newPage();

const result = await page.evaluate(async (jpegB64) => {
  const img = new Image();
  await new Promise((res, rej) => {
    img.onload = res; img.onerror = rej;
    img.src = 'data:image/jpeg;base64,' + jpegB64;
  });
  const W = img.width, H = img.height;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, W, H), d = id.data;

  /* per-column flood from the top: follow the sky's gradient, stop at rock/snow */
  const stops = new Int32Array(W);
  for (let x = 0; x < W; x++) {
    let r = d[(x) * 4], gg = d[x * 4 + 1], b = d[x * 4 + 2];
    let y = 0;
    for (; y < H; y++) {
      const i = (y * W + x) * 4;
      const dr = d[i] - r, dg = d[i + 1] - gg, db = d[i + 2] - b;
      const dist = Math.abs(dr) + Math.abs(dg) + Math.abs(db);
      const isBlueish = d[i + 2] > d[i] + 15;
      if (dist > 110 || !isBlueish) break;
      /* follow the gradient */
      r = r * 0.9 + d[i] * 0.1; gg = gg * 0.9 + d[i + 1] * 0.1; b = b * 0.9 + d[i + 2] * 0.1;
    }
    stops[x] = y;
  }
  /* smooth the stop line horizontally to kill single-column spikes */
  const sm = new Int32Array(W);
  for (let x = 0; x < W; x++) {
    let lo = stops[x];
    for (let k = Math.max(0, x - 2); k <= Math.min(W - 1, x + 2); k++) lo = Math.min(lo, stops[k]);
    sm[x] = lo;
  }
  /* apply: transparent above the line, 2px erode + 2px feather at the edge */
  for (let x = 0; x < W; x++) {
    const edge = sm[x];
    for (let y = 0; y < Math.min(H, edge + 2); y++) d[(y * W + x) * 4 + 3] = 0;
    if (edge + 2 < H) d[((edge + 2) * W + x) * 4 + 3] = 120;
    if (edge + 3 < H) d[((edge + 3) * W + x) * 4 + 3] = 200;
  }
  g.putImageData(id, 0, 0);

  /* scale to sprite size */
  const OW = 1760, OH = Math.round(H * OW / W);
  const oc = document.createElement('canvas');
  oc.width = OW; oc.height = OH;
  const og = oc.getContext('2d', { willReadFrequently: true });
  og.drawImage(c, 0, 0, OW, OH);
  /* feather left/right edges so the vista melts into the horizon
     instead of ending in a hard vertical photo edge */
  const oid = og.getImageData(0, 0, OW, OH), od = oid.data;
  const FEATHER = 90;
  for (let y = 0; y < OH; y++) {
    for (let x = 0; x < FEATHER; x++) {
      const f = x / FEATHER;
      od[(y * OW + x) * 4 + 3] *= f;
      od[(y * OW + (OW - 1 - x)) * 4 + 3] *= f;
    }
  }
  og.putImageData(oid, 0, 0);
  const uri = oc.toDataURL('image/webp', 0.8);
  return { uri, OW, OH, skyMin: Math.min(...sm), skyMax: Math.max(...sm) };
}, b64);

console.log(`out ${result.OW}x${result.OH}, sky line rows ${result.skyMin}..${result.skyMax}, uri ${(result.uri.length / 1024).toFixed(0)} KB`);

const out = `/* ============================================================
   Photo-real landmark sprites, baked as data URIs.
   gardengods: "Cosprings.jpg" via Wikimedia Commons — CC0 (public
   domain dedication). Sky removed so the game's own weather shows.
   GENERATED — see tools/README note; regenerate with the scratch
   process-photo pipeline.
   ============================================================ */

'use strict';

const REAL_PHOTOS = {
  gardengods: {
    worldW: 16000,
    credit: 'Photo: Wikimedia Commons "Cosprings.jpg" (CC0)',
    uri: '${result.uri}',
  },
};
`;
writeFileSync('C:/ai/greatamerican/js/photos.js', out);
console.log('wrote js/photos.js', (out.length / 1024).toFixed(0), 'KB');
await browser.close();
