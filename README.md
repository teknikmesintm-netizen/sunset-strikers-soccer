[![make.fun · sunset-strikers-soccer](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=sunset-strikers-soccer)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/teknikmesintm-netizen/sunset-strikers-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=sunset-strikers-soccer)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/teknikmesintm-netizen/sunset-strikers-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=sunset-strikers-soccer)

# Sunset Strikers — Golden Hour Cup

A 5-a-side soccer game played at golden hour, in a desktop browser, from static
files with no network request. You are **Ari #10**, the Ember captain, against
Azure FC, under floodlights and a waving crowd.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080).

- **WASD / arrow keys** — move Ari
- **SPACE** — shoot at goal
- **P** — pass to a team-mate
- **SHIFT** — sprint
- **ENTER** — kick off from the title screen
- **R** — play again after full time

## The match

- 90 seconds on the clock, shown as 0'–90' on the scoreboard.
- Level at full time? Golden-goal overtime: the next goal wins.
- Your team-mates and the Azure side are driven by the same AI: keepers hold
their line and rush loose balls, defenders press the carrier, carriers dribble
at goal, shoot in range, and pass when closed down.
- Goals bring a confetti burst and a GOAL! banner with the scorer's name.

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
`/output` and writes `dossier.json`.
- `game/index.html` + `game/src/` — the game: `config.js` (tuning and palette),
`world.js` (match simulation, physics, AI), `render.js` (stadium, pitch,
players, HUD), `input.js`, `sound.js` (synthesised whistle, kicks and cheers),
`shots.js` (deterministic screenshot scenes), `main.js` (boot and loop).
- `shots.json` — the four screenshot scenes and their seeds.
- `screenshots/` — four real renders of the game's own code: title, open play,
goal celebration, full time.
- `vendor/makefun-game.ts` — the make.fun library, copied from the kit unchanged.

## Screenshots

1. `1-start.jpg` — title screen over the kick-off formation.
2. `2-play.jpg` — open play at 23', ball at the captain's feet.
3. `3-goal.jpg` — Ari #10 scores for Ember, 1–0, confetti over the Azure goal.
4. `4-end.jpg` — full time: Ember 3 — 4 Azure.

## License

MIT — see `LICENSE`.
