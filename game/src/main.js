// Emberfall Duels — boot, input and the render loop.
import { LANES, handLayout, inRect, END_TURN, PLAY_BTN, AGAIN_BTN } from './config.js';
import { Game } from './engine.js';
import { render } from './render.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = new Game();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = params.get('seed');
let frozen = false;

if (shot) { game.demo(shot); frozen = true; }
else if (seedParam) game.start(Number(seedParam));

function selectCard(i) {
  if (game.phase !== 'player') return false;
  const card = game.player.hand[i];
  if (!card) return false;
  if (card.cost > game.player.energy) {
    game.say(`${card.name} costs ${card.cost} — you have ${game.player.energy} energy.`);
    sfx.error();
    return false;
  }
  game.selected = game.selected === i ? -1 : i;
  if (game.selected >= 0) {
    game.say(`${card.name} chosen — click a lane to commit it.`);
    sfx.select();
  }
  return true;
}

function tryPlayLane(laneIdx) {
  if (game.phase !== 'player' || game.selected < 0) return false;
  const card = game.player.hand[game.selected];
  if (game.lanes[laneIdx].player) {
    game.say('That lane already holds your champion.');
    sfx.error();
    return false;
  }
  if (!game.playCard('player', game.selected, laneIdx)) { sfx.error(); return false; }
  game.say(`${card.name} commits to ${LANES[laneIdx].name}. ${game.player.energy} energy left.`);
  if (game.checkEnd()) return true;
  return true;
}

function endTurn() { return game.endTurn(); }

// Greedy auto-player (same valuation brain as Mira), used by the playtest.
function autoPlayRound() {
  if (game.phase !== 'player') return;
  for (let plays = 0; plays < 4; plays++) {
    const best = game.bestPlay('player');
    if (!best || best.v <= 0.5) break;
    game.playCard('player', best.i, best.l);
    if (game.checkEnd()) return;
  }
}

function pointerPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = pointerPos(event);
  game.hover = -1;
  if (game.phase !== 'player') return;
  const rects = handLayout(game.player.hand.length, 98, 138, 10, 334);
  rects.forEach((r, i) => { if (inRect(x, y, r)) game.hover = i; });
});

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = pointerPos(event);
  if (game.phase === 'title') {
    if (inRect(x, y, PLAY_BTN)) game.start();
    return;
  }
  if (game.phase === 'win' || game.phase === 'loss') {
    if (inRect(x, y, AGAIN_BTN)) game.start();
    return;
  }
  if (game.phase !== 'player') return;
  if (inRect(x, y, END_TURN)) { endTurn(); return; }
  const rects = handLayout(game.player.hand.length, 98, 138, 10, 334);
  for (let i = rects.length - 1; i >= 0; i--) {
    const lift = i === game.selected ? 16 : 0;
    if (inRect(x, y, { ...rects[i], y: rects[i].y - lift })) { selectCard(i); return; }
  }
  for (let l = 0; l < 3; l++) if (inRect(x, y, LANES[l])) { tryPlayLane(l); return; }
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'm' || key === 'M') {
    game.say(toggleMute() ? 'Sound muted. (M to unmute)' : 'Sound on.');
    return;
  }
  if (game.phase === 'title' || game.phase === 'win' || game.phase === 'loss') {
    if (key === 'Enter' || key === ' ') { event.preventDefault(); game.start(); }
    return;
  }
  if (game.phase !== 'player') return;
  if (key >= '1' && key <= '7') selectCard(Number(key) - 1);
  else if (key === 'q' || key === 'Q') tryPlayLane(0);
  else if (key === 'w' || key === 'W') tryPlayLane(1);
  else if (key === 'e' || key === 'E') tryPlayLane(2);
  else if (key === 'ArrowRight' || key === 'ArrowLeft') {
    const n = game.player.hand.length;
    if (!n) return;
    const dir = key === 'ArrowRight' ? 1 : -1;
    let next = game.selected < 0 ? (dir > 0 ? 0 : n - 1) : (game.selected + dir + n) % n;
    for (let tries = 0; tries < n && game.player.hand[next].cost > game.player.energy; tries++)
      next = (next + dir + n) % n;
    selectCard(next);
  } else if (key === 'Enter' || key === ' ') { event.preventDefault(); endTurn(); }
  else if (key === 'Escape') game.selected = -1;
  else if (key === 'r' || key === 'R') game.start();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) game.tick(dt);
  render(ctx, game, frozen ? 3.25 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook for the headless playtest.
window.__ember = {
  game,
  state: () => ({
    phase: game.phase, round: game.round, score: game.score,
    life: game.player.life, oppLife: game.opp.life,
    stars: game.player.stars, oppStars: game.opp.stars,
  }),
  start: (seed) => game.start(seed),
  selectCard, tryPlayLane, endTurn, autoPlayRound,
};
