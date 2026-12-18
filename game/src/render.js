// Emberfall Duels — scene rendering: table, title and end screens.
import { W, H, SUITS, LANES, MAX_ROUNDS, handLayout, laneSlot, END_TURN, PLAY_BTN, AGAIN_BTN, freshCard } from './config.js';
import { rr, text, fitText, drawBackground, drawSuitIcon, drawCard, drawPortrait, drawHeart, drawStar, drawGem } from './art.js';
import { effPower } from './engine.js';

const CREAM = '#fdf3d8', GOLD = '#ffd166', DIM = 'rgba(253,243,216,0.72)';

function panel(ctx, x, y, w, h, fill = 'rgba(8,24,32,0.78)') {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(212,175,55,0.55)'; ctx.stroke();
}

function button(ctx, r, label, hot = true) {
  const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  if (hot) { g.addColorStop(0, '#ffb054'); g.addColorStop(0.55, '#ff7a3c'); g.addColorStop(1, '#c24a12'); }
  else { g.addColorStop(0, '#5a6a72'); g.addColorStop(1, '#33414a'); }
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffe9b8'; ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, `bold ${Math.min(24, r.h * 0.42)}px Georgia, serif`, '#fff8ea');
}

function lifeBar(ctx, hero, x, y, w) {
  const frac = Math.max(0, hero.life) / hero.maxLife;
  rr(ctx, x, y, w, 13, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  if (frac > 0) {
    const g = ctx.createLinearGradient(x, y, x + w, y);
    if (frac <= 0.35) { g.addColorStop(0, '#c0392b'); g.addColorStop(1, '#e74c3c'); }
    else { g.addColorStop(0, '#ff7a3c'); g.addColorStop(1, '#ffd166'); }
    rr(ctx, x + 1, y + 1, Math.max(8, (w - 2) * frac), 11, 5);
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,233,184,0.6)';
  rr(ctx, x, y, w, 13, 6); ctx.stroke();
  drawHeart(ctx, x + 11, y + 6.5, 5.5, '#fff1f1');
  text(ctx, `${Math.max(0, hero.life)} / ${hero.maxLife}`, x + w / 2 + 8, y + 7, 'bold 11px Verdana, sans-serif', CREAM);
}

function heroRail(ctx, game, side, y) {
  const hero = game[side];
  panel(ctx, 14, y, 182, 140);
  drawPortrait(ctx, side === 'opp' ? 'mira' : 'you', 58, y + 46, 36);
  text(ctx, hero.name, 132, y + 34, 'bold 19px Georgia, serif', CREAM);
  fitText(ctx, hero.sub, 142, y + 56, 11, 94, DIM, 'Verdana, sans-serif', 'normal');
  lifeBar(ctx, hero, 26, y + 92, 158);
  drawStar(ctx, 34, y + 124, 7, GOLD);
  text(ctx, `× ${hero.stars} lane stars`, 44, y + 124, '12px Verdana, sans-serif', CREAM, 'left');
  text(ctx, `deck ${hero.deck.length}`, 184, y + 124, '12px Verdana, sans-serif', DIM, 'right');
}

function wrapText(ctx, str, maxW) {
  const words = str.split(' '), lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawLog(ctx, game) {
  panel(ctx, 14, 198, 182, 114);
  text(ctx, 'DUEL LOG', 105, 212, 'bold 11px Verdana, sans-serif', GOLD);
  ctx.font = '9.5px Verdana, sans-serif';
  let y = 230;
  for (const entry of game.log.slice(-3)) {
    for (const line of wrapText(ctx, entry, 162)) {
      if (y > 302) break;
      text(ctx, line, 24, y, '9.5px Verdana, sans-serif', DIM, 'left');
      y += 12;
    }
    y += 3;
  }
}

function drawHow(ctx) {
  panel(ctx, 1084, 198, 182, 114);
  text(ctx, 'HOW LANES WORK', 1175, 212, 'bold 11px Verdana, sans-serif', GOLD);
  const lines = [
    'Matching suit: +2 power',
    'VOID is wild: +1 anywhere',
    'Winner deals half the',
    'difference (rounded up)',
    'Most life after 8 rounds',
    'wins — stars break ties',
  ];
  lines.forEach((line, i) => text(ctx, line, 1175, 231 + i * 13.5, '10.5px Verdana, sans-serif', DIM));
}

function drawRightRail(ctx, game) {
  panel(ctx, 1084, 48, 182, 140);
  text(ctx, `ROUND ${Math.max(1, game.round)} / ${MAX_ROUNDS}`, 1175, 66, 'bold 15px Georgia, serif', CREAM);
  text(ctx, 'SCORE', 1175, 88, 'bold 10px Verdana, sans-serif', DIM);
  text(ctx, String(game.score), 1175, 112, 'bold 30px Georgia, serif', GOLD);
  for (let i = 0; i < MAX_ROUNDS; i++) {
    ctx.beginPath(); ctx.arc(1112 + i * 18, 140, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = i < game.round ? '#ffb054' : 'rgba(160,170,180,0.35)';
    ctx.fill();
  }
  text(ctx, `damage dealt ${game.damageDealt}`, 1175, 164, '11px Verdana, sans-serif', DIM);
  panel(ctx, 1084, 322, 182, 140);
  const label = game.phase === 'player' ? 'END TURN ⚔'
    : game.phase === 'ai' ? 'MIRA PLAYS…'
    : game.phase === 'clash' ? 'CLASHING!' : 'DUEL OVER';
  button(ctx, END_TURN, label, game.phase === 'player');
  text(ctx, 'Enter ↵', 1180, 398, '11px Verdana, sans-serif', DIM);
  text(ctx, 'YOUR ENERGY', 1175, 418, 'bold 10px Verdana, sans-serif', DIM);
  const max = Math.max(game.player.maxEnergy, 1);
  for (let i = 0; i < max; i++)
    drawGem(ctx, 1175 + (i - (max - 1) / 2) * 24, 440, 9, i < game.player.energy);
}

function drawLane(ctx, game, idx) {
  const lane = LANES[idx], state = game.lanes[idx], suit = SUITS[lane.suit];
  const selected = game.selected >= 0 ? game.player.hand[game.selected] : null;
  const playable = game.phase === 'player' && selected && !state.player && selected.cost <= game.player.energy;
  rr(ctx, lane.x, lane.y, lane.w, lane.h, 12);
  ctx.fillStyle = 'rgba(6,20,26,0.66)'; ctx.fill();
  ctx.lineWidth = playable ? 3 : 2;
  ctx.strokeStyle = playable ? GOLD : suit.color;
  ctx.setLineDash(playable ? [7, 5] : []);
  ctx.stroke(); ctx.setLineDash([]);
  drawSuitIcon(ctx, lane.suit, lane.x + 34, lane.y + 20, 9, suit.color);
  text(ctx, lane.name, lane.x + lane.w / 2 + 12, lane.y + 20, 'bold 15.5px Georgia, serif', CREAM);
  text(ctx, `${suit.name} cards +2 · VOID +1`, lane.x + lane.w / 2, lane.y + 38, '10px Verdana, sans-serif', DIM);
  for (const side of ['opp', 'player']) {
    const slot = laneSlot(lane, side), card = state[side];
    if (card) {
      drawCard(ctx, card, slot.x, slot.y, slot.w, slot.h, { eff: effPower(card, idx) });
    } else {
      rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
      ctx.fillStyle = 'rgba(255,248,234,0.05)'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(253,243,216,0.4)';
      ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
      drawSuitIcon(ctx, lane.suit, slot.x + slot.w / 2, slot.y + 34, 13, 'rgba(253,243,216,0.35)');
      text(ctx, side === 'opp' ? "MIRA'S" : 'YOUR', slot.x + slot.w / 2, slot.y + 64, 'bold 10px Verdana, sans-serif', DIM);
      text(ctx, 'CHAMPION', slot.x + slot.w / 2, slot.y + 78, 'bold 10px Verdana, sans-serif', DIM);
    }
  }
  // VS medallion with live power totals either side.
  const cx = lane.x + 140, cy = 250;
  const op = effPower(state.opp, idx), pp = effPower(state.player, idx);
  const both = state.opp && state.player;
  const oCol = both && op > pp ? '#9fe870' : both && op < pp ? '#ff9d8a' : CREAM;
  const pCol = both && pp > op ? '#9fe870' : both && pp < op ? '#ff9d8a' : CREAM;
  text(ctx, String(op), cx - 38, cy, 'bold 19px Georgia, serif', oCol);
  text(ctx, String(pp), cx + 38, cy, 'bold 19px Georgia, serif', pCol);
  ctx.beginPath(); ctx.arc(cx, cy, 25, 0, Math.PI * 2);
  const vg = ctx.createRadialGradient(cx - 6, cy - 8, 3, cx, cy, 27);
  vg.addColorStop(0, '#3d5a66'); vg.addColorStop(1, '#12262e');
  ctx.fillStyle = vg; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#d4af37'; ctx.stroke();
  text(ctx, 'VS', cx, cy + 1, 'bold 16px Georgia, serif', GOLD);
  // Footer: live read or clash result.
  const fy = lane.y + lane.h - 14;
  if (state.result === 'player') text(ctx, 'YOU WIN ★', cx, fy, 'bold 14px Georgia, serif', '#9fe870');
  else if (state.result === 'opp') text(ctx, 'MIRA WINS ★', cx, fy, 'bold 14px Georgia, serif', '#ff9d8a');
  else if (state.result === 'draw') text(ctx, 'DRAW — both singed', cx, fy, 'bold 13px Georgia, serif', GOLD);
  else if (state.opp || state.player) {
    const msg = pp > op ? `you lead by ${pp - op}` : op > pp ? `Mira leads by ${op - pp}` : 'even — both singed';
    text(ctx, msg, cx, fy, 'italic 12px Georgia, serif', DIM);
  }
}

function drawHands(ctx, game) {
  const oppRects = handLayout(game.opp.hand.length, 68, 96, 8, 50);
  game.opp.hand.forEach((card, i) => {
    const r = oppRects[i];
    drawCard(ctx, card, r.x, r.y, r.w, r.h, { dim: card.cost > game.opp.maxEnergy });
  });
  const rects = handLayout(game.player.hand.length, 98, 138, 10, 334);
  game.player.hand.forEach((card, i) => {
    const r = rects[i];
    const lift = i === game.selected ? 16 : i === game.hover && game.phase === 'player' ? 8 : 0;
    drawCard(ctx, card, r.x, r.y - lift, r.w, r.h, {
      selected: i === game.selected,
      dim: card.cost > game.player.energy && game.phase === 'player',
    });
  });
}

export function drawTable(ctx, game, t) {
  drawBackground(ctx, t, game.phase === 'loss' ? 'loss' : 'play');
  text(ctx, '✦ EMBERFALL DUELS ✦', 105, 24, 'bold 15px Georgia, serif', GOLD);
  panel(ctx, 380, 6, 520, 30);
  fitText(ctx, game.message, 640, 22, 14, 500, CREAM, 'Georgia, serif', 'normal');
  text(ctx, '1–7 · Q/W/E · Enter · M mute', 1175, 24, '11px Verdana, sans-serif', DIM);
  heroRail(ctx, game, 'opp', 48);
  heroRail(ctx, game, 'player', 322);
  drawLog(ctx, game);
  drawHow(ctx);
  drawRightRail(ctx, game);
  for (let i = 0; i < 3; i++) drawLane(ctx, game, i);
  drawHands(ctx, game);
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y, 'bold 20px Georgia, serif', f.color);
  }
  ctx.globalAlpha = 1;
}

const FAN = ['umbral-dragon', 'emberwing-roc', 'glass-leviathan', 'ancient-treant', 'eclipse-panther']
  .map(freshCard);

export function drawTitle(ctx, game, t) {
  drawBackground(ctx, t, 'play');
  drawPortrait(ctx, 'mira', 118, 128, 74);
  drawPortrait(ctx, 'you', 1162, 128, 74);
  text(ctx, 'MIRA, THE ASH SEER', 118, 222, 'bold 13px Georgia, serif', CREAM);
  text(ctx, 'she lays both hands face-up', 118, 240, 'italic 11.5px Georgia, serif', DIM);
  text(ctx, 'YOU, LANTERN KEEPER', 1162, 222, 'bold 13px Georgia, serif', CREAM);
  text(ctx, 'twenty-six hearts of lantern-light', 1162, 240, 'italic 11.5px Georgia, serif', DIM);
  text(ctx, '✦ CARDS OF THE ASHEN COURT ✦', 640, 52, 'bold 15px Verdana, sans-serif', GOLD);
  ctx.save();
  ctx.shadowColor = 'rgba(255,122,60,0.85)'; ctx.shadowBlur = 26;
  text(ctx, 'EMBERFALL', 640, 108, 'bold 74px Georgia, serif', '#fff3d6');
  ctx.restore();
  text(ctx, 'D U E L S', 640, 162, 'bold 40px Georgia, serif', '#ff7a3c');
  text(ctx, 'An open-hand duel across three lanes — read her cards, then outplay them.', 640, 196, 'italic 15px Georgia, serif', CREAM);
  FAN.forEach((card, i) => {
    const cx = 640 + (i - 2) * 118, cy = 292 + Math.abs(i - 2) * 10;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate((i - 2) * 0.09);
    drawCard(ctx, card, -52, -74, 104, 148, {});
    ctx.restore();
  });
  button(ctx, PLAY_BTN, 'BEGIN THE DUEL');
  Object.keys(SUITS).forEach((key, i) => {
    const x = 400 + i * 160;
    drawSuitIcon(ctx, key, x - 34, 436, 9, SUITS[key].color);
    text(ctx, SUITS[key].name, x + 12, 436, 'bold 13px Verdana, sans-serif', CREAM);
  });
  text(ctx, 'Click a card, click a lane · keys 1–7 select, Q/W/E play, Enter ends turn, M mutes', 640, 460, '12px Verdana, sans-serif', DIM);
  void game;
}

export function drawEnd(ctx, game, t) {
  drawTable(ctx, game, t);
  const won = game.phase === 'win';
  ctx.fillStyle = won ? 'rgba(10,60,40,0.45)' : 'rgba(50,16,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  // Confetti for a win, falling ash for a loss.
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5 + t * (won ? 22 : 9) * ((i % 5) - 2)) % W;
    const y = ((i * 61.3 + t * (won ? 55 : 26)) % H + H) % H;
    ctx.save(); ctx.translate((x + W) % W, y); ctx.rotate(t * 2 + i);
    ctx.fillStyle = won ? ['#ffd166', '#ff7a3c', '#7ed957', '#39c2d7'][i % 4] : 'rgba(190,180,175,0.7)';
    ctx.fillRect(-3, -1.5, 6, 3);
    ctx.restore();
  }
  panel(ctx, 390, 62, 500, 356, 'rgba(10,22,30,0.92)');
  drawPortrait(ctx, won ? 'you' : 'mira', 640, 136, 42);
  ctx.save();
  ctx.shadowColor = won ? 'rgba(255,209,102,0.8)' : 'rgba(255,120,100,0.6)'; ctx.shadowBlur = 18;
  text(ctx, won ? '★ VICTORY ★' : 'DEFEAT', 640, 206, 'bold 46px Georgia, serif', won ? GOLD : '#ff9d8a');
  ctx.restore();
  text(ctx, game.endReason, 640, 238, 'italic 14.5px Georgia, serif', CREAM);
  const rows = [
    ['Final life', `${Math.max(0, game.player.life)} — ${Math.max(0, game.opp.life)}`],
    ['Lane stars', `${game.player.stars} — ${game.opp.stars}`],
    ['Rounds', String(game.round)],
    ['Damage dealt', String(game.damageDealt)],
    ['Score', String(game.score)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 264 + i * 16;
    text(ctx, label, 545, y, '12.5px Verdana, sans-serif', DIM, 'right');
    text(ctx, value, 565, y, 'bold 13px Verdana, sans-serif', CREAM, 'left');
  });
  button(ctx, AGAIN_BTN, 'DUEL AGAIN');
}

export function render(ctx, game, t) {
  if (game.phase === 'title') drawTitle(ctx, game, t);
  else if (game.phase === 'win' || game.phase === 'loss') drawEnd(ctx, game, t);
  else drawTable(ctx, game, t);
}
