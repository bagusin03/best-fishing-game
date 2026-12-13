// Screenshot scenes (?shot=reel|bite|shop|catch&seed=N). An autopilot plays the real game —
// charging casts, reading nibbles, easing off surges, buying gear — until the named moment
// arrives, then freezes it. Same seed, same frame, every time; nothing is posed by hand
// beyond choosing which spot and hour the scene fishes.

import { STEP } from './config.js';

/** One step of autopilot input for the current state, following the scene plan. */
function autopilotInput(world, plan) {
  const input = { hold: false, pressed: false, lean: 0, action: null };
  switch (world.phase) {
    case 'title':
    case 'dayend':
      input.action = 'start';
      break;
    case 'aim': {
      if (world.spotId !== plan.spot) { input.action = `spot:${plan.spot}`; break; }
      if (world.baitId !== plan.bait) { input.action = 'bait-next'; break; }
      if (plan.shopFirst && world.coins >= 60 && world.gear.rod === 0) {
        input.action = 'shop';
        break;
      }
      input.hold = world.power < plan.power;
      break;
    }
    case 'waiting':
      // Strike on the real bite, never on a nibble — the reading the game teaches.
      input.pressed = Boolean(world.bite && world.bite.kind === 'real' && world.bite.timer < 0.72);
      break;
    case 'reeling': {
      const fish = world.hooked;
      input.lean = fish.state === 'calm' ? 0 : -fish.surgeDir;
      input.hold = fish.state !== 'surge' && fish.tension < 80;
      break;
    }
    case 'caught':
    case 'escaped':
      input.pressed = world.phaseTime > 1.25;
      break;
    case 'shop': {
      const order = ['rod', 'reel', 'line', 'luck'];
      const affordable = order.find((id) => {
        const prices = { rod: [0, 60, 160, 340], reel: [0, 55, 150, 320], line: [0, 45, 130, 300], luck: [0, 70, 180, 380] };
        return world.gear[id] < 3 && world.coins >= prices[id][world.gear[id] + 1];
      });
      input.action = affordable && plan.buyInShop ? `buy:${affordable}` : 'close';
      if (affordable && plan.buyInShop) plan.buyInShop = false;
      plan.shopFirst = false;
      break;
    }
    default:
      break;
  }
  return input;
}

/** Play with the autopilot until `done(world)` holds; returns whether it got there. */
function playUntil(world, plan, done, maxSeconds = 900) {
  const maxSteps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    if (done(world)) return true;
    if (world.phase === 'win' || world.phase === 'lose') return done(world);
    world.step(STEP, autopilotInput(world, plan));
    world.events.length = 0;
  }
  return done(world);
}

const PLANS = {
  // Cover: dawn at the reeds, a heavy fish mid-fight, ledger already filling.
  reel: { spot: 'reeds', bait: 'crumb', power: 0.62, shopFirst: true, buyInShop: true },
  // Dusk at the lantern pier, bobber ripped under, strike window open.
  bite: { spot: 'pier', bait: 'glow', power: 0.55, shopFirst: false, buyInShop: false },
  // The tackle shop and species ledger after a profitable morning.
  shop: { spot: 'reeds', bait: 'worm', power: 0.62, shopFirst: false, buyInShop: true },
  // A heavy catch leaping beside the pier, card up, count and coins showing.
  catch: { spot: 'reeds', bait: 'crumb', power: 0.58, shopFirst: true, buyInShop: true },
};

/** Stage the named screenshot scene in `world`. Returns a small report for tests. */
export function stageShot(name, world) {
  const plan = { ...(PLANS[name] || PLANS.reel) };
  world.step(STEP, { action: 'start' });
  if (name === 'bite') { world.hour = 17.6; world.spotId = 'pier'; world.makeAmbient(); } // last light at the lanterns
  if (name === 'shop') world.hour = 10.2;

  let reached = false;
  if (name === 'reel') {
    reached = playUntil(world, plan, (w) => w.phase === 'reeling' && w.catches >= 3
      && w.hooked.weight >= 1.9 && w.hooked.distance > 320 && w.hooked.distance < 720
      && w.hooked.tension > 40 && w.hooked.tension < 100);
  } else if (name === 'bite') {
    reached = playUntil(world, plan, (w) => w.phase === 'waiting' && w.catches >= 2
      && w.bite && w.bite.kind === 'real' && w.bite.timer > 0.55);
  } else if (name === 'shop') {
    playUntil(world, plan, (w) => w.phase === 'aim' && w.catches >= 7);
    world.step(STEP, { action: 'shop' });
    // Buy one upgrade on camera if the morning paid for it, then hold the shop open.
    const before = { ...world.gear };
    world.step(STEP, autopilotInput(world, plan));
    world.events.length = 0;
    reached = world.phase === 'shop';
    return { reached, catches: world.catches, coins: world.coins, earned: world.earned, gear: world.gear, bought: JSON.stringify(before) !== JSON.stringify(world.gear) };
  } else if (name === 'catch') {
    reached = playUntil(world, plan, (w) => w.phase === 'caught' && w.catches >= 3
      && w.lastCatch && w.lastCatch.weight >= 1.6 && w.phaseTime >= 0.52 && w.phaseTime <= 0.85);
  }
  world.events.length = 0;
  return {
    reached,
    phase: world.phase,
    catches: world.catches,
    coins: world.coins,
    earned: world.earned,
    log: world.log.length,
    hooked: world.hooked ? `${world.hooked.species.name} ${world.hooked.weight.toFixed(2)}kg` : null,
    lastCatch: world.lastCatch ? `${world.lastCatch.species.name} ${world.lastCatch.weight.toFixed(2)}kg` : null,
  };
}
