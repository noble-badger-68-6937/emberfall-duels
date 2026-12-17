// Emberfall Duels — static data: suits, lanes, the card pool and layout.
// Original game: an open-hand, three-lane duel against Mira the Ash Seer.
// Both hands are face-up ("the Seer's table"), so every play is a read.

export const W = 1280;
export const H = 480;
export const MAX_ROUNDS = 8;
export const START_LIFE = 26;

export const SUITS = {
  ember: { name: 'EMBER', color: '#ff7a3c', deep: '#7a2410', pale: '#ffd9a8', icon: 'flame' },
  tide:  { name: 'TIDE',  color: '#39c2d7', deep: '#0d4a63', pale: '#c8f2f7', icon: 'drop' },
  bloom: { name: 'BLOOM', color: '#7ed957', deep: '#245c1e', pale: '#e2f7c9', icon: 'leaf' },
  void:  { name: 'VOID',  color: '#b388ff', deep: '#3a1c71', pale: '#e6dbff', icon: 'moon' },
};

// Three lanes, each attuned to a suit: a matching card gains +2 power,
// a Void card is wild and gains +1 in any lane.
export const LANES = [
  { id: 'emberfall', name: 'EMBERFALL LANE', suit: 'ember', x: 212 },
  { id: 'tideglass', name: 'TIDEGLASS LANE', suit: 'tide',  x: 500 },
  { id: 'bloomspire', name: 'BLOOMSPIRE LANE', suit: 'bloom', x: 788 },
];
export const LANE_W = 280;
export const LANE_Y = 152;
export const LANE_H = 176;

// Ability glossary shown on cards and the title screen.
export const ABILITIES = {
  surge: { label: 'SURGE', text: '+2 more on its lane' },
  guard: { label: 'GUARD', text: 'softens a lane loss' },
  mend:  { label: 'MEND',  text: 'heal your hero 2' },
  hex:   { label: 'HEX',   text: 'enemy here −2 power' },
  burn:  { label: 'BURN',  text: '1 damage to enemy hero' },
  draw:  { label: 'DRAW',  text: 'draw a card' },
  none:  { label: '',      text: '' },
};

// [id, name, suit, cost, power, ability, motif]
const RAW = [
  ['cinder-fox',      'Cinder Fox',      'ember', 1, 2, 'surge', 'fox'],
  ['ash-herald',      'Ash Herald',      'ember', 2, 3, 'burn',  'herald'],
  ['magma-stag',      'Magma Stag',      'ember', 3, 5, 'none',  'stag'],
  ['emberwing-roc',   'Emberwing Roc',   'ember', 4, 6, 'burn',  'roc'],
  ['furnace-golem',   'Furnace Golem',   'ember', 5, 8, 'guard', 'golem'],
  ['mist-minnow',     'Mist Minnow',     'tide',  1, 2, 'draw',  'fish'],
  ['brine-singer',    'Brine Singer',    'tide',  2, 3, 'mend',  'singer'],
  ['storm-eel',       'Storm Eel',       'tide',  3, 4, 'hex',   'eel'],
  ['glass-leviathan', 'Glass Leviathan', 'tide',  4, 7, 'none',  'whale'],
  ['pearl-kraken',    'Pearl Kraken',    'tide',  5, 8, 'guard', 'kraken'],
  ['sprout-sprite',   'Sprout Sprite',   'bloom', 1, 2, 'mend',  'sprite'],
  ['pollen-moth',     'Pollen Moth',     'bloom', 2, 2, 'draw',  'moth'],
  ['thorn-badger',    'Thorn Badger',    'bloom', 2, 4, 'guard', 'badger'],
  ['moonpetal-deer',  'Moonpetal Deer',  'bloom', 3, 5, 'mend',  'deer'],
  ['ancient-treant',  'Ancient Treant',  'bloom', 5, 9, 'guard', 'treant'],
  ['gloom-bat',       'Gloom Bat',       'void',  1, 3, 'hex',   'bat'],
  ['starless-owl',    'Starless Owl',    'void',  2, 3, 'draw',  'owl'],
  ['hollow-knight',   'Hollow Knight',   'void',  3, 5, 'guard', 'knight'],
  ['eclipse-panther', 'Eclipse Panther', 'void',  4, 6, 'hex',   'panther'],
  ['umbral-dragon',   'Umbral Dragon',   'void',  5, 9, 'surge', 'dragon'],
];

export const CARDS = Object.fromEntries(RAW.map(([id, name, suit, cost, power, ability, motif]) =>
  [id, { id, name, suit, cost, power, ability, motif }]));

// Each duelist's 24-card deck: the pool plus a second copy of the cheap cards.
export function buildDeck(rng) {
  const ids = RAW.map((r) => r[0]);
  const extra = RAW.filter((r) => r[3] <= 2).map((r) => r[0]).slice(0, 4);
  const deck = [...ids, ...extra].map((id, i) => ({ ...CARDS[id], uid: `${id}#${i}`, hexed: 0 }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const freshCard = (id) => ({ ...CARDS[id], uid: id + '-demo', hexed: 0 });

// Layout helpers shared by render + input hit-testing.
export const handLayout = (count, side) => {
  const w = side === 'player' ? 98 : 68;
  const h = side === 'player' ? 138 : 96;
  const gap = side === 'player' ? 10 : 8;
  const total = count * w + Math.max(0, count - 1) * gap;
  const x0 = 640 - total / 2;
  const y = side === 'player' ? 334 : 50;
  return Array.from({ length: count }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h }));
};

export const laneSlot = (laneIndex, side) => ({
  x: LANES[laneIndex].x + (side === 'opp' ? 20 : 184),
  y: LANE_Y + 44, w: 76, h: 108,
});

export const END_TURN_BTN = { x: 1096, y: 330, w: 168, h: 54 };
export const PLAY_BTN = { x: 490, y: 356, w: 300, h: 62 };
export const AGAIN_BTN = { x: 530, y: 348, w: 220, h: 52 };
