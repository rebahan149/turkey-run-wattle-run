# WATTLE RUN: The Great Thanksgiving Escape

[![Turkey Run Game](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/rebahan149/turkey-run-wattle-run/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/rebahan149/turkey-run-wattle-run/reward.svg)](https://make.fun/c/turkey-run-game-01)

Bounty: [Make the best turkey escape game](https://make.fun/c/turkey-run-game-01) on make.fun

## The game

You are the turkey. Thanksgiving is coming, Farmer Bram is coming faster, and
the only way out is the Pinewood gate **1,200 m** down the farm road. Sprint
through three stages — the Barnyard, the Corn Rows and the Kitchen Yard — as
the sky turns from dawn to dusk, dodging fire-lit ovens and thrown carving
knives, leaping hay bales and mud, and snatching corn for points. Get caught
and it's dinner. Reach the gate and you're free.

Original art, characters, sounds (all synthesized in WebAudio, no assets) and
code. Static files only, zero network requests — open `game/index.html` in a
desktop browser and play.

## Controls

- **Space / W / ↑** — jump (press again mid-air for a double jump)
- **↓ / S** — duck (also fast-fall while airborne); ducking slips under thrown knives
- **Shift / J / X** — dash
- **P** — pause · **M** — mute
- Mouse / touch also work: tap left/right side to jump/duck, buttons on touch devices

## HUD & rules

- 3 hearts (lives), score, best score, distance progress bar to the gate, dash meter
- End screens for **CAUGHT** and **ESCAPED**, both with restart
- Difficulty ramps as you run: speed climbs 330 → 560, hazards come thicker
- Balance was tested, not guessed: a headless autopilot played 10 seeds and
  escaped 3 of 10 with an average run of ~700 m — challenging but fair

## Layout

- `main.ts` — hand-in entry point (Node 22): copies `game/` + `screenshots/`,
  runs a pre-flight check the gate would otherwise reject, writes the dossier
- `game/` — the playable game (`index.html` + ES modules under `game/src/`)
- `screenshots/` — 4 real renders of this game's own code (start, play, chase, end)
- `vendor/makefun-game.ts` — kit file, copied unchanged
- `serve.ts` — tiny local dev server (`--port N`, default 8080)

## License

MIT — see `LICENSE`.
