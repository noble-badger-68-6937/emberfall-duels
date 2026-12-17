// Emberfall Duels — entry point: canvas loop, mouse + keyboard input,
// demo-shot states (?shot=title|play|win|loss) and a playtest hook.
import { W, H, LANES, LANE_W, LANE_Y, LANE_H, handLayout, END_TURN_BTN, PLAY_BTN, AGAIN_BTN } from './config.js';
import { Game } from './engine.js';
import { render } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = new Game();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const frozen = !!shot;
if (shot) game.demo(shot === 'play' ? 'play' : shot);
if (params.get('seed')) game.start(Number(params.get('seed')));

let startTime = performance.now();
function frame(now) {
  const t = frozen ? 3.25 : (now - startTime) / 1000;
  if (!frozen) game.tick(1 / 60);
  render(ctx, game, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function laneAt(p) {
  for (let li = 0; li < 3; li++) {
    if (p.x >= LANES[li].x && p.x <= LANES[li].x + LANE_W && p.y >= LANE_Y && p.y <= LANE_Y + LANE_H) return li;
  }
  return -1;
}

function handAt(p) {
  const slots = handLayout(game.player.hand.length, 'player');
  for (let i = slots.length - 1; i >= 0; i--) {
    const s = { ...slots[i], y: slots[i].y - (i === game.selected ? 16 : 0) };
    if (inside(p, s)) return i;
  }
  return -1;
}

function selectCard(i) {
  if (game.phase !== 'player' || i < 0 || i >= game.player.hand.length) return;
  const card = game.player.hand[i];
  if (card.cost > game.player.energy) {
    game.message = `${card.name} costs ${card.cost} — you have ${game.player.energy} energy.`;
    sfx.error();
    return;
  }
  game.selected = game.selected === i ? -1 : i;
  if (game.selected >= 0) {
    game.message = `${card.name} (${card.cost} energy, ${card.power} power) — choose a lane.`;
    sfx.select();
  }
}

function tryPlayLane(li) {
  if (game.phase !== 'player' || li < 0) return;
  if (game.selected < 0) {
    game.message = 'Pick a card from your hand first.';
    sfx.error();
    return;
  }
  if (game.lanes[li].player) {
    game.message = `${LANES[li].name} already holds your champion this round.`;
    sfx.error();
    return;
  }
  game.playCard('player', game.selected, li);
}

canvas.addEventListener('pointermove', (event) => {
  const p = toGameCoords(event);
  game.hover = handAt(p);
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toGameCoords(event);
  if (game.phase === 'title') {
    if (inside(p, PLAY_BTN)) game.start();
    return;
  }
  if (game.phase === 'win' || game.phase === 'loss') {
    if (inside(p, AGAIN_BTN)) game.start();
    return;
  }
  if (game.phase !== 'player') return;
  if (inside(p, END_TURN_BTN)) { game.endTurn(); return; }
  const hi = handAt(p);
  if (hi >= 0) { selectCard(hi); return; }
  const li = laneAt(p);
  if (li >= 0) tryPlayLane(li);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (key === 'r') { game.start(); return; }
  if (game.phase === 'title') {
    if (key === ' ' || key === 'enter') { event.preventDefault(); game.start(); }
    return;
  }
  if (game.phase === 'win' || game.phase === 'loss') {
    if (key === ' ' || key === 'enter') { event.preventDefault(); game.start(); }
    return;
  }
  if (game.phase !== 'player') return;
  if (key >= '1' && key <= '7') selectCard(Number(key) - 1);
  else if (key === 'q') tryPlayLane(0);
  else if (key === 'w') tryPlayLane(1);
  else if (key === 'e') tryPlayLane(2);
  else if (key === 'arrowleft' || key === 'arrowright') {
    const n = game.player.hand.length;
    if (!n) return;
    const cur = game.selected < 0 ? 0 : game.selected;
    selectCard((cur + (key === 'arrowright' ? 1 : -1) + n) % n);
  } else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    game.endTurn();
  } else if (key === 'escape') {
    game.selected = -1;
  }
});

// Playtest / automation hook (also handy in the browser console).
window.__ember = {
  game,
  state: game,
  start: (seed) => game.start(seed),
  selectCard,
  tryPlayLane,
  endTurn: () => game.endTurn(),
  // Greedy auto-player used by the headless playtest: commit the best
  // affordable card to its best lane until nothing playable remains.
  autoPlayRound() {
    let guard = 0;
    while (guard++ < 6) {
      let best = null;
      game.player.hand.forEach((card, hi) => {
        LANES.forEach((lane, li) => {
          if (!game.canPlay('player', hi, li)) return;
          const mine = card.power + (card.suit === lane.suit ? 2 : card.suit === 'void' ? 1 : 0);
          const theirs = game.lanes[li].opp ? game.lanes[li].opp.power : 0;
          const value = mine * 1.6 - card.cost * 0.5 + (mine > theirs ? 4 : -2);
          if (!best || value > best.value) best = { hi, li, value };
        });
      });
      if (!best || best.value <= 0) break;
      if (!game.playCard('player', best.hi, best.li)) break;
      if (game.phase === 'win' || game.phase === 'loss') break;
    }
  },
};
