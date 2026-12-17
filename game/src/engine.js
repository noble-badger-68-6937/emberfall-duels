// Emberfall Duels — game state and rules.
// Open-hand three-lane duel vs Mira the Ash Seer, 8 rounds at most.
// Each round both duelists commit champions to lanes; lanes clash, the
// power difference wounds the losing hero, the winner takes a lane star.
import { LANES, MAX_ROUNDS, START_LIFE, buildDeck, mulberry32, freshCard } from './config.js';
import { sfx } from './audio.js';

export function effPower(card, laneIndex) {
  if (!card) return 0;
  let p = card.power - (card.hexed || 0);
  if (card.suit === LANES[laneIndex].suit) {
    p += 2;
    if (card.ability === 'surge') p += 2;
  } else if (card.suit === 'void') {
    p += 1;
    if (card.ability === 'surge') p += 1;
  }
  return Math.max(0, p);
}

export class Game {
  constructor() {
    this.phase = 'title'; // title | player | ai | clash | win | loss
    this.fast = false;    // playtest: no animation delays
    this.reset(20261218);
    this.phase = 'title';
  }

  reset(seed) {
    this.rng = mulberry32(seed);
    this.seed = seed;
    this.round = 1;
    this.player = this.newDuelist('player');
    this.opp = this.newDuelist('opp');
    this.lanes = LANES.map(() => ({ player: null, opp: null, winner: null, flash: 0 }));
    this.selected = -1;
    this.hover = -1;
    this.message = 'Your move — pick a card, then a lane.';
    this.log = ['The Seer lays both hands face-up.'];
    this.score = 0;
    this.damageDealt = 0;
    this.particles = [];
    this.floaters = [];
    this.busy = false;
    this.clashLane = -1;
    for (let i = 0; i < 5; i++) { this.draw(this.player, true); this.draw(this.opp, true); }
    this.startRound(true);
  }

  newDuelist(side) {
    return {
      side, life: START_LIFE, maxLife: START_LIFE,
      deck: buildDeck(this.rng), hand: [], ash: [],
      energy: 0, maxEnergy: 0, stars: 0,
    };
  }

  start(seed = (Math.random() * 1e9) | 0) {
    this.reset(seed);
    this.phase = 'player';
    sfx.turn();
  }

  startRound(first = false) {
    const energy = Math.min(2 + this.round, 7);
    for (const d of [this.player, this.opp]) {
      d.maxEnergy = energy;
      d.energy = energy;
      if (!first) { this.draw(d); this.draw(d); }
    }
    this.lanes = LANES.map(() => ({ player: null, opp: null, winner: null, flash: 0 }));
    this.selected = -1;
    this.clashLane = -1;
    if (!first) this.message = `Round ${this.round} — ${energy} energy. Commit your champions!`;
  }

  draw(d, silent = false) {
    if (d.hand.length >= 7) return null;
    if (!d.deck.length) {
      if (!d.ash.length) return null;
      d.deck = d.ash.splice(0).sort(() => this.rng() - 0.5);
      d.deck.forEach((c) => { c.hexed = 0; });
    }
    const card = d.deck.pop();
    d.hand.push(card);
    if (!silent) sfx.draw();
    return card;
  }

  canPlay(side, handIndex, laneIndex) {
    const d = side === 'player' ? this.player : this.opp;
    const card = d.hand[handIndex];
    return !!card && card.cost <= d.energy && !this.lanes[laneIndex][side];
  }

  playCard(side, handIndex, laneIndex) {
    if (!this.canPlay(side, handIndex, laneIndex)) { sfx.error(); return false; }
    const d = side === 'player' ? this.player : this.opp;
    const foe = side === 'player' ? this.opp : this.player;
    const [card] = d.hand.splice(handIndex, 1);
    d.energy -= card.cost;
    this.lanes[laneIndex][side] = card;
    if (side === 'player') this.selected = -1;
    sfx.play();
    this.burst(laneIndex, side, card.suit);
    const laneName = LANES[laneIndex].name.replace(' LANE', '');
    this.pushLog(`${side === 'player' ? 'You play' : 'Mira plays'} ${card.name} → ${laneName} (${effPower(card, laneIndex)} power).`);
    // On-play abilities.
    if (card.ability === 'mend') {
      d.life = Math.min(d.maxLife, d.life + 2);
      this.floater(side, '+2 ♥', '#7ed957');
      sfx.heal();
    } else if (card.ability === 'burn') {
      foe.life -= 1;
      if (side === 'player') { this.damageDealt += 1; this.score += 10; }
      this.floater(side === 'player' ? 'opp' : 'player', '−1 ♥ burn', '#ff7a3c');
      sfx.hurt();
    } else if (card.ability === 'hex') {
      const target = this.lanes[laneIndex][side === 'player' ? 'opp' : 'player'];
      if (target) {
        target.hexed = (target.hexed || 0) + 2;
        this.pushLog(`${target.name} is hexed (−2 power).`);
      } else {
        card.hexPending = true;
        this.pushLog(`${card.name} waits to hex whoever faces it.`);
      }
    } else if (card.ability === 'draw') {
      this.draw(d);
    }
    // A pending hex lands on a card played into its lane afterwards.
    const facing = this.lanes[laneIndex][side === 'player' ? 'opp' : 'player'];
    if (facing && facing.hexPending) {
      facing.hexPending = false;
      card.hexed = (card.hexed || 0) + 2;
      this.pushLog(`${card.name} walks into the hex (−2 power).`);
    }
    if (this.checkEnd()) return true;
    if (side === 'player') {
      const any = this.player.hand.some((c, i) => LANES.some((_, l) => this.canPlay('player', i, l)));
      this.message = any ? 'Play another champion, or END TURN to clash.'
                         : 'No plays left — END TURN to clash!';
    }
    return true;
  }

  pushLog(line) {
    this.log.unshift(line);
    this.log = this.log.slice(0, 5);
  }

  burst(laneIndex, side, suit) {
    const colors = { ember: '#ff7a3c', tide: '#39c2d7', bloom: '#7ed957', void: '#b388ff' };
    const x = LANES[laneIndex].x + (side === 'opp' ? 58 : 222);
    const y = 250;
    for (let i = 0; i < 16; i++) {
      this.particles.push({
        x, y, vx: (this.rng() - 0.5) * 190, vy: -40 - this.rng() * 130,
        life: 0.7 + this.rng() * 0.5, max: 1.2, color: colors[suit], r: 1.6 + this.rng() * 2.6,
      });
    }
  }

  floater(side, textValue, color) {
    this.floaters.push({ side, text: textValue, color, age: 0 });
  }

  // Mira's brain: greedily commit the play with the best swing — winning a
  // lane she is losing, matching lane suits, valuing abilities, and holding
  // expensive cards for later rounds when energy grows.
  aiPlan() {
    const d = this.opp;
    let best = null;
    d.hand.forEach((card, hi) => {
      LANES.forEach((lane, li) => {
        if (!this.canPlay('opp', hi, li)) return;
        const mine = effPower(card, li);
        const theirs = effPower(this.lanes[li].player, li);
        let value = mine * 1.6 - card.cost * 0.7;
        if (mine > theirs) value += 4 + (mine - theirs) * 0.8;   // take the lane
        if (theirs > 0 && mine <= theirs) value -= 2.5;          // don't feed a lost lane
        if (card.suit === lane.suit) value += 2;
        if (card.ability === 'hex' && theirs > 0) value += 3;
        if (card.ability === 'burn') value += 1.6;
        if (card.ability === 'mend' && d.life <= 12) value += 2.2;
        if (card.ability === 'draw') value += 1.2;
        if (card.ability === 'guard') value += 0.8;
        value += this.rng() * 0.6;
        if (!best || value > best.value) best = { hi, li, value };
      });
    });
    return best && best.value > 0.5 ? best : null;
  }

  async endTurn() {
    if (this.phase !== 'player' || this.busy) return false;
    this.busy = true;
    this.selected = -1;
    this.phase = 'ai';
    this.message = 'Mira studies your open hand…';
    sfx.turn();
    await this.wait(650);
    let guard = 0;
    while (guard++ < 4) {
      const plan = this.aiPlan();
      if (!plan) break;
      this.playCard('opp', plan.hi, plan.li);
      if (this.phase === 'win' || this.phase === 'loss') { this.busy = false; return true; }
      await this.wait(620);
    }
    this.phase = 'clash';
    this.message = 'The lanes clash!';
    await this.wait(420);
    for (let li = 0; li < 3; li++) {
      this.clashLane = li;
      this.resolveLane(li);
      await this.wait(780);
      if (this.checkEnd()) { this.busy = false; return true; }
    }
    this.clashLane = -1;
    // Champions burn down to ash; the next round begins.
    for (const lane of this.lanes) {
      if (lane.player) this.player.ash.push(lane.player);
      if (lane.opp) this.opp.ash.push(lane.opp);
    }
    if (this.round >= MAX_ROUNDS) {
      this.finishByScore();
      this.busy = false;
      return true;
    }
    this.round += 1;
    this.startRound();
    this.phase = 'player';
    this.busy = false;
    sfx.turn();
    return true;
  }

  resolveLane(li) {
    const lane = this.lanes[li];
    const mine = effPower(lane.player, li);
    const theirs = effPower(lane.opp, li);
    lane.flash = 1;
    if (!lane.player && !lane.opp) { lane.winner = 'none'; return; }
    sfx.clash();
    if (mine === theirs) {
      lane.winner = 'tie';
      this.player.life -= 1;
      this.opp.life -= 1;
      this.damageDealt += 1;
      this.pushLog(`${LANES[li].name}: ${mine} vs ${theirs} — a draw, both heroes singed (−1 ♥).`);
      this.floater('player', '−1 ♥', '#ffb03a');
      this.floater('opp', '−1 ♥', '#ffb03a');
      return;
    }
    const playerWins = mine > theirs;
    lane.winner = playerWins ? 'player' : 'opp';
    // Half the power difference (rounded up) wounds the losing hero, so a
    // single unopposed champion stings without ending the duel outright.
    let dmg = Math.min(4, Math.ceil(Math.abs(mine - theirs) / 2));
    const loserCard = playerWins ? lane.opp : lane.player;
    if (loserCard && loserCard.ability === 'guard') dmg = Math.max(0, dmg - 1);
    if (playerWins) {
      this.opp.life -= dmg;
      this.player.stars += 1;
      this.damageDealt += dmg;
      this.score += 100 + dmg * 15;
      this.floater('opp', `−${dmg} ♥`, '#ff5a4c');
      sfx.star();
    } else {
      this.player.life -= dmg;
      this.opp.stars += 1;
      this.floater('player', `−${dmg} ♥`, '#ff5a4c');
      sfx.hurt();
    }
    this.pushLog(`${LANES[li].name}: ${mine} vs ${theirs} — ${playerWins ? 'you take' : 'Mira takes'} the lane, ${dmg} damage.`);
    this.burst(li, playerWins ? 'opp' : 'player', LANES[li].suit);
  }

  checkEnd() {
    if (this.opp.life <= 0 && this.player.life > 0) return this.finish(true, 'Mira\'s lantern gutters out.');
    if (this.player.life <= 0 && this.opp.life > 0) return this.finish(false, 'Your lantern gutters out.');
    if (this.player.life <= 0 && this.opp.life <= 0) {
      return this.finish(this.player.stars >= this.opp.stars, 'Both lanterns fall — lane stars decide.');
    }
    return false;
  }

  finishByScore() {
    if (this.player.life !== this.opp.life) {
      this.finish(this.player.life > this.opp.life, 'Eight rounds burn down — life totals decide.');
    } else if (this.player.stars !== this.opp.stars) {
      this.finish(this.player.stars > this.opp.stars, 'Eight rounds burn down — lane stars decide.');
    } else {
      this.finish(true, 'Dead even — the Court favours the challenger.');
    }
  }

  finish(won, reason) {
    this.phase = won ? 'win' : 'loss';
    this.endReason = reason;
    if (won) this.score += 250 + Math.max(0, this.player.life) * 20;
    this.message = reason;
    if (won) sfx.win(); else sfx.loss();
    return true;
  }

  wait(ms) {
    return new Promise((r) => setTimeout(r, this.fast ? 0 : ms));
  }

  tick(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) f.age += dt;
    this.floaters = this.floaters.filter((f) => f.age < 1.6);
    for (const lane of this.lanes) lane.flash = Math.max(0, lane.flash - dt * 1.4);
  }

  // ---- Frozen demo states for screenshots (?shot=…) ----
  demo(kind) {
    this.reset(777);
    this.fast = true;
    if (kind === 'title') { this.phase = 'title'; return; }
    // A composed mid-duel: round 4, two lanes committed, one to decide.
    this.round = 4;
    this.player.life = 21; this.opp.life = 17;
    this.player.stars = 5; this.opp.stars = 4;
    this.player.energy = 4; this.player.maxEnergy = 6;
    this.opp.energy = 2; this.opp.maxEnergy = 6;
    this.score = 1240; this.damageDealt = 9;
    this.player.hand = ['mist-minnow', 'thorn-badger', 'emberwing-roc', 'starless-owl', 'moonpetal-deer'].map(freshCard);
    this.opp.hand = ['gloom-bat', 'brine-singer', 'magma-stag', 'pollen-moth', 'hollow-knight'].map(freshCard);
    this.lanes = [
      { player: freshCard('cinder-fox'), opp: freshCard('ash-herald'), winner: null, flash: 0 },
      { player: null, opp: freshCard('storm-eel'), winner: null, flash: 0 },
      { player: freshCard('ancient-treant'), opp: null, winner: null, flash: 0 },
    ];
    this.selected = 2;
    this.message = 'Your move — Emberwing Roc burns brightest on Emberfall.';
    this.log = [
      'Mira plays Storm Eel → TIDEGLASS (6 power).',
      'You play Ancient Treant → BLOOMSPIRE (11 power).',
      'Mira plays Ash Herald → EMBERFALL (5 power).',
      'You play Cinder Fox → EMBERFALL (6 power).',
    ];
    this.phase = 'player';
    if (kind === 'win' || kind === 'loss') {
      const won = kind === 'win';
      this.round = 6;
      this.player.life = won ? 18 : 0;
      this.opp.life = won ? 0 : 12;
      this.player.stars = won ? 11 : 6;
      this.opp.stars = won ? 6 : 11;
      this.score = won ? 2380 : 940;
      this.damageDealt = won ? 21 : 11;
      this.selected = -1;
      this.lanes[1].player = freshCard('glass-leviathan');
      this.finish(won, won ? 'Mira\'s lantern gutters out.' : 'Your lantern gutters out.');
    }
  }
}
