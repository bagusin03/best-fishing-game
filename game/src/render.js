// The painted scene: sky and hills above, a cutaway lake below, the pier and angler on the
// left, and the line running to whatever is on the end of it. Palette follows spot and hour.

import { VIEW } from './config.js';
import { ROD_TIP } from './world.js';
import { drawFish, fishLength } from './fish-art.js';

const W = VIEW.width;
const H = VIEW.height;
const WY = VIEW.waterY;

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

/** 0 at dawn, 1 at night — drives sun position and how dark the scene falls. */
function darkness(hour) {
  if (hour < 9) return 0.25 - (hour - 6) * 0.08;
  if (hour < 16) return 0;
  if (hour < 19) return (hour - 16) / 3 * 0.55;
  return 0.55 + Math.min(0.4, (hour - 19) * 0.3);
}

function drawSky(ctx, world) {
  const spot = world.spot;
  const dark = darkness(world.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, WY);
  grad.addColorStop(0, lerpColor(spot.sky[2], '#1c2340', dark * 0.8));
  grad.addColorStop(0.55, lerpColor(spot.sky[1], '#4a3a63', dark * 0.7));
  grad.addColorStop(1, lerpColor(spot.sky[0], '#8a5a6e', dark * 0.6));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WY);

  // Sun travelling the day arc, moon after dusk.
  const t = (world.hour - 6) / 14.5;
  const sunX = 180 + t * 920;
  const sunY = WY - 40 - Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 170;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, dark > 0.6 ? 'rgba(220,228,255,0.5)' : 'rgba(255,214,140,0.85)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = dark > 0.6 ? '#e8ecff' : '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, dark > 0.6 ? 24 : 34, 0, Math.PI * 2); ctx.fill();
  if (dark > 0.6) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 46; i += 1) {
      const sx = (i * 173) % W;
      const sy = (i * 67) % 180;
      ctx.globalAlpha = 0.35 + ((i * 29) % 10) / 16;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Clouds and birds.
  ctx.fillStyle = `rgba(255,246,235,${0.75 - dark * 0.45})`;
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 311 + world.time * (4 + i)) % (W + 260)) - 130;
    const cy = 44 + (i % 3) * 42;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(40,44,66,0.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i += 1) {
    const bx = 520 + i * 92 + Math.sin(world.time * 0.4 + i) * 16;
    const by = 74 + (i % 2) * 30 + Math.sin(world.time * 2 + i * 2) * 4;
    const flap = Math.sin(world.time * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }

  // Two hill ridges with pine silhouettes.
  ridge(ctx, WY, 96, spot.hillFar, 0.5, dark);
  ridge(ctx, WY, 58, spot.hill, 1.7, dark);
}

function ridge(ctx, baseY, height, color, seed, dark) {
  ctx.fillStyle = lerpColor(color, '#141c30', dark * 0.75);
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - height * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0016 + seed * 2)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, baseY);
  ctx.closePath();
  ctx.fill();
  // Pines along the ridge.
  for (let i = 0; i < 26; i += 1) {
    const x = 24 + i * 50 + Math.sin(i * 7.3 + seed) * 14;
    const y = baseY - height * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0016 + seed * 2)));
    const s = 0.7 + ((i * 37) % 10) / 16;
    ctx.beginPath();
    ctx.moveTo(x, y - 34 * s);
    ctx.lineTo(x - 11 * s, y + 2);
    ctx.lineTo(x + 11 * s, y + 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, world) {
  const spot = world.spot;
  const dark = darkness(world.hour);
  const grad = ctx.createLinearGradient(0, WY, 0, H);
  grad.addColorStop(0, lerpColor(spot.water[0], '#1d3350', dark * 0.7));
  grad.addColorStop(0.45, lerpColor(spot.water[1], '#12263f', dark * 0.7));
  grad.addColorStop(1, lerpColor(spot.water[2], '#081426', dark * 0.6));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WY, W, H - WY);

  // Light rays slanting down.
  ctx.save();
  ctx.globalAlpha = 0.1 - dark * 0.06;
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 6; i += 1) {
    const x = 340 + i * 165 + Math.sin(world.time * 0.3 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WY);
    ctx.lineTo(x + 54, WY);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 30, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Lake bed, rocks and swaying weed.
  ctx.fillStyle = lerpColor('#275b5e', '#0d1d2c', dark * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 26 - Math.sin(x * 0.012) * 14 - Math.cos(x * 0.004) * 10);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(16,44,56,0.8)';
  for (let i = 0; i < 9; i += 1) {
    const x = 360 + i * 108 + Math.sin(i * 9.1) * 26;
    ctx.beginPath();
    ctx.ellipse(x, H - 30 - (i % 3) * 7, 34 + (i % 4) * 9, 17, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 34; i += 1) {
    const x = 300 + i * 29 + Math.sin(i * 5.7) * 10;
    const tall = 52 + ((i * 41) % 70);
    const sway = Math.sin(world.time * 1.3 + i * 1.9) * 13;
    ctx.strokeStyle = i % 3 ? 'rgba(46,140,110,0.75)' : 'rgba(84,176,120,0.8)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, H - 22);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 22 - tall * 0.6, x + sway, H - 22 - tall);
    ctx.stroke();
  }
  // Reeds at the shallows' edge.
  if (world.spotId === 'reeds') {
    for (let i = 0; i < 16; i += 1) {
      const x = 1080 + i * 13;
      const sway = Math.sin(world.time * 1.1 + i) * 5;
      ctx.strokeStyle = 'rgba(58,128,84,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, WY + 66);
      ctx.quadraticCurveTo(x + sway, WY - 30, x + sway * 1.6, WY - 78 - (i % 4) * 12);
      ctx.stroke();
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x + sway * 1.6 - 3, WY - 96 - (i % 4) * 12, 6, 24);
    }
  }

  // Surface sparkle and sun glitter path.
  ctx.strokeStyle = 'rgba(255,250,225,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i += 1) {
    const x = (i * 167 + world.time * 26 * (1 + (i % 3) * 0.4)) % W;
    const y = WY + 5 + (i % 5) * 7;
    const len = 14 + ((i * 31) % 26);
    ctx.globalAlpha = 0.16 + ((i * 17) % 10) / 22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(0, WY - 1.5, W, 3);

  // Bubbles rising.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 18; i += 1) {
    const x = 350 + ((i * 211) % 880);
    const y = H - 40 - ((world.time * (16 + (i % 4) * 7) + i * 97) % 380);
    ctx.beginPath(); ctx.arc(x + Math.sin(world.time * 2 + i) * 4, y, 2.5 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPierAndAngler(ctx, world) {
  const deckY = WY - 46;
  // Posts down into the water.
  ctx.fillStyle = '#5d4230';
  for (const x of [36, 128, 220, 306]) ctx.fillRect(x, deckY, 17, WY - deckY + 128);
  ctx.fillStyle = 'rgba(20,50,60,0.35)';
  for (const x of [36, 128, 220, 306]) ctx.fillRect(x, WY + 66, 17, 62);
  // Deck planks.
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i % 2 ? '#8a6440' : '#7a5636';
    ctx.fillRect(8 + i * 38, deckY, 36, 15);
  }
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(4, deckY + 15, 344, 9);

  // Lantern post — lit from dusk, the pier's namesake.
  const lit = darkness(world.hour) > 0.3 || world.spotId === 'pier';
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(52, deckY - 118, 9, 118);
  ctx.fillRect(52, deckY - 118, 44, 8);
  if (lit) {
    const glow = ctx.createRadialGradient(92, deckY - 92, 4, 92, deckY - 92, 120);
    glow.addColorStop(0, 'rgba(255,196,96,0.75)');
    glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-30, deckY - 215, 250, 250);
  }
  ctx.fillStyle = lit ? '#ffd27a' : '#c9d4d8';
  ctx.fillRect(80, deckY - 108, 24, 32);
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 3;
  ctx.strokeRect(80, deckY - 108, 24, 32);
  ctx.beginPath(); ctx.moveTo(76, deckY - 108); ctx.lineTo(92, deckY - 122); ctx.lineTo(108, deckY - 108); ctx.stroke();

  // Bucket and tackle box.
  ctx.fillStyle = '#b3543e';
  ctx.beginPath();
  ctx.moveTo(120, deckY - 30); ctx.lineTo(158, deckY - 30); ctx.lineTo(152, deckY); ctx.lineTo(126, deckY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a3d2c';
  ctx.fillRect(118, deckY - 34, 42, 7);
  ctx.fillStyle = '#3e6b5e';
  ctx.fillRect(166, deckY - 24, 46, 24);
  ctx.fillStyle = '#2e5247';
  ctx.fillRect(166, deckY - 28, 46, 7);

  return drawAngler(ctx, world, deckY);
}

function drawAngler(ctx, world, deckY) {
  const x = 212;
  const fighting = world.phase === 'reeling';
  const tension = fighting ? world.hooked.tension / world.lineLimit : 0;
  const lean = fighting ? -tension * 9 : Math.sin(world.time * 1.4) * 1.6;
  const bob = Math.sin(world.time * 2.1) * 1.6;
  ctx.save();
  ctx.translate(x + lean, deckY + bob * 0.4);
  // Legs and boots.
  ctx.strokeStyle = '#33475e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-14, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(20, -4); ctx.stroke();
  ctx.fillStyle = '#26313d';
  ctx.fillRect(-26, -8, 24, 9);
  ctx.fillRect(12, -8, 26, 9);
  // Coat.
  const coat = ctx.createLinearGradient(0, -128, 0, -46);
  coat.addColorStop(0, '#d96f3c');
  coat.addColorStop(1, '#b34e26');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-19, -122);
  ctx.quadraticCurveTo(2, -134, 20, -120);
  ctx.lineTo(25, -50);
  ctx.quadraticCurveTo(0, -42, -22, -50);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a3d1e';
  ctx.fillRect(-22, -66, 47, 8); // belt
  // Head, hat and scarf.
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(4, -142, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5e4630';
  ctx.beginPath(); ctx.arc(0, -138, 13, 0.4, 2.4); ctx.fill(); // beard shadow
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(6, -144, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3e6b5e';
  ctx.beginPath(); ctx.ellipse(4, -156, 30, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -158, 16, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a13b';
  ctx.fillRect(-26, -170, 60, 5);
  ctx.fillStyle = '#7a4a8a';
  ctx.fillRect(-12, -128, 34, 10);
  // Arms to the rod grip.
  const gripX = 52;
  const gripY = -104 + (fighting ? Math.sin(world.time * 9) * 2.4 : 0);
  ctx.strokeStyle = '#9c4520';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(12, -114); ctx.quadraticCurveTo(36, -102, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -108); ctx.quadraticCurveTo(26, -88, gripX - 14, gripY + 12); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod itself, bending with tension or the cast charge.
  const grip = { x: x + lean + 52, y: deckY - 104 + bob * 0.4 };
  const charge = world.phase === 'aim' ? world.power : 0;
  const bend = fighting ? tension * 64 : charge * 46;
  const tip = { x: ROD_TIP.x + (fighting ? tension * 16 : -charge * 30), y: ROD_TIP.y + bend * 0.55 };
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 16);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, Math.min(grip.y, tip.y) - 34 + bend * 0.5, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 14);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, Math.min(grip.y, tip.y) - 36 + bend * 0.5, tip.x, tip.y - 1);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#c9a13b';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5f1e';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 12, 4, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function drawLineAndFish(ctx, world, tip) {
  const phase = world.phase;
  let end = null;
  let sag = 60;
  if (phase === 'casting' || phase === 'waiting') {
    end = { x: world.lure.x, y: world.lure.y };
    sag = phase === 'casting' ? 26 : 74;
  } else if (phase === 'reeling') {
    const fish = world.hooked;
    const dir = fish.state === 'surge' ? fish.surgeDir : (fish.x > 560 ? -1 : 1);
    end = { x: fish.x + dir * fishLength(fish.weight) * 0.46, y: fish.y };
    sag = Math.max(4, 66 - fish.tension * 0.62);
  } else if (phase === 'caught' && world.lastCatch) {
    // The landed fish leaps beside the pier for its portrait.
    const t = Math.min(1, world.phaseTime / 1.15);
    const leap = Math.sin(t * Math.PI);
    const fx = 448 + t * 54;
    const fy = WY - 26 - leap * 128;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(-0.5 + t * 0.9);
    ctx.translate(-fx, -fy);
    drawFish(ctx, world.lastCatch.species, fx, fy, fishLength(world.lastCatch.weight) * 0.95, 1,
      { swim: world.time * 13 });
    ctx.restore();
    end = { x: fx + 40, y: fy - 8 };
    sag = 30;
  }
  if (end) {
    ctx.strokeStyle = phase === 'reeling' && world.hooked.tension > world.lineLimit * 0.82
      ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,255,0.85)';
    ctx.lineWidth = phase === 'reeling' ? 2.2 : 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
    ctx.stroke();
  }

  if (phase === 'waiting' || phase === 'casting') {
    const lure = world.lure;
    // Bobber riding the surface above the sunk bait.
    if (phase === 'waiting') {
      const dip = world.bite ? (world.bite.kind === 'real' ? 13 : 6) : Math.sin(world.time * 3.2) * 2.4;
      ctx.strokeStyle = 'rgba(245,250,255,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(lure.x, WY + dip); ctx.lineTo(lure.x, lure.y); ctx.stroke();
      ctx.fillStyle = '#e8452e';
      ctx.beginPath(); ctx.arc(lure.x, WY + dip - 4, 10, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6ea';
      ctx.beginPath(); ctx.arc(lure.x, WY + dip - 4, 10, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,50,0.4)';
      ctx.beginPath(); ctx.arc(lure.x, WY + dip - 4, 10, 0, Math.PI * 2); ctx.stroke();
      if (world.bite && world.bite.kind === 'real') {
        ctx.font = '900 54px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 8;
        ctx.strokeStyle = 'rgba(90,20,10,0.85)';
        const pop = 1 + Math.sin(world.time * 18) * 0.08;
        ctx.save();
        ctx.translate(lure.x + 30, WY - 62);
        ctx.scale(pop, pop);
        ctx.strokeText('!', 0, 0);
        ctx.fillStyle = '#ffd23e';
        ctx.fillText('!', 0, 0);
        ctx.restore();
      }
    }
    // The bait itself, glowing if it is a glow grub.
    const glowBait = world.baitId === 'glow';
    if (glowBait) {
      const glow = ctx.createRadialGradient(lure.x, lure.y, 2, lure.x, lure.y, 44);
      glow.addColorStop(0, 'rgba(160,255,190,0.8)');
      glow.addColorStop(1, 'rgba(160,255,190,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lure.x - 46, lure.y - 46, 92, 92);
    }
    ctx.fillStyle = glowBait ? '#b8ffc9' : '#f2c14e';
    ctx.beginPath(); ctx.ellipse(lure.x, lure.y, 11, 6, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8dee6';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(lure.x + 8, lure.y + 7, 6, -0.4, 2.6); ctx.stroke();
  }

  if (phase === 'reeling') {
    const fish = world.hooked;
    const dir = fish.state === 'surge' ? fish.surgeDir : (fish.x > 560 ? -1 : 1);
    drawFish(ctx, fish.species, fish.x, fish.y, fishLength(fish.weight), dir,
      { swim: world.time * (fish.state === 'surge' ? 17 : 10), flash: fish.flash });
    if (fish.state === 'telegraph') {
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(70,26,8,0.9)';
      const label = fish.surgeDir > 0 ? 'SURGE →' : '← SURGE';
      ctx.strokeText(label, fish.x, fish.y - fishLength(fish.weight) * 0.42 - 18);
      ctx.fillStyle = '#ffd23e';
      ctx.fillText(label, fish.x, fish.y - fishLength(fish.weight) * 0.42 - 18);
    }
  }
}

function drawAmbient(ctx, world) {
  for (const a of world.ambient) {
    const nearLure = world.phase === 'waiting' && Math.abs(a.x - world.lure.x) < 190;
    drawFish(ctx, a.species, a.x, a.y + Math.sin(world.time * 1.6 + a.phase) * 7, a.size, a.dir,
      { swim: world.time * 6 + a.phase, alpha: nearLure ? 0.92 : 0.62 });
  }
}

function drawEffects(ctx, world) {
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,252,240,${0.65 * (1 - r.age / 1.6)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius * 0.62, r.radius * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.92)';
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Paint the whole lake scene (HUD panels are hud.js, drawn over this). */
export function drawScene(ctx, world) {
  drawSky(ctx, world);
  drawWater(ctx, world);
  drawAmbient(ctx, world);
  const tip = drawPierAndAngler(ctx, world);
  drawLineAndFish(ctx, world, tip);
  drawEffects(ctx, world);
}
