// paint-kit.js — small canvas helpers every scene painter shares: seeded
// randomness, gradients, rounded shapes and soft shadows. Pure drawing
// utilities; no game state lives here.

/** Deterministic PRNG so both panels (and every screenshot) agree. */
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Pick from a palette with a seeded generator. */
export function pickFrom(rand, list) {
  return list[Math.floor(rand() * list.length) % list.length];
}

/** Vertical gradient fill for a rectangle. */
export function gradientRect(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** Rounded rectangle path (does not fill or stroke). */
export function roundedPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

/** Filled rounded rectangle with an optional stroke. */
export function roundedBox(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1.5) {
  roundedPath(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

/** A soft radial glow centred on a point (lantern light, moon halo). */
export function glow(ctx, x, y, radius, colour, alpha = 0.55) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, colour);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Ellipse centred on a point. */
export function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Circle centred on a point, optionally stroked. */
export function disc(ctx, x, y, r, fill, stroke, lineWidth = 1.5) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

/** A straight stroked line with round caps. */
export function strokeLine(ctx, x1, y1, x2, y2, colour, width = 2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.stroke();
}

/** Centred text with a chosen font; returns the measured width. */
export function centredText(ctx, text, x, y, font, colour) {
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  return ctx.measureText(text).width;
}

/** Left-aligned text with a chosen font; returns the measured width. */
export function leftText(ctx, text, x, y, font, colour) {
  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  return ctx.measureText(text).width;
}

/** Grain: hundreds of faint specks so flat areas read as textured paper. */
export function paperGrain(ctx, x, y, w, h, seed, count, colour, alpha = 0.08) {
  const rand = seededRandom(seed);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i++) {
    const gx = x + rand() * w;
    const gy = y + rand() * h;
    ctx.fillRect(gx, gy, 1.6, 1.6);
  }
  ctx.restore();
}

/** A five-point star path centred on a point. */
export function starPath(ctx, x, y, outer, inner, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Clamp a number into a range. */
export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

/** Linear interpolation, used by every little animation. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Ease-out cubic for marker pops and panel slides. */
export function easeOut(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

/** Format seconds as m:ss for the timer. */
export function clockText(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return m + ":" + String(rest).padStart(2, "0");
}
