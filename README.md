# Lumen

You are a small glowing jellyfish. Ines, a cave diver, keeps getting lost in flooded caves, and she can't see the way out. You can. Lead her up to the surface light before her gas runs out, across ten dives.

A ten-level browser game: pixel art with a 16-color dithered palette, dynamic lighting, procedural animation and a follower AI that reacts to what the diver can actually see. Synthesised sound, star ratings, saved progress, and desktop and phone controls. Plain HTML, CSS and JavaScript, with no build step, no asset files and no dependencies at runtime.

## Play

Open `public/index.html` in a browser, or serve it:

```sh
npm start          # python3 -m http.server 8080, then open http://localhost:8080
```

| | Desktop | Phone (landscape) |
|---|---|---|
| Guide Lumen | Move the mouse | Tilt the phone (level = how you held it at Dive; Recenter resets), or drag anywhere like a trackpad. Android starts on Tilt, iPhone/iPad on Drag; switch in Settings → Game |
| Pulse (costs 2 glow) | Click or Space | Quick tap anywhere, a second-finger tap, or the Pulse button |
| Pause | Esc, P or the button at the top | The button at the top. Switching apps pauses too |

A faint ring around Lumen carries a small arrowhead that points where you're steering. It fades once you've held one direction for a moment and comes back when you turn. In drag mode a faint dot also marks the spot Lumen is heading for.

Motion permission: the game asks only when you start a dive with Tilt selected (or pick Tilt in Settings), at most once per page load. If permission is refused it switches to Drag and stops asking. iPhones forget this permission on every page load, whichever browser you use, which is why they start on Drag.

The game fills the whole screen at any shape: it draws a low-res picture 225 px tall (180 on phones and tablets, so everything is bigger there) and widens or narrows the view of the cave to match the screen, between 5:4 and 12:5; beyond that you get thin black bars. On a phone or tablet held upright, the game turns itself a quarter turn so it is always landscape, whatever the rotation lock says.

## Game structure

- **Main menu:** Continue / New dive, Levels, How to play, Settings, over the cave in the background.
- **Level select:** a card per level with its hazard, lock state, best stars, time and gas. Clearing a level unlocks the next.
- **Briefing → dive → results:** results show 1–3 stars by gas left, time, gas, and new bests. Losing offers Try again.
- **Pause menu:** Resume, Restart, Settings, Levels, Main menu.
- **Ending:** after level 10, with your star total.
- **Settings**, in three tabs:
  - *Audio:* separate Music, Sound effects and Water ambience volumes.
  - *Video:* brightness, retro dithering on/off, sharp or smooth pixels, damage flash on/off, full screen.
  - *Game:* vibration, steering (tilt/drag) and tilt sensitivity on phones; reset progress.

Stars: ★ for surfacing, ★★ and ★★★ for surfacing with at least this much gas left:

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| ★★ | 15% | 15% | 20% | 15% | 10% | 20% | 15% | 20% | 15% | 20% |
| ★★★ | 35% | 35% | 45% | 35% | 30% | 40% | 35% | 40% | 35% | 45% |

Unlocks, best results and settings are saved in the browser's localStorage under `lumen.save.v2`.

Sound is generated with the Web Audio API (no files), on three channels: **music** (slow D-minor pad chords with sparse echoing bell notes, endlessly varied), **sound effects** (pulse, bubbles, bite, air, deco chime, low-gas heartbeat, win/lose stings) and **water** (the cave's ambience and the surge rumble). It starts on the first button press, as browsers require.

## Levels

| # | Level | New challenge |
|---|---|---|
| 1 | The Cut Line | Stay in sight. Out of sight, Ines panics and breathes fast. Air pocket in the ceiling. |
| 2 | Silt Hall | Fast kicking near the silt floor raises clouds that block her view. She freezes until it settles. Lead high and slowly. |
| 3 | The Siphon | The current pulls down the shaft and surges every 12 s. Shelter in side pockets. The air bell is close to essential. |
| 4 | Lantern Eaters | Angler lures. If a lure is closer than Lumen, Ines swims to it until Lumen comes close. Pulsing near a lure makes it retract. |
| 5 | The Long Ascent | Two decompression stops, where she won't rise past the amber line until she has waited in sight, plus silt, a lure and a current. |
| 6 | Bell Chain | Nearly out of gas and breathing hard: hop from air bell to air bell across silty valleys. |
| 7 | The Gallery | Three huge open halls with anglers on every wall. No tunnel walls to steer by. |
| 8 | Undertow | A long current flowing back toward the start; the only shelters are pockets with silt floors. Two air bells. |
| 9 | The Labyrinth | A maze: every early climb toward the light is a dead end (lures in some, an air bell in one). The way out goes down first. |
| 10 | Last Light | The finale at 120 m: silt, a lure, the pull, a lure hall, two air bells and three deco stops. |

Levels 6–10 add no new mechanics, only new combinations of the ones above.

## Project layout

```
public/             the site: this folder is all that gets deployed
  index.html        markup: canvas, HUD, overlay card, buttons
  css/style.css     layout and HUD styling (sizes in container units, so it scales with the frame)
  favicon.svg
  js/game.js        everything else, in one file:
                      palette + dithering     16-color LUT and Bayer dither applied to every frame
                      LEVELS                  level data: tunnel ops, air pockets, silt zones, currents, lures, deco stops, text
                      buildLevel()            carves the cave grid, bakes rock/background canvases, precomputes the current field
                      update()                Lumen physics, diver AI (sight, panic, lures, deco, silt, current), gas
                      render()                world, light buffer (multiplied), sprites, then quantize()
                      save data / sound       localStorage record; Web Audio synth: SND.* effects, music scheduler, water bed
                      screens                 main menu, level select, briefing, pause, results, settings, how to play, ending
                      input / tilt            mouse absolute, touch drag, deviceorientation steering
tools/              Playwright scripts for testing and balancing (not shipped)
```

### Level format

Each level in `LEVELS` (in `public/js/game.js`) builds its cave from a list of `ops`, applied in order:

- `['t', points, radius, wobble]` carves a tunnel along a spline. The first one is the main route.
- `['c', x, y, r]` carves a round chamber.
- `['f', x, y, r]` fills rock back in, for example a low ceiling.

The other fields are optional: `airs`, `silt` zones, `currents` (`pts` in the flow direction, `r`, strength `s`), `lures` (`[lureX, lureY, bodyX, bodyY]`) and `stops` (`[x, ceilingY, seconds]`). `seed` makes the rock texture and decoration reproducible.

## Testing and balancing

The scripts need Playwright with Chromium (`npm install`, then `npx playwright install chromium` if you don't already have a browser).

```sh
npm test                               # every check below (menu flow, phone layout, refresh rate, touch, tilt, bot playthrough)
node tools/playtest.js 0,1,2,3,4,5,6,7,8,9 surge,air  # bot plays each level; prints time, gas left, panic/swept/lured time
node tools/playtest.js 1 sloppy        # a careless bot: leads low and far ahead, never pulses
node tools/playtest.js 0,1 noair,inf   # skip air pockets / unlimited gas, to measure raw route time
node tools/menu-flow-test.js           # clicks through every screen, checks saves; screenshots in tools/out/
npm run map                            # top-down PNGs of each level in tools/out/ (current = cyan, lures = magenta, deco = yellow)
```

`public/js/game.js` exposes `window.__lumen` (state, `update`, `intro`, `play`, `pause`, `save`, …) so the tools can drive the simulation headlessly.

The bot steers along a distance field that keeps to the middle of the tunnel, waits out surges in calm side pockets, and refills at air pockets ahead of it. Without air pockets it finishes level 1 with about 16% gas, levels 2, 4, 7, 8 and 9 with 22–30%; levels 3, 5, 6 and 10 need their air.

## Deploy

Live at **https://lumen.akpsan.workers.dev**, a Cloudflare Worker connected to this repository with Workers Builds. Every push to `main` runs `npx wrangler deploy`, which uploads `public/` as static assets as configured in `wrangler.jsonc`. There is no build step.

To deploy by hand instead: `npx wrangler deploy` (after `npx wrangler login`).

It's a plain static site, so any static host also works: point it at the `public/` folder.
