# Emberfall Duels — Cards of the Ashen Court

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/noble-badger-68-6937/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/noble-badger-68-6937/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original open-hand card duel against **Mira, the Ash Seer**, who lays
both hands face-up on the felt. You are the Lantern Keeper: read her
cards, commit your champions to three singing lanes, and keep your
lantern burning brighter than hers.

![The duel table](screenshots/2-duel.jpg)

## How to play

- Both heroes start at **26 life** with 24-card decks and a hand of 5
  (max 7). You draw 2 cards per round after round 1.
- Energy each round is `min(2 + round, 7)` — round 1 gives you 3.
- Commit one champion per lane (**Emberfall**, **Tideglass**,
  **Bloomspire**), then press **END TURN**. Mira commits after you,
  reading the open table, and the lanes clash left to right.
- **Attunement:** a champion on its own suit's lane gains +2 power
  (SURGE gains +2 more); VOID champions are wild, +1 on any lane
  (VOID SURGE +2 total).
- The lane winner deals `min(4, ceil(difference / 2))` damage and
  takes a lane star ★; GUARD softens a loss by 1. An even lane singes
  both heroes for 1.
- Abilities: **SURGE, GUARD, MEND** (heal 2), **HEX** (enemy here −2
  power, or a waiting hex), **BURN** (1 damage), **DRAW**.
- The duel lasts at most **8 rounds**: reduce Mira to 0 life, or finish
  with more life — lane stars break ties, and a dead-even court favours
  the Lantern Keeper.

## Controls

- Mouse: click a card to select it, click a lane to commit it,
  **END TURN** to clash.
- Keys: `1`–`7` select, `Q`/`W`/`E` play to a lane, `←`/`→` cycle
  selection, `Enter`/`Space` end turn (or start/restart), `Esc`
  deselect, `M` mute, `R` restart.

## Run it

```sh
node serve.ts            # then open http://localhost:8080
```

Plain static files, no dependencies, no network: `game/index.html`
plus ES modules under `game/src/` (config, art, audio, engine, render,
main). All art is procedural canvas painting and all sound is WebAudio
synth. Demo states for the entry screenshots: `?shot=title`,
`?shot=play`, `?shot=win`, `?shot=loss`; `?seed=N` seeds a duel.

Build the judge's dossier (copies `game/` + `screenshots/` to `/output`,
or to `$MAKEFUN_OUTPUT_DIR`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see [LICENSE](LICENSE).
