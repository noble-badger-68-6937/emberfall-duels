// Emberfall Duels — scene rendering: title, the duel table, win/loss.
// Canvas is 1280x480 (the screenshot gate size), so the table is a wide
// lantern-lit stage: hero rails left/right, hands top/bottom, lanes centre.
import {
  W, H, LANES, LANE_W, LANE_Y, LANE_H, SUITS, MAX_ROUNDS,
  handLayout, laneSlot, END_TURN_BTN, PLAY_BTN, AGAIN_BTN, freshCard,
} from './config.js';
import {
  rr, text, drawBackground, drawSuitIcon, drawCard, drawPortrait,
  drawHeart, drawStar, drawGem,
} from './art.js';
import { effPower } from './engine.js';
import { isMuted } from './audio.js';

const GOLD = '#e8be6e';
const CREAM = '#fff3d6';
const DIM = '#b8c9c4';

function panel(ctx, x, y, w, h, fill = 'rgba(8,22,28,0.82)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(232,190,110,0.55)'; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
}

function lifeBar(ctx, x, y, w, life, maxLife) {
  ctx.fillStyle = 'rgba(255,243,214,0.20)';
  rr(ctx, x, y, w, 13, 6); ctx.fill();
  const frac = Math.max(0, Math.min(1, life / maxLife));
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, frac > 0.35 ? '#ff8a5c' : '#ff4c4c');
  g.addColorStop(1, '#ffd76e');
  ctx.fillStyle = g;
  if (frac > 0) { rr(ctx, x + 1.5, y + 1.5, (w - 3) * frac, 10, 5); ctx.fill(); }
  drawHeart(ctx, x + 11, y + 6.5, 6.5, '#fff3d6');
  text(ctx, `${Math.max(0, life)} / ${maxLife}`, x + w / 2 + 8, y + 7, 11.5, '#fff8e6');
}

function heroRail(ctx, game, side) {
  const d = side === 'player' ? game.player : game.opp;
  const y = side === 'player' ? 322 : 48;
  panel(ctx, 14, y, 182, 140);
  drawPortrait(ctx, side === 'player' ? 'you' : 'mira', 58, y + 46, 36);
  text(ctx, side === 'player' ? 'YOU' : 'MIRA', 132, y + 30, 19, CREAM);
  text(ctx, side === 'player' ? 'Lantern Keeper' : 'the Ash Seer', 132, y + 50, 11.5, DIM, 'center', 600, 'Verdana, sans-serif');
  lifeBar(ctx, 26, y + 92, 158, d.life, d.maxLife);
  // Lane stars + deck count.
  drawStar(ctx, 40, y + 124, 9, '#ffd76e');
  text(ctx, `× ${d.stars} lane stars`, 96, y + 124, 12, CREAM, 'center', 700, 'Verdana, sans-serif');
  text(ctx, `deck ${d.deck.length}`, 164, y + 124, 11, DIM, 'center', 600, 'Verdana, sans-serif');
}

function drawLane(ctx, game, li, t) {
  const lane = LANES[li];
  const state = game.lanes[li];
  const suit = SUITS[lane.suit];
  const selectedCard = game.selected >= 0 ? game.player.hand[game.selected] : null;
  const playable = game.phase === 'player' && selectedCard && !state.player
    && selectedCard.cost <= game.player.energy;
  ctx.save();
  if (state.flash > 0) {
    ctx.shadowColor = suit.color;
    ctx.shadowBlur = 26 * state.flash;
  }
  const g = ctx.createLinearGradient(lane.x, LANE_Y, lane.x, LANE_Y + LANE_H);
  g.addColorStop(0, 'rgba(10,26,32,0.88)');
  g.addColorStop(1, 'rgba(10,26,32,0.66)');
  ctx.fillStyle = g;
  rr(ctx, lane.x, LANE_Y, LANE_W, LANE_H, 14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = playable ? '#ffd76e' : suit.color;
  ctx.lineWidth = playable ? 3 : 1.8;
  if (playable) ctx.setLineDash([8, 5]);
  rr(ctx, lane.x, LANE_Y, LANE_W, LANE_H, 14); ctx.stroke();
  ctx.setLineDash([]);
  // Header: suit icon, lane name, attunement.
  drawSuitIcon(ctx, lane.suit, lane.x + 26, LANE_Y + 20, 11, suit.color);
  text(ctx, lane.name, lane.x + LANE_W / 2 + 8, LANE_Y + 20, 15.5, CREAM);
  text(ctx, `${suit.name} cards +2 · VOID +1`, lane.x + LANE_W / 2, LANE_Y + 38, 10.5, DIM, 'center', 600, 'Verdana, sans-serif');

  for (const side of ['opp', 'player']) {
    const slot = laneSlot(li, side);
    const card = state[side];
    if (card) {
      drawCard(ctx, card, slot.x, slot.y, slot.w, slot.h, { effPower: effPower(card, li) });
    } else {
      ctx.strokeStyle = side === 'player' && playable ? '#ffd76e' : 'rgba(255,243,214,0.35)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      rr(ctx, slot.x, slot.y, slot.w, slot.h, 8); ctx.stroke();
      ctx.setLineDash([]);
      drawSuitIcon(ctx, lane.suit, slot.x + slot.w / 2, slot.y + slot.h / 2 - 12, 15, 'rgba(255,243,214,0.4)');
      text(ctx, side === 'player' ? 'YOUR' : "MIRA'S", slot.x + slot.w / 2, slot.y + slot.h / 2 + 16, 10, 'rgba(255,243,214,0.55)');
      text(ctx, 'CHAMPION', slot.x + slot.w / 2, slot.y + slot.h / 2 + 29, 10, 'rgba(255,243,214,0.55)');
    }
  }
  // Centre VS + live power totals.
  const cx = lane.x + LANE_W / 2;
  const mine = effPower(state.player, li);
  const theirs = effPower(state.opp, li);
  ctx.fillStyle = 'rgba(7,16,24,0.9)';
  ctx.beginPath(); ctx.arc(cx, LANE_Y + 98, 27, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, 'VS', cx, LANE_Y + 98, 17, GOLD);
  text(ctx, String(theirs), cx - 34, LANE_Y + 98, 21, theirs > mine ? '#ff8a7a' : CREAM);
  text(ctx, String(mine), cx + 34, LANE_Y + 98, 21, mine > theirs ? '#9be15d' : CREAM);
  if (state.winner && state.winner !== 'none') {
    const label = state.winner === 'tie' ? 'DRAW' : state.winner === 'player' ? 'YOU WIN ★' : 'MIRA WINS ★';
    ctx.fillStyle = state.winner === 'player' ? 'rgba(30,122,52,0.92)' : state.winner === 'opp' ? 'rgba(161,38,34,0.92)' : 'rgba(90,70,30,0.92)';
    rr(ctx, cx - 62, LANE_Y + LANE_H - 30, 124, 24, 8); ctx.fill();
    text(ctx, label, cx, LANE_Y + LANE_H - 17.5, 13, '#ffffff');
  } else {
    text(ctx, mine === theirs ? 'even — both singed' : mine > theirs ? `you lead by ${mine - theirs}` : `Mira leads by ${theirs - mine}`,
      cx, LANE_Y + LANE_H - 17, 11, DIM, 'center', 600, 'Verdana, sans-serif');
  }
  ctx.restore();
}

function drawHands(ctx, game, t) {
  // Mira's open hand (the Seer's table: nothing is hidden).
  const oppSlots = handLayout(game.opp.hand.length, 'opp');
  game.opp.hand.forEach((card, i) => {
    const s = oppSlots[i];
    drawCard(ctx, card, s.x, s.y, s.w, s.h, { dim: card.cost > game.opp.maxEnergy });
  });
  // Your hand.
  const slots = handLayout(game.player.hand.length, 'player');
  game.player.hand.forEach((card, i) => {
    const s = slots[i];
    const selected = i === game.selected;
    const hovered = i === game.hover && game.phase === 'player';
    drawCard(ctx, card, s.x, s.y, s.w, s.h, {
      selected,
      lift: selected ? 16 : hovered ? 8 : 0,
      dim: game.phase === 'player' && card.cost > game.player.energy,
    });
  });
}

function drawRightRail(ctx, game) {
  panel(ctx, 1084, 48, 182, 140);
  text(ctx, `ROUND ${game.round} / ${MAX_ROUNDS}`, 1175, 72, 17, CREAM);
  text(ctx, 'SCORE', 1175, 98, 10.5, DIM);
  text(ctx, String(game.score), 1175, 120, 26, '#ffd76e');
  // Round pips.
  for (let i = 0; i < MAX_ROUNDS; i++) {
    ctx.fillStyle = i < game.round ? '#ffd76e' : 'rgba(255,243,214,0.25)';
    ctx.beginPath(); ctx.arc(1122 + i * 15, 146, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, `damage dealt ${game.damageDealt}`, 1175, 168, 11, DIM, 'center', 600, 'Verdana, sans-serif');

  // Energy + end turn.
  panel(ctx, 1084, 322, 182, 140);
  text(ctx, 'YOUR ENERGY', 1175, 342, 11, DIM);
  const maxE = Math.max(game.player.maxEnergy, 1);
  for (let i = 0; i < maxE; i++) {
    drawGem(ctx, 1175 + (i - (maxE - 1) / 2) * 21, 364, 14, i < game.player.energy);
  }
  const active = game.phase === 'player';
  const b = END_TURN_BTN;
  const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  g.addColorStop(0, active ? '#ff9a4c' : '#5a4a3a');
  g.addColorStop(1, active ? '#c24e12' : '#3a3026');
  ctx.fillStyle = g;
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.strokeStyle = active ? '#ffe9b8' : 'rgba(255,233,184,0.35)'; ctx.lineWidth = 2;
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
  text(ctx, game.phase === 'ai' ? 'MIRA PLAYS…' : game.phase === 'clash' ? 'CLASHING!' : 'END TURN ⚔',
    b.x + b.w / 2, b.y + b.h / 2, 18, '#ffffff');
  text(ctx, 'Enter ↵', b.x + b.w / 2, b.y + b.h + 16, 10.5, DIM, 'center', 600, 'Verdana, sans-serif');
}

function drawCentreStrip(ctx, game) {
  // Message banner above the lanes, log below the opponent hand is folded
  // into the left rail gap; keep the table itself uncluttered.
  panel(ctx, 14, 198, 182, 114, 'rgba(8,22,28,0.72)');
  text(ctx, 'DUEL LOG', 105, 214, 10.5, GOLD);
  game.log.slice(0, 3).forEach((line, i) => {
    wrapText(ctx, line, 24, 232 + i * 27, 164, 9.5, DIM);
  });
  panel(ctx, 1084, 198, 182, 114, 'rgba(8,22,28,0.72)');
  text(ctx, 'HOW LANES WORK', 1175, 214, 10.5, GOLD);
  const lines = [
    'Matching suit +2 power',
    'VOID is wild: +1 anywhere',
    'Lane loser takes half the',
    'power difference as ♥',
    'Most life after 8 rounds',
    'wins — stars break ties',
  ];
  lines.forEach((line, i) => text(ctx, line, 1175, 234 + i * 15.5, 10.5, DIM, 'center', 600, 'Verdana, sans-serif'));
}

function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `600 ${size}px Verdana, sans-serif`;
  const words = s.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxW && line) {
      text(ctx, line, x, yy, size, color, 'left', 600, 'Verdana, sans-serif');
      yy += size + 3;
      line = word;
      if (yy > y + size + 4) return;
    } else line = testLine;
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', 600, 'Verdana, sans-serif');
}

export function drawTable(ctx, game, t) {
  drawBackground(ctx, t, game.phase === 'loss' ? 'loss' : 'duel');
  // Top strip: title + controls.
  text(ctx, '✦ EMBERFALL DUELS ✦', 105, 24, 15, GOLD);
  panel(ctx, 380, 6, 520, 30, 'rgba(8,22,28,0.78)');
  text(ctx, game.message, 640, 21.5, 14.5, CREAM);
  text(ctx, isMuted() ? 'M unmute · R restart' : '1–7 · Q/W/E · Enter · M mute',
    1175, 24, 11, DIM, 'center', 600, 'Verdana, sans-serif');

  heroRail(ctx, game, 'opp');
  heroRail(ctx, game, 'player');
  drawRightRail(ctx, game);
  drawCentreStrip(ctx, game);
  for (let li = 0; li < 3; li++) drawLane(ctx, game, li, t);
  drawHands(ctx, game, t);

  // Particles + floaters.
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    const x = 105;
    const y = (f.side === 'opp' ? 86 : 360) - f.age * 26;
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.6);
    text(ctx, f.text, x, y, 19, f.color);
  }
  ctx.globalAlpha = 1;
}

const HERO_CARDS = ['umbral-dragon', 'emberwing-roc', 'glass-leviathan', 'ancient-treant', 'eclipse-panther'];

export function drawTitle(ctx, game, t) {
  drawBackground(ctx, t);
  drawPortrait(ctx, 'mira', 118, 128, 74);
  text(ctx, 'MIRA, THE ASH SEER', 118, 222, 13, CREAM);
  text(ctx, 'she lays both hands face-up', 118, 242, 11, DIM, 'center', 600, 'Verdana, sans-serif');
  drawPortrait(ctx, 'you', 1162, 128, 74);
  text(ctx, 'YOU, LANTERN KEEPER', 1162, 222, 13, CREAM);
  text(ctx, 'twenty-six hearts of lantern-light', 1162, 242, 11, DIM, 'center', 600, 'Verdana, sans-serif');

  text(ctx, '✦  C A R D S   O F   T H E   A S H E N   C O U R T  ✦', 640, 52, 14, GOLD);
  ctx.save();
  ctx.shadowColor = 'rgba(255,140,60,0.75)';
  ctx.shadowBlur = 26;
  text(ctx, 'EMBERFALL', 640, 108, 74, '#fff3d6');
  ctx.restore();
  text(ctx, 'D U E L S', 640, 162, 40, '#ffb03a');
  text(ctx, 'An open-hand duel across three attuned lanes. Read her hand. Commit yours. Watch them clash.',
    640, 196, 15.5, CREAM, 'center', 600, 'Verdana, sans-serif');

  // Fanned hero cards.
  HERO_CARDS.forEach((id, i) => {
    const cx = 640 + (i - 2) * 118;
    const cy = 292 + Math.abs(i - 2) * 10;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i - 2) * 0.09);
    drawCard(ctx, freshCard(id), -52, -74, 104, 148, {});
    ctx.restore();
  });

  const b = PLAY_BTN;
  const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  g.addColorStop(0, '#ff9a4c'); g.addColorStop(1, '#c24e12');
  ctx.fillStyle = g;
  rr(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
  ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2.4;
  rr(ctx, b.x, b.y, b.w, b.h, 14); ctx.stroke();
  text(ctx, '▶  BEGIN THE DUEL', b.x + b.w / 2, b.y + b.h / 2, 24, '#ffffff');
  text(ctx, 'Mouse or keys 1–7 + Q/W/E · Enter ends your turn · 8 rounds · first to snuff the other lantern wins',
    640, 460, 12.5, DIM, 'center', 600, 'Verdana, sans-serif');
  // Suit legend.
  ['ember', 'tide', 'bloom', 'void'].forEach((suit, i) => {
    const x = 400 + i * 160;
    drawSuitIcon(ctx, suit, x - 34, 436, 10, SUITS[suit].color);
    text(ctx, SUITS[suit].name, x + 8, 436, 12, SUITS[suit].pale);
  });
}

export function drawEnd(ctx, game, t) {
  drawTable(ctx, game, t);
  const won = game.phase === 'win';
  ctx.fillStyle = won ? 'rgba(6,26,20,0.62)' : 'rgba(26,6,12,0.66)';
  ctx.fillRect(0, 0, W, H);
  if (won) {
    // Frozen confetti sparks.
    for (let i = 0; i < 90; i++) {
      const x = (i * 137.5 + Math.sin(i * 2.3) * 30) % W;
      const y = (i * 83.7 + t * (26 + (i % 5) * 9)) % H;
      ctx.fillStyle = ['#ffd76e', '#ff7a3c', '#39c2d7', '#7ed957', '#b388ff'][i % 5];
      ctx.save(); ctx.translate(x, y); ctx.rotate(i + t);
      ctx.fillRect(-4, -1.6, 8, 3.2); ctx.restore();
    }
  } else {
    for (let i = 0; i < 60; i++) {
      const x = (i * 211.3) % W;
      const y = (i * 61.9 + t * 14) % H;
      ctx.fillStyle = 'rgba(200,190,190,0.5)';
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  }
  panel(ctx, 390, 62, 500, 356, won ? 'rgba(8,34,26,0.94)' : 'rgba(34,10,18,0.94)');
  drawPortrait(ctx, won ? 'you' : 'mira', 640, 136, 42);
  ctx.save();
  ctx.shadowColor = won ? 'rgba(255,215,110,0.9)' : 'rgba(255,90,76,0.8)';
  ctx.shadowBlur = 22;
  text(ctx, won ? '★ VICTORY ★' : 'DEFEAT', 640, 206, 46, won ? '#ffd76e' : '#ff8a7a');
  ctx.restore();
  text(ctx, game.endReason || '', 640, 238, 15, CREAM, 'center', 600, 'Verdana, sans-serif');
  const stats = [
    ['Final life', `${Math.max(0, game.player.life)} ♥  —  ${Math.max(0, game.opp.life)} ♥`],
    ['Lane stars', `${game.player.stars} ★  —  ${game.opp.stars} ★`],
    ['Rounds', `${game.round} / ${MAX_ROUNDS}`],
    ['Damage dealt', String(game.damageDealt)],
    ['Score', String(game.score)],
  ];
  stats.forEach(([k, v], i) => {
    text(ctx, k, 545, 264 + i * 16, 12.5, DIM, 'right', 600, 'Verdana, sans-serif');
    text(ctx, v, 565, 264 + i * 16, 13.5, CREAM, 'left');
  });
  const b = AGAIN_BTN;
  const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  g.addColorStop(0, '#ff9a4c'); g.addColorStop(1, '#c24e12');
  ctx.fillStyle = g;
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2.2;
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
  text(ctx, '↻  DUEL AGAIN', b.x + b.w / 2, b.y + b.h / 2, 20, '#ffffff');
}

export function render(ctx, game, t) {
  if (game.phase === 'title') drawTitle(ctx, game, t);
  else if (game.phase === 'win' || game.phase === 'loss') drawEnd(ctx, game, t);
  else drawTable(ctx, game, t);
}
