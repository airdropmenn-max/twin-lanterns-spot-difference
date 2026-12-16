// render.js — draws one frame of play: the two framed pictures (pre-painted
// offscreen so the loupe can magnify them), pulsing rings on found
// differences in BOTH panels, the shrinking hint circle, spark particles,
// wrong-click flashes, the keyboard crosshair and the magnifier loupe.

import {
  roundedBox, glow, disc, strokeLine, centredText, clamp, easeOut,
} from "./paint-kit.js";
import { PANEL_LEFT, PANEL_RIGHT, PANEL_W, PANEL_H, drawTopBar, drawBottomBar } from "./hud.js";
import { paintScene } from "./scenes.js";
import { changesByObject } from "./differences.js";

/** Pre-paint the left (original) and right (changed) pictures for a level. */
export function paintPanels(level, differences) {
  const make = (changes, signChanged) => {
    const canvas = document.createElement("canvas");
    canvas.width = PANEL_W;
    canvas.height = PANEL_H;
    paintScene(canvas.getContext("2d"), level, changes, signChanged);
    return canvas;
  };
  return {
    left: make(new Map(), false),
    right: make(changesByObject(differences), true),
  };
}

/** One framed picture with its caption ribbon. */
function drawPanel(ctx, image, origin, caption, shakeX) {
  const x = origin.x + shakeX;
  const y = origin.y;
  roundedBox(ctx, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, 20,
    "#241b4d", "rgba(255,214,140,0.75)", 3);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, PANEL_W, PANEL_H, 14);
  ctx.clip();
  ctx.drawImage(image, x, y);
  ctx.restore();
  roundedBox(ctx, x + PANEL_W / 2 - 92, y + PANEL_H - 34, 184, 30, 15,
    "rgba(27,21,64,0.88)", "rgba(255,214,140,0.6)", 1.5);
  centredText(ctx, caption, x + PANEL_W / 2, y + PANEL_H - 18,
    "bold 16px Georgia, serif", "#ffe9bd");
}

/** Pulsing gold ring + check badge on a found difference. */
function drawFoundRing(ctx, origin, diff, t, shakeX) {
  const x = origin.x + diff.x + shakeX;
  const y = origin.y + diff.y;
  const age = clamp((t - diff.foundAt) / 0.45, 0, 1);
  const radius = (26 + Math.sin(t * 3.2 + diff.x) * 2.5) * (0.4 + 0.6 * easeOut(age));
  glow(ctx, x, y, radius * 1.8, "#ffd68c", 0.45);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffd68c";
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(242,166,90,0.75)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 7]);
  ctx.lineDashOffset = -t * 26;
  ctx.stroke();
  ctx.setLineDash([]);
  const badgeX = x + radius * 0.78;
  const badgeY = y - radius * 0.78;
  disc(ctx, badgeX, badgeY, 13, "#7fb069", "#ffffff", 2.5);
  centredText(ctx, "✓", badgeX, badgeY + 1, "bold 16px Georgia, serif", "#ffffff");
}

/** Spark particles bursting from a fresh find. */
export function spawnSparks(state, panelX, panelY, diff) {
  const colours = ["#ffd68c", "#ffb347", "#ff8fa3", "#a8dadc", "#ffffff"];
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 60 + Math.random() * 150;
    state.particles.push({
      x: panelX + diff.x, y: panelY + diff.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      life: 0, maxLife: 0.7 + Math.random() * 0.5,
      size: 2.5 + Math.random() * 3.5,
      colour: colours[i % colours.length],
    });
  }
}

function drawParticles(ctx, state, dt) {
  state.particles = state.particles.filter((p) => p.life < p.maxLife);
  for (const p of state.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
    const fade = 1 - p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = fade;
    disc(ctx, p.x, p.y, p.size * fade + 0.6, p.colour);
    ctx.restore();
  }
}

/** The hint: a big circle that shrinks onto one hiding difference. */
function drawHintCircle(ctx, state, t) {
  if (!state.hint) return;
  const age = t - state.hint.startedAt;
  if (age > 2.6) { state.hint = null; return; }
  const shrink = easeOut(clamp(age / 1.6, 0, 1));
  const radius = 190 - shrink * 138;
  for (const origin of [PANEL_LEFT, PANEL_RIGHT]) {
    const x = origin.x + state.hint.diff.x;
    const y = origin.y + state.hint.diff.y;
    glow(ctx, x, y, radius, "#a8dadc", 0.22);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#a8dadc";
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -t * 40;
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** Red X flash where a wrong click landed. */
function drawMissFlash(ctx, state, t) {
  if (!state.missFlash) return;
  const age = t - state.missFlash.at;
  if (age > 0.55) { state.missFlash = null; return; }
  const { x, y } = state.missFlash;
  ctx.save();
  ctx.globalAlpha = 1 - age / 0.55;
  disc(ctx, x, y, 24, "rgba(255,93,115,0.25)", "#ff5d73", 3.5);
  strokeLine(ctx, x - 11, y - 11, x + 11, y + 11, "#ff5d73", 5);
  strokeLine(ctx, x + 11, y - 11, x - 11, y + 11, "#ff5d73", 5);
  ctx.restore();
}

/** Keyboard crosshair, mirrored on both panels so either can be marked. */
function drawCrosshair(ctx, state, t) {
  if (!state.crosshair.visible) return;
  for (const origin of [PANEL_LEFT, PANEL_RIGHT]) {
    const x = origin.x + state.crosshair.x;
    const y = origin.y + state.crosshair.y;
    const r = 24 + Math.sin(t * 4) * 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(67,97,238,0.85)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      strokeLine(ctx, x + dx * (r - 7), y + dy * (r - 7), x + dx * (r + 9), y + dy * (r + 9),
        "#ffffff", 3);
    }
    disc(ctx, x, y, 3, "#4361ee");
  }
}

/** Magnifier loupe: a 2.2× peek at whichever panel the pointer hovers. */
function drawLoupe(ctx, state) {
  if (!state.loupeOn || !state.pointer.inside) return;
  const { x, y } = state.pointer;
  const onLeft = x >= PANEL_LEFT.x && x < PANEL_LEFT.x + PANEL_W;
  const onRight = x >= PANEL_RIGHT.x && x < PANEL_RIGHT.x + PANEL_W;
  if ((!onLeft && !onRight) || y < PANEL_LEFT.y || y > PANEL_LEFT.y + PANEL_H) return;
  const origin = onLeft ? PANEL_LEFT : PANEL_RIGHT;
  const image = onLeft ? state.panels.left : state.panels.right;
  const zoom = 2.2;
  const radius = 96;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(image,
    x - origin.x - radius / zoom, y - origin.y - radius / zoom,
    (radius * 2) / zoom, (radius * 2) / zoom,
    x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffd68c";
  ctx.lineWidth = 5;
  ctx.stroke();
  strokeLine(ctx, x + radius * 0.72, y + radius * 0.72, x + radius * 1.25, y + radius * 1.25,
    "#8a5a3b", 13);
  centredText(ctx, "2.2×", x, y - radius - 14, "bold 15px Georgia, serif", "#ffd68c");
}

/** Floating "+100" score popups at each find. */
function drawScorePopups(ctx, state, t) {
  state.popups = state.popups.filter((p) => t - p.at < 1.1);
  for (const popup of state.popups) {
    const age = t - popup.at;
    ctx.save();
    ctx.globalAlpha = 1 - age / 1.1;
    centredText(ctx, popup.text, popup.x, popup.y - age * 46,
      "bold 26px Georgia, serif", "#ffd68c");
    ctx.restore();
  }
}

/** Draw the whole play screen for one frame. */
export function drawPlayScreen(ctx, state, t, dt) {
  const shakeAge = t - state.shakeAt;
  const shakeX = shakeAge < 0.4 ? Math.sin(shakeAge * 55) * 7 * (1 - shakeAge / 0.4) : 0;
  drawPanel(ctx, state.panels.left, PANEL_LEFT, "◀  ORIGINAL", shakeX);
  drawPanel(ctx, state.panels.right, PANEL_RIGHT, "CHANGED  ▶", shakeX);
  disc(ctx, 640, PANEL_LEFT.y + PANEL_H / 2, 21, "#2b2350", "#ffd68c", 2.5);
  centredText(ctx, "vs", 640, PANEL_LEFT.y + PANEL_H / 2 + 1, "italic bold 19px Georgia, serif", "#ffd68c");
  for (const diff of state.differences) {
    if (!diff.found) continue;
    drawFoundRing(ctx, PANEL_LEFT, diff, t, shakeX);
    drawFoundRing(ctx, PANEL_RIGHT, diff, t, shakeX);
  }
  drawHintCircle(ctx, state, t);
  drawMissFlash(ctx, state, t);
  drawCrosshair(ctx, state, t);
  drawParticles(ctx, state, dt);
  drawScorePopups(ctx, state, t);
  drawLoupe(ctx, state);
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state, t);
}
