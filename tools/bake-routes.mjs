/* ============================================================
   bake-routes.mjs — fetch REAL highway geometry and bake it
   into js/routes.js for the game's "Real Routes" mode.

   Sources:
     - Route shape:  OSRM demo server (OpenStreetMap road network)
     - Elevation:    open-meteo elevation API (Copernicus DEM)

   Run:  node tools/bake-routes.mjs
   ============================================================ */

const ROUTES = [
  {
    id: 'i5-pdx-sea',
    name: 'The Rain Run',
    highway: 'I-5 NORTH', shield: '5',
    from: 'portland', to: 'seattle',
    region: 'coast',
    startHour: 8,
    blurb: 'The real Interstate 5 — every bend of the Columbia crossing, the Nisqually flats and the Tacoma curves, at 5× real time.',
    a: [-122.6765, 45.5231], b: [-122.3321, 47.6062],
    towns: [
      ['Vancouver WA', 45.6387, -122.6615],
      ['Kelso', 46.1465, -122.9082],
      ['Castle Rock', 46.2751, -122.9076],
      ['Chehalis', 46.6621, -122.9643],
      ['Centralia', 46.7162, -122.9543],
      ['Olympia', 47.0379, -122.9007],
      ['Tacoma', 47.2529, -122.4443],
      ['Federal Way', 47.3223, -122.3126],
    ],
  },
  {
    id: 'i15-la-lv',
    name: 'Neon Express',
    highway: 'I-15 NORTH', shield: '15',
    from: 'la', to: 'vegas',
    region: 'desert',
    startHour: 17,
    blurb: 'LA to Las Vegas on the real I-15 — up the Cajon Pass, across the Mojave, into the lights after dark.',
    a: [-118.2437, 34.0522], b: [-115.1398, 36.1699],
    towns: [
      ['Rancho Cucamonga', 34.1064, -117.5931],
      ['Cajon Pass', 34.3400, -117.4560],
      ['Victorville', 34.5362, -117.2928],
      ['Barstow', 34.8958, -117.0173],
      ['Baker', 35.2716, -116.0742],
      ['Mountain Pass', 35.4728, -115.5433],
      ['Primm', 35.6103, -115.3883],
      ['Jean', 35.7789, -115.3239],
    ],
  },
  {
    id: 'i5-sf-la',
    name: 'The Valley Runner',
    highway: 'I-5 SOUTH', shield: '5',
    from: 'sf', to: 'la',
    region: 'plains',
    startHour: 7,
    blurb: 'San Francisco to LA the trucker\'s way — over the Altamont, down the long Central Valley, up and over the Grapevine.',
    a: [-122.4194, 37.7749], b: [-118.2437, 34.0522],
    towns: [
      ['Oakland', 37.8044, -122.2712],
      ['Livermore', 37.6819, -121.7680],
      ['Tracy', 37.7397, -121.4252],
      ['Santa Nella', 37.0994, -121.0166],
      ['Harris Ranch', 36.2519, -120.2378],
      ['Kettleman City', 35.9950, -119.9620],
      ['Lost Hills', 35.6161, -119.6943],
      ['Buttonwillow', 35.4008, -119.4701],
      ['Grapevine', 34.9269, -118.9204],
      ['Santa Clarita', 34.3917, -118.5426],
      ['San Fernando', 34.2819, -118.4390],
    ],
  },
];

const R_EARTH_MI = 3958.8;
const rad = d => d * Math.PI / 180;

function haversineMi(a, b) {          // a,b = [lon,lat]
  const dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]);
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R_EARTH_MI * Math.asin(Math.sqrt(s));
}

function bearingDeg(a, b) {           // initial bearing a → b
  const y = Math.sin(rad(b[0] - a[0])) * Math.cos(rad(b[1]));
  const x = Math.cos(rad(a[1])) * Math.sin(rad(b[1])) -
    Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(rad(b[0] - a[0]));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

const normTurn = d => ((d + 540) % 360) - 180;   // signed smallest turn

/* Ramer–Douglas–Peucker simplification (degrees space, fine for display) */
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [x1, y1] = pts[0], [x2, y2] = pts[pts.length - 1];
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1e-12;
  let iMax = 0, dMax = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len;
    if (d > dMax) { dMax = d; iMax = i; }
  }
  if (dMax <= eps) return [pts[0], pts[pts.length - 1]];
  return rdp(pts.slice(0, iMax + 1), eps).slice(0, -1).concat(rdp(pts.slice(iMax), eps));
}

async function overpass(query) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'greatamerican-roadrace-bake/1.0' },
      body: 'data=' + encodeURIComponent(query),
    });
    if (res.ok) return res.json();
    if ((res.status === 429 || res.status === 504) && attempt < 6) {
      const wait = 5000 * 2 ** attempt;
      console.log(`  overpass ${res.status}, retrying in ${wait / 1000}s…`);
      await new Promise(r => setTimeout(r, wait));
      continue;
    }
    throw new Error(`overpass ${res.status} ${res.statusText}`);
  }
}

/* intersection of segments a1-a2 / b1-b2 in [lon,lat] space (lon scaled by kx).
   Returns fraction along a, or null. */
function segCross(a1, a2, b1, b2, kx) {
  const ax = (a2[0] - a1[0]) * kx, ay = a2[1] - a1[1];
  const bx = (b2[0] - b1[0]) * kx, by = b2[1] - b1[1];
  const d = ax * by - ay * bx;
  if (Math.abs(d) < 1e-15) return null;
  const cx = (b1[0] - a1[0]) * kx, cy = b1[1] - a1[1];
  const t = (cx * by - cy * bx) / d;
  const u = (cx * ay - cy * ax) / d;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  /* crossing angle: reject near-parallel merges (our own ramps) */
  const ang = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) * 180 / Math.PI;
  if (Math.min(ang, 180 - ang) < 30) return null;
  return t;
}

async function getJSON(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'greatamerican-roadrace-bake/1.0' } });
    if (res.ok) return res.json();
    if (res.status === 429 && attempt < 6) {
      const wait = 2000 * 2 ** attempt;
      console.log(`  rate limited, retrying in ${wait / 1000}s…`);
      await new Promise(r => setTimeout(r, wait));
      continue;
    }
    throw new Error(`${res.status} ${res.statusText} — ${url}`);
  }
}

async function bake(def) {
  console.log(`\n=== ${def.name} (${def.from} → ${def.to}) ===`);
  const url = `https://router.project-osrm.org/route/v1/driving/` +
    `${def.a[0]},${def.a[1]};${def.b[0]},${def.b[1]}` +
    `?overview=full&geometries=geojson`;
  const osrm = await getJSON(url);
  const route = osrm.routes[0];
  const coords = route.geometry.coordinates;          // [[lon,lat],...]
  const totalMi = route.distance / 1609.344;
  console.log(`  OSRM: ${coords.length} pts, ${totalMi.toFixed(1)} mi, ${(route.duration / 3600).toFixed(2)} h drive`);

  /* cumulative miles along the raw polyline */
  const cum = [0];
  for (let i = 1; i < coords.length; i++)
    cum.push(cum[i - 1] + haversineMi(coords[i - 1], coords[i]));
  const lenMi = cum[cum.length - 1];

  /* resample every quarter mile */
  const STEP = 0.25;
  const nSteps = Math.floor(lenMi / STEP);
  const samples = [];
  let j = 0;
  for (let k = 0; k <= nSteps; k++) {
    const target = k * STEP;
    while (j < cum.length - 2 && cum[j + 1] < target) j++;
    const span = cum[j + 1] - cum[j] || 1e-9;
    const t = (target - cum[j]) / span;
    samples.push([
      coords[j][0] + (coords[j + 1][0] - coords[j][0]) * t,
      coords[j][1] + (coords[j + 1][1] - coords[j][1]) * t,
    ]);
  }

  /* signed degrees of turn per mile (sum of quarter-mile bearing deltas) */
  const bearings = [];
  for (let k = 0; k + 1 < samples.length; k++)
    bearings.push(bearingDeg(samples[k], samples[k + 1]));
  const miles = Math.floor(lenMi);
  const curves = [];
  for (let m = 0; m < miles; m++) {
    let sum = 0;
    for (let q = m * 4; q < (m + 1) * 4 && q + 1 < bearings.length; q++)
      sum += normTurn(bearings[q + 1] - bearings[q]);
    curves.push(sum);
  }
  /* light smoothing so one sharp kink doesn't spike a whole mile */
  const smooth = curves.map((c, i) => {
    const a = curves[Math.max(0, i - 1)], b = curves[Math.min(curves.length - 1, i + 1)];
    return Math.round((a + 2 * c + b) / 4);
  });
  const mags = smooth.map(Math.abs).sort((x, y) => x - y);
  console.log(`  curves deg/mi — median ${mags[Math.floor(mags.length / 2)]}, p90 ${mags[Math.floor(mags.length * 0.9)]}, max ${mags[mags.length - 1]}`);

  /* elevation at every mile post (open-meteo, batches of 90) */
  const milePts = [];
  for (let m = 0; m <= miles; m++) milePts.push(samples[Math.min(m * 4, samples.length - 1)]);
  const elevFt = [];
  for (let off = 0; off < milePts.length; off += 90) {
    const batch = milePts.slice(off, off + 90);
    const lats = batch.map(p => p[1].toFixed(5)).join(',');
    const lons = batch.map(p => p[0].toFixed(5)).join(',');
    const el = await getJSON(`https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lons}`);
    for (const m of el.elevation) elevFt.push(Math.round(m * 3.28084));
    await new Promise(r => setTimeout(r, 1500));
  }
  console.log(`  elevation ft — start ${elevFt[0]}, max ${Math.max(...elevFt)}, end ${elevFt[elevFt.length - 1]}`);

  /* town mileposts: nearest quarter-mile sample */
  const towns = def.towns.map(([name, lat, lon]) => {
    let best = 0, bd = Infinity;
    for (let k = 0; k < samples.length; k++) {
      const d = haversineMi(samples[k], [lon, lat]);
      if (d < bd) { bd = d; best = k; }
    }
    return { mi: Math.round(best * STEP), name, off: +bd.toFixed(1) };
  }).sort((a, b) => a.mi - b.mi);
  for (const t of towns) console.log(`  MP ${String(t.mi).padStart(3)}  ${t.name}${t.off > 4 ? `  (⚠ ${t.off} mi off-route)` : ''}`);

  /* --- real roadside infrastructure from Overpass (one query per route) --- */
  const kx = Math.cos(rad((def.a[1] + def.b[1]) / 2));
  const polyStr = milePts.map(p => `${p[1].toFixed(4)},${p[0].toFixed(4)}`).join(',');
  const osm = await overpass(
    `[out:json][timeout:120];(` +
    `node[highway=motorway_junction](around:130,${polyStr});` +
    `way[waterway~"^(river|canal)$"][name](around:90,${polyStr});` +
    `way[bridge][bridge!=no][highway~"^(motorway_link|trunk|trunk_link|primary|primary_link|secondary|tertiary|unclassified|residential)$"](around:45,${polyStr});` +
    `);out tags geom;`);
  console.log(`  overpass: ${osm.elements.length} elements`);

  const nearestSampleMi = (lat, lon) => {
    let best = 0, bd = Infinity;
    for (let k = 0; k < samples.length; k++) {
      const d = haversineMi(samples[k], [lon, lat]);
      if (d < bd) { bd = d; best = k; }
    }
    return { mi: best * STEP, d: bd };
  };
  /* where does a way's polyline actually cross the route? (null = parallel, not crossing) */
  const crossingMi = geom => {
    for (let i = 0; i + 1 < geom.length; i++) {
      const b1 = [geom[i].lon, geom[i].lat], b2 = [geom[i + 1].lon, geom[i + 1].lat];
      const lo = Math.min(b1[1], b2[1]) - 0.01, hi = Math.max(b1[1], b2[1]) + 0.01;
      const lolo = Math.min(b1[0], b2[0]) - 0.01, lohi = Math.max(b1[0], b2[0]) + 0.01;
      for (let k = 0; k + 1 < samples.length; k++) {
        const a1 = samples[k], a2 = samples[k + 1];
        if (a1[1] < lo && a2[1] < lo || a1[1] > hi && a2[1] > hi) continue;
        if (a1[0] < lolo && a2[0] < lolo || a1[0] > lohi && a2[0] > lohi) continue;
        const t = segCross(a1, a2, b1, b2, kx);
        if (t != null) return (k + t) * STEP;
      }
    }
    return null;
  };

  /* real exits: number + destination, deduped and spaced out */
  let exits = [];
  for (const el of osm.elements) {
    if (el.type !== 'node' || !el.tags || el.tags.highway !== 'motorway_junction') continue;
    const ref = (el.tags.ref || '').split(';')[0].trim();
    const dest = (el.tags['exit_to'] || el.tags.name || '').split(';')[0].trim();
    if (!ref && !dest) continue;
    const { mi, d } = nearestSampleMi(el.lat, el.lon);
    if (d > 0.09 || mi < 2.5 || mi > miles - 3) continue;
    exits.push({ mi: +mi.toFixed(2), ref, name: dest.slice(0, 30) });
  }
  exits.sort((a, b) => a.mi - b.mi);
  const pickedExits = [];
  for (const ex of exits) {
    const last = pickedExits[pickedExits.length - 1];
    if (last && (ex.mi - last.mi < 2.0 || (ex.ref && ex.ref === last.ref))) {
      if (ex.name && !last.name && ex.ref === last.ref) last.name = ex.name;
      continue;
    }
    pickedExits.push(ex);
  }
  exits = pickedExits.slice(0, 48);

  /* real water crossings: must genuinely intersect the route */
  const BIG_RIVERS = /columbia|willamette|sacramento|san joaquin|colorado|snake|cowlitz/i;
  let rivers = [];
  for (const el of osm.elements) {
    if (el.type !== 'way' || !el.tags || !el.tags.waterway || !el.geometry) continue;
    const mi = crossingMi(el.geometry);
    if (mi == null || mi < 2 || mi > miles - 3) continue;
    rivers.push({ mi: +mi.toFixed(2), name: el.tags.name, len: BIG_RIVERS.test(el.tags.name) ? 0.5 : 0.16 });
  }
  rivers.sort((a, b) => a.mi - b.mi);
  rivers = rivers.filter((r, i) => !rivers.slice(0, i).some(o =>
    Math.abs(o.mi - r.mi) < 2.5 && o.name === r.name || Math.abs(o.mi - r.mi) < 0.3)).slice(0, 14);

  /* real overpasses: side roads bridging across the interstate */
  let overpasses = [];
  for (const el of osm.elements) {
    if (el.type !== 'way' || !el.tags || !el.tags.bridge || !el.geometry) continue;
    const mi = crossingMi(el.geometry);
    if (mi == null || mi < 2 || mi > miles - 3) continue;
    overpasses.push({ mi: +mi.toFixed(2), name: (el.tags.name || '').slice(0, 30) });
  }
  overpasses.sort((a, b) => a.mi - b.mi);
  const pickedOv = [];
  for (const ov of overpasses) {
    const last = pickedOv[pickedOv.length - 1];
    if (last && ov.mi - last.mi < 1.1) continue;
    if (rivers.some(r => ov.mi > r.mi - 0.3 && ov.mi < r.mi + r.len + 0.3)) continue;
    pickedOv.push(ov);
  }
  overpasses = pickedOv.slice(0, 44);

  console.log(`  exits ${exits.length}, river crossings ${rivers.length} [${rivers.map(r => r.name).join(', ')}], overpasses ${overpasses.length}`);

  /* display polyline for the atlas: simplified + rounded */
  const geo = rdp(coords, 0.0022).map(([lon, lat]) => [+lon.toFixed(4), +lat.toFixed(4)]);
  console.log(`  geo polyline: ${geo.length} pts`);

  return {
    id: def.id, name: def.name, highway: def.highway, shield: def.shield,
    from: def.from, to: def.to, region: def.region, startHour: def.startHour,
    blurb: def.blurb,
    miles, par: Math.round((miles / 95) * 20) / 20,
    towns: towns.map(({ mi, name }) => ({ mi, name })),
    exits, rivers, overpasses,
    curves: smooth, elevFt, geo,
  };
}

const baked = [];
for (const def of ROUTES) baked.push(await bake(def));

const out =
`/* ============================================================
   REAL ROUTES — actual US interstate geometry, baked from
   OpenStreetMap (via OSRM) + Copernicus DEM elevations.
   GENERATED FILE — edit tools/bake-routes.mjs and re-run:
     node tools/bake-routes.mjs
   curves[m] = signed degrees of heading change in mile m (+ = right)
   elevFt[m] = elevation in feet at milepost m
   geo       = [lon, lat] polyline for drawing the route map
   ============================================================ */

'use strict';

const REAL_ROUTES = ${JSON.stringify(baked, null, 1).replace(/\n {2,}/g, s => s)};
`;

const { writeFileSync } = await import('node:fs');
writeFileSync(new URL('../js/routes.js', import.meta.url), out);
console.log(`\nWrote js/routes.js (${(out.length / 1024).toFixed(0)} KB)`);
