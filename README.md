# Dawn at Kilnwater

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Albertard/makefun-fishing-game-13des/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Albertard/makefun-fishing-game-13des/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original one-day fishing game for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).
Static files, no network: open `game/index.html` in a desktop browser, or run
`node serve.ts` and visit http://localhost:8080.

## The day

You fish Kilnwater from 06:00 to 19:00. Three waters — Reed Shallows, Stone
Jetty, Deep Kiln Pool — hold different fish at different hours, and eight
species answer to different baits: ember dace at dawn, trout before midday,
pike by the stones, a silt catfish and the old kiln sturgeon in the deep
pool, and the lantern koi that only rises when the light goes amber.

- **Cast** — hold Space or the mouse to charge, release to cast (1/2/3 picks
  the spot, B cycles owned bait).
- **Read the bite** — nibbles dip the bobber before the true strike; strike
  fast for a perfect hook.
- **Play the fish** — hold to reel, keep line tension in the green band,
  steer with A/D against its run, and release when it surges or the line
  snaps.
- **Log & shop (L)** — every catch is counted and logged with time, weight
  and worth; sell the basket at the Kilnwater Stall and buy better rods,
  lines and baits that change the cast and the fight.

## Layout

- `game/` — the playable game (`index.html` + `src/` modules: config, world,
  render, audio, random, main)
- `screenshots/` — real renders of the game
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with `vendor/makefun-game.ts`
- `serve.ts` — local play-test server; `shots.json` — screenshot staging

MIT licensed. All art is drawn in code; all sound is synthesized.
