[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bagusin03/best-fishing-game/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bagusin03/best-fishing-game/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

# Dawnwater Ledger

A complete, original fishing game for the make.fun **Make the best fishing game** bounty.
It runs offline in a desktop browser from static files — no network request, no library,
no audio or image files: every fish is drawn from its species table and every sound is
synthesised with WebAudio.

The old pier needs 850 coins of repairs and the ledger gives you **three days** to earn
them. Fish the **Reed Shallows** at dawn, the **Stone Deep** under the cliffs, or the
**Lantern Pier** after dark — twelve species keep their own hours, depths and favourite
baits, from the humble Sun Perch to the First-Light Leviathan. Every catch is weighed,
priced and written into the day ledger; spend the takings in the tackle shop on rods,
reels, line and charms, and fill the species ledger page by page.

## How to play

- **1 / 2 / 3** — choose a spot (travelling costs daylight)
- **Q / E** — change bait: bread crumb, garden worm, silver minnow, glow grub
- **Hold SPACE or mouse** — charge the cast, release to throw
- **SPACE / click** — strike, but only on the big dip and the **!**; a nibble is a trap
- **Hold** to reel, **ease off** when the fish telegraphs its surge, **A / D** to lean
  against the run — keep tension in the green: bar-taut snaps the line, slack shakes the hook
- **B** — tackle shop & species ledger · **M** — sound · **R** — restart

The HUD always shows the day, hour and light, your coins, the catch count, the pier-fund
progress and the day ledger — what today was worth, fish by fish.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Screenshots are staged by an
autopilot that plays the real game to the named moment (`game/index.html?shot=reel&seed=3`,
also `bite`, `shop`, `catch`); the same seed always gives the same frame.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/src/config.js` — spots, baits, gear and the twelve species
- `game/src/world.js` — the deterministic simulation: cast, bite, fight, economy
- `game/src/render.js` — sky, cutaway lake, pier, angler and line
- `game/src/fish-art.js` — each species drawn from its table entry
- `game/src/hud.js` — ledger, meters, shop and cards
- `game/src/audio.js` — synthesised water, bites, surges and coin chimes
- `game/src/shots.js` — the screenshot autopilot
- `game/src/main.js` — boot, keyboard/mouse input, fixed-step loop

MIT licensed. Built for [make.fun](https://make.fun/c/best-fishing-game-20261213-1200).
