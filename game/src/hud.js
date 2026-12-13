// Everything the player reads: the day ledger, spot and bait pickers, tension and stamina
// meters, the tackle shop, and the title / day-end / win cards. Panels stay translucent
// and at the edges so the water keeps the middle of the frame.

import { BAITS, GEAR, GOAL_COINS, SPOTS, VIEW } from './config.js';
import { drawFish } from './fish-art.js';

const W = VIEW.width;
const H = VIEW.height;
const INK = '#f7f3e8';
const PANEL = 'rgba(10,32,42,0.78)';
const PANEL_EDGE = 'rgba(255,226,160,0.35)';
const GOLD = '#ffd23e';

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function bar(ctx, x, y, w, h, fraction, fill, track = 'rgba(255,255,255,0.18)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fillStyle = track; ctx.fill();
  if (fraction > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * Math.min(1, fraction)), h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

/** Clickable rectangles for the current phase; main.js hit-tests mouse clicks against these. */
export function hudButtons(world) {
  const buttons = [];
  if (world.phase === 'aim') {
    SPOTS.forEach((spot, i) => buttons.push({ x: 18 + i * 196, y: 64, w: 186, h: 44, action: `spot:${spot.id}` }));
    buttons.push({ x: 18, y: H - 58, w: 300, h: 44, action: 'bait-next' });
    buttons.push({ x: W - 188, y: H - 58, w: 170, h: 44, action: 'shop' });
  }
  if (world.phase === 'shop') {
    GEAR.forEach((gear, i) => {
      buttons.push({ x: 56 + (i % 2) * 330, y: 196 + Math.floor(i / 2) * 168, w: 312, h: 150, action: `buy:${gear.id}` });
    });
    buttons.push({ x: W - 240, y: 96, w: 170, h: 46, action: 'close' });
  }
  if (['title', 'dayend'].includes(world.phase)) {
    buttons.push({ x: W / 2 - 150, y: 540, w: 300, h: 58, action: 'start' });
  }
  return buttons;
}

function drawTopBar(ctx, world) {
  panel(ctx, 14, 12, W - 28, 46, 12);
  text(ctx, 'DAWNWATER LEDGER', 30, 36, 21, GOLD, 'left', 900);
  text(ctx, `Day ${world.day} · ${world.clockLabel()} · ${world.band.label}`, 318, 36, 19);
  text(ctx, `🪙 ${world.coins}c`, 640, 36, 20, GOLD);
  text(ctx, `🎣 ${world.catches} caught`, 772, 36, 19);
  text(ctx, `Pier fund ${world.earned}/${GOAL_COINS}c`, 980, 28, 16, '#cfe8dd');
  bar(ctx, 980, 44, 262, 9, world.earned / GOAL_COINS, GOLD);
}

function drawSpotTabs(ctx, world) {
  SPOTS.forEach((spot, i) => {
    const x = 18 + i * 196;
    const active = spot.id === world.spotId;
    ctx.beginPath(); ctx.roundRect(x, 64, 186, 44, 11);
    ctx.fillStyle = active ? 'rgba(255,210,62,0.92)' : PANEL;
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, x + 93, 86, 17, active ? '#3a2a08' : INK, 'center', 800);
  });
}

/** The ledger: what the day was worth, always on screen so every frame tells the story. */
function drawLedger(ctx, world) {
  const x = W - 316;
  const y = 64;
  const rows = Math.min(5, world.log.length);
  const h = 118 + rows * 30;
  panel(ctx, x, y, 300, h);
  text(ctx, '📒 DAY LEDGER', x + 18, y + 26, 19, GOLD, 'left', 900);
  text(ctx, `today ${world.dayWorth()}c`, x + 282, y + 26, 17, '#cfe8dd', 'right');
  if (world.log.length === 0) {
    text(ctx, 'No catches yet — the page is blank.', x + 18, y + 62, 16, '#b9d2d8');
    text(ctx, `Earn ${GOAL_COINS}c in 3 days to save the pier.`, x + 18, y + 88, 16, '#b9d2d8');
  }
  world.log.slice(0, 5).forEach((entry, i) => {
    const ry = y + 62 + i * 30;
    const species = world.collection().find((c) => c.species.id === entry.speciesId).species;
    drawFish(ctx, species, x + 40, ry, 44, 1, { swim: world.time * 6 + i });
    const nameSize = entry.name.length > 12 ? 14 : 16.5;
    text(ctx, entry.name, x + 70, ry, nameSize);
    text(ctx, `${entry.weight.toFixed(1)}kg`, x + 228, ry, 15, '#b9d2d8', 'right');
    text(ctx, `+${entry.value}c`, x + 282, ry, 16, GOLD, 'right', 800);
  });
  const footY = y + h - 24;
  text(ctx, `Species ${Object.keys(world.best).length}/12`, x + 18, footY, 15, '#b9d2d8');
  text(ctx, `${world.goalLeft}c to save the pier`, x + 282, footY, 15, '#ffd9a0', 'right');
}

function drawBaitAndShop(ctx, world) {
  panel(ctx, 18, H - 58, 300, 44, 11);
  text(ctx, `Q/E  ${world.bait.name} · ${world.bait.cost}c`, 34, H - 36, 17);
  panel(ctx, W - 188, H - 58, 170, 44, 11);
  text(ctx, 'B  Tackle Shop', W - 103, H - 36, 17, GOLD, 'center', 800);
}

function promptFor(world) {
  switch (world.phase) {
    case 'aim': return world.power > 0.02 ? 'Release to cast!' : 'Hold SPACE / mouse to charge your cast';
    case 'casting': return '…';
    case 'waiting': return world.bite?.kind === 'real' ? 'STRIKE! Press SPACE!' : 'Watch the bobber — strike only on the big dip';
    case 'reeling': {
      const fish = world.hooked;
      if (fish.state === 'telegraph') return 'It is about to surge — ease off and lean A/D against it!';
      if (fish.state === 'surge') return 'SURGE! Let it run, keep the line from snapping';
      return 'Hold to reel — keep tension in the green';
    }
    default: return '';
  }
}

function drawPrompt(ctx, world) {
  const prompt = promptFor(world);
  if (prompt) {
    ctx.font = '800 24px system-ui, sans-serif';
    const w = ctx.measureText(prompt).width + 44;
    panel(ctx, W / 2 - w / 2, H - 62, w, 46, 23);
    text(ctx, prompt, W / 2, H - 38, 24, world.bite?.kind === 'real' ? GOLD : INK, 'center', 800);
  }
  if (world.messageTime > 0 && world.message) {
    ctx.font = '700 19px system-ui, sans-serif';
    const w = Math.min(860, ctx.measureText(world.message).width + 40);
    panel(ctx, W / 2 + 70 - w / 2, 118, w, 40, 12);
    text(ctx, world.message, W / 2 + 70, 139, 19, '#ffe9b8', 'center');
  }
}

function drawMeters(ctx, world) {
  if (world.phase === 'aim' && world.power > 0.01) {
    const x = W / 2 - 230;
    panel(ctx, x - 16, H - 128, 492, 52, 12);
    text(ctx, 'CAST', x, H - 102, 17, '#cfe8dd');
    bar(ctx, x + 64, H - 112, 380, 20, world.power, world.power > 0.86 ? '#ff8a5c' : GOLD);
  }
  if (world.phase !== 'reeling') return;
  const fish = world.hooked;
  const x = 330;
  const y = H - 182;
  const w = 620;
  panel(ctx, x - 18, y - 16, w + 36, 118, 14);
  text(ctx, `🎣 ${fish.species.name} · ${fish.weight.toFixed(1)} kg`, x, y + 6, 21, GOLD, 'left', 900);
  text(ctx, `${Math.max(0, Math.round(fish.distance / 10))} m out`, x + w, y + 6, 18, '#cfe8dd', 'right');
  // Tension track with its green fighting zone and the snap point.
  const ty = y + 26;
  ctx.beginPath(); ctx.roundRect(x, ty, w, 22, 11);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  const scale = w / 150;
  ctx.fillStyle = 'rgba(84,199,120,0.75)';
  ctx.fillRect(x + 34 * scale, ty + 2, (92 - 34) * scale, 18);
  ctx.fillStyle = 'rgba(255,92,72,0.85)';
  ctx.fillRect(x + world.lineLimit * scale - 3, ty - 3, 6, 28);
  text(ctx, 'SNAP', x + world.lineLimit * scale, ty - 14, 13, '#ff9a86', 'center', 900);
  const tensionColor = fish.tension > world.lineLimit * 0.82 ? '#ff5c48' : fish.tension < 16 ? '#7fb6e8' : GOLD;
  ctx.beginPath(); ctx.roundRect(x + 2, ty + 3, Math.max(16, fish.tension * scale - 4), 16, 8);
  ctx.fillStyle = tensionColor; ctx.fill();
  text(ctx, 'TENSION', x, ty + 40, 14, '#b9d2d8');
  text(ctx, 'FISH STAMINA', x + 320, ty + 40, 14, '#b9d2d8');
  text(ctx, 'HOOK', x + 512, ty + 40, 14, '#b9d2d8');
  bar(ctx, x, ty + 54, 290, 13, fish.tension / 150, tensionColor);
  bar(ctx, x + 320, ty + 54, 160, 13, fish.stamina / fish.staminaMax, '#54c778');
  bar(ctx, x + 512, ty + 54, 108, 13, fish.hook / 100, fish.hook < 35 ? '#ff5c48' : '#7fb6e8');
}

function drawCatchCard(ctx, world) {
  if (world.phase !== 'caught' || !world.lastCatch) return;
  const c = world.lastCatch;
  const x = 512;
  const y = 168;
  panel(ctx, x, y, 416, 196, 18);
  text(ctx, c.isNew ? '✦ NEW SPECIES! ✦' : c.isBest ? '★ NEW BEST! ★' : 'CAUGHT!', x + 208, y + 34, 25, GOLD, 'center', 900);
  drawFish(ctx, c.species, x + 208, y + 92, 190, 1, { swim: world.time * 9 });
  text(ctx, `${c.species.name} — ${c.weight.toFixed(2)} kg`, x + 208, y + 148, 24, INK, 'center', 900);
  text(ctx, `Sold at the stall  +${c.value}c   ·   catch #${world.catches}`, x + 208, y + 176, 18, '#cfe8dd', 'center');
}

function drawShop(ctx, world) {
  ctx.fillStyle = 'rgba(6,20,30,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 36, 76, W - 72, H - 120, 20);
  text(ctx, '🛠  TACKLE SHOP & LEDGER', 64, 116, 30, GOLD, 'left', 900);
  text(ctx, `🪙 ${world.coins}c   ·   earned ${world.earned}/${GOAL_COINS}c   ·   today ${world.dayWorth()}c`, 64, 152, 19, '#cfe8dd');
  panel(ctx, W - 240, 96, 170, 46, 11);
  text(ctx, 'B / Esc  Back', W - 155, 119, 17, INK, 'center', 800);

  GEAR.forEach((gear, i) => {
    const x = 56 + (i % 2) * 330;
    const y = 196 + Math.floor(i / 2) * 168;
    const level = world.gear[gear.id];
    const maxed = level >= 3;
    const price = maxed ? 0 : gear.prices[level + 1];
    const afford = !maxed && world.coins >= price;
    ctx.beginPath(); ctx.roundRect(x, y, 312, 150, 14);
    ctx.fillStyle = afford ? 'rgba(255,210,62,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = afford ? GOLD : PANEL_EDGE;
    ctx.lineWidth = afford ? 2.4 : 1.4;
    ctx.stroke();
    text(ctx, gear.name.toUpperCase(), x + 20, y + 28, 16, '#b9d2d8', 'left', 900);
    text(ctx, gear.levels[level], x + 20, y + 58, 22, INK, 'left', 900);
    for (let pip = 0; pip < 4; pip += 1) {
      ctx.beginPath();
      ctx.arc(x + 28 + pip * 26, y + 88, 8, 0, Math.PI * 2);
      ctx.fillStyle = pip <= level ? GOLD : 'rgba(255,255,255,0.2)';
      ctx.fill();
    }
    text(ctx, gear.blurb, x + 20, y + 116, 15, '#b9d2d8');
    text(ctx, maxed ? 'Finest there is' : `Next: ${gear.levels[level + 1]} — ${price}c`,
      x + 292, y + 28, 16, afford ? GOLD : '#8fa8b2', 'right', 800);
  });

  // The collection page of the ledger.
  const cx = 736;
  text(ctx, `SPECIES LEDGER  ${Object.keys(world.best).length}/12`, cx, 196, 18, GOLD, 'left', 900);
  world.collection().forEach(({ species, best }, i) => {
    const x = cx + (i % 2) * 248;
    const y = 232 + Math.floor(i / 2) * 56;
    if (best > 0) drawFish(ctx, species, x + 34, y, 58, 1, { swim: world.time * 5 + i });
    else drawFish(ctx, species, x + 34, y, 58, 1, { swim: world.time * 5 + i, silhouette: true });
    text(ctx, best > 0 ? species.name : '???', x + 72, y - 9, 15.5, best > 0 ? INK : '#7d97a3');
    text(ctx, best > 0 ? `best ${best.toFixed(1)} kg` : 'not yet caught', x + 72, y + 13, 13.5, '#b9d2d8');
  });
  text(ctx, 'Click a card to buy. Better gear, heavier fish, sooner.', 64, H - 72, 16, '#b9d2d8');
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,24,36,0.42)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'DAWNWATER', W / 2, 148, 84, '#fff6da', 'center', 900);
  text(ctx, 'L E D G E R', W / 2, 222, 54, GOLD, 'center', 900);
  text(ctx, 'Three days to earn 850c and save the old pier — one honest cast at a time.', W / 2, 282, 23, INK, 'center');
  const lines = [
    '1 / 2 / 3  choose a spot — shallows, stone deep, lantern pier',
    'Q / E  change bait — depth and species follow the bait',
    'Hold SPACE to charge, release to cast. Strike only on the big dip!',
    'Hold to reel, ease off on the surge, lean A / D against the run',
    'B  tackle shop & species ledger      M  sound      R  restart',
  ];
  panel(ctx, W / 2 - 400, 322, 800, 196, 16);
  lines.forEach((line, i) => text(ctx, line, W / 2, 356 + i * 36, 20, '#e8f2ec', 'center'));
  ctx.beginPath(); ctx.roundRect(W / 2 - 150, 540, 300, 58, 29);
  ctx.fillStyle = GOLD; ctx.fill();
  text(ctx, '▶  Start fishing', W / 2, 570, 25, '#3a2a08', 'center', 900);
}

function drawDayCard(ctx, world) {
  ctx.fillStyle = 'rgba(8,24,36,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 340, 150, 680, 440, 20);
  const titles = { dayend: `Day ${world.day} is done`, win: '🎉 The pier is saved!', lose: 'The pier fund fell short' };
  text(ctx, titles[world.phase] || '', W / 2, 208, 40, GOLD, 'center', 900);
  const todays = world.log.filter((e) => e.day === world.day);
  text(ctx, `Caught today: ${todays.length} fish worth ${world.dayWorth()}c`, W / 2, 262, 22, INK, 'center');
  todays.slice(0, 4).forEach((entry, i) => {
    text(ctx, `${entry.name} — ${entry.weight.toFixed(1)} kg — +${entry.value}c`, W / 2, 306 + i * 34, 19, '#cfe8dd', 'center');
  });
  text(ctx, `Pier fund: ${world.earned} / ${GOAL_COINS}c`, W / 2, 462, 26, GOLD, 'center', 900);
  bar(ctx, W / 2 - 240, 488, 480, 16, world.earned / GOAL_COINS, GOLD);
  if (world.phase === 'dayend') {
    ctx.beginPath(); ctx.roundRect(W / 2 - 150, 540, 300, 58, 29);
    ctx.fillStyle = GOLD; ctx.fill();
    text(ctx, `▶  Day ${world.day + 1}`, W / 2, 570, 25, '#3a2a08', 'center', 900);
  } else {
    text(ctx, world.phase === 'win'
      ? 'The ledger balances, the lanterns stay lit. Press R to fish again.'
      : `${world.goalLeft}c short. Press R and read the water better next time.`, W / 2, 552, 19, INK, 'center');
  }
}

/** Draw every panel for the current phase over the painted scene. */
export function drawHud(ctx, world) {
  if (world.phase === 'title') { drawTitle(ctx, world); return; }
  drawTopBar(ctx, world);
  if (world.phase === 'shop') { drawShop(ctx, world); return; }
  if (world.phase === 'aim') { drawSpotTabs(ctx, world); drawBaitAndShop(ctx, world); }
  drawLedger(ctx, world);
  drawMeters(ctx, world);
  drawCatchCard(ctx, world);
  drawPrompt(ctx, world);
  if (['dayend', 'win', 'lose'].includes(world.phase)) drawDayCard(ctx, world);
}
