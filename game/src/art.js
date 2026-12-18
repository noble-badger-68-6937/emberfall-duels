// Emberfall Duels art: all procedural canvas painting — court
// background, suit icons, creature motifs, hero portraits and cards.
// Georgia for display type, Verdana for small print; no web fonts.

import { W, H, SUITS, ABILITIES } from './config.js';

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight || ''} ${size}px ${opts.font || 'Georgia, serif'}`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = opts.baseline || 'middle';
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = opts.glowBlur || 12; }
  ctx.fillText(str, x, y);
  ctx.restore();
}

// Shrink a font until the string fits maxW; returns the size used.
export function fitText(ctx, str, x, y, size, maxW, color, opts = {}) {
  let s = size;
  ctx.save();
  const family = opts.font || 'Georgia, serif';
  while (s > 6) {
    ctx.font = `${opts.weight || ''} ${s}px ${family}`.trim();
    if (ctx.measureText(str).width <= maxW) break;
    s -= 0.5;
  }
  ctx.restore();
  text(ctx, str, x, y, s, color, opts);
  return s;
}

export function drawHeart(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-11, -2, -7, -11, 0, -5);
  ctx.bezierCurveTo(7, -11, 11, -2, 0, 7);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawGem(ctx, x, y, r, filled) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.75, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.75, y);
  ctx.closePath();
  if (filled) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r * 1.3);
    g.addColorStop(0, '#d9fbff');
    g.addColorStop(0.45, '#39c2d7');
    g.addColorStop(1, '#0d4a63');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = 'rgba(120,130,140,0.35)';
  }
  ctx.fill();
  ctx.strokeStyle = filled ? '#c8f2f7' : 'rgba(160,170,180,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawSuitIcon(ctx, suit, x, y, size, color) {
  const c = color || SUITS[suit].color;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = c;
  ctx.strokeStyle = c;
  const s = size / 20;
  ctx.scale(s, s);
  if (suit === 'ember') {
    // Flame: outer teardrop with a hooked tip.
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.bezierCurveTo(5, -4, 8, 0, 8, 4);
    ctx.bezierCurveTo(8, 9, 4, 12, 0, 12);
    ctx.bezierCurveTo(-4, 12, -8, 9, -8, 4);
    ctx.bezierCurveTo(-8, 0, -4, -3, -2, -7);
    ctx.bezierCurveTo(-1, -4, 1, -3, 2, -5);
    ctx.bezierCurveTo(1, -8, 0, -10, 0, -11);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'tide') {
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.bezierCurveTo(5, -3, 8, 2, 8, 5);
    ctx.bezierCurveTo(8, 10, 4, 12, 0, 12);
    ctx.bezierCurveTo(-4, 12, -8, 10, -8, 5);
    ctx.bezierCurveTo(-8, 2, -5, -3, 0, -11);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(-2.5, 4, 1.8, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'bloom') {
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.bezierCurveTo(8, -6, 9, 3, 3, 9);
    ctx.bezierCurveTo(0, 11, -3, 11, -5, 9);
    ctx.bezierCurveTo(-9, 2, -7, -7, 0, -11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,20,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3, 10);
    ctx.quadraticCurveTo(0, 0, 1, -9);
    ctx.stroke();
  } else {
    // VOID crescent moon.
    ctx.beginPath();
    ctx.arc(0, 0, 10, Math.PI * 0.35, Math.PI * 1.65);
    ctx.quadraticCurveTo(6, 0, Math.cos(Math.PI * 0.35) * 10, Math.sin(Math.PI * 0.35) * 10);
    ctx.closePath();
    ctx.fill();
    drawStar(ctx, 7, -7, 3.2, c);
  }
  ctx.restore();
}

// Deterministic pseudo-random from an integer seed (stable scenery).
function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawBackground(ctx, t, mood = 'normal') {
  const loss = mood === 'loss';
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (loss) {
    sky.addColorStop(0, '#1c0f16');
    sky.addColorStop(0.55, '#2a1420');
    sky.addColorStop(1, '#120a10');
  } else {
    sky.addColorStop(0, '#0a1a2e');
    sky.addColorStop(0.55, '#0d2b33');
    sky.addColorStop(1, '#071018');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Seven faint court arches along the back wall.
  ctx.save();
  ctx.strokeStyle = loss ? 'rgba(255,160,170,0.10)' : 'rgba(140,220,230,0.10)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const ax = 110 + i * 176;
    ctx.beginPath();
    ctx.moveTo(ax - 62, 470);
    ctx.lineTo(ax - 62, 150);
    ctx.arc(ax, 150, 62, Math.PI, 0);
    ctx.lineTo(ax + 62, 470);
    ctx.stroke();
  }
  ctx.restore();

  // Four hanging lantern glows.
  for (const [lx, ly] of [[180, 70], [500, 44], [780, 44], [1100, 70]]) {
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 120);
    g.addColorStop(0, loss ? 'rgba(255,150,140,0.28)' : 'rgba(255,190,90,0.30)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd9a8';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The great felt ellipse with a gold double rim and rune ticks.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(640, 252, 618, 232, 0, 0, Math.PI * 2);
  const felt = ctx.createRadialGradient(640, 230, 60, 640, 252, 640);
  if (loss) {
    felt.addColorStop(0, '#3d2432');
    felt.addColorStop(0.6, '#2c1826');
    felt.addColorStop(1, '#1a0e18');
  } else {
    felt.addColorStop(0, '#14524a');
    felt.addColorStop(0.6, '#0c3a38');
    felt.addColorStop(1, '#07231f');
  }
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,55,0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(640, 252, 600, 218, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(212,175,55,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,168,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const x1 = 640 + Math.cos(a) * 592;
    const y1 = 252 + Math.sin(a) * 212;
    const x2 = 640 + Math.cos(a) * 602;
    const y2 = 252 + Math.sin(a) * 220;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  // Seventy drifting embers, deterministic in t (frozen for shots).
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const baseX = seeded(i + 1) * W;
    const baseY = seeded(i + 101) * H;
    const drift = (t * (6 + seeded(i + 201) * 10)) % (H + 40);
    const x = baseX + Math.sin(t * 0.7 + i) * 14;
    const y = H + 20 - ((H + 20 - baseY + drift) % (H + 40));
    const r = 0.8 + seeded(i + 301) * 1.9;
    const twinkle = 0.35 + 0.4 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
    ctx.fillStyle = loss
      ? `rgba(200,180,190,${twinkle * 0.7})`
      : `rgba(255,${150 + Math.floor(seeded(i + 401) * 70)},80,${twinkle})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Procedural creature silhouettes by motif family, painted inside the
// card art window over a halo and a big suit-glyph watermark.
const WINGED = new Set(['roc', 'bat', 'owl', 'moth', 'dragon', 'sprite']);
const FINNED = new Set(['fish', 'eel', 'whale', 'kraken']);
const HORNED = new Set(['stag', 'deer', 'treant', 'golem', 'knight']);
const EARED = new Set(['fox', 'badger', 'panther']);

export function drawMotif(ctx, card, x, y, w, h) {
  const suit = SUITS[card.suit];
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  rr(ctx, x, y, w, h, 6);
  ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, suit.deep);
  g.addColorStop(1, suit.color);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // Halo + watermark glyph.
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, w * 0.55);
  halo.addColorStop(0, 'rgba(255,255,255,0.35)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 0.22;
  drawSuitIcon(ctx, card.suit, cx, cy, h * 1.15, '#ffffff');
  ctx.globalAlpha = 1;

  const body = suit.deep;
  const accent = suit.pale;
  const bw = w * 0.34;
  const bh = h * 0.36;
  ctx.fillStyle = body;

  if (WINGED.has(card.motif)) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - bh * 0.2);
      ctx.quadraticCurveTo(cx + dir * w * 0.46, cy - bh * 0.95, cx + dir * w * 0.42, cy + bh * 0.1);
      ctx.quadraticCurveTo(cx + dir * w * 0.26, cy - bh * 0.05, cx + dir * w * 0.3, cy + bh * 0.45);
      ctx.quadraticCurveTo(cx + dir * w * 0.14, cy + bh * 0.2, cx, cy + bh * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (FINNED.has(card.motif)) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * bw * 0.7, cy + bh * 0.1);
      ctx.quadraticCurveTo(cx + dir * w * 0.44, cy - bh * 0.5, cx + dir * w * 0.4, cy + bh * 0.55);
      ctx.quadraticCurveTo(cx + dir * bw * 0.9, cy + bh * 0.45, cx + dir * bw * 0.7, cy + bh * 0.1);
      ctx.fill();
    }
    // Tail fin below.
    ctx.beginPath();
    ctx.moveTo(cx, cy + bh * 0.8);
    ctx.lineTo(cx - bw * 0.55, cy + bh * 1.25);
    ctx.lineTo(cx + bw * 0.55, cy + bh * 1.25);
    ctx.closePath();
    ctx.fill();
  }
  if (HORNED.has(card.motif)) {
    ctx.strokeStyle = body;
    ctx.lineWidth = Math.max(2, w * 0.045);
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * bw * 0.35, cy - bh * 0.95);
      ctx.quadraticCurveTo(cx + dir * bw * 0.95, cy - bh * 1.35, cx + dir * bw * 1.05, cy - bh * 1.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + dir * bw * 0.75, cy - bh * 1.25);
      ctx.lineTo(cx + dir * bw * 1.25, cy - bh * 1.45);
      ctx.stroke();
    }
  }
  if (EARED.has(card.motif)) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * bw * 0.25, cy - bh * 0.95);
      ctx.lineTo(cx + dir * bw * 0.85, cy - bh * 1.55);
      ctx.lineTo(cx + dir * bw * 0.95, cy - bh * 0.7);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (card.motif === 'herald' || card.motif === 'singer') {
    // Raised arms / banner pole for the humanoid champions.
    ctx.strokeStyle = body;
    ctx.lineWidth = Math.max(2, w * 0.05);
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * bw * 0.5, cy - bh * 0.1);
      ctx.lineTo(cx + dir * bw * 1.25, cy - bh * 0.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx + bw * 1.25, cy - bh * 1.5);
    ctx.lineTo(cx + bw * 1.25, cy + bh * 0.9);
    ctx.stroke();
    ctx.fillStyle = suit.color;
    ctx.beginPath();
    ctx.moveTo(cx + bw * 1.25, cy - bh * 1.5);
    ctx.lineTo(cx + bw * 1.95, cy - bh * 1.25);
    ctx.lineTo(cx + bw * 1.25, cy - bh * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = body;
  }

  // Body and head.
  ctx.beginPath();
  ctx.ellipse(cx, cy + bh * 0.25, bw * 0.78, bh * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy - bh * 0.72, bw * 0.52, 0, Math.PI * 2);
  ctx.fill();
  // Belly highlight.
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(cx, cy + bh * 0.5, bw * 0.34, bh * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Eyes.
  ctx.fillStyle = '#ffffff';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + dir * bw * 0.22, cy - bh * 0.78, Math.max(1.4, w * 0.032), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#101418';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + dir * bw * 0.22, cy - bh * 0.78, Math.max(0.8, w * 0.016), 0, Math.PI * 2);
    ctx.fill();
  }
  // Suit gem on the chest.
  drawSuitIcon(ctx, card.suit, cx, cy + bh * 0.42, h * 0.3, suit.color);
  ctx.restore();
}

// Hero portrait medallion: Mira (ember eyes, gold circlet) or You
// (dark teal eyes, shoulder lantern).
export function drawPortrait(ctx, who, cx, cy, r) {
  const mira = who === 'opp';
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const bg = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r);
  if (mira) { bg.addColorStop(0, '#5a2a3a'); bg.addColorStop(1, '#24101e'); }
  else { bg.addColorStop(0, '#1d4a52'); bg.addColorStop(1, '#0a2229'); }
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Hood / cloak silhouette.
  ctx.fillStyle = mira ? '#3a1c2e' : '#123a3f';
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.95, cy - r * 0.55, cx, cy - r * 0.92);
  ctx.quadraticCurveTo(cx + r * 0.95, cy - r * 0.55, cx + r, cy + r);
  ctx.closePath();
  ctx.fill();
  // Shoulders.
  ctx.fillStyle = mira ? '#6e2438' : '#17555c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 1.02, r * 0.78, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Face.
  const skin = ctx.createRadialGradient(cx - r * 0.12, cy - r * 0.3, r * 0.08, cx, cy - r * 0.08, r * 0.55);
  skin.addColorStop(0, '#ffe3c4');
  skin.addColorStop(1, '#e8b48c');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.1, r * 0.4, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hair cap and side locks, keeping the face clear.
  ctx.fillStyle = mira ? '#2a1220' : '#1c2b33';
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.42, r * 0.44, r * 0.3, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * r * 0.44, cy + r * 0.08, r * 0.15, r * 0.48, dir * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes and smile.
  ctx.fillStyle = mira ? '#ff7a3c' : '#0d3a42';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * r * 0.16, cy - r * 0.14, r * 0.055, r * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,60,40,0.8)';
  ctx.lineWidth = Math.max(1.2, r * 0.035);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.1, r * 0.16, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Cheek warmth.
  ctx.fillStyle = 'rgba(255,140,110,0.35)';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * r * 0.27, cy + r * 0.04, r * 0.09, r * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (mira) {
    // Gold circlet with a flame gem.
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.34, r * 0.42, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    drawSuitIcon(ctx, 'ember', cx, cy - r * 0.62, r * 0.42);
  } else {
    // Shoulder lantern with a warm glow.
    const lx = cx + r * 0.58;
    const ly = cy + r * 0.52;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, r * 0.55);
    glow.addColorStop(0, 'rgba(255,200,100,0.85)');
    glow.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c14';
    rr(ctx, lx - r * 0.13, ly - r * 0.2, r * 0.26, r * 0.4, r * 0.05);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    rr(ctx, lx - r * 0.085, ly - r * 0.13, r * 0.17, r * 0.26, r * 0.04);
    ctx.fill();
  }
  ctx.restore();

  // Medallion rim.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = Math.max(2, r * 0.055);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.93, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,230,170,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

// One card face. opts: {selected, dim, effPower (lane display),
// showAbility}. Cost gem top-left, power shield bottom-right.
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.selected) {
    ctx.shadowColor = 'rgba(255,205,80,0.95)';
    ctx.shadowBlur = 18;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
  }
  rr(ctx, x, y, w, h, Math.max(5, w * 0.08));
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fff8ea');
  body.addColorStop(0.55, suit.pale);
  body.addColorStop(1, '#f3e2c2');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffd24d' : suit.deep;
  ctx.lineWidth = opts.selected ? 3 : 2;
  ctx.stroke();
  rr(ctx, x + 3, y + 3, w - 6, h - 6, Math.max(4, w * 0.06));
  ctx.strokeStyle = suit.color;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Name, shifted right so the cost gem never clips it.
  const nameSize = Math.max(8, w * 0.125);
  fitText(ctx, card.name, x + w * 0.62, y + h * 0.085, nameSize, w * 0.66, suit.deep, { weight: 'bold' });
  // Suit line.
  const suitY = y + h * 0.165;
  drawSuitIcon(ctx, card.suit, x + w * 0.5 - w * 0.17, suitY, Math.max(9, w * 0.13));
  text(ctx, suit.name, x + w * 0.58, suitY, Math.max(7, w * 0.095), suit.deep,
    { font: 'Verdana, sans-serif', weight: 'bold' });

  // Art window.
  const ax = x + w * 0.09;
  const ay = y + h * 0.2;
  const aw = w * 0.82;
  const ah = h * 0.46;
  drawMotif(ctx, card, ax, ay, aw, ah);
  rr(ctx, ax, ay, aw, ah, 6);
  ctx.strokeStyle = suit.deep;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Ability label + microtext on wide-enough cards.
  const ability = ABILITIES[card.ability];
  if (w >= 60 && ability.label) {
    text(ctx, ability.label, x + w / 2, y + h * 0.725, Math.max(8, w * 0.115), suit.deep,
      { font: 'Verdana, sans-serif', weight: 'bold' });
  }
  if (w >= 76) {
    fitText(ctx, ability.text, x + w * 0.4, y + h * 0.795, Math.max(7, w * 0.088), w * 0.68,
      '#4a3a28', { font: 'Verdana, sans-serif' });
  }

  // Cost gem, top-left.
  const gemR = Math.max(9, w * 0.14);
  const gx = x + gemR * 0.95;
  const gy = y + gemR * 0.95;
  const gemGrad = ctx.createRadialGradient(gx - gemR * 0.35, gy - gemR * 0.35, 1, gx, gy, gemR * 1.25);
  gemGrad.addColorStop(0, '#bfe9ff');
  gemGrad.addColorStop(0.5, '#2f7fd0');
  gemGrad.addColorStop(1, '#123a6e');
  ctx.beginPath();
  ctx.arc(gx, gy, gemR, 0, Math.PI * 2);
  ctx.fillStyle = gemGrad;
  ctx.fill();
  ctx.strokeStyle = '#eaf6ff';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, String(card.cost), gx, gy + 0.5, gemR * 1.15, '#ffffff', { weight: 'bold' });

  // Power shield, bottom-right; green/red when attunement or hex
  // moves the effective power away from the printed number.
  const shown = opts.effPower !== undefined ? opts.effPower : card.power;
  const sw = Math.max(20, w * 0.3);
  const sh = Math.max(22, h * 0.19);
  const sx = x + w - sw - 4;
  const sy = y + h - sh - 4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + sw, sy);
  ctx.lineTo(sx + sw, sy + sh * 0.55);
  ctx.quadraticCurveTo(sx + sw, sy + sh * 0.9, sx + sw / 2, sy + sh);
  ctx.quadraticCurveTo(sx, sy + sh * 0.9, sx, sy + sh * 0.55);
  ctx.closePath();
  ctx.fillStyle = shown > card.power ? '#2e7d32' : shown < card.power ? '#b03030' : '#6b4a2a';
  ctx.fill();
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, String(shown), sx + sw / 2, sy + sh * 0.42, sh * 0.62, '#ffffff', { weight: 'bold' });

  if (card.hexed > 0) {
    const bw = Math.max(34, w * 0.44);
    rr(ctx, x + 4, y + h - 18, bw, 14, 7);
    ctx.fillStyle = '#3a1c71';
    ctx.fill();
    text(ctx, `HEXED −${card.hexed}`, x + 4 + bw / 2, y + h - 10.5, 8, '#e6dbff',
      { font: 'Verdana, sans-serif', weight: 'bold' });
  }

  if (opts.dim) {
    rr(ctx, x, y, w, h, Math.max(5, w * 0.08));
    ctx.fillStyle = 'rgba(8,12,20,0.48)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h) {
  ctx.save();
  rr(ctx, x, y, w, h, Math.max(5, w * 0.08));
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#24365e');
  g.addColorStop(1, '#101c33');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawSuitIcon(ctx, 'ember', x + w / 2, y + h / 2, w * 0.5);
  ctx.restore();
}
