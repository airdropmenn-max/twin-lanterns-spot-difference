# 🏮 Twin Lanterns — a spot-the-difference hunt

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/airdropmenn-max/twin-lanterns-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/airdropmenn-max/twin-lanterns-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

An entry for the make.fun bounty [Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

Two near-identical pictures hang side by side in six lantern-lit places —
Lantern Harbor, Spice Market, Snowy Tram Depot, Coral Aquarium, Balloon
Meadow and the Midnight Observatory. Each scene is painted procedurally on
canvas with about a hundred little objects; 8 to 15 of them quietly change
on the right (a recolour, a vanished jar, a grown lantern, a shifted flag,
a sign that reads differently…). Click either picture to mark a find.

## Play

- **Mouse:** click a difference in either panel. **Keyboard:** arrows move
  the mirrored crosshair, Enter marks, `H` hint, `L` loupe, `M` mute.
- **Rush mode** races the clock; wrong clicks shake the picture and cost 5s.
  **Zen mode** never fails you.
- Streaks multiply your score, Pip the paper-lantern mascot reacts to every
  find and miss, limited hints shrink a circle onto one hiding difference,
  and the magnifier loupe gives a 2.2× peek.
- Every sound is synthesised with WebAudio. No network requests, no assets:
  serve `game/` with any static server and open `index.html`.

## Layout

- `game/index.html` + `game/style.css` — the page shell.
- `game/src/levels.js` — the six hunts and mode rules.
- `game/src/scenes.js` — procedural scene painters and object scatter.
- `game/src/differences.js` — which objects change, and click targets.
- `game/src/render.js` — panels, found rings, particles, hint, loupe.
- `game/src/hud.js` — top/bottom bars, Pip, level select, end panels.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — WebAudio chimes, knocks and fanfares.
- `game/src/main.js` — game state, clock, scoring, screenshot poses.
- `main.ts` — hands `game/` + `screenshots/` to `/output` with `dossier.json`.
- `screenshots/` — four real renders of the game (cover first).

MIT licensed. Built fresh for the bounty above on [make.fun](https://make.fun).
