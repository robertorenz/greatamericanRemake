# The Great American Cross-Country Road Race — Remake

A browser remake of the 1985 Activision Commodore 64 classic by Alex DeMeo.
Pure HTML5 Canvas + vanilla JavaScript — no build step, no dependencies.

**To play: open `index.html` in any modern browser.**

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
index.html      screens, HUD, modal root
css/style.css   highway-sign / road-atlas theme
js/data.js      cities, highways, races, regions, map outline
js/game.js      pseudo-3D engine, procedural sprites, race logic, audio synth
```

All art is drawn procedurally on offscreen canvases; all audio is synthesized
with WebAudio. There are no asset files.

---

*A fan tribute. Not affiliated with Activision.*
