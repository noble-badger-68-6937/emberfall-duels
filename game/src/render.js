// Emberfall Duels rendering: the duel table (both hands face-up),
// title screen and win/loss panels, all on the 1280x480 canvas.

import {
  W, H, SUITS, SUIT_KEYS, LANES, MAX_ROUNDS, BUTTONS,
  handLayout, laneSlot, freshCard,
} from './config.js';
import {
  rr, text, fitText, drawBackground, drawSuitIcon, drawPortrait,
  drawCard, drawHeart, drawStar, drawGem,
} from './art.js';
import { effPower } from './engine.js';
import { isMuted } from './audio.js';

const CREAM = '#fdf3d8';
const GOLD = '#ffd24d';
const MUTED = '#b8c8c4';

function panel(ctx, x, y, w, h, fill = 'rgba(8,24,32,0.82)') {
  ctx.save();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,55,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function lifeBar(ctx, hero, x, y, w) {
  const frac = Math.max(0, Math.min(1, hero.life / hero.maxLife));
  ctx.save();
  rr(ctx, x, y, w, 13, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  if (frac > 0) {
    rr(ctx, x + 1, y + 1, Math.max(10, (w - 2) * frac), 11, 5);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    if (frac <= 0.35) { g.addColorStop(0, '#c0392b'); g.addColorStop(1, '#e74c3c'); }
    else { g.addColorStop(0, '#ff7a3c'); g.addColorStop(1, '#ffd24d'); }
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,233,184,0.7)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, 13, 6);
  ctx.stroke();
  drawHeart(ctx, x + 11, y + 6.5, 11, '#fff');
  text(ctx, `${Math.max(0, hero.life)} / ${hero.maxLife}`, x + w / 2 + 6, y + 7, 11, CREAM,
    { font: 'Verdana, sans-serif', weight: 'bold' });
  ctx.restore();
}

function heroRail(ctx, game, side, y) {
  const hero = game[side];
  const mira = side === 'opp';
  panel(ctx, 14, y, 182, 140);
  drawPortrait(ctx, side, 58, y + 46, 36);
  text(ctx, mira ? 'MIRA' : 'YOU', 139, y + 32, 19, CREAM, { weight: 'bold' });
  text(ctx, mira ? 'the Ash Seer' : 'Lantern Keeper', 139, y + 54, 10.5, MUTED, { font: 'Verdana, sans-serif' });
  lifeBar(ctx, hero, 26, y + 92, 158);
  drawStar(ctx, 36, y + 124, 8, GOLD);
  text(ctx, `× ${hero.stars} lane stars`, 92, y + 125, 12, CREAM, { font: 'Verdana, sans-serif' });
  text(ctx, `deck ${hero.deck.length}`, 158, y + 125, 11, MUTED, { font: 'Verdana, sans-serif' });
  // Floating damage / heal text over the rail.
  game.floaters.filter((f) => f.side === side).forEach((f, i) => {
    const rise = (1.4 - f.life) * 18;
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, 105, y + 78 - rise - i * 16, 17, f.color, { weight: 'bold', glow: 'rgba(0,0,0,0.8)', glowBlur: 6 });
    ctx.restore();
  });
}

function wrapText(ctx, str, maxW, size) {
  ctx.save();
  ctx.font = `${size}px Verdana, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines;
}

function drawLogPanel(ctx, game) {
  panel(ctx, 14, 198, 182, 114);
  text(ctx, 'DUEL LOG', 105, 214, 12, GOLD, { font: 'Verdana, sans-serif', weight: 'bold' });
  game.log.slice(0, 3).forEach((entry, i) => {
    const lines = wrapText(ctx, entry, 162, 9.5).slice(0, 2);
    lines.forEach((line, j) => {
      text(ctx, line, 24, 234 + i * 27 + j * 12, 9.5, i === 0 ? CREAM : MUTED,
        { font: 'Verdana, sans-serif', align: 'left' });
    });
  });
}

function drawRulesPanel(ctx) {
  panel(ctx, 1084, 198, 182, 114);
  text(ctx, 'HOW LANES WORK', 1175, 214, 12, GOLD, { font: 'Verdana, sans-serif', weight: 'bold' });
  const lines = [
    'Matching suit +2 power',
    'VOID is wild: +1 anywhere',
    'Winner deals half the',
    'difference (max 4) ★',
    'Most life after 8 rounds;',
    'lane stars break ties',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 1175, 234 + i * 13.5, 10.5, CREAM, { font: 'Verdana, sans-serif' });
  });
}

function drawRightRail(ctx, game) {
  panel(ctx, 1084, 48, 182, 140);
  text(ctx, `ROUND ${game.round} / ${MAX_ROUNDS}`, 1175, 68, 15, CREAM, { weight: 'bold' });
  text(ctx, 'SCORE', 1175, 92, 11, MUTED, { font: 'Verdana, sans-serif', weight: 'bold' });
  text(ctx, String(game.score), 1175, 116, 30, GOLD, { weight: 'bold', glow: 'rgba(255,170,40,0.6)', glowBlur: 10 });
  for (let i = 0; i < MAX_ROUNDS; i++) {
    const px = 1112 + i * 18;
    ctx.beginPath();
    ctx.arc(px, 142, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < game.round ? '#ffd24d' : 'rgba(160,170,180,0.35)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,184,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  text(ctx, `damage dealt ${game.damageDealt}`, 1175, 168, 11, MUTED, { font: 'Verdana, sans-serif' });

  panel(ctx, 1084, 322, 182, 140);
  text(ctx, 'YOUR ENERGY', 1175, 340, 11, MUTED, { font: 'Verdana, sans-serif', weight: 'bold' });
  const gems = Math.max(game.player.maxEnergy, 1);
  for (let i = 0; i < gems; i++) {
    drawGem(ctx, 1175 + (i - (gems - 1) / 2) * 22, 358, 9, i < game.player.energy);
  }
  const btn = BUTTONS.endTurn;
  const active = game.phase === 'player';
  ctx.save();
  if (active) { ctx.shadowColor = 'rgba(255,150,50,0.8)'; ctx.shadowBlur = 14; }
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  const g = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
  if (active) { g.addColorStop(0, '#ffb347'); g.addColorStop(1, '#e85d1f'); }
  else { g.addColorStop(0, '#5a6a72'); g.addColorStop(1, '#3a464e'); }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
  const label = game.phase === 'ai' ? 'MIRA PLAYS…'
    : game.phase === 'clash' ? 'CLASHING!'
    : 'END TURN ⚔';
  text(ctx, label, btn.x + btn.w / 2, btn.y + btn.h / 2, 19, '#ffffff', { weight: 'bold' });
  text(ctx, 'Enter ↵', 1175, 452, 11, MUTED, { font: 'Verdana, sans-serif' });
}

function drawLane(ctx, game, laneIndex) {
  const lane = game.lanes[laneIndex];
  const def = lane.def;
  const suit = SUITS[def.suit];
  const selectedCard = game.selected >= 0 ? game.player.hand[game.selected] : null;
  const playable = game.phase === 'player' && selectedCard && !lane.player
    && selectedCard.cost <= game.player.energy;

  ctx.save();
  rr(ctx, def.x, def.y, def.w, def.h, 14);
  ctx.fillStyle = 'rgba(6,18,26,0.78)';
  ctx.fill();
  ctx.strokeStyle = playable ? GOLD : suit.color;
  ctx.lineWidth = playable ? 3 : 2;
  if (playable) ctx.setLineDash([8, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  drawSuitIcon(ctx, def.suit, def.x + 34, def.y + 20, 22);
  text(ctx, def.name, def.x + def.w / 2 + 12, def.y + 20, 15.5, CREAM, { weight: 'bold' });
  text(ctx, `${suit.name} cards +2 · VOID +1`, def.x + def.w / 2, def.y + 38, 10, MUTED,
    { font: 'Verdana, sans-serif' });

  for (const side of ['opp', 'player']) {
    const slot = laneSlot(def, side);
    const card = lane[side];
    if (card) {
      drawCard(ctx, card, slot.x, slot.y, slot.w, slot.h, { effPower: effPower(card, def) });
    } else {
      ctx.save();
      rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = side === 'player' && playable ? GOLD : 'rgba(200,220,220,0.4)';
      ctx.lineWidth = side === 'player' && playable ? 2.4 : 1.4;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.55;
      drawSuitIcon(ctx, def.suit, slot.x + slot.w / 2, slot.y + 34, 30);
      ctx.globalAlpha = 1;
      text(ctx, side === 'player' ? 'YOUR' : "MIRA'S", slot.x + slot.w / 2, slot.y + 66, 10, MUTED,
        { font: 'Verdana, sans-serif', weight: 'bold' });
      text(ctx, 'CHAMPION', slot.x + slot.w / 2, slot.y + 80, 10, MUTED,
        { font: 'Verdana, sans-serif', weight: 'bold' });
      ctx.restore();
    }
  }

  // VS medallion with live power totals either side.
  const vx = def.x + 140;
  const vy = 250;
  const pEff = effPower(lane.player, def);
  const oEff = effPower(lane.opp, def);
  const total = (value, x, leading, trailing) => {
    text(ctx, String(value), x, vy, 20,
      leading ? '#7ed957' : trailing ? '#ff9d8a' : CREAM, { weight: 'bold' });
  };
  total(oEff, vx - 36, oEff > pEff, oEff < pEff);
  total(pEff, vx + 36, pEff > oEff, pEff < oEff);
  ctx.save();
  ctx.beginPath();
  ctx.arc(vx, vy, 27, 0, Math.PI * 2);
  const vg = ctx.createRadialGradient(vx - 8, vy - 8, 4, vx, vy, 28);
  vg.addColorStop(0, '#3d5a66');
  vg.addColorStop(1, '#16262e');
  ctx.fillStyle = vg;
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  text(ctx, 'VS', vx, vy, 17, GOLD, { weight: 'bold' });

  // Footer: live lead, or the winner banner after the clash.
  const fy = def.y + def.h - 12;
  if (lane.winner && (game.phase === 'clash' || game.phase === 'win' || game.phase === 'loss')) {
    const banner = lane.winner === 'player' ? 'YOU WIN ★'
      : lane.winner === 'opp' ? 'MIRA WINS ★' : 'DRAW';
    const color = lane.winner === 'player' ? '#7ed957'
      : lane.winner === 'opp' ? '#ff8fa3' : MUTED;
    text(ctx, banner, def.x + def.w / 2, fy, 14, color, { weight: 'bold' });
  } else if (lane.player || lane.opp) {
    const lead = pEff === oEff ? 'even — both singed'
      : pEff > oEff ? `you lead by ${pEff - oEff}` : `Mira leads by ${oEff - pEff}`;
    text(ctx, lead, def.x + def.w / 2, fy, 11.5, MUTED, { font: 'Verdana, sans-serif' });
  } else {
    text(ctx, 'an empty lane sings to no one', def.x + def.w / 2, fy, 11, MUTED,
      { font: 'Verdana, sans-serif' });
  }
}

function drawHands(ctx, game) {
  // Mira's hand, face-up: she is the Ash Seer and hides nothing.
  handLayout(game.opp.hand.length, 'opp').forEach((rect, i) => {
    const card = game.opp.hand[i];
    drawCard(ctx, card, rect.x, rect.y, rect.w, rect.h,
      { dim: card.cost > game.opp.maxEnergy });
  });
  // Your hand; selected lifts 16px, hover lifts 8px.
  handLayout(game.player.hand.length, 'player').forEach((rect, i) => {
    const card = game.player.hand[i];
    const lift = i === game.selected ? 16 : i === game.hover && game.phase === 'player' ? 8 : 0;
    drawCard(ctx, card, rect.x, rect.y - lift, rect.w, rect.h, {
      selected: i === game.selected,
      dim: card.cost > game.player.energy && game.phase === 'player',
    });
    text(ctx, String(i + 1), rect.x + rect.w / 2, rect.y + rect.h + 6 - lift, 9, MUTED,
      { font: 'Verdana, sans-serif' });
  });
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = SUITS[p.suit].color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawTable(ctx, game, t) {
  drawBackground(ctx, t, game.phase === 'loss' ? 'loss' : 'normal');
  text(ctx, '✦ EMBERFALL DUELS ✦', 105, 24, 17, GOLD, { weight: 'bold' });
  panel(ctx, 380, 6, 520, 30, 'rgba(8,24,32,0.72)');
  fitText(ctx, game.message, 640, 21, 13.5, 500, CREAM, { font: 'Verdana, sans-serif' });
  text(ctx, `1–7 · Q/W/E · Enter · M ${isMuted() ? 'unmute' : 'mute'}`, 1175, 24, 11.5, MUTED,
    { font: 'Verdana, sans-serif' });

  heroRail(ctx, game, 'opp', 48);
  heroRail(ctx, game, 'player', 322);
  drawLogPanel(ctx, game);
  drawRulesPanel(ctx);
  drawRightRail(ctx, game);
  for (let i = 0; i < 3; i++) drawLane(ctx, game, i);
  drawHands(ctx, game);
  drawParticles(ctx, game);
}

const FAN = ['umbral-dragon', 'emberwing-roc', 'glass-leviathan', 'ancient-treant', 'eclipse-panther'];

export function drawTitle(ctx, game, t) {
  drawBackground(ctx, t, 'normal');
  drawPortrait(ctx, 'opp', 118, 128, 74);
  text(ctx, 'MIRA, THE ASH SEER', 118, 222, 14, CREAM, { weight: 'bold' });
  text(ctx, 'she lays both hands face-up', 118, 242, 11, MUTED, { font: 'Verdana, sans-serif' });
  drawPortrait(ctx, 'player', 1162, 128, 74);
  text(ctx, 'YOU, LANTERN KEEPER', 1162, 222, 14, CREAM, { weight: 'bold' });
  text(ctx, 'twenty-six hearts of lantern-light', 1162, 242, 11, MUTED, { font: 'Verdana, sans-serif' });

  text(ctx, '✦ CARDS OF THE ASHEN COURT ✦', 640, 52, 16, MUTED,
    { font: 'Verdana, sans-serif', weight: 'bold' });
  text(ctx, 'EMBERFALL', 640, 108, 74, '#fff3d6',
    { weight: 'bold', glow: 'rgba(255,140,50,0.85)', glowBlur: 26 });
  text(ctx, 'D U E L S', 640, 162, 40, '#ff7a3c', { weight: 'bold', glow: 'rgba(255,110,40,0.6)', glowBlur: 16 });
  text(ctx, 'An open-hand duel across three singing lanes — read her cards, then commit yours.',
    640, 196, 14.5, CREAM, { font: 'Verdana, sans-serif' });

  FAN.forEach((id, i) => {
    const cx = 640 + (i - 2) * 118;
    const cy = 292 + Math.abs(i - 2) * 10;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i - 2) * 0.09);
    drawCard(ctx, freshCard(id), -52, -74, 104, 148, {});
    ctx.restore();
  });

  const btn = BUTTONS.play;
  ctx.save();
  ctx.shadowColor = 'rgba(255,150,50,0.85)';
  ctx.shadowBlur = 18;
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  const g = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
  g.addColorStop(0, '#ffb347');
  g.addColorStop(1, '#e85d1f');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  text(ctx, 'BEGIN THE DUEL', 640, btn.y + btn.h / 2, 24, '#ffffff', { weight: 'bold' });

  SUIT_KEYS.forEach((key, i) => {
    const x = 400 + i * 160;
    drawSuitIcon(ctx, key, x - 34, 436, 20);
    text(ctx, SUITS[key].name, x + 8, 436, 13, SUITS[key].pale,
      { font: 'Verdana, sans-serif', weight: 'bold' });
  });
  text(ctx, 'Click a card, click a lane · keys 1–7 + Q/W/E · Enter ends the turn · M mute',
    640, 460, 11.5, MUTED, { font: 'Verdana, sans-serif' });
}

export function drawEnd(ctx, game, t) {
  const won = game.phase === 'win';
  drawTable(ctx, game, t);
  ctx.save();
  ctx.fillStyle = won ? 'rgba(10,50,30,0.55)' : 'rgba(40,10,24,0.62)';
  ctx.fillRect(0, 0, W, H);
  // Confetti for a win, falling ash for a loss.
  for (let i = 0; i < 90; i++) {
    const x = ((i * 137.5 + t * (won ? 26 : 12)) % W + W) % W;
    const y = ((i * 89.3 + t * (won ? 60 : 34)) % H + H) % H;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 2 + i);
    ctx.fillStyle = won
      ? ['#ffd24d', '#ff7a3c', '#39c2d7', '#7ed957', '#b388ff'][i % 5]
      : 'rgba(190,180,185,0.7)';
    ctx.fillRect(-3, -1.6, 6, 3.2);
    ctx.restore();
  }
  ctx.restore();

  panel(ctx, 390, 62, 500, 356, won ? 'rgba(10,34,28,0.94)' : 'rgba(34,14,24,0.94)');
  drawPortrait(ctx, won ? 'player' : 'opp', 640, 136, 42);
  text(ctx, won ? '★ VICTORY ★' : 'DEFEAT', 640, 206, 46, won ? GOLD : '#ff9d8a',
    { weight: 'bold', glow: won ? 'rgba(255,190,60,0.7)' : 'rgba(255,90,90,0.5)', glowBlur: 18 });
  fitText(ctx, game.endReason, 640, 238, 14, 460, CREAM, { font: 'Verdana, sans-serif' });

  const rows = [
    ['Final life', `${Math.max(0, game.player.life)} — ${Math.max(0, game.opp.life)}`],
    ['Lane stars', `${game.player.stars} — ${game.opp.stars}`],
    ['Rounds', String(game.round)],
    ['Damage dealt', String(game.damageDealt)],
    ['Score', String(game.score)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 264 + i * 16;
    text(ctx, label, 545, y, 13, MUTED, { font: 'Verdana, sans-serif', align: 'right' });
    text(ctx, value, 565, y, 13.5, CREAM, { font: 'Verdana, sans-serif', weight: 'bold', align: 'left' });
  });

  const btn = BUTTONS.again;
  ctx.save();
  ctx.shadowColor = 'rgba(255,150,50,0.8)';
  ctx.shadowBlur = 14;
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  const g = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
  g.addColorStop(0, '#ffb347');
  g.addColorStop(1, '#e85d1f');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  text(ctx, 'DUEL AGAIN', 640, btn.y + btn.h / 2, 20, '#ffffff', { weight: 'bold' });
}

export function render(ctx, game, t) {
  if (game.phase === 'title') drawTitle(ctx, game, t);
  else if (game.phase === 'win' || game.phase === 'loss') drawEnd(ctx, game, t);
  else drawTable(ctx, game, t);
}
