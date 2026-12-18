// Emberfall Duels — game state, rules, Mira's AI and demo-shot states.
import { LANES, MAX_LIFE, MAX_ROUNDS, HAND_MAX, buildDeck, freshCard, mulberry32, shuffle } from './config.js';
import { sfx } from './audio.js';

// Effective power on a lane: printed − hexed + attunement, floored at 0.
// Matching suit +2 (SURGE +2 more); VOID is wild +1 (VOID SURGE +2 total).
export function effPower(card, laneIdx) {
  if (!card) return 0;
  const laneSuit = LANES[laneIdx].suit;
  let bonus = 0;
  if (card.suit === laneSuit) bonus = card.ability === 'surge' ? 4 : 2;
  else if (card.suit === 'void') bonus = card.ability === 'surge' ? 2 : 1;
  return Math.max(0, card.power - (card.hexed || 0) + bonus);
}

const hero = (name, sub) => ({
  name, sub, life: MAX_LIFE, maxLife: MAX_LIFE, stars: 0,
  deck: [], hand: [], ash: [], energy: 0, maxEnergy: 0,
});
const emptyLane = () => ({ opp: null, player: null, result: null, hexWait: { opp: 0, player: 0 } });
const other = (side) => (side === 'player' ? 'opp' : 'player');

export class Game {
  constructor() { this.reset(1); this.phase = 'title'; }

  reset(seed = (Math.random() * 1e9) | 0) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.player = hero('You', 'Lantern Keeper');
    this.opp = hero('Mira', 'the Ash Seer');
    this.player.deck = buildDeck(this.rng);
    this.opp.deck = buildDeck(this.rng);
    this.lanes = LANES.map(emptyLane);
    this.round = 0; this.score = 0; this.damageDealt = 0;
    this.selected = -1; this.hover = -1;
    this.log = []; this.particles = []; this.floaters = [];
    this.message = 'Mira lays both hands face-up. Read hers, then strike.';
    this.endReason = ''; this.finished = false; this.fast = false;
    this.phase = 'title';
  }

  start(seed) {
    this.reset(seed);
    this.drawCards('player', 5);
    this.drawCards('opp', 5);
    this.startRound();
    sfx.turn();
  }

  say(msg) { this.message = msg; }
  addLog(entry) { this.log.push(entry); if (this.log.length > 5) this.log.shift(); }

  drawCards(side, n) {
    const h = this[side];
    for (let i = 0; i < n && h.hand.length < HAND_MAX; i++) {
      if (!h.deck.length && h.ash.length) { h.deck = shuffle(h.ash.splice(0), this.rng); this.addLog(`${h.name}'s ash reshuffles into a deck.`); }
      if (!h.deck.length) break;
      h.hand.push(h.deck.pop());
    }
  }

  startRound() {
    for (const lane of this.lanes) {
      for (const side of ['player', 'opp']) if (lane[side]) this[side].ash.push(lane[side]);
    }
    this.lanes = LANES.map(emptyLane);
    this.round += 1;
    const energy = Math.min(2 + this.round, 7);
    for (const side of ['player', 'opp']) {
      this[side].energy = energy; this[side].maxEnergy = energy;
      if (this.round > 1) this.drawCards(side, 2);
    }
    this.selected = -1;
    this.phase = 'player';
    this.say(this.round === 1
      ? 'Round 1 — commit champions to the lanes, then END TURN.'
      : `Round ${this.round} — ${energy} energy. Mira's hand is open; plan around it.`);
  }

  canPlay(side, handIdx, laneIdx) {
    const h = this[side], card = h.hand[handIdx];
    return !!card && !this.lanes[laneIdx][side] && card.cost <= h.energy;
  }

  burst(x, y, color, n = 16) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2, v = 30 + this.rng() * 90;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.7, max: 0.7, color, r: 1.5 + this.rng() * 2.5 });
    }
  }

  floater(side, text, color) {
    this.floaters.push({ x: 105, y: side === 'opp' ? 70 : 344, text, color, life: 1.4 });
  }

  hurt(side, amount, byPlayer = false) {
    if (amount <= 0) return;
    this[side].life -= amount;
    this.floater(side, `−${amount} ♥`, '#ff9d8a');
    if (byPlayer) this.damageDealt += amount;
    sfx.hurt();
  }

  playCard(side, handIdx, laneIdx) {
    if (!this.canPlay(side, handIdx, laneIdx)) return false;
    const h = this[side], lane = this.lanes[laneIdx];
    const [card] = h.hand.splice(handIdx, 1);
    h.energy -= card.cost;
    if (lane.hexWait[side]) { card.hexed += lane.hexWait[side]; lane.hexWait[side] = 0; }
    lane[side] = card;
    if (side === 'player') this.selected = -1;
    const slotX = LANES[laneIdx].x + (side === 'opp' ? 58 : 222);
    this.burst(slotX, 250, { ember: '#ff7a3c', tide: '#39c2d7', bloom: '#7ed957', void: '#b388ff' }[card.suit]);
    this.addLog(`${side === 'player' ? 'You play' : 'Mira plays'} ${card.name} on ${LANES[laneIdx].name.split(' ')[0]}.`);
    sfx.play();
    if (card.ability === 'mend') {
      const healed = Math.min(2, h.maxLife - h.life);
      h.life += healed;
      if (healed) { this.floater(side, `+${healed} ♥`, '#9fe870'); sfx.heal(); }
    } else if (card.ability === 'burn') {
      if (side === 'player') this.score += 10;
      this.hurt(other(side), 1, side === 'player');
    } else if (card.ability === 'draw') {
      this.drawCards(side, 1); sfx.draw();
    } else if (card.ability === 'hex') {
      const target = lane[other(side)];
      if (target) target.hexed += 2; else lane.hexWait[other(side)] += 2;
    }
    return true;
  }

  // Mira's greedy valuation of one candidate play; also reused (mirrored)
  // by the auto-player hook so the playtest exercises the same brain.
  valuePlay(side, handIdx, laneIdx) {
    const h = this[side], card = h.hand[handIdx], lane = this.lanes[laneIdx];
    const eff = effPower(card, laneIdx);
    const enemy = lane[other(side)];
    const enemyEff = enemy ? effPower(enemy, laneIdx) : 0;
    let v = eff * 1.6 - card.cost * 0.7;
    if (eff > enemyEff) v += 4 + 0.8 * (eff - enemyEff);
    else if (enemy) v -= 2.5;
    if (card.suit === LANES[laneIdx].suit) v += 2;
    if (card.ability === 'hex' && enemy) v += 3;
    if (card.ability === 'burn') v += 1.6;
    if (card.ability === 'mend' && h.life <= 12) v += 2.2;
    if (card.ability === 'draw') v += 1.2;
    if (card.ability === 'guard') v += 0.8;
    return v + this.rng() * 0.6;
  }

  bestPlay(side) {
    let best = null;
    for (let i = 0; i < this[side].hand.length; i++)
      for (let l = 0; l < 3; l++)
        if (this.canPlay(side, i, l)) {
          const v = this.valuePlay(side, i, l);
          if (!best || v > best.v) best = { i, l, v };
        }
    return best;
  }

  wait(ms) { return new Promise((r) => setTimeout(r, this.fast ? 0 : ms)); }

  async endTurn() {
    if (this.phase !== 'player') return;
    this.selected = -1;
    if (this.checkEnd()) return;
    this.phase = 'ai';
    this.say('Mira reads the open table…');
    sfx.turn();
    await this.wait(650);
    for (let plays = 0; plays < 4; plays++) {
      const best = this.bestPlay('opp');
      if (!best || best.v <= 0.5) break;
      this.playCard('opp', best.i, best.l);
      if (this.checkEnd()) return;
      await this.wait(620);
    }
    this.phase = 'clash';
    this.say('The lanes clash!');
    await this.wait(420);
    for (let l = 0; l < 3; l++) {
      this.resolveLane(l);
      await this.wait(780);
      if (this.checkEnd()) return;
    }
    if (this.round >= MAX_ROUNDS) { this.finishByScore(); return; }
    this.startRound();
  }

  resolveLane(l) {
    const lane = this.lanes[l];
    const p = lane.player, o = lane.opp;
    if (!p && !o) { lane.result = 'empty'; return; }
    const pp = effPower(p, l), op = effPower(o, l);
    const cx = LANES[l].x + 140;
    this.burst(cx, 250, '#ffd166', 18);
    sfx.clash();
    if (pp === op) {
      lane.result = 'draw';
      this.hurt('player', 1); this.hurt('opp', 1, true);
      this.addLog(`${LANES[l].name.split(' ')[0]} ties ${pp}–${op}: both heroes singed.`);
      return;
    }
    const playerWins = pp > op;
    const diff = Math.abs(pp - op);
    let dmg = Math.min(4, Math.ceil(diff / 2));
    const losing = playerWins ? o : p;
    if (losing && losing.ability === 'guard') dmg = Math.max(0, dmg - 1);
    lane.result = playerWins ? 'player' : 'opp';
    if (playerWins) {
      this.player.stars += 1;
      this.score += 100 + 15 * dmg;
      this.hurt('opp', dmg, true);
      sfx.star();
      this.addLog(`You take ${LANES[l].name.split(' ')[0]} ${pp}–${op} ★, Mira −${dmg} ♥.`);
    } else {
      this.opp.stars += 1;
      this.hurt('player', dmg);
      this.addLog(`Mira takes ${LANES[l].name.split(' ')[0]} ${op}–${pp} ★, you −${dmg} ♥.`);
    }
  }

  checkEnd() {
    if (this.finished) return true;
    const p = this.player.life, o = this.opp.life;
    if (p > 0 && o > 0) return false;
    if (o <= 0 && (p > 0 || p >= o)) this.finish(true, "Mira's lantern gutters out.");
    else this.finish(false, 'Your lantern gutters out.');
    return true;
  }

  finishByScore() {
    const p = this.player, o = this.opp;
    if (p.life !== o.life) this.finish(p.life > o.life, `After ${MAX_ROUNDS} rounds, the brighter lantern wins ${Math.max(p.life, 0)}–${Math.max(o.life, 0)}.`);
    else if (p.stars !== o.stars) this.finish(p.stars > o.stars, `Life tied — lane stars decide it, ${p.stars}–${o.stars}.`);
    else this.finish(true, 'Dead even — the Ashen Court favours the Lantern Keeper.');
  }

  finish(won, reason) {
    if (this.finished) return;
    this.finished = true;
    this.phase = won ? 'win' : 'loss';
    this.endReason = reason;
    if (won) { this.score += 250 + 20 * Math.max(0, this.player.life); sfx.win(); }
    else sfx.loss();
    this.say(reason);
  }

  tick(dt) {
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.y -= 26 * dt; f.life -= dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  // Frozen, composed states for the entry screenshots (?shot=title|play|win|loss).
  demo(kind) {
    this.reset(20261218);
    this.fast = true;
    if (kind === 'title') { this.phase = 'title'; return; }
    const P = this.player, O = this.opp;
    this.round = 4; this.score = 1240; this.damageDealt = 9;
    P.life = 21; O.life = 17; P.stars = 5; O.stars = 4;
    P.energy = 4; P.maxEnergy = 6; O.energy = 6; O.maxEnergy = 6;
    P.hand = ['mist-minnow', 'thorn-badger', 'emberwing-roc', 'starless-owl', 'moonpetal-deer'].map(freshCard);
    O.hand = ['gloom-bat', 'brine-singer', 'magma-stag', 'pollen-moth', 'hollow-knight'].map(freshCard);
    P.deck = Array.from({ length: 19 }, () => freshCard('cinder-fox'));
    O.deck = Array.from({ length: 19 }, () => freshCard('gloom-bat'));
    this.lanes[0].opp = freshCard('ash-herald');
    this.lanes[0].player = freshCard('cinder-fox');
    this.lanes[1].opp = freshCard('storm-eel');
    this.lanes[2].player = freshCard('ancient-treant');
    this.log = [
      'Mira plays Storm Eel on TIDEGLASS.',
      'You play Ancient Treant on BLOOMSPIRE.',
      'Mira plays Ash Herald on EMBERFALL.',
    ];
    this.phase = 'player';
    this.selected = 2;
    this.say('Your move — Emberwing Roc burns brightest on Emberfall.');
    if (kind === 'win') {
      this.lanes[1].player = freshCard('glass-leviathan');
      this.round = 6; P.life = 18; O.life = 0; P.stars = 11; O.stars = 6;
      this.damageDealt = 21; this.score = 2910; this.selected = -1;
      P.energy = 2; P.maxEnergy = 7; O.energy = 0; O.maxEnergy = 7;
      this.finished = true; this.phase = 'win';
      this.endReason = "Mira's lantern gutters out.";
      this.say(this.endReason);
    } else if (kind === 'loss') {
      this.round = 6; P.life = 0; O.life = 12; P.stars = 6; O.stars = 11;
      this.damageDealt = 11; this.score = 940; this.selected = -1;
      P.energy = 0; P.maxEnergy = 7; O.energy = 3; O.maxEnergy = 7;
      this.finished = true; this.phase = 'loss';
      this.endReason = 'Your lantern gutters out.';
      this.say(this.endReason);
    }
  }
}
