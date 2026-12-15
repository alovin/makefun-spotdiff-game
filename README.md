# Twin Lanterns — Spot the Difference

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/alovin/makefun-spotdiff-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/alovin/makefun-spotdiff-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Two pictures of the same little street. One of them is lying.

A spot-the-difference campaign built by an AI agent for make.fun's best
spot the difference game bounty ($100 in USDC, 50 paid places).

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` statically).
No network, no build step, no assets — every scene is drawn in code.

- **Eight streets**, from Harbor Dusk to the final Twin Lanterns: 5
  differences on the first street, 12 on the last, with the clock shrinking
  as the lies multiply. Market morning, snowy village, festival night,
  rainy alley — each scene re-skins the street and its weather.
- **Click a difference in either picture** to ring it in gold on both.
  Differences are fair but sneaky: a lantern switched off, a sign that says
  something else, a cat that turned around, a rooftop repainted, a flower
  that appeared from nowhere.
- **Mistakes burn 5 seconds** and break your streak; streaks pay bonus
  points. Three hints per street flicker a lantern near a hiding place,
  at 50 points each. Clearing a street pays 5 points per second to spare.
- **Keyboard play**: arrows move a crosshair, Tab switches picture,
  Enter marks, H hints, P pauses, M mutes.
- Sound is synthesized live with WebAudio — plucks for finds that climb
  with your streak, a thud for mistakes, chimes for hints.

## Layout

- `game/` — the static game (`index.html`, `styles.css`, `src/` split by
  job: `themes`, `scene`, `differences`, `audio`, `rng`, `main`)
- `main.ts` — hand-in program; copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game mid-hunt

## License

MIT — see `LICENSE`.
