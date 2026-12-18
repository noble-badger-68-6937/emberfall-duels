// Emberfall Duels — all drawing primitives: backdrop, cards, portraits.
import { W, H, SUITS, ABILITIES } from './config.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, font, color, align = 'center') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Shrink the font until the string fits maxW; returns the size used.
export function fitText(ctx, str, x, y, size, maxW, color, family = 'Georgia, serif', weight = 'bold') {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(str).width > maxW && s > 6) { s -= 0.5; ctx.font = `${weight} ${s}px ${family}`; }
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  return s;
}

const EMBERS = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 173.3) % W, y: (i * 97.7) % H, r: 0.8 + (i % 5) * 0.45, sp: 6 + (i % 7) * 2.2, ph: i * 1.37,
}));

export function drawBackground(ctx, t, mood = 'play') {
  const stops = mood === 'loss' ? ['#1c0f16', '#2a1420', '#120a10'] : ['#0a1a2e', '#0d2b33', '#071018'];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, stops[0]); g.addColorStop(0.55, stops[1]); g.addColorStop(1, stops[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Faint court arches.
  ctx.strokeStyle = 'rgba(255,214,150,0.07)'; ctx.lineWidth = 10;
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 183;
    ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, 150);
    ctx.quadraticCurveTo(x + 55, 40, x + 110, 150); ctx.lineTo(x + 110, H); ctx.stroke();
  }
  // Lantern glows.
  for (const [lx, ly] of [[120, 60], [1160, 60], [120, 430], [1160, 430]]) {
    const rg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 150);
    rg.addColorStop(0, 'rgba(255,176,84,0.30)'); rg.addColorStop(1, 'rgba(255,176,84,0)');
    ctx.fillStyle = rg; ctx.fillRect(lx - 150, ly - 150, 300, 300);
  }
  // The felt table.
  const felt = ctx.createRadialGradient(640, 252, 60, 640, 252, 620);
  felt.addColorStop(0, '#14524a'); felt.addColorStop(0.7, '#0c3a38'); felt.addColorStop(1, '#07231f');
  ctx.beginPath(); ctx.ellipse(640, 252, 618, 232, 0, 0, Math.PI * 2);
  ctx.fillStyle = felt; ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,55,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(640, 252, 600, 218, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(212,175,55,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  // Rune ticks around the rim.
  ctx.strokeStyle = 'rgba(255,220,150,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const x1 = 640 + Math.cos(a) * 604, y1 = 252 + Math.sin(a) * 222;
    const x2 = 640 + Math.cos(a) * 614, y2 = 252 + Math.sin(a) * 229;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // Drifting embers.
  for (const e of EMBERS) {
    const y = ((e.y - t * e.sp) % H + H) % H;
    const x = e.x + Math.sin(t * 0.7 + e.ph) * 9;
    ctx.beginPath(); ctx.arc(x, y, e.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,${150 + (e.ph % 60) | 0},70,${0.35 + 0.3 * Math.sin(t * 2 + e.ph)})`;
    ctx.fill();
  }
}

export function drawSuitIcon(ctx, suit, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color;
  if (suit === 'ember') { // flame
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.75, -s * 0.25, s * 0.55, s * 0.35);
    ctx.quadraticCurveTo(s * 0.4, s * 0.95, 0, s * 0.95);
    ctx.quadraticCurveTo(-s * 0.4, s * 0.95, -s * 0.55, s * 0.35);
    ctx.quadraticCurveTo(-s * 0.75, -s * 0.25, 0, -s);
    ctx.fill();
  } else if (suit === 'tide') { // droplet
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.7, s * 0.15, s * 0.55, s * 0.5);
    ctx.quadraticCurveTo(s * 0.35, s, 0, s);
    ctx.quadraticCurveTo(-s * 0.35, s, -s * 0.55, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.15, 0, -s);
    ctx.fill();
  } else if (suit === 'bloom') { // leaf
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.8);
    ctx.quadraticCurveTo(-s * 0.75, -s * 0.6, s * 0.75, -s * 0.85);
    ctx.quadraticCurveTo(s * 0.8, s * 0.55, -s * 0.7, s * 0.8);
    ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.14); ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.moveTo(-s * 0.6, s * 0.7); ctx.quadraticCurveTo(0, 0, s * 0.6, -s * 0.7); ctx.stroke();
  } else { // crescent moon
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.9, 0, Math.PI * 2);
    ctx.arc(s * 0.45, -s * 0.25, s * 0.72, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }
  ctx.restore();
}

const WINGED = new Set(['roc', 'dragon', 'bat', 'owl', 'moth']);
const FINNED = new Set(['fish', 'eel', 'whale', 'kraken']);
const HORNED = new Set(['stag', 'deer', 'badger']);
const HUMANOID = new Set(['herald', 'singer', 'golem', 'knight', 'treant']);

// Procedural creature portrait inside the card's art window.
export function drawMotif(ctx, card, x, y, w, h) {
  const suit = SUITS[card.suit];
  const cx = x + w / 2, cy = y + h / 2, u = Math.min(w, h) / 60;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, suit.deep); g.addColorStop(1, suit.color);
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 5); ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, 5); ctx.clip();
  // Halo + watermark glyph.
  ctx.beginPath(); ctx.arc(cx, cy - 4 * u, 21 * u, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,244,214,0.28)'; ctx.fill();
  ctx.globalAlpha = 0.22;
  drawSuitIcon(ctx, card.suit, cx, cy, 24 * u, '#ffffff');
  ctx.globalAlpha = 1;
  const dark = suit.deep, light = suit.pale;
  ctx.fillStyle = dark;
  if (WINGED.has(card.motif)) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 2 * u);
      ctx.quadraticCurveTo(cx + dir * 26 * u, cy - 22 * u, cx + dir * 30 * u, cy - 4 * u);
      ctx.quadraticCurveTo(cx + dir * 18 * u, cy - 2 * u, cx + dir * 24 * u, cy + 8 * u);
      ctx.quadraticCurveTo(cx + dir * 10 * u, cy + 6 * u, cx, cy + 8 * u);
      ctx.fill();
    }
  }
  if (FINNED.has(card.motif)) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 8 * u, cy + 6 * u);
      ctx.quadraticCurveTo(cx + dir * 26 * u, cy + 2 * u, cx + dir * 28 * u, cy + 14 * u);
      ctx.quadraticCurveTo(cx + dir * 14 * u, cy + 15 * u, cx + dir * 8 * u, cy + 13 * u);
      ctx.fill();
    }
    ctx.beginPath(); // tail fluke
    ctx.moveTo(cx, cy + 14 * u);
    ctx.quadraticCurveTo(cx - 13 * u, cy + 24 * u, cx - 4 * u, cy + 26 * u);
    ctx.quadraticCurveTo(cx, cy + 21 * u, cx + 4 * u, cy + 26 * u);
    ctx.quadraticCurveTo(cx + 13 * u, cy + 24 * u, cx, cy + 14 * u);
    ctx.fill();
  }
  if (HORNED.has(card.motif)) {
    ctx.strokeStyle = light; ctx.lineWidth = 2.6 * u; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 6 * u, cy - 16 * u);
      ctx.quadraticCurveTo(cx + dir * 16 * u, cy - 26 * u, cx + dir * 13 * u, cy - 34 * u);
      ctx.moveTo(cx + dir * 11 * u, cy - 22 * u);
      ctx.lineTo(cx + dir * 19 * u, cy - 27 * u);
      ctx.stroke();
    }
  }
  if (!HUMANOID.has(card.motif) && !WINGED.has(card.motif)) { // ears
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 4 * u, cy - 15 * u);
      ctx.lineTo(cx + dir * 11 * u, cy - 25 * u);
      ctx.lineTo(cx + dir * 13 * u, cy - 12 * u);
      ctx.fill();
    }
  }
  // Body + head.
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(cx, cy + 10 * u, (HUMANOID.has(card.motif) ? 13 : 15) * u, 15 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy - 9 * u, 10.5 * u, 0, Math.PI * 2); ctx.fill();
  if (card.motif === 'treant' || card.motif === 'sprite') { // leafy crown
    ctx.fillStyle = light;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + i * 7 * u, cy - 19 * u - (2 - Math.abs(i)) * 3 * u, 5 * u, 7 * u, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (card.motif === 'knight' || card.motif === 'golem') { // helm crest
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(cx - 3 * u, cy - 18 * u); ctx.lineTo(cx + 3 * u, cy - 18 * u);
    ctx.lineTo(cx + 1 * u, cy - 27 * u); ctx.lineTo(cx - 1 * u, cy - 27 * u);
    ctx.fill();
  }
  // Belly highlight.
  ctx.beginPath(); ctx.ellipse(cx, cy + 13 * u, 8 * u, 10 * u, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,250,235,0.55)'; ctx.fill();
  // Eyes.
  ctx.fillStyle = '#ffffff';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.arc(cx + dir * 4 * u, cy - 10 * u, 2.1 * u, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#1a1208';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.arc(cx + dir * 4 * u, cy - 10 * u, 1.05 * u, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 5); ctx.stroke();
}

export function drawHeart(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.25, -s * 0.05, -s * 0.62, -s * 0.95, 0, -s * 0.32);
  ctx.bezierCurveTo(s * 0.62, -s * 0.95, s * 1.25, -s * 0.05, 0, s * 0.85);
  ctx.fill(); ctx.restore();
}

export function drawStar(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? s * 0.45 : s, a = -Math.PI / 2 + i * Math.PI / 5;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

export function drawGem(ctx, x, y, s, filled) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.72, 0);
  ctx.closePath();
  if (filled) {
    const g = ctx.createRadialGradient(-s * 0.2, -s * 0.3, 1, 0, 0, s * 1.2);
    g.addColorStop(0, '#c8f6ff'); g.addColorStop(0.5, '#39c2d7'); g.addColorStop(1, '#0d6a8a');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#bff1ff'; ctx.lineWidth = 1; ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(120,130,140,0.35)'; ctx.fill();
    ctx.strokeStyle = 'rgba(180,190,200,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}

// opts: { selected, dim, eff } — eff shown on the shield when in a lane.
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.selected) { ctx.shadowColor = 'rgba(255,209,102,0.95)'; ctx.shadowBlur = 18; }
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fff8ea'); body.addColorStop(0.45, suit.pale); body.addColorStop(1, '#f3e2c2');
  rr(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = body; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = opts.selected ? 3.5 : 2.2;
  ctx.strokeStyle = opts.selected ? '#ffd166' : suit.deep; ctx.stroke();
  rr(ctx, x + 3, y + 3, w - 6, h - 6, w * 0.07);
  ctx.lineWidth = 1.2; ctx.strokeStyle = suit.color; ctx.stroke();
  // Name (shifted right so the cost gem never clips it) + suit line.
  fitText(ctx, card.name, x + w * 0.645, y + h * 0.085, Math.max(9, w * 0.145), w * 0.63, suit.deep);
  drawSuitIcon(ctx, card.suit, x + w * 0.40, y + h * 0.165, w * 0.055, suit.color);
  text(ctx, suit.name, x + w * 0.63, y + h * 0.165, `bold ${Math.max(7, w * 0.095)}px Verdana, sans-serif`, suit.deep);
  // Art window.
  drawMotif(ctx, card, x + w * 0.09, y + h * 0.20, w * 0.82, h * 0.46);
  // Ability.
  const ab = ABILITIES[card.ability];
  if (ab.label) text(ctx, ab.label, x + w / 2, y + h * 0.715, `bold ${Math.max(8, w * 0.115)}px Georgia, serif`, suit.deep);
  if (w >= 76) fitText(ctx, ab.text, x + w * 0.42, y + h * (ab.label ? 0.795 : 0.75), w * 0.095, w * 0.78, '#4a3826', 'Verdana, sans-serif', 'normal');
  // Cost gem, top-left.
  const gr = w * 0.145, gx = x + gr + 2, gy = y + gr + 2;
  const gg = ctx.createRadialGradient(gx - gr * 0.3, gy - gr * 0.3, 1, gx, gy, gr * 1.25);
  gg.addColorStop(0, '#bfe9ff'); gg.addColorStop(0.55, '#2f7fd0'); gg.addColorStop(1, '#123f74');
  ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2);
  ctx.fillStyle = gg; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#eaf7ff'; ctx.stroke();
  text(ctx, String(card.cost), gx, gy + 0.5, `bold ${gr * 1.25}px Georgia, serif`, '#ffffff');
  // Power shield, bottom-right (effective power in lanes).
  const shown = opts.eff !== undefined ? opts.eff : card.power;
  const sr = w * 0.16, sx = x + w - sr - 3, sy = y + h - sr - 3;
  ctx.beginPath();
  ctx.moveTo(sx - sr, sy - sr * 0.8);
  ctx.lineTo(sx + sr, sy - sr * 0.8);
  ctx.lineTo(sx + sr, sy + sr * 0.25);
  ctx.quadraticCurveTo(sx + sr, sy + sr * 0.95, sx, sy + sr * 1.15);
  ctx.quadraticCurveTo(sx - sr, sy + sr * 0.95, sx - sr, sy + sr * 0.25);
  ctx.closePath();
  ctx.fillStyle = shown > card.power ? '#2e7d32' : shown < card.power ? '#b03a2e' : '#6d4c2f';
  ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffe9b8'; ctx.stroke();
  text(ctx, String(shown), sx, sy + sr * 0.05, `bold ${sr * 1.3}px Georgia, serif`, '#ffffff');
  if (card.hexed) {
    const label = `HEXED −${card.hexed}`;
    ctx.font = `bold ${Math.max(7, w * 0.09)}px Verdana, sans-serif`;
    const bw = ctx.measureText(label).width + 8;
    rr(ctx, x + w / 2 - bw / 2, y + h * 0.60, bw, w * 0.15, 4);
    ctx.fillStyle = 'rgba(58,28,113,0.92)'; ctx.fill();
    text(ctx, label, x + w / 2, y + h * 0.60 + w * 0.075, ctx.font, '#e6dbff');
  }
  if (opts.dim) {
    rr(ctx, x, y, w, h, w * 0.09);
    ctx.fillStyle = 'rgba(8,12,20,0.48)'; ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#3a1c71'); g.addColorStop(1, '#14092e');
  rr(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#d4af37'; ctx.stroke();
  drawSuitIcon(ctx, 'ember', x + w / 2, y + h / 2, w * 0.22, '#ffb054');
}

// who: 'mira' | 'you'
export function drawPortrait(ctx, who, cx, cy, r) {
  const mira = who === 'mira';
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const bg = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.2, cx, cy, r * 1.3);
  if (mira) { bg.addColorStop(0, '#5a2a4a'); bg.addColorStop(1, '#1c0f22'); }
  else { bg.addColorStop(0, '#1d5a5e'); bg.addColorStop(1, '#08222b'); }
  ctx.fillStyle = bg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Hood / cloak silhouette.
  ctx.fillStyle = mira ? '#2c1230' : '#0d3038';
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.95, cy - r * 0.55, cx, cy - r * 0.92);
  ctx.quadraticCurveTo(cx + r * 0.95, cy - r * 0.55, cx + r, cy + r);
  ctx.closePath(); ctx.fill();
  // Face.
  const skin = ctx.createRadialGradient(cx - r * 0.15, cy - r * 0.25, r * 0.1, cx, cy, r * 0.62);
  skin.addColorStop(0, '#ffe3c4'); skin.addColorStop(1, mira ? '#e8b48f' : '#dfa97e');
  ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.08, r * 0.42, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin; ctx.fill();
  // Hair cap + side locks (face stays clear).
  ctx.fillStyle = mira ? '#3a1c2e' : '#22303a';
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.42, r * 0.46, r * 0.30, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * r * 0.47, cy + r * 0.05, r * 0.13, r * 0.5, dir * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes + smile.
  ctx.fillStyle = mira ? '#ff7a3c' : '#0d4a4a';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.arc(cx + dir * r * 0.17, cy - r * 0.12, r * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,60,40,0.8)'; ctx.lineWidth = Math.max(1.2, r * 0.03); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.10, r * 0.16, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  if (mira) { // gold circlet + flame gem
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.30, r * 0.44, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    drawSuitIcon(ctx, 'ember', cx, cy - r * 0.52, r * 0.13, '#ffb054');
  } else { // shoulder lantern with glow
    const lx = cx + r * 0.58, ly = cy + r * 0.52;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, r * 0.55);
    glow.addColorStop(0, 'rgba(255,190,90,0.85)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - r * 0.55, ly - r * 0.55, r * 1.1, r * 1.1);
    rr(ctx, lx - r * 0.11, ly - r * 0.15, r * 0.22, r * 0.30, r * 0.04);
    ctx.fillStyle = '#ffd98a'; ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.035); ctx.strokeStyle = '#6d4c2f'; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2, r * 0.06); ctx.strokeStyle = '#d4af37'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r + Math.max(2, r * 0.06), 0, Math.PI * 2);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,220,150,0.4)'; ctx.stroke();
}
