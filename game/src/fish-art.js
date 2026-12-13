// Fish drawn from their species table: body shape, fin, pattern and colours all come from
// config.js, so a Moon Carp never looks like a Night Pike. The tail beats with `swim` phase.

function bodyPath(ctx, length, height) {
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);                                   // nose
  ctx.bezierCurveTo(length * 0.28, -height * 0.62, -length * 0.18, -height * 0.58, -length * 0.42, -height * 0.16);
  ctx.bezierCurveTo(-length * 0.3, 0, -length * 0.3, 0, -length * 0.42, height * 0.16);
  ctx.bezierCurveTo(-length * 0.18, height * 0.58, length * 0.28, height * 0.62, length * 0.5, 0);
  ctx.closePath();
}

function drawPattern(ctx, species, length, height) {
  ctx.save();
  bodyPath(ctx, length, height);
  ctx.clip();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = species.fin;
  if (species.pattern === 'stripes') {
    for (let i = 0; i < 5; i += 1) {
      const x = length * (0.3 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(x, 0, length * 0.035, height * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    for (let i = 0; i < 3; i += 1) ctx.fillRect(length * (0.18 - i * 0.24), -height, length * 0.09, height * 2);
  } else if (species.pattern === 'spots') {
    const spots = [[0.28, -0.2], [0.08, 0.16], [-0.1, -0.26], [-0.24, 0.1], [0.36, 0.22], [-0.02, -0.02]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(length * fx, height * fy, height * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.5, height * 0.03);
    for (let row = -2; row <= 2; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        ctx.beginPath();
        ctx.arc(length * (0.34 - col * 0.14), height * row * 0.24, height * 0.16, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }
  // Pale belly along the lower half.
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(length * 0.02, height * 0.52, length * 0.46, height * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw one fish centred on (x, y), `length` pixels nose to tail, facing `dir` (+1 right).
 * options: { swim: phase, alpha, flash: 0..1 telegraph glow, silhouette: bool }
 */
export function drawFish(ctx, species, x, y, length, dir, options = {}) {
  const height = length * species.shape;
  const swim = options.swim || 0;
  const wag = Math.sin(swim) * 0.32;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(swim * 0.5) * 0.05);
  if (options.alpha !== undefined) ctx.globalAlpha = options.alpha;

  // Forked tail, beating behind the body.
  ctx.save();
  ctx.translate(-length * 0.4, 0);
  ctx.rotate(wag);
  ctx.fillStyle = options.silhouette ? 'rgba(120,155,180,0.4)' : species.fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-length * 0.22, -height * 0.52, -length * 0.3, -height * 0.58);
  ctx.quadraticCurveTo(-length * 0.18, 0, -length * 0.3, height * 0.58);
  ctx.quadraticCurveTo(-length * 0.22, height * 0.52, 0, 0);
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = options.silhouette ? 'rgba(8,34,48,0.55)' : species.fin;
  ctx.beginPath();
  ctx.moveTo(length * 0.16, -height * 0.42);
  ctx.quadraticCurveTo(-length * 0.02, -height * 0.95, -length * 0.24, -height * 0.4);
  ctx.quadraticCurveTo(-length * 0.02, -height * 0.3, length * 0.16, -height * 0.42);
  ctx.fill();

  // Body with a top-lit gradient.
  const grad = ctx.createLinearGradient(0, -height * 0.6, 0, height * 0.6);
  grad.addColorStop(0, options.silhouette ? 'rgba(130,165,190,0.42)' : species.body);
  grad.addColorStop(1, options.silhouette ? 'rgba(90,125,155,0.42)' : species.belly);
  bodyPath(ctx, length, height);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!options.silhouette) drawPattern(ctx, species, length, height);

  // Pectoral fin, gill curve and eye.
  ctx.save();
  ctx.translate(length * 0.14, height * 0.18);
  ctx.rotate(0.7 + Math.sin(swim) * 0.25);
  ctx.fillStyle = options.silhouette ? 'rgba(8,34,48,0.5)' : species.fin;
  ctx.beginPath();
  ctx.ellipse(0, height * 0.16, length * 0.05, height * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.5, length * 0.012);
  ctx.beginPath();
  ctx.arc(length * 0.3, 0, height * 0.42, -1.1, 1.1);
  ctx.stroke();

  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(length * 0.36, -height * 0.14, Math.max(2.5, length * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(length * 0.37, -height * 0.14, Math.max(1.4, length * 0.02), 0, Math.PI * 2); ctx.fill();

  // Mouth, open when the fish is fighting.
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.lineWidth = Math.max(1.5, length * 0.014);
  ctx.beginPath();
  ctx.arc(length * 0.47, height * 0.08, length * 0.045, 0.4, 2.4);
  ctx.stroke();

  if (options.flash > 0) {
    ctx.globalAlpha = options.flash * 0.45;
    bodyPath(ctx, length, height);
    ctx.fillStyle = '#fff3b0';
    ctx.fill();
  }
  ctx.restore();
}

/** Pixel length for a fish of this weight — the catch you see is the catch you weighed. */
export function fishLength(weight) {
  return 64 + Math.cbrt(weight) * 62;
}
