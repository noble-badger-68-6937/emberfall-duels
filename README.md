# Emberfall Duels — Cards of the Ashen Court

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/noble-badger-68-6937/emberfall-duels/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/noble-badger-68-6937/emberfall-duels/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

An entry for the make.fun bounty
[Make the best card game](https://make.fun/c/best-card-game-20261218-0000).

**Emberfall Duels** is an open-hand card duel against **Mira, the Ash
Seer**. She insists on laying both hands face-up on the lantern-lit table,
so every round is a read: you can see exactly what she is holding, and she
can see yours.

## How to play

- You and Mira each start with **26 life** and a 24-card deck of champions
  from four suits — **Ember**, **Tide**, **Bloom** and wild **Void**.
- Each round you gain energy (3, growing to 7) and commit champions to
  three attuned lanes: **Emberfall**, **Tideglass** and **Bloomspire**.
  A card matching its lane's suit gains **+2 power**; Void is wild (**+1**
  anywhere). One champion per side per lane.
- Cards carry abilities: **Surge** (extra power on its lane), **Guard**
  (softens a lane loss), **Mend** (heal 2), **Hex** (enemy in the lane
  −2 power, even if it arrives later), **Burn** (1 damage to the enemy
  hero) and **Draw**.
- Press **END TURN** and Mira commits her champions, reading your open
  hand. Then the lanes clash: the loser of each lane takes half the power
  difference (rounded up, at most 4) as damage, and the winner takes a
  **lane star**. Tied lanes singe both heroes for 1.
- Snuff Mira's lantern (26 → 0 life) to win. After 8 rounds the higher
  life total wins, with lane stars breaking ties.
- Controls: click a card then a lane, or keys **1–7** to select,
  **Q/W/E** for lanes, **Enter** to end the turn, **M** mute, **R** restart.

Everything is drawn with canvas paths at runtime — card faces, creature
art, portraits and the table itself — with no images, fonts, libraries or
network requests. Sound effects are synthesized with WebAudio.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

To build the hand-in dossier the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots live in `screenshots/`
(`?shot=title|play|win|loss` reproduces each demo state).
