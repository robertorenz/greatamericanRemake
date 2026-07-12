# The Great American Cross-Country Road Race — Remake

A browser remake of the 1985 Activision Commodore 64 classic by Alex DeMeo —
plus **Real Routes**: drive genuine US interstates (Portland→Seattle,
LA→Las Vegas, SF→LA) rebuilt from real map data, with real curves, grades,
exits, bridges, gas stations and landmarks, at 5× real time.

Pure HTML5 Canvas + vanilla JavaScript — no build step, no dependencies,
no asset files. All art is drawn procedurally; all audio is synthesized.

## Quick start

**Play it now: https://robertorenz.github.io/greatamericanRemake/**

Or run it locally:

```
git clone https://github.com/robertorenz/greatamericanRemake.git
```

Then open `index.html` in any modern browser. That's it — nothing to install.

## The game

Race the clock across the United States. Pick one of four races, then plot your
own route city-by-city on the road atlas. Every leg is a pseudo-3D highway run
with traffic, terrain, weather and the law between you and the next checkpoint.

| Race | Route | Default record |
|---|---|---|
| Dixie Dash | Chicago → New Orleans | 9h 30m |
| The Golden Gate Run | San Francisco → Washington DC | 26h |
| Rain City to the Keys | Seattle → Miami | 30h |
| The Great American | Los Angeles → New York | 25h |

Your best times are stored locally (localStorage) and become the new record to beat.

## Real Routes — drive the actual highway

Below the four classic races the title screen offers **Real Routes**: single
point-to-point drives on genuine US interstate geometry, pulled from
OpenStreetMap (via OSRM) with real elevation data (Copernicus DEM) and baked
into the game. Every bend you steer through is a bend that exists on the real
road, every climb is the real grade, and green mileage signs count down real
towns at their true mileposts.

| Route | Highway | Real miles | ≈ Time at the wheel |
|---|---|---|---|
| The Rain Run | Portland → Seattle, I-5 N | 173 | ~20 min |
| Neon Express | Los Angeles → Las Vegas, I-15 N | 270 | ~30 min (finishes after dark) |
| The Valley Runner | San Francisco → Los Angeles, I-5 S | 380 | ~45 min |
| The High Roller | Denver → Las Vegas, I-70 · I-15 | ~750 | ~90 min — over the 11,000-ft Eisenhower summit |
| The Flight Catcher | Colorado Springs → Denver Intl Airport, I-25 | ~90 | ~11 min — the Front Range commute |
| The Yankee Clipper | New York → Boston, I-95 N | ~215 | ~25 min |
| The Lone Star Shot | Dallas → Houston, I-45 S | ~240 | ~28 min |

The Flight Catcher is the most detailed drive: Pulpit Rock and a
**photo-real Garden of the Gods with Pikes Peak behind it** (a CC0
photograph, sky-cut so the game's weather shows through) leaving the
Springs, the Monument Hill summit, Palmer Lake and its hillside star, the
Castle Rock butte and outlet mall, Blucifer rearing on Peña Boulevard — and
the real **I-25 / E-470 split**, where E-470 East to the airport is a
genuine left exit — and now a genuine choice. Normal lane driving stays on
the signed route; steer deliberately out onto the I-25 carriageway at the
split and you've picked the longer way (a modal confirms the switch):
through the Tech Center to the signed **I-225 right exit**, which you must
actually move over and take — sail straight past it and you're headed into
downtown Denver, a 12-minute turnaround. Both roads are real OSRM
geometry; the atlas shows the alternate as a dashed line. Your fuel,
damage and clock carry across the switch.

- **Time runs 5× real speed** (the arcade races run 60×), so the 173-mile
  Portland run takes about 20 real minutes flat out instead of 3 hours.
  The speedometer stays honest: drive at 100 mph and you cover 100 real
  miles per game hour.
- **Real bridges** — the road becomes a bridge deck (water, concrete curbs,
  railings) at every real river crossing, each announced by a name sign:
  the Columbia, the Cowlitz, the Nisqually, the Mojave, the Kern, the
  California Aqueduct… all at their true mileposts.
- **Real numbered exits** — actual `motorway_junction` data: green EXIT
  signs with the real exit numbers, an advance sign a mile out, and a
  ramp that forks off the shoulder (decorative — the race stays on the
  interstate).
- **Real overpasses** — side roads that genuinely bridge the interstate
  appear as concrete overpasses you drive under.
- **Real towns feel like towns** — houses and commercial blocks build up
  within ~1.3 miles of each real town, plus a water tower carrying the
  town's name.
- **Real gas stations** — fuel stops are actual stations from OpenStreetMap
  (`amenity=fuel`) with their real names on the lot's sign board, roughly
  every 9–22 miles where stations really exist (mechanics too) — and where
  they don't, they don't: Baker is still the last gas before the Nevada
  line, and Utah's I-70 services gap is as empty in the game as it is at
  ground truth.
- **Real mountains and altitude** — the HUD shows your live elevation from
  real DEM data. Where the road genuinely climbs, rock cuts wall the inside
  of the bend and distant peaks open up on the valley side; real local
  summits get "ELEV 4,190 FT" signs and steep real descents get yellow
  grade-warning diamonds.
- **Recognizable landmarks at their true mileposts** — the Columbia's green
  steel truss spans (the Interstate Bridge), the Bay Bridge suspension
  towers over open water, the Tacoma Dome, Olympia's Capitol dome, Baker's
  World's-Tallest-Thermometer, the Ivanpah solar towers, Primm's casino
  and coaster at the state line, and the Altamont wind farm.
- The road atlas shows the **true shape of the route** — the Columbia
  crossing, the Cajon Pass switchbacks, the Grapevine — with town mileposts,
  the interstate shield and a scale bar.
- Real terrain: the I-15 climb to Cajon Pass (4,190 ft) and Mountain Pass
  (4,700 ft), the Tejon Pass grade on I-5 — all from real elevation data.
- Departure times are themed: the Neon Express leaves LA at 5 PM so you hit
  the Vegas neon after dark.

To regenerate or add routes: edit `tools/bake-routes.mjs` and run
`node tools/bake-routes.mjs` (writes `js/routes.js`; needs internet).

## Controls

| Key | Action |
|---|---|
| ↑ / W | Accelerate |
| ↓ / S | Brake — keep holding past a stop to reverse (~22 mph) |
| ← → / A D | Steer |
| SPACE or X | Shift LO / HI gear |
| ESC | Pause |
| M | Mute |

## Mechanics (faithful to the spirit of the original)

- **Speed traps** — the radar detector lamp flickers and beeps as you approach a
  parked cruiser. Pass it above 68 mph and you're pulled over: 45 minutes lost.
- **The garage** — 10 cars from exotic to shag-carpet van, each with real
  stat differences (top speed, acceleration, grip, economy) and three with
  perks: a long-range radar detector, off-road toughness, or crash resistance.
  Eight paint colors. Your pick is remembered.
- **Fuel** — flat-out driving roughly halves your range. Signed gas exits
  appear every ~100–135 miles, randomly on the left or the right: blue
  services signs count down and name the side, a long exit apron opens,
  and you stop at the pumps while the race clock keeps running. Missed it?
  Hold ↓ past a stop to reverse. Run dry and you limp at 30 mph.
- **Traffic** — sedans, wagons and semis in three lanes. They weave in their
  lanes and change lanes every few seconds; rear-end one and you spin out.
  Miss a gas exit? The speedometer turns blue in reverse — back up to the pumps.
- **Cornering** — centrifugal force grows with the square of your speed: a tight
  curve taken flat out throws you onto the shoulder, so brake or drop to LO.
  Road crown and crosswind also drift the car on straights — keep your hands on
  the wheel. Both get meaner in rain and snow.
- **Day/night cycle** — 1 real second = 1 game minute. Night shrinks visibility
  to your headlights.
- **Regional weather** — rain, sleet and snow (each cutting grip, throttle
  and top speed harder than the last, with random hydroplane/ice slides at
  speed), plus coastal fog (short sight lines). Snow and sleet reach the
  northern plains and eastern seaboard, not just the mountains. The forecast
  shown on the atlas is the weather you'll get.
- **Damage** — potholes and road debris litter the highway; hitting them (or
  crashing, or hammering the shoulder) racks up damage that bleeds away your
  top speed, down to a 35 mph limp at 100%. Past ~25% the alignment is bent:
  the car pulls to one side and sits visibly crooked, worse the faster you go
  and the more beat up it gets — until a mechanic straightens it out. Mechanic exits — signed in blue
  with a wrench, left or right like gas exits — fix you up while the clock
  runs. City pit stops repair fully.
- **Minimap** — the strip under the windshield shows the whole leg: miles
  done and to go, plus every gas (red) and mechanic (blue) exit ahead.
- **City approaches** — every one of the 23 cities has its own hand-drawn
  skyline with real landmarks (the Gateway Arch, Space Needle, twin towers,
  Golden Gate, Vegas neon, the Washington Monument, Mt. Hood…). It appears
  as a speck on the horizon ~38 miles out and slowly grows until you drive
  in past it at the city-limit banner.
- **Route strategy** — legs differ in length, terrain, curviness and weather
  odds. The shortest path isn't always the fastest.
- Each city stop costs a fixed 15-minute pit stop and tops off the tank.

## Project layout

```
index.html            screens, HUD, modal root
css/style.css         highway-sign / road-atlas theme
js/data.js            cities, highways, races, regions, map outline
js/routes.js          baked real-route data (generated — do not hand-edit)
js/game.js            pseudo-3D engine, procedural sprites, race logic, audio synth
tools/bake-routes.mjs fetches real road geometry + elevation and bakes js/routes.js
```

All art is drawn procedurally on offscreen canvases; all audio is synthesized
with WebAudio. There are no asset files.

## Data & credits

Real-route data in `js/routes.js` is derived from:

- **[OpenStreetMap](https://www.openstreetmap.org/copyright)** contributors
  (© OpenStreetMap, [ODbL](https://opendatacommons.org/licenses/odbl/)) —
  road geometry via the [OSRM](https://project-osrm.org/) demo server, plus
  exits, bridges, waterways and gas stations via the
  [Overpass API](https://overpass-api.de/).
- **[Open-Meteo](https://open-meteo.com/)** elevation API
  (Copernicus DEM GLO-90, © European Union), with
  [OpenTopoData](https://www.opentopodata.org/) (SRTM 90m) as fallback.
- Photo-real landmark sprites (`js/photos.js`, pipeline in
  `tools/bake-photos.mjs`) are processed from free-licensed Wikimedia
  Commons photographs — skies removed, hazed into the distance:
  - Garden of the Gods / Pikes Peak: "Cosprings.jpg" (CC0)
  - Pulpit Rock: "Pulpit Rock from University Village Colorado -
    panoramio.jpg" (CC BY-SA 3.0)
  - Palmer Lake: "Palmer Lake, Colorado, general view.JPG" (CC BY 4.0)
  - The Castle Rock: "Castle Rock, Colorado (3128934901).jpg" (CC BY 2.0)
  - Tacoma Dome: "Tacome Dome looking south from D & Dock.jpg" (Public domain)
  - Primm casino: "Primm, Nevada (2).jpg" (CC BY-SA 2.0)
  - Ivanpah solar: "Ivanpah Solar Power Facility from Nipton Rd.png" (CC BY-SA 4.0)
  - Altamont wind farm: "Altamont Pass Wind Turbines (22987679213).jpg" (Public domain)
  - Baker thermometer: "Thermometer Baker California, 2019.jpg" (CC BY-SA 4.0)

  The Washington State Capitol, the outlet mall and the Blue Mustang stay
  hand-drawn (the Mustang is a copyrighted sculpture — photographs of it
  are derivative works, so the game keeps its own stylized homage).

Station and place names appear as factual map data. Re-bake with
`node tools/bake-routes.mjs` (needs internet).

---

*A fan tribute. Not affiliated with Activision.*
