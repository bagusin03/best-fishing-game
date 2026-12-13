// The whole game as a deterministic simulation: cast, wait, read the bite, fight the fish,
// sell the catch, spend it on gear. Rendering and sound only read this state, and the
// screenshot autopilot plays it with the same inputs a person uses.

import {
  BAITS, CAST_MINUTES, DAY_END, DAY_START, DAYS, GEAR, GOAL_COINS, SPECIES, SPOTS,
  VIEW, baitById, speciesById, spotById, timeBand,
} from './config.js';
import { makeRandom } from './random.js';

export const ROD_TIP = { x: 432, y: 108 };
const ANGLER_X = 212;

export class World {
  constructor(seed = 1) {
    this.reset(seed);
  }

  reset(seed = 1) {
    this.rng = makeRandom(seed);
    this.seed = seed;
    this.time = 0;
    this.phase = 'title'; // title aim casting waiting reeling caught escaped shop dayend win lose
    this.phaseTime = 0;
    this.day = 1;
    this.hour = DAY_START + 0.4;
    this.spotId = 'reeds';
    this.baitId = 'worm';
    this.coins = 30;
    this.earned = 0;
    this.catches = 0;
    this.escaped = 0;
    this.log = [];            // {speciesId, name, weight, value, day, hour, isNew, isBest}
    this.best = {};           // speciesId -> heaviest kg
    this.gear = { rod: 0, reel: 0, line: 0, luck: 0 };
    this.power = 0;
    this.powerDir = 1;
    this.aimX = 820;
    this.lure = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, depthY: 0, settled: false };
    this.bite = null;         // {kind:'nibble'|'real', timer, window}
    this.nextEventIn = 0;
    this.hooked = null;       // the fish on the line, see hookFish
    this.lastCatch = null;
    this.message = '';
    this.messageTime = 0;
    this.events = [];         // sound/particle cues, drained by main.js each frame
    this.particles = [];
    this.ripples = [];
    this.shopReturn = 'aim';
    this.makeAmbient();
  }

  get spot() { return spotById(this.spotId); }
  get bait() { return baitById(this.baitId); }
  get band() { return timeBand(this.hour); }
  get lineLimit() { return 100 + this.gear.line * 14; }
  get goalLeft() { return Math.max(0, GOAL_COINS - this.earned); }

  clockLabel() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  say(text, seconds = 2.6) {
    this.message = text;
    this.messageTime = seconds;
  }

  emit(event) { this.events.push(event); }

  makeAmbient() {
    const pool = SPECIES.filter((s) => s.spots.includes(this.spotId));
    this.ambient = [];
    for (let i = 0; i < 8; i += 1) {
      const species = pool[i % pool.length];
      this.ambient.push({
        species,
        x: this.rng.range(360, 1240),
        y: VIEW.waterY + 60 + species.depth * 330 + this.rng.range(-24, 24),
        dir: this.rng.chance(0.5) ? 1 : -1,
        speed: this.rng.range(14, 34),
        size: this.rng.range(34, 74),
        phase: this.rng.range(0, 6.28),
      });
    }
  }

  splash(x, y, count = 16, power = 1) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x, y, vx: this.rng.range(-70, 70) * power, vy: this.rng.range(-190, -40) * power,
        life: this.rng.range(0.35, 0.8), age: 0, size: this.rng.range(2, 5),
      });
    }
    this.ripples.push({ x, y: VIEW.waterY + 4, radius: 6, age: 0 });
  }

  // ---- actions from keys / clicks -------------------------------------------------

  handleAction(action) {
    if (!action) return;
    if (action === 'start' && (this.phase === 'title' || this.phase === 'dayend')) {
      if (this.phase === 'dayend') this.nextDay();
      else { this.phase = 'aim'; this.phaseTime = 0; this.say('Hold SPACE to charge your cast. Pick a spot with 1, 2, 3.'); }
      return;
    }
    if (action === 'restart') { this.reset(this.seed); this.phase = 'aim'; return; }
    if (this.phase === 'shop') {
      if (action === 'close' || action === 'shop') { this.phase = this.shopReturn; this.phaseTime = 0; }
      if (action.startsWith('buy:')) this.buyGear(action.slice(4));
      return;
    }
    if (this.phase !== 'aim') return;
    if (action.startsWith('spot:')) this.travelTo(action.slice(5));
    else if (action === 'bait-next' || action === 'bait-prev') this.cycleBait(action === 'bait-next' ? 1 : -1);
    else if (action === 'shop') { this.shopReturn = 'aim'; this.phase = 'shop'; this.phaseTime = 0; this.emit('shop'); }
  }

  travelTo(spotId) {
    if (spotId === this.spotId) return;
    const spot = spotById(spotId);
    this.spotId = spotId;
    this.hour += spot.travelMinutes / 60;
    this.makeAmbient();
    this.emit('travel');
    this.say(`${spot.name}. ${spot.blurb}`, 3.4);
    if (this.hour >= DAY_END) this.endDay();
  }

  cycleBait(dir) {
    const index = BAITS.findIndex((b) => b.id === this.baitId);
    this.baitId = BAITS[(index + dir + BAITS.length) % BAITS.length].id;
    this.say(`${this.bait.name} (${this.bait.cost}c a cast) — ${this.bait.blurb}`, 2.2);
    this.emit('bait');
  }

  buyGear(gearId) {
    const gear = GEAR.find((g) => g.id === gearId);
    const level = this.gear[gearId];
    if (!gear || level >= 3) { this.say('Already the finest there is.'); return; }
    const price = gear.prices[level + 1];
    if (this.coins < price) { this.say(`Not yet — ${gear.levels[level + 1]} costs ${price}c.`); this.emit('denied'); return; }
    this.coins -= price;
    this.gear[gearId] = level + 1;
    this.say(`${gear.levels[level + 1]}! ${gear.blurb}`, 3);
    this.emit('buy');
  }

  // ---- casting and waiting --------------------------------------------------------

  beginCast() {
    const bait = this.bait;
    if (this.coins < bait.cost) {
      this.baitId = 'crumb';
      this.say('Out of coin for that bait — bread crumb it is.');
    } else {
      this.coins -= bait.cost;
    }
    const reach = 430 + this.gear.rod * 70;
    const targetX = 430 + this.power * reach;
    const flight = 0.85;
    this.lure = {
      x: ROD_TIP.x, y: ROD_TIP.y,
      vx: (targetX - ROD_TIP.x) / flight,
      vy: -330,
      depthY: VIEW.waterY + 46 + bait.depth * this.spot.depth * 330,
      settled: false,
    };
    this.phase = 'casting';
    this.phaseTime = 0;
    this.emit('cast');
  }

  /** How well this cast suits a species: spot and time gate it, depth and bait tilt it. */
  matchScore(species) {
    if (!species.spots.includes(this.spotId)) return 0;
    let score = species.rarity;
    score *= species.times.includes(this.band.id) ? 1 : 0.12;
    const lureDepth = (this.lure.depthY - VIEW.waterY) / 380;
    score *= Math.max(0.15, 1 - Math.abs(lureDepth - species.depth) * 1.5);
    score *= species.bait === this.baitId ? 2.1 : 0.55;
    if (species.rarity < 3) score *= 1 + this.gear.luck * 0.45;
    return score;
  }

  scheduleBite() {
    const scores = SPECIES.map((s) => this.matchScore(s));
    const total = scores.reduce((a, b) => a + b, 0);
    // A well-matched cast bites sooner; a poor one mostly draws curious nibbles.
    this.nextEventIn = this.rng.range(1.6, 4.6) * (total > 14 ? 0.75 : 1.25);
    this.pendingSpecies = this.rng.weighted(SPECIES, scores);
  }

  startWaiting() {
    this.phase = 'waiting';
    this.phaseTime = 0;
    this.bite = null;
    this.scheduleBite();
    this.advanceClock();
  }

  advanceClock() {
    this.hour += CAST_MINUTES / 60;
  }

  hookAttempt() {
    if (this.bite && this.bite.kind === 'real') {
      this.hookFish(this.pendingSpecies);
    } else if (this.bite && this.bite.kind === 'nibble') {
      this.bite = null;
      this.say('Too soon — that was only a nibble. Wait for the big dip and the !');
      this.emit('scare');
      this.scheduleBite();
      this.nextEventIn += 1.6;
    } else {
      this.say('Nothing there yet. Watch the bobber…');
      this.emit('scare');
      this.nextEventIn += 0.9;
    }
  }

  hookFish(species) {
    const [lo, hi] = species.weight;
    // Weight skews small; the charm and a perfect bait tilt it heavy.
    const roll = Math.pow(this.rng.next(), 1.35 - this.gear.luck * 0.08);
    const weight = lo + roll * (hi - lo);
    const distance = Math.max(240, this.lure.x - ANGLER_X);
    this.hooked = {
      species, weight,
      x: this.lure.x, y: this.lure.depthY,
      distance, tension: 42, stamina: 55 + weight * 9, staminaMax: 55 + weight * 9,
      hook: 100, state: 'calm', stateTime: this.rng.range(1.2, 2.4), surgeDir: 1,
      runX: 0, flash: 0,
    };
    this.phase = 'reeling';
    this.phaseTime = 0;
    this.bite = null;
    this.splash(this.lure.x, VIEW.waterY, 22, 1.2);
    this.say(`Hooked! Something ${weight > 3 ? 'heavy' : 'lively'} — hold to reel, ease off on the surge!`, 3);
    this.emit('hook');
  }

  // ---- the fight ------------------------------------------------------------------

  stepReeling(dt, input) {
    const fish = this.hooked;
    const strength = fish.species.strength * (0.7 + fish.weight / 9);
    fish.stateTime -= dt;
    fish.flash = Math.max(0, fish.flash - dt * 2);

    if (fish.state === 'calm' && fish.stateTime <= 0) {
      fish.state = 'telegraph';
      fish.stateTime = 0.75;
      fish.surgeDir = this.rng.chance(0.5) ? -1 : 1;
      fish.flash = 1;
      this.emit('telegraph');
    } else if (fish.state === 'telegraph' && fish.stateTime <= 0) {
      fish.state = 'surge';
      fish.stateTime = this.rng.range(0.8, 1.5) * (0.7 + strength * 0.35);
      this.emit('surge');
      this.splash(fish.x, VIEW.waterY, 10, 0.8);
    } else if (fish.state === 'surge' && fish.stateTime <= 0) {
      fish.state = 'calm';
      fish.stateTime = this.rng.range(1.4, 3.0) / (0.6 + strength * 0.4);
    }

    const surging = fish.state === 'surge';
    const leanHelp = input.lean === -fish.surgeDir && surging ? 0.55 : 1;
    if (input.hold) {
      const reelSpeed = (46 + this.gear.reel * 16) * (1.25 - fish.stamina / fish.staminaMax * 0.55);
      fish.distance -= reelSpeed * dt * (surging ? 0.25 : 1);
      fish.tension += (surging ? 52 * strength * leanHelp : 15) * dt * (1 - this.gear.rod * 0.09);
      if (fish.tension > 34 && fish.tension < 92) fish.stamina -= (7 + this.gear.reel * 2.4) * dt;
      if (this.rng.chance(dt * 7)) this.emit('reel');
    } else {
      fish.tension -= 46 * dt;
      fish.distance += (surging ? 58 * strength : 7) * dt;
    }
    if (surging && !input.hold) fish.tension += 10 * strength * dt;
    fish.tension = Math.max(0, Math.min(150, fish.tension));

    // Slack line lets the fish shake the hook; a bar-taut line snaps it.
    if (fish.tension < 13) fish.hook -= 17 * dt;
    else if (fish.tension < 92) fish.hook = Math.min(100, fish.hook + 6 * dt);
    if (fish.tension >= this.lineLimit) return this.loseFish('The line snapped! Ease off when it surges.');
    if (fish.hook <= 0) return this.loseFish('It shook the hook on a slack line. Keep some tension on.');
    if (fish.distance > 980) return this.loseFish('It ran to the far reeds and was gone.');

    fish.distance = Math.max(0, fish.distance);
    fish.runX += ((surging ? fish.surgeDir * 46 : 0) - fish.runX) * dt * 2.4;
    fish.x = ANGLER_X + fish.distance + fish.runX;
    const tired = 1 - fish.stamina / fish.staminaMax;
    fish.y += ((VIEW.waterY + 150 + fish.species.depth * 190 - tired * 150) - fish.y) * dt * 1.6;
    if (fish.distance <= 96) this.landFish();
  }

  landFish() {
    const fish = this.hooked;
    const species = fish.species;
    const isNew = !this.best[species.id];
    const isBest = !isNew && fish.weight > this.best[species.id];
    this.best[species.id] = Math.max(this.best[species.id] || 0, fish.weight);
    const value = Math.round(5 + Math.sqrt(fish.weight) * species.value * 0.35) + (isNew ? 15 : 0);
    this.coins += value;
    this.earned += value;
    this.catches += 1;
    this.lastCatch = { species, weight: fish.weight, value, isNew, isBest };
    this.log.unshift({
      speciesId: species.id, name: species.name, weight: fish.weight, value,
      day: this.day, hour: this.hour, isNew, isBest,
    });
    this.hooked = null;
    this.phase = 'caught';
    this.phaseTime = 0;
    this.splash(ANGLER_X + 130, VIEW.waterY, 34, 1.5);
    this.emit('catch');
    this.emit('coin');
  }

  loseFish(reason) {
    this.escaped += 1;
    this.hooked = null;
    this.phase = 'escaped';
    this.phaseTime = 0;
    this.say(reason, 3.2);
    this.emit('escape');
  }

  endDay() {
    if (this.earned >= GOAL_COINS) { this.phase = 'win'; this.phaseTime = 0; this.emit('win'); }
    else if (this.day >= DAYS) { this.phase = 'lose'; this.phaseTime = 0; this.emit('lose'); }
    else { this.phase = 'dayend'; this.phaseTime = 0; this.emit('dayend'); }
  }

  nextDay() {
    this.day += 1;
    this.hour = DAY_START + 0.4;
    this.phase = 'aim';
    this.phaseTime = 0;
    this.say(`Day ${this.day}. ${this.goalLeft}c still to earn for the pier.`);
  }

  afterCast() {
    // A cast that ends past last light closes the day.
    if (this.hour >= DAY_END) this.endDay();
    else { this.phase = 'aim'; this.phaseTime = 0; this.power = 0; }
  }

  // ---- one fixed step -------------------------------------------------------------

  step(dt, input = {}) {
    this.time += dt;
    this.phaseTime += dt;
    this.messageTime = Math.max(0, this.messageTime - dt);
    if (input.aimX) this.aimX = input.aimX;
    this.handleAction(input.action);

    for (const p of this.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const r of this.ripples) { r.age += dt; r.radius += 46 * dt; }
    this.ripples = this.ripples.filter((r) => r.age < 1.6);
    for (const a of this.ambient) {
      a.x += a.dir * a.speed * dt;
      if (a.x > 1300) a.dir = -1;
      if (a.x < 330) a.dir = 1;
    }

    switch (this.phase) {
      case 'aim': {
        if (input.hold) {
          this.power += this.powerDir * dt * 0.85;
          if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
          if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        } else if (this.power > 0.02) {
          this.beginCast();
        }
        break;
      }
      case 'casting': {
        const lure = this.lure;
        lure.x += lure.vx * dt;
        lure.y += lure.vy * dt;
        lure.vy += 780 * dt;
        if (lure.y >= VIEW.waterY && lure.vy > 0) {
          lure.y = VIEW.waterY;
          this.splash(lure.x, VIEW.waterY, 18, 1);
          this.emit('plop');
          this.startWaiting();
        }
        break;
      }
      case 'waiting': {
        const lure = this.lure;
        lure.y += (lure.depthY - lure.y) * dt * 1.8;
        if (this.bite) {
          this.bite.timer -= dt;
          if (this.bite.timer <= 0) {
            const wasReal = this.bite.kind === 'real';
            this.bite = null;
            if (wasReal) {
              this.say('It took the bait and left. Strike on the !');
              this.emit('escape');
              this.afterCast();
            } else {
              this.scheduleBite();
            }
          }
        } else {
          this.nextEventIn -= dt;
          if (this.nextEventIn <= 0) {
            // Roughly one event in three is only a nibble — reading it is the game.
            const real = this.rng.chance(0.62);
            this.bite = { kind: real ? 'real' : 'nibble', timer: real ? 0.95 : 0.55 };
            this.emit(real ? 'bite' : 'nibble');
            if (real) this.splash(lure.x, VIEW.waterY, 12, 0.9);
          }
        }
        if (input.pressed) this.hookAttempt();
        break;
      }
      case 'reeling':
        this.stepReeling(dt, input);
        break;
      case 'caught':
        if (this.phaseTime > 3.4 || input.pressed) {
          if (this.earned >= GOAL_COINS) { this.phase = 'win'; this.phaseTime = 0; this.emit('win'); }
          else this.afterCast();
        }
        break;
      case 'escaped':
        if (this.phaseTime > 2.2 || input.pressed) this.afterCast();
        break;
      default:
        break;
    }
  }

  /** Species seen so far, for the ledger page. */
  collection() {
    return SPECIES.map((s) => ({ species: s, best: this.best[s.id] || 0 }));
  }

  dayWorth(day = this.day) {
    return this.log.filter((e) => e.day === day).reduce((sum, e) => sum + e.value, 0);
  }
}

export { speciesById };
