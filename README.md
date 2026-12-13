# Lanternlight Angler

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/caobaonb/lanternlight-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/caobaonb/lanternlight-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A cozy, complete fishing game that plays offline in a desktop browser.
Built for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

![Lanternlight Angler cover](screenshots/1-reel.jpg)

## Play

Open `game/index.html` in Chrome, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
# then visit http://localhost:8080
```

No network requests, no build step, no libraries — plain HTML, CSS and
ES modules, with all art drawn on canvas and all sound synthesized.

## How it plays

- **Cast with intent.** Hold SPACE (or press and hold) to charge, release to
  cast. Short casts land in the shallows, long casts in the deep — different
  species live in each zone.
- **Read the bite.** Small bobber dips are nibbles; striking early scares the
  fish. The real bite dives the bobber with a splash and a **!** — strike then.
- **Play the fish.** Hold to reel, keep line tension in the green to drain
  its stamina, and release when it runs or the line snaps.
- **A day worth counting.** Every catch is logged with size, price, spot and
  time; sell the creel, buy rods and bait, unlock new spots.
- **Depth.** 24 original species across 4 spots (Willow Pond, Misty River,
  Moon Lake, Coral Coast), biting by zone, hour and weather; dawn, day, dusk
  and night palettes; rain and wind; a field guide, quests, levels and a
  save in your browser.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page, styles, panel skeleton |
| `game/src/data.js` | Fish, spots, gear, weather, quests catalogue |
| `game/src/state.js` | Game state, economy, saving |
| `game/src/fishing.js` | Cast → bite → reel state machine |
| `game/src/render.js` | Canvas scene: sky, water, angler, fish, HUD |
| `game/src/ui.js` | Catch log, shop, field guide, quests, catch card |
| `game/src/audio.js` | Synthesized sound effects |
| `game/src/main.js` | Input, frame loop, screenshot scenes |
| `main.ts` | Hands the game in: copies files, writes the dossier |
| `vendor/makefun-game.ts` | make.fun kit library, unchanged |

## License

MIT — see `LICENSE`.
