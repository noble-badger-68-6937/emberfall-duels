// Emberfall Duels engine: duel state, lane attunement, abilities,
// Mira's greedy open-hand AI, clash resolution and demo-shot states.
// Rendering lives in render.js; this file never touches the canvas.

import {
  LANES, MAX_LIFE, MAX_ROUNDS, HAND_START, HAND_MAX, DRAW_PER_ROUND,
  buildDeck, energyForRound, freshCard, mulberry32,
} from './config.js';
import { sfx } from './audio.js';

// Effective power on a lane: printed − hexed + attunement. Matching
// suit +2 (SURGE +2 more); VOID is wild +1 (VOID SURGE +2 total).
export function attunement(card, lane) {
  if (card.suit === lane.suit) return card.ability === 'surge' ? 4 : 2;
  if (card.suit === 'void') return card.ability === 'surge' ? 2 : 1;
  return 0;
}
export function effPower(card, lane) {
  if (!card) return 0;
  return Math.max(0, card.power - (card.hexed || 0) + attunement(card, lane));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function hero(name) {
  return { name, life: MAX_LIFE, maxLife: MAX_LIFE, stars: 0, deck: [], hand: [], ash: [], energy: 0, maxEnergy: 0 };
}

export class Game {
  constructor() {
    this.reset(1);
    this.phase = 'title';
  }

  reset(seed = 1) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.phase = 'title';
    this.round = 1;
    this.score = 0;
    this.damageDealt = 0;
    this.selected = -1;
    this.hover = -1;
    this.fast = false;
    this.message = 'Mira lays both hands face-up. Read hers, then commit.';
    this.log = [];
    this.particles = [];
    this.floaters = [];
    this.endReason = '';
    this.player = hero('You');
    this.opp = hero('Mira');
    this.player.deck = buildDeck(this.rng);
    this.opp.deck = buildDeck(this.rng);
    this.lanes = LANES.map((def) => ({
      def, player: null, opp: null, winner: null,
      hexPending: { player: 0, opp: 0 },
    }));
  }

  start(seed = this.seed) {
    this.reset(seed);
    this.phase = 'player';
    for (let i = 0; i < HAND_START; i++) { this.drawCard('player'); this.drawCard('opp'); }
    this.startRound(true);
    this.message = 'Round 1 — commit champions to the lanes, then END TURN.';
    this.addLog('The duel begins. Both hands lie face-up.');
  }

  startRound(first = false) {
    const energy = energyForRound(this.round);
    for (const side of ['player', 'opp']) {
      this[side].energy = energy;
      this[side].maxEnergy = energy;
    }
    for (const lane of this.lanes) {
      lane.player = null; lane.opp = null; lane.winner = null;
      lane.hexPending = { player: 0, opp: 0 };
    }
    this.selected = -1;
    if (!first) {
      for (let i = 0; i < DRAW_PER_ROUND; i++) { this.drawCard('player'); this.drawCard('opp'); }
      this.message = `Round ${this.round} — ${energy} energy. Mira's hand is open; plan around it.`;
    }
  }

  addLog(text) {
    this.log.unshift(text);
    this.log = this.log.slice(0, 5);
  }

  drawCard(side) {
    const h = this[side];
    if (h.hand.length >= HAND_MAX) return null;
    if (h.deck.length === 0 && h.ash.length > 0) {
      // Ash reshuffle: burned champions return, hexes washed clean.
      h.deck = h.ash.map((c) => freshCard(c.id));
      h.ash = [];
      for (let i = h.deck.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [h.deck[i], h.deck[j]] = [h.deck[j], h.deck[i]];
      }
      this.addLog(`${h.name} reshuffles the ash pile.`);
    }
    const card = h.deck.pop();
    if (card) h.hand.push(card);
    return card || null;
  }

  canPlay(side, handIndex, laneIndex) {
    const h = this[side];
    const card = h.hand[handIndex];
    const lane = this.lanes[laneIndex];
    return !!card && !!lane && !lane[side] && card.cost <= h.energy;
  }

  selectCard(index) {
    if (this.phase !== 'player') return false;
    const card = this.player.hand[index];
    if (!card) return false;
    if (card.cost > this.player.energy) {
      this.message = `${card.name} costs ${card.cost} — you have ${this.player.energy} energy.`;
      sfx.error();
      return false;
    }
    this.selected = this.selected === index ? -1 : index;
    if (this.selected >= 0) {
      this.message = `${card.name} chosen — click a lane (Q/W/E) to commit it.`;
      sfx.select();
    }
    return true;
  }

  tryPlayLane(laneIndex) {
    if (this.phase !== 'player' || this.selected < 0) return false;
    if (!this.canPlay('player', this.selected, laneIndex)) {
      this.message = this.lanes[laneIndex]?.player
        ? 'That lane already holds your champion.'
        : 'You cannot afford that champion here.';
      sfx.error();
      return false;
    }
    this.playCard('player', this.selected, laneIndex);
    this.selected = -1;
    return true;
  }

  playCard(side, handIndex, laneIndex) {
    const h = this[side];
    const foe = side === 'player' ? this.opp : this.player;
    const lane = this.lanes[laneIndex];
    const [card] = h.hand.splice(handIndex, 1);
    h.energy -= card.cost;
    lane[side] = card;
    // A waiting hex lands on the next champion played facing it.
    if (lane.hexPending[side] > 0) {
      card.hexed += lane.hexPending[side];
      lane.hexPending[side] = 0;
      this.addLog(`The waiting hex bites ${card.name} (−${card.hexed}).`);
    }
    this.burst(lane, side, card.suit);
    sfx.play();
    this.addLog(`${side === 'player' ? 'You play' : 'Mira plays'} ${card.name} on ${lane.def.name.split(' ')[0]}.`);
    this.applyAbility(side, card, lane, foe);
    return card;
  }

  applyAbility(side, card, lane, foe) {
    const h = this[side];
    const foeSide = side === 'player' ? 'opp' : 'player';
    switch (card.ability) {
      case 'mend': {
        const healed = Math.min(2, h.maxLife - h.life);
        h.life += healed;
        if (healed > 0) { this.floater(side, `+${healed} ♥`, '#7ed957'); sfx.heal(); }
        break;
      }
      case 'burn': {
        foe.life -= 1;
        this.floater(foeSide, '−1 ♥', '#ff7a3c');
        sfx.hurt();
        if (side === 'player') { this.score += 10; this.damageDealt += 1; }
        this.addLog(`${card.name} burns ${foe.name} for 1.`);
        break;
      }
      case 'draw': {
        if (this.drawCard(side)) sfx.draw();
        break;
      }
      case 'hex': {
        const target = lane[foeSide];
        if (target) {
          target.hexed += 2;
          this.addLog(`${card.name} hexes ${target.name} (−2 power).`);
        } else {
          lane.hexPending[foeSide] += 2;
          this.addLog(`${card.name}'s hex waits across the lane.`);
        }
        break;
      }
      default:
        break;
    }
  }

  // Mira's greedy valuation of one candidate play, re-planned after
  // every card she commits because she reads your open commitment.
  aiValue(handIndex, laneIndex) {
    const card = this.opp.hand[handIndex];
    const lane = this.lanes[laneIndex];
    const eff = effPower(card, lane.def);
    let value = eff * 1.6 - card.cost * 0.7;
    const foe = lane.player;
    if (foe) {
      const foeEff = effPower(foe, lane.def);
      if (eff > foeEff) value += 4 + 0.8 * (eff - foeEff);
      else if (eff < foeEff) value -= 2.5;
    } else {
      value += 1.5;
    }
    if (card.suit === lane.def.suit) value += 2;
    if (card.ability === 'hex' && foe) value += 3;
    if (card.ability === 'burn') value += 1.6;
    if (card.ability === 'mend' && this.opp.life <= 12) value += 2.2;
    if (card.ability === 'draw') value += 1.2;
    if (card.ability === 'guard') value += 0.8;
    return value + this.rng() * 0.6;
  }

  aiPlan() {
    let best = null;
    for (let i = 0; i < this.opp.hand.length; i++) {
      for (let l = 0; l < 3; l++) {
        if (!this.canPlay('opp', i, l)) continue;
        const value = this.aiValue(i, l);
        if (!best || value > best.value) best = { i, l, value };
      }
    }
    return best && best.value > 0.5 ? best : null;
  }

  async endTurn() {
    if (this.phase !== 'player') return;
    this.selected = -1;
    this.phase = 'ai';
    this.message = 'Mira reads the open table and commits…';
    sfx.turn();
    await sleep(this.fast ? 0 : 650);
    for (let plays = 0; plays < 4 && this.phase === 'ai'; plays++) {
      const plan = this.aiPlan();
      if (!plan) break;
      this.playCard('opp', plan.i, plan.l);
      if (this.checkEnd()) return;
      await sleep(this.fast ? 0 : 620);
    }
    if (this.phase !== 'ai') return;
    this.phase = 'clash';
    this.message = 'The lanes clash, left to right.';
    await sleep(this.fast ? 0 : 420);
    for (let l = 0; l < 3; l++) {
      this.resolveLane(l);
      await sleep(this.fast ? 0 : 780);
    }
    if (this.checkEnd()) return;
    // Champions burn to the ash pile; the next round is dealt.
    for (const lane of this.lanes) {
      if (lane.player) this.player.ash.push(lane.player);
      if (lane.opp) this.opp.ash.push(lane.opp);
    }
    if (this.round >= MAX_ROUNDS) { this.finishByScore(); return; }
    this.round += 1;
    this.phase = 'player';
    this.startRound();
  }

  resolveLane(laneIndex) {
    const lane = this.lanes[laneIndex];
    const p = lane.player;
    const o = lane.opp;
    if (!p && !o) { lane.winner = 'draw'; return; }
    const pEff = effPower(p, lane.def);
    const oEff = effPower(o, lane.def);
    this.burst(lane, 'player', p ? p.suit : o.suit);
    this.burst(lane, 'opp', o ? o.suit : p.suit);
    sfx.clash();
    if (p && o && pEff === oEff) {
      lane.winner = 'draw';
      this.player.life -= 1;
      this.opp.life -= 1;
      this.damageDealt += 1;
      this.floater('player', '−1 ♥', '#ffb199');
      this.floater('opp', '−1 ♥', '#ffb199');
      this.addLog(`${lane.def.name}: even at ${pEff} — both heroes singed.`);
      return;
    }
    const playerWins = pEff > oEff;
    const diff = Math.abs(pEff - oEff);
    let damage = Math.min(4, Math.ceil(diff / 2));
    const losing = playerWins ? o : p;
    if (losing && losing.ability === 'guard') damage = Math.max(0, damage - 1);
    lane.winner = playerWins ? 'player' : 'opp';
    if (playerWins) {
      this.opp.life -= damage;
      this.player.stars += 1;
      this.score += 100 + 15 * damage;
      this.damageDealt += damage;
      this.floater('opp', `−${damage} ♥`, '#ff7a3c');
      sfx.star();
      this.addLog(`${lane.def.name}: you win ${pEff}–${oEff}, Mira −${damage} ♥ ★.`);
    } else {
      this.player.life -= damage;
      this.opp.stars += 1;
      this.floater('player', `−${damage} ♥`, '#ff8fa3');
      sfx.hurt();
      this.addLog(`${lane.def.name}: Mira wins ${oEff}–${pEff}, you −${damage} ♥.`);
    }
  }

  checkEnd() {
    if (this.opp.life <= 0 && this.player.life > 0) {
      this.finish(true, "Mira's lantern gutters out.");
      return true;
    }
    if (this.player.life <= 0) {
      this.finish(false, 'Your lantern gutters out.');
      return true;
    }
    return false;
  }

  finishByScore() {
    if (this.player.life !== this.opp.life) {
      const won = this.player.life > this.opp.life;
      this.finish(won, won
        ? 'Eight rounds sung — your lantern burns brighter.'
        : 'Eight rounds sung — Mira\'s lantern burns brighter.');
    } else if (this.player.stars !== this.opp.stars) {
      const won = this.player.stars > this.opp.stars;
      this.finish(won, won
        ? 'Level hearts — your lane stars decide it.'
        : 'Level hearts — Mira\'s lane stars decide it.');
    } else {
      this.finish(true, 'Dead even — the Ashen Court favours the Lantern Keeper.');
    }
  }

  finish(won, reason) {
    this.phase = won ? 'win' : 'loss';
    this.endReason = reason;
    this.message = reason;
    if (won) {
      this.score += 250 + 20 * Math.max(0, this.player.life);
      sfx.win();
    } else {
      sfx.loss();
    }
    this.addLog(reason);
  }

  burst(lane, side, suit) {
    const cx = lane.def.x + (side === 'opp' ? 58 : 222);
    const cy = 250;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + this.rng() * 0.4;
      const speed = 30 + this.rng() * 70;
      this.particles.push({
        x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 20,
        life: 0.7 + this.rng() * 0.4, maxLife: 1.1, suit,
      });
    }
  }

  floater(side, text, color) {
    this.floaters.push({ side, text, color, life: 1.4 });
  }

  tick(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) f.life -= dt;
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  // Greedy auto-player for playtests: because both hands are open it
  // simulates Mira's reply to every affordable assignment and commits
  // the line with the best clash outcome. Human players do the same
  // reading by eye.
  autoPlayRound() {
    if (this.phase !== 'player') return;
    const hand = this.player.hand;
    const options = [null, ...hand.map((_, i) => i)];
    let best = null;
    for (const a of options) for (const b of options) for (const c of options) {
      const picks = [a, b, c];
      const used = picks.filter((p) => p !== null);
      if (new Set(used).size !== used.length) continue;
      const cost = used.reduce((s, i) => s + hand[i].cost, 0);
      if (cost > this.player.energy) continue;
      if (picks.some((p, l) => p !== null && this.lanes[l].player)) continue;
      const value = this.simulateAssignment(picks);
      if (!best || value > best.value) best = { picks, value };
    }
    if (!best) return;
    // Play highest hand indices last so splices keep indices valid:
    // commit lane by lane, re-finding each card by uid.
    const uids = best.picks.map((p) => (p === null ? null : hand[p].uid));
    uids.forEach((uid, laneIndex) => {
      if (uid === null) return;
      const idx = this.player.hand.findIndex((card) => card.uid === uid);
      if (idx >= 0 && this.canPlay('player', idx, laneIndex)) {
        this.playCard('player', idx, laneIndex);
      }
    });
    this.selected = -1;
  }

  // Score an assignment by cloning the relevant state, letting a
  // jitter-free Mira reply, and resolving the three lanes on paper.
  simulateAssignment(picks) {
    const cloneCard = (card) => (card ? { ...card } : null);
    const lanes = this.lanes.map((lane, l) => ({
      def: lane.def,
      player: cloneCard(lane.player) || (picks[l] === null ? null : cloneCard(this.player.hand[picks[l]])),
      opp: cloneCard(lane.opp),
      hexPending: { ...lane.hexPending },
    }));
    let playerLife = this.player.life;
    let oppLife = this.opp.life;
    let value = 0;
    // On-play effects of the assignment itself.
    picks.forEach((p, l) => {
      if (p === null) return;
      const card = lanes[l].player;
      if (lanes[l].hexPending.player > 0) { card.hexed += lanes[l].hexPending.player; lanes[l].hexPending.player = 0; }
      value -= card.cost * 0.4;
      if (card.ability === 'burn') { oppLife -= 1; value += 6; }
      if (card.ability === 'mend') { playerLife = Math.min(MAX_LIFE, playerLife + 2); value += playerLife <= 12 ? 5 : 2; }
      if (card.ability === 'draw') value += 3;
      if (card.ability === 'hex') {
        if (lanes[l].opp) lanes[l].opp.hexed += 2;
        else lanes[l].hexPending.opp += 2;
        value += 4;
      }
    });
    // Mira replies greedily (same valuation, no jitter).
    const oppHand = this.opp.hand.map(cloneCard);
    let oppEnergy = this.opp.energy;
    for (let plays = 0; plays < 4; plays++) {
      let bestPlay = null;
      oppHand.forEach((card, i) => {
        if (card.cost > oppEnergy) return;
        lanes.forEach((lane, l) => {
          if (lane.opp) return;
          const eff = effPower(card, lane.def);
          let v = eff * 1.6 - card.cost * 0.7;
          if (lane.player) {
            const foeEff = effPower(lane.player, lane.def);
            if (eff > foeEff) v += 4 + 0.8 * (eff - foeEff);
            else if (eff < foeEff) v -= 2.5;
          } else v += 1.5;
          if (card.suit === lane.def.suit) v += 2;
          if (card.ability === 'hex' && lane.player) v += 3;
          if (card.ability === 'burn') v += 1.6;
          if (card.ability === 'mend' && oppLife <= 12) v += 2.2;
          if (card.ability === 'draw') v += 1.2;
          if (card.ability === 'guard') v += 0.8;
          if (!bestPlay || v > bestPlay.v) bestPlay = { i, l, v };
        });
      });
      if (!bestPlay || bestPlay.v <= 0.5) break;
      const [card] = oppHand.splice(bestPlay.i, 1);
      oppEnergy -= card.cost;
      const lane = lanes[bestPlay.l];
      lane.opp = card;
      if (lane.hexPending.opp > 0) { card.hexed += lane.hexPending.opp; lane.hexPending.opp = 0; }
      if (card.ability === 'burn') playerLife -= 1;
      if (card.ability === 'mend') oppLife = Math.min(MAX_LIFE, oppLife + 2);
      if (card.ability === 'hex') {
        if (lane.player) lane.player.hexed += 2;
        else lane.hexPending.player += 2;
      }
    }
    // Resolve lanes on paper.
    for (const lane of lanes) {
      const pEff = effPower(lane.player, lane.def);
      const oEff = effPower(lane.opp, lane.def);
      if (!lane.player && !lane.opp) continue;
      if (lane.player && lane.opp && pEff === oEff) { playerLife -= 1; oppLife -= 1; value += 1; continue; }
      const diff = Math.abs(pEff - oEff);
      let damage = Math.min(4, Math.ceil(diff / 2));
      const losing = pEff > oEff ? lane.opp : lane.player;
      if (losing && losing.ability === 'guard') damage = Math.max(0, damage - 1);
      if (pEff > oEff) { oppLife -= damage; value += 10 + damage * 4; }
      else { playerLife -= damage; value -= 10 + damage * 4; }
    }
    value += (playerLife - this.player.life) * 3 - (oppLife - this.opp.life) * 3;
    if (oppLife <= 0) value += 200;
    if (playerLife <= 0) value -= 200;
    return value;
  }

  // Frozen demo states for the four entry screenshots (?shot=...).
  demo(name) {
    this.reset(20261218);
    this.fast = true;
    const deckOf = (n) => Array.from({ length: n }, (_, i) =>
      freshCard(['cinder-fox', 'mist-minnow', 'sprout-sprite', 'gloom-bat'][i % 4]));
    const stagePlay = () => {
      this.phase = 'player';
      this.round = 4;
      this.score = 1240;
      this.damageDealt = 9;
      this.player.life = 21; this.opp.life = 17;
      this.player.stars = 5; this.opp.stars = 4;
      this.player.energy = 4; this.player.maxEnergy = 6;
      this.opp.energy = 6; this.opp.maxEnergy = 6;
      this.player.deck = deckOf(19); this.opp.deck = deckOf(19);
      this.player.hand = ['mist-minnow', 'thorn-badger', 'emberwing-roc', 'starless-owl', 'moonpetal-deer'].map(freshCard);
      this.opp.hand = ['gloom-bat', 'brine-singer', 'magma-stag', 'pollen-moth', 'hollow-knight'].map(freshCard);
      this.lanes[0].opp = freshCard('ash-herald');
      this.lanes[0].player = freshCard('cinder-fox');
      this.lanes[1].opp = freshCard('storm-eel');
      this.lanes[2].player = freshCard('ancient-treant');
      this.selected = 2;
      this.message = 'Your move — Emberwing Roc burns brightest on Emberfall.';
      this.log = [
        'Mira plays Storm Eel on Tideglass.',
        'You play Ancient Treant on Bloomspire.',
        'Mira plays Ash Herald on Emberfall.',
      ];
    };
    if (name === 'title') {
      this.phase = 'title';
    } else if (name === 'play') {
      stagePlay();
    } else if (name === 'win') {
      stagePlay();
      this.lanes[1].player = freshCard('glass-leviathan');
      this.round = 6;
      this.player.life = 18; this.opp.life = 0;
      this.player.stars = 11; this.opp.stars = 6;
      this.damageDealt = 21;
      this.score = 2910;
      this.selected = -1;
      this.phase = 'win';
      this.endReason = "Mira's lantern gutters out.";
      this.message = this.endReason;
    } else if (name === 'loss') {
      stagePlay();
      this.round = 6;
      this.player.life = 0; this.opp.life = 12;
      this.player.stars = 6; this.opp.stars = 11;
      this.damageDealt = 11;
      this.score = 940;
      this.selected = -1;
      this.phase = 'loss';
      this.endReason = 'Your lantern gutters out.';
      this.message = this.endReason;
    }
    return this;
  }
}
