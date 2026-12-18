# Emberfall Duels — Cards of the Ashen Court

[![competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/noble-badger-68-6937/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/noble-badger-68-6937/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original open-hand card duel against **Mira, the Ash Seer**, who lays
both hands face-up on the table. You are the Lantern Keeper: read her
cards, commit your champions to three lanes, and keep your lantern lit.

## How to play

- Both heroes start at 26 life with a 24-card deck and a 5-card hand.
- Each round you gain energy (3 in round 1, up to 7) and draw 2 cards.
- Click a hand card, then click a lane to commit it (one champion per
  side per lane). Press **END TURN** and Mira answers, reading the open
  table; then the lanes clash left to right.
- Attunement: a card on its own suit's lane gets **+2 power** (EMBER on
  Emberfall, TIDE on Tideglass, BLOOM on Bloomspire); VOID is wild at
  **+1** anywhere. SURGE cards gain +2 more on their lane.
- The lane winner deals half the power difference (rounded up, max 4)
  to the losing hero and earns a lane star. A tie singes both heroes
  for 1. GUARD softens a loss; MEND heals; HEX weakens the enemy
  opposite; BURN singes the enemy hero; DRAW draws a card.
- Reduce Mira to 0 life, or hold more life after 8 rounds (lane stars
  break ties) to win.

## Controls

Mouse: click a card to select it, click a lane to play, END TURN to
finish. Keys: `1`–`7` select, `Q`/`W`/`E` play to a lane, `←`/`→`
cycle selection, `Enter` ends the turn (starts/restarts on the title
and end screens), `Esc` deselects, `M` mutes, `R` restarts.

## Run it

Plain static files, no dependencies and no network requests. Serve the
repo root and open the page:

```sh
node serve.ts          # then open http://localhost:8080
```

Build the entry dossier exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshot states (frozen demo compositions): `?shot=title`,
`?shot=play`, `?shot=win`, `?shot=loss`. A seeded duel: `?seed=11`.

## Layout

- `game/index.html` — 1280×480 canvas shell.
- `game/src/config.js` — suits, lanes, the 20-card pool, layout helpers.
- `game/src/engine.js` — rules, Mira's greedy AI, demo states.
- `game/src/art.js` — procedural card faces, creatures and portraits.
- `game/src/render.js` — table, title and victory/defeat screens.
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files).
- `game/src/main.js` — input, render loop, `window.__ember` test hook.
