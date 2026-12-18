// Emberfall Duels entry point: canvas loop, mouse + keyboard input,
// ?shot= demo states for screenshots, ?seed= for seeded duels, and
// the window.__ember hook the headless playtest drives.

import { W, H, BUTTONS, LANES, handLayout, inRect } from './config.js';
import { Game } from './engine.js';
import { render } from './render.js';
import { toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));

const game = new Game();
if (shot) {
  game.demo(shot);
} else if (Number.isFinite(seedParam) && seedParam > 0) {
  game.reset(seedParam);
}

// Screenshots freeze the ember drift so shots are reproducible.
const frozen = shot ? 3.25 : null;
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) game.tick(dt);
  render(ctx, game, frozen !== null ? frozen : now / 1000);
  if (status) status.textContent = game.message;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function startDuel() {
  const seed = Number.isFinite(seedParam) && seedParam > 0
    ? seedParam
    : Math.floor(Math.random() * 1e9) + 1;
  game.start(seed);
  sfx.turn();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

// END TURN button rect (below the energy gems in the right rail).
const endTurnRect = BUTTONS.endTurn;

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = canvasPos(event);
  game.hover = -1;
  if (game.phase !== 'player') return;
  handLayout(game.player.hand.length, 'player').forEach((rect, i) => {
    if (inRect(x, y, rect)) game.hover = i;
  });
});

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = canvasPos(event);
  if (game.phase === 'title') {
    if (inRect(x, y, BUTTONS.play)) startDuel();
    return;
  }
  if (game.phase === 'win' || game.phase === 'loss') {
    if (inRect(x, y, BUTTONS.again)) startDuel();
    return;
  }
  if (game.phase !== 'player') return;
  if (inRect(x, y, endTurnRect)) {
    game.endTurn();
    return;
  }
  const handRects = handLayout(game.player.hand.length, 'player');
  for (let i = 0; i < handRects.length; i++) {
    const rect = { ...handRects[i], y: handRects[i].y - (i === game.selected ? 16 : 0) };
    if (inRect(x, y, rect)) {
      game.selectCard(i);
      return;
    }
  }
  for (let l = 0; l < LANES.length; l++) {
    if (inRect(x, y, LANES[l])) {
      game.tryPlayLane(l);
      return;
    }
  }
  game.selected = -1;
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'm' || key === 'M') {
    toggleMute();
    game.message = isMuted() ? 'Sound muted. Press M to unmute.' : 'Sound on.';
    return;
  }
  if (game.phase === 'title' || game.phase === 'win' || game.phase === 'loss') {
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      startDuel();
    }
    return;
  }
  if (key === 'r' || key === 'R') {
    startDuel();
    return;
  }
  if (game.phase !== 'player') return;
  if (key >= '1' && key <= '7') {
    game.selectCard(Number(key) - 1);
  } else if (key === 'q' || key === 'Q') {
    game.tryPlayLane(0);
  } else if (key === 'w' || key === 'W') {
    game.tryPlayLane(1);
  } else if (key === 'e' || key === 'E') {
    game.tryPlayLane(2);
  } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
    event.preventDefault();
    const n = game.player.hand.length;
    if (n === 0) return;
    const dir = key === 'ArrowRight' ? 1 : -1;
    let next = game.selected < 0 ? (dir > 0 ? 0 : n - 1) : game.selected;
    for (let step = 0; step < n; step++) {
      next = (next + dir + n) % n;
      if (game.player.hand[next].cost <= game.player.energy) break;
    }
    game.selected = -1;
    game.selectCard(next);
  } else if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    game.endTurn();
  } else if (key === 'Escape') {
    game.selected = -1;
    game.message = 'Selection cleared.';
  }
});

// Playtest / debugging hook.
window.__ember = {
  game,
  state: () => game.phase,
  start: (seed) => game.start(seed),
  selectCard: (i) => game.selectCard(i),
  tryPlayLane: (l) => game.tryPlayLane(l),
  endTurn: () => game.endTurn(),
  autoPlayRound: () => game.autoPlayRound(),
};
