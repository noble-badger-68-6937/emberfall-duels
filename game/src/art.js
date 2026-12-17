// Procedural canvas art: the lantern-lit table, suit icons, creature
// motifs, hero portraits and the card faces themselves. No image files.
import { SUITS, ABILITIES, W, H } from './config.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, s, x, y, size, color, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function fitText(ctx, s, x, y, maxW, size, color, weight = 700, font = 'Georgia, serif') {
  let sz = size;
  ctx.font = `${weight} ${sz}px ${font}`;
  while (ctx.measureText(s).width > maxW && sz > 6) {
    sz -= 0.5;
    ctx.font = `${weight} ${sz}px ${font}`;
  }
  text(ctx, s, x, y, sz, color, 'center', weight, font);
  return sz;
}

const EMBERS = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 173.3) % W, y: (i * 97.7) % H, r: 0.8 + (i % 4) * 0.55, p: i * 1.7,
}));

export function drawBackground(ctx, t, mood = 'duel') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'loss') { g.addColorStop(0, '#1c0f16'); g.addColorStop(0.55, '#2a1420'); g.addColorStop(1, '#120a10'); }
  else { g.addColorStop(0, '#0a1a2e'); g.addColorStop(0.55, '#0d2b33'); g.addColorStop(1, '#071018'); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Distant arches of the Ashen Court.
  ctx.fillStyle = 'rgba(255,214,150,0.05)';
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 185;
    ctx.beginPath();
    ctx.moveTo(x, 300); ctx.lineTo(x, 130);
    ctx.quadraticCurveTo(x + 55, 40, x + 110, 130);
    ctx.lineTo(x + 110, 300); ctx.closePath(); ctx.fill();
  }
  // Lantern glows.
  for (const [lx, ly, lr, c] of [[150, 70, 190, '255,170,80'], [1130, 60, 200, '255,170,80'],
                                  [640, 30, 260, '120,220,230'], [640, 470, 300, '255,140,70']]) {
    const rg = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
    rg.addColorStop(0, `rgba(${c},0.20)`);
    rg.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
  }
  // The great felt table.
  const tg = ctx.createRadialGradient(640, 250, 80, 640, 250, 640);
  tg.addColorStop(0, mood === 'loss' ? '#3d2430' : '#14524a');
  tg.addColorStop(0.75, mood === 'loss' ? '#2a1822' : '#0c3a38');
  tg.addColorStop(1, '#07231f');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.ellipse(640, 252, 618, 232, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(232,190,110,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(640, 252, 618, 232, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,110,0.28)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(640, 252, 596, 214, 0, 0, Math.PI * 2); ctx.stroke();
  // Rune ring ticks.
  ctx.strokeStyle = 'rgba(255,220,160,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const x1 = 640 + Math.cos(a) * 596, y1 = 252 + Math.sin(a) * 214;
    const x2 = 640 + Math.cos(a) * 606, y2 = 252 + Math.sin(a) * 221;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // Drifting embers (frozen when t is fixed, e.g. screenshots).
  for (const e of EMBERS) {
    const yy = (e.y - (t * 9 + e.p * 13) % (H + 30) + H + 30) % (H + 30) - 15;
    const xx = e.x + Math.sin(t * 0.9 + e.p) * 7;
    ctx.fillStyle = `rgba(255,${170 + (e.p * 7) % 60},90,${0.25 + 0.2 * Math.sin(t * 2 + e.p)})`;
    ctx.beginPath(); ctx.arc(xx, yy, e.r, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSuitIcon(ctx, suit, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const icon = SUITS[suit].icon;
  if (icon === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.15, s * 0.55, s * 0.45);
    ctx.quadraticCurveTo(s * 0.3, s * 0.95, 0, s * 0.95);
    ctx.quadraticCurveTo(-s * 0.3, s * 0.95, -s * 0.55, s * 0.45);
    ctx.quadraticCurveTo(-s * 0.85, -s * 0.15, 0, -s);
    ctx.fill();
  } else if (icon === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.8, s * 0.15, s * 0.62, s * 0.5);
    ctx.quadraticCurveTo(s * 0.4, s, 0, s);
    ctx.quadraticCurveTo(-s * 0.4, s, -s * 0.62, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.8, s * 0.15, 0, -s);
    ctx.fill();
  } else if (icon === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.8);
    ctx.quadraticCurveTo(-s * 0.75, -s * 0.6, s * 0.75, -s * 0.85);
    ctx.quadraticCurveTo(s * 0.8, s * 0.55, -s * 0.7, s * 0.8);
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, s * 0.14);
    ctx.beginPath(); ctx.moveTo(-s * 0.62, s * 0.72); ctx.quadraticCurveTo(0, 0, s * 0.6, -s * 0.7); ctx.stroke();
  } else { // moon
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85, Math.PI * 0.35, Math.PI * 1.65); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.12, s * 0.68, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// Stylised creature silhouettes, one family per motif, drawn from a shared
// body plan (body, head, eyes) plus motif ears / horns / wings / fins.
export function drawMotif(ctx, motif, cx, cy, s, suit) {
  const c = SUITS[suit];
  ctx.save();
  ctx.translate(cx, cy);
  // Halo emblem behind the creature.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.arc(0, 0, s * 1.06, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, s * 1.06, 0, Math.PI * 2); ctx.stroke();
  drawSuitIcon(ctx, suit, 0, -s * 0.08, s * 0.92, 'rgba(255,255,255,0.20)');

  const winged = ['roc', 'bat', 'owl', 'moth', 'dragon', 'sprite'].includes(motif);
  const finned = ['fish', 'eel', 'whale', 'kraken', 'singer'].includes(motif);
  const horned = ['stag', 'deer', 'dragon', 'golem', 'treant'].includes(motif);
  const eared = ['fox', 'badger', 'panther', 'owl', 'bat'].includes(motif);

  ctx.fillStyle = c.deep;
  if (winged) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.25, -s * 0.1);
      ctx.quadraticCurveTo(dir * s * 1.25, -s * 0.95, dir * s * 1.05, s * 0.15);
      ctx.quadraticCurveTo(dir * s * 0.8, -s * 0.05, dir * s * 0.72, s * 0.42);
      ctx.quadraticCurveTo(dir * s * 0.45, s * 0.15, dir * s * 0.25, s * 0.35);
      ctx.closePath(); ctx.fill();
    }
  }
  if (finned) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.4, s * 0.15);
      ctx.quadraticCurveTo(dir * s * 1.15, s * 0.45, dir * s * 0.95, s * 0.85);
      ctx.quadraticCurveTo(dir * s * 0.5, s * 0.62, dir * s * 0.35, s * 0.55);
      ctx.closePath(); ctx.fill();
    }
    if (motif === 'kraken') {
      ctx.strokeStyle = c.deep; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * s * 0.26, s * 0.62);
        ctx.quadraticCurveTo(i * s * 0.4, s * 1.05, i * s * 0.2 + (i % 2) * s * 0.18, s * 1.12);
        ctx.stroke();
      }
    }
  }
  // Body + head.
  const bodyG = ctx.createLinearGradient(0, -s, 0, s);
  bodyG.addColorStop(0, c.color);
  bodyG.addColorStop(1, c.deep);
  ctx.fillStyle = bodyG;
  ctx.beginPath(); ctx.ellipse(0, s * 0.42, s * 0.52, s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -s * 0.28, s * 0.44, 0, Math.PI * 2); ctx.fill();
  if (eared) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.38, -s * 0.55);
      ctx.lineTo(dir * s * 0.5, -s * 1.02);
      ctx.lineTo(dir * s * 0.08, -s * 0.68);
      ctx.closePath(); ctx.fill();
    }
  }
  if (horned) {
    ctx.strokeStyle = c.pale; ctx.lineWidth = s * 0.11; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.3, -s * 0.6);
      ctx.quadraticCurveTo(dir * s * 0.85, -s * 0.85, dir * s * 0.78, -s * 1.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.62, -s * 0.8);
      ctx.lineTo(dir * s * 0.95, -s * 0.95);
      ctx.stroke();
    }
  }
  if (motif === 'knight' || motif === 'herald' || motif === 'golem') {
    ctx.fillStyle = c.pale;
    ctx.fillRect(-s * 0.09, -s * 1.05, s * 0.18, s * 0.42); // crest plume
  }
  if (motif === 'sprite' || motif === 'treant' || motif === 'deer') {
    drawSuitIcon(ctx, 'bloom', s * 0.34, -s * 0.78, s * 0.24, '#eaffd0');
  }
  // Muzzle / belly highlight.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.52, s * 0.3, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes.
  ctx.fillStyle = '#fff8e6';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.arc(dir * s * 0.17, -s * 0.32, s * 0.085, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#14100c';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.arc(dir * s * 0.17, -s * 0.32, s * 0.042, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Hero portraits: Mira the Ash Seer (hooded, ember eyes) and You (lantern
// keeper). Drawn inside a medallion of radius r.
export function drawPortrait(ctx, who, cx, cy, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  if (who === 'mira') { g.addColorStop(0, '#4a1e3f'); g.addColorStop(1, '#1c0f26'); }
  else { g.addColorStop(0, '#14524a'); g.addColorStop(1, '#0a2e33'); }
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Hood / cloak.
  ctx.fillStyle = who === 'mira' ? '#2c1230' : '#0d3d3a';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.95, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.9, cy - r * 0.75, cx, cy - r * 0.92);
  ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 0.75, cx + r * 0.95, cy + r);
  ctx.closePath(); ctx.fill();
  // Face.
  const fg = ctx.createRadialGradient(cx, cy - r * 0.18, r * 0.1, cx, cy, r * 0.75);
  fg.addColorStop(0, '#ffe3c2'); fg.addColorStop(1, '#d99a68');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.08, r * 0.44, r * 0.56, 0, 0, Math.PI * 2); ctx.fill();
  // Hair: a cap over the crown plus side locks, face stays clear.
  ctx.fillStyle = who === 'mira' ? '#17101f' : '#3a2415';
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.34, r * 0.47, r * 0.34, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(cx, cy - r * 0.52, cx - r * 0.47, cy - r * 0.34);
  ctx.closePath(); ctx.fill();
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * r * 0.44, cy + r * 0.08, r * 0.13, r * 0.42, dir * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = who === 'mira' ? '#ffb03a' : '#123a33';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(cx + dir * r * 0.18, cy - r * 0.08, r * 0.085, r * 0.06, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Mouth.
  ctx.strokeStyle = '#8a4b2d'; ctx.lineWidth = Math.max(1.4, r * 0.045); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.16, r * 0.15, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  if (who === 'mira') {
    // Ash circlet with ember gem.
    ctx.strokeStyle = '#e8be6e'; ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.34, r * 0.46, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    drawSuitIcon(ctx, 'ember', cx, cy - r * 0.62, r * 0.17, '#ff8a3c');
  } else {
    // Lantern at the shoulder.
    const lx = cx + r * 0.62, ly = cy + r * 0.42;
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, r * 0.55);
    lg.addColorStop(0, 'rgba(255,200,110,0.85)'); lg.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = lg; ctx.fillRect(lx - r * 0.55, ly - r * 0.55, r * 1.1, r * 1.1);
    ctx.fillStyle = '#ffd98a';
    rr(ctx, lx - r * 0.13, ly - r * 0.18, r * 0.26, r * 0.36, r * 0.06); ctx.fill();
    ctx.strokeStyle = '#5a3d16'; ctx.lineWidth = r * 0.05;
    rr(ctx, lx - r * 0.13, ly - r * 0.18, r * 0.26, r * 0.36, r * 0.06); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#e8be6e'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
}

// One card face. opts: { selected, dim, lift, effPower, small }
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const c = SUITS[card.suit];
  const lift = opts.lift || 0;
  y -= lift;
  ctx.save();
  if (opts.selected) {
    ctx.shadowColor = 'rgba(255,210,110,0.95)';
    ctx.shadowBlur = 22;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
  }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, c.pale);
  g.addColorStop(0.34, '#fffaf0');
  g.addColorStop(1, c.pale);
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, w * 0.09); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffd76e' : c.deep;
  ctx.lineWidth = opts.selected ? 3.4 : 2.2;
  rr(ctx, x, y, w, h, w * 0.09); ctx.stroke();
  ctx.strokeStyle = c.color; ctx.lineWidth = 1.2;
  rr(ctx, x + 3.5, y + 3.5, w - 7, h - 7, w * 0.07); ctx.stroke();

  // Art window.
  const ax = x + w * 0.09, ay = y + h * 0.20, aw = w * 0.82, ah = h * 0.46;
  const ag = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  ag.addColorStop(0, c.deep); ag.addColorStop(1, c.color);
  ctx.fillStyle = ag;
  rr(ctx, ax, ay, aw, ah, 6); ctx.fill();
  ctx.save();
  rr(ctx, ax, ay, aw, ah, 6); ctx.clip();
  drawMotif(ctx, card.motif, x + w / 2, ay + ah * 0.52, Math.min(aw, ah) * 0.42, card.suit);
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,16,12,0.35)'; ctx.lineWidth = 1;
  rr(ctx, ax, ay, aw, ah, 6); ctx.stroke();

  // Name banner.
  const nameSize = Math.max(9, Math.min(13.5, w * 0.135));
  fitText(ctx, card.name.toUpperCase(), x + w * 0.61, y + h * 0.105, w * 0.70, nameSize, '#241a10');
  // Suit line.
  drawSuitIcon(ctx, card.suit, x + w / 2 - w * 0.20, y + h * 0.165, h * 0.026, c.deep);
  text(ctx, c.name, x + w / 2 + w * 0.04, y + h * 0.165, Math.max(7.5, w * 0.085), c.deep);

  // Ability text.
  const ab = ABILITIES[card.ability];
  if (ab.label) {
    text(ctx, ab.label, x + w / 2, y + h * 0.725, Math.max(8.5, w * 0.105), c.deep);
    if (w >= 76) fitText(ctx, ab.text, x + w / 2, y + h * 0.79, w * 0.86, 8.6, '#4a3a26', 600, 'Verdana, sans-serif');
  } else if (w >= 76) {
    fitText(ctx, 'a steady champion', x + w / 2, y + h * 0.75, w * 0.86, 8.6, '#6a5638', 600, 'Verdana, sans-serif');
  }

  // Cost gem (top-left) and power shield (bottom-right).
  const gemR = w * 0.145;
  const gx = x + gemR * 0.95, gy = y + gemR * 0.95;
  const gg = ctx.createRadialGradient(gx - 3, gy - 3, 2, gx, gy, gemR);
  gg.addColorStop(0, '#bfe9ff'); gg.addColorStop(1, '#1668b4');
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.arc(gx, gy, gemR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#eaf7ff'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, String(card.cost), gx, gy + 0.5, gemR * 1.15, '#ffffff');

  const eff = opts.effPower != null ? opts.effPower : card.power;
  const sx = x + w - gemR * 0.95, sy = y + h - gemR * 0.95;
  ctx.fillStyle = eff > card.power ? '#1e7a34' : eff < card.power ? '#a12622' : '#7a2410';
  ctx.beginPath();
  ctx.moveTo(sx, sy - gemR);
  ctx.quadraticCurveTo(sx + gemR, sy - gemR * 0.7, sx + gemR * 0.82, sy + gemR * 0.25);
  ctx.quadraticCurveTo(sx + gemR * 0.5, sy + gemR * 0.9, sx, sy + gemR * 1.05);
  ctx.quadraticCurveTo(sx - gemR * 0.5, sy + gemR * 0.9, sx - gemR * 0.82, sy + gemR * 0.25);
  ctx.quadraticCurveTo(sx - gemR, sy - gemR * 0.7, sx, sy - gemR);
  ctx.fill();
  ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, String(eff), sx, sy + 0.5, gemR * 1.15, '#ffffff');

  if (card.hexed) {
    ctx.fillStyle = 'rgba(58,28,113,0.88)';
    rr(ctx, x + w * 0.08, y + h * 0.86, w * 0.52, h * 0.105, 5); ctx.fill();
    text(ctx, `HEXED −${card.hexed}`, x + w * 0.34, y + h * 0.915, Math.max(7.5, w * 0.082), '#e6dbff');
  }
  if (opts.dim) {
    ctx.fillStyle = 'rgba(10,14,20,0.48)';
    rr(ctx, x, y, w, h, w * 0.09); ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#3a1c71'); g.addColorStop(1, '#160b2e');
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, w * 0.09); ctx.fill();
  ctx.strokeStyle = '#e8be6e'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, w * 0.09); ctx.stroke();
  drawSuitIcon(ctx, 'ember', x + w / 2, y + h / 2, w * 0.26, '#ffb03a');
}

export function drawHeart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.85);
  ctx.bezierCurveTo(x - s * 1.15, y, x - s * 0.55, y - s * 0.95, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.55, y - s * 0.95, x + s * 1.15, y, x, y + s * 0.85);
  ctx.fill();
}

export function drawStar(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? s : s * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

export function drawGem(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = filled ? '#39c2d7' : 'rgba(120,150,160,0.28)';
  ctx.strokeStyle = filled ? '#c8f2f7' : 'rgba(160,190,200,0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.rect(-s / 2, -s / 2, s, s); ctx.fill(); ctx.stroke();
  ctx.restore();
}
