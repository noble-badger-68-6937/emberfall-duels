// Emberfall Duels — shared constants, card pool and layout helpers.
export const W = 1280, H = 480;
export const MAX_LIFE = 26, MAX_ROUNDS = 8, HAND_MAX = 7;

export const SUITS = {
  ember: { name: 'EMBER', color: '#ff7a3c', deep: '#7a2410', pale: '#ffd9a8', glyph: '♨' },
  tide:  { name: 'TIDE',  color: '#39c2d7', deep: '#0d4a63', pale: '#c8f2f7', glyph: '💧' },
  bloom: { name: 'BLOOM', color: '#7ed957', deep: '#245c1e', pale: '#e2f7c9', glyph: '❧' },
  void:  { name: 'VOID',  color: '#b388ff', deep: '#3a1c71', pale: '#e6dbff', glyph: '☾' },
};

export const LANES = [
  { name: 'EMBERFALL LANE', suit: 'ember', x: 212, y: 152, w: 280, h: 176 },
  { name: 'TIDEGLASS LANE', suit: 'tide',  x: 500, y: 152, w: 280, h: 176 },
  { name: 'BLOOMSPIRE LANE', suit: 'bloom', x: 788, y: 152, w: 280, h: 176 },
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
for (const [id, name, suit, cost, power, ability, motif] of RAW)
  CARDS[id] = { id, name, suit, cost, power, ability, motif };

let uid = 1;
export function freshCard(id) { return { ...CARDS[id], uid: uid++, hexed: 0 }; }

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// 24 cards: the 20-card pool plus second copies of the first four cost<=2 cards.
export function buildDeck(rng) {
  const ids = RAW.map((r) => r[0]);
  const cheap = RAW.filter((r) => r[3] <= 2).slice(0, 4).map((r) => r[0]);
  return shuffle([...ids, ...cheap].map(freshCard), rng);
}

// Centred hand row: returns [{x,y,w,h}] for n cards.
export function handLayout(n, w, h, gap, y) {
  const total = n * w + Math.max(0, n - 1) * gap;
  const x0 = 640 - total / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h }));
}

export function laneSlot(lane, side) {
  return { x: lane.x + (side === 'opp' ? 20 : 184), y: 196, w: 76, h: 108 };
}

export const END_TURN = { x: 1096, y: 330, w: 168, h: 54 };
export const PLAY_BTN = { x: 490, y: 356, w: 300, h: 62 };
export const AGAIN_BTN = { x: 530, y: 348, w: 220, h: 52 };
export const inRect = (px, py, r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
