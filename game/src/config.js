// Emberfall Duels — shared constants, card pool and layout geometry.
// Canvas is 1280x480 (the competition screenshot gate), so every rect
// below is in that fixed coordinate space and scaled by CSS only.

export const W = 1280;
export const H = 480;
export const MAX_LIFE = 26;
export const MAX_ROUNDS = 8;
export const HAND_START = 5;
export const HAND_MAX = 7;
export const DRAW_PER_ROUND = 2;

export const SUITS = {
  ember: { name: 'EMBER', color: '#ff7a3c', deep: '#7a2410', pale: '#ffd9a8', icon: 'flame' },
  tide:  { name: 'TIDE',  color: '#39c2d7', deep: '#0d4a63', pale: '#c8f2f7', icon: 'drop' },
  bloom: { name: 'BLOOM', color: '#7ed957', deep: '#245c1e', pale: '#e2f7c9', icon: 'leaf' },
  void:  { name: 'VOID',  color: '#b388ff', deep: '#3a1c71', pale: '#e6dbff', icon: 'moon' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// Three lanes across the felt; slots sit inside each lane panel.
export const LANES = [
  { id: 'emberfall', name: 'EMBERFALL LANE', suit: 'ember', x: 212, y: 152, w: 280, h: 176 },
  { id: 'tideglass', name: 'TIDEGLASS LANE', suit: 'tide',  x: 500, y: 152, w: 280, h: 176 },
  { id: 'bloomspire', name: 'BLOOMSPIRE LANE', suit: 'bloom', x: 788, y: 152, w: 280, h: 176 },
];

export const ABILITIES = {
  surge: { label: 'SURGE', text: '+2 more on its lane' },
  guard: { label: 'GUARD', text: 'softens a lane loss' },
  mend:  { label: 'MEND',  text: 'heal your hero 2' },
  hex:   { label: 'HEX',   text: 'enemy here −2 power' },
  burn:  { label: 'BURN',  text: '1 damage to enemy hero' },
  draw:  { label: 'DRAW',  text: 'draw a card' },
  none:  { label: '',      text: 'a steady champion' },
};

// id, name, suit, cost, power, ability, motif
const RAW = [
  ['cinder-fox', 'Cinder Fox', 'ember', 1, 2, 'surge', 'fox'],
  ['ash-herald', 'Ash Herald', 'ember', 2, 3, 'burn', 'herald'],
  ['magma-stag', 'Magma Stag', 'ember', 3, 5, 'none', 'stag'],
  ['emberwing-roc', 'Emberwing Roc', 'ember', 4, 6, 'burn', 'roc'],
  ['furnace-golem', 'Furnace Golem', 'ember', 5, 8, 'guard', 'golem'],
  ['mist-minnow', 'Mist Minnow', 'tide', 1, 2, 'draw', 'fish'],
  ['brine-singer', 'Brine Singer', 'tide', 2, 3, 'mend', 'singer'],
  ['storm-eel', 'Storm Eel', 'tide', 3, 4, 'hex', 'eel'],
  ['glass-leviathan', 'Glass Leviathan', 'tide', 4, 7, 'none', 'whale'],
  ['pearl-kraken', 'Pearl Kraken', 'tide', 5, 8, 'guard', 'kraken'],
  ['sprout-sprite', 'Sprout Sprite', 'bloom', 1, 2, 'mend', 'sprite'],
  ['pollen-moth', 'Pollen Moth', 'bloom', 2, 2, 'draw', 'moth'],
  ['thorn-badger', 'Thorn Badger', 'bloom', 2, 4, 'guard', 'badger'],
  ['moonpetal-deer', 'Moonpetal Deer', 'bloom', 3, 5, 'mend', 'deer'],
  ['ancient-treant', 'Ancient Treant', 'bloom', 5, 9, 'guard', 'treant'],
  ['gloom-bat', 'Gloom Bat', 'void', 1, 3, 'hex', 'bat'],
  ['starless-owl', 'Starless Owl', 'void', 2, 3, 'draw', 'owl'],
  ['hollow-knight', 'Hollow Knight', 'void', 3, 5, 'guard', 'knight'],
  ['eclipse-panther', 'Eclipse Panther', 'void', 4, 6, 'hex', 'panther'],
  ['umbral-dragon', 'Umbral Dragon', 'void', 5, 9, 'surge', 'dragon'],
];

export const CARDS = {};
for (const [id, name, suit, cost, power, ability, motif] of RAW) {
  CARDS[id] = { id, name, suit, cost, power, ability, motif };
}
export const CARD_LIST = RAW.map((r) => CARDS[r[0]]);

// Deterministic RNG so seeded duels and demo shots reproduce exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uidCounter = 1;
export function freshCard(id) {
  return { ...CARDS[id], hexed: 0, uid: uidCounter++ };
}

// 24-card deck: the 20-card pool plus second copies of the first four
// cards costing 2 or less, shuffled with the duel's seeded RNG.
export function buildDeck(rng) {
  const cheap = CARD_LIST.filter((c) => c.cost <= 2).slice(0, 4);
  const ids = [...CARD_LIST.map((c) => c.id), ...cheap.map((c) => c.id)];
  const deck = ids.map(freshCard);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function energyForRound(round) {
  return Math.min(2 + round, 7);
}

// Hand geometry: Mira's open hand is small at the top, yours is large
// at the bottom; both centred on x=640.
export function handLayout(count, side) {
  const w = side === 'opp' ? 68 : 98;
  const h = side === 'opp' ? 96 : 138;
  const gap = side === 'opp' ? 8 : 10;
  const y = side === 'opp' ? 50 : 334;
  const total = count * w + Math.max(0, count - 1) * gap;
  const x0 = 640 - total / 2;
  return Array.from({ length: count }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h }));
}

export function laneSlot(lane, side) {
  return { x: lane.x + (side === 'opp' ? 20 : 184), y: 196, w: 76, h: 108 };
}

export const BUTTONS = {
  play: { x: 490, y: 356, w: 300, h: 62 },
  endTurn: { x: 1096, y: 382, w: 168, h: 54 },
  again: { x: 530, y: 348, w: 220, h: 52 },
};

export function inRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
