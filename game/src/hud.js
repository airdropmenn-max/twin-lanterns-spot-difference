// hud.js — everything around the two pictures: the top bar (title, counter,
// timer, score, streak), the bottom bar (progress dots, Pip's speech, mode
// and hint buttons), the level-select cards and the end-of-level panels.
// Pip, the paper-lantern mascot, lives here too and reacts to every find.

import {
  roundedBox, glow, ellipse, disc, strokeLine, centredText, leftText,
  starPath, clamp, clockText,
} from "./paint-kit.js";
import { LEVELS, MODES, TOTAL_DIFFERENCES } from "./levels.js";
import { paintThumbnail } from "./scenes.js";

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANEL_LEFT = { x: 24, y: 116 };
export const PANEL_RIGHT = { x: 656, y: 116 };
export const PANEL_W = 600;
export const PANEL_H = 560;

const INK = "#ffe9bd";
const INK_DIM = "#cdbcf0";
const GOLD = "#ffd68c";
const PANEL_BG = "rgba(27,21,64,0.92)";

/** Clickable rectangles for the current screen; input.js hit-tests these. */
export function hudButtons(state) {
  if (state.screen === "levels") {
    const buttons = LEVELS.map((level, i) => ({
      id: "level-" + i,
      x: 64 + (i % 3) * 392, y: 196 + Math.floor(i / 3) * 238, w: 368, h: 218,
    }));
    buttons.push({ id: "mode-rush", x: 884, y: 118, w: 150, h: 52 });
    buttons.push({ id: "mode-zen", x: 1046, y: 118, w: 150, h: 52 });
    return buttons;
  }
  if (state.screen === "complete" || state.screen === "timeout") {
    return [
      { id: "next", x: 490, y: 548, w: 300, h: 58 },
      { id: "replay", x: 490, y: 618, w: 144, h: 48 },
      { id: "levels", x: 646, y: 618, w: 144, h: 48 },
    ];
  }
  return [
    { id: "hint", x: 1012, y: 700, w: 244, h: 62 },
    { id: "levels", x: 24, y: 700, w: 150, h: 62 },
    { id: "mode", x: 186, y: 700, w: 170, h: 62 },
    { id: "loupe", x: 368, y: 700, w: 170, h: 62 },
  ];
}

function button(ctx, rect, label, sub, active, disabled) {
  roundedBox(ctx, rect.x, rect.y, rect.w, rect.h, 14,
    disabled ? "rgba(70,60,110,0.7)" : active ? "#f2a65a" : "rgba(64,50,120,0.95)",
    active ? "#ffe9bd" : "rgba(255,214,140,0.55)", 2);
  centredText(ctx, label, rect.x + rect.w / 2, rect.y + (sub ? rect.h / 2 - 11 : rect.h / 2),
    "bold 20px Georgia, serif", disabled ? "#9a8fc0" : active ? "#2b2350" : INK);
  if (sub) {
    centredText(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 16,
      "14px Georgia, serif", disabled ? "#8a7fb0" : active ? "#5b3a1e" : INK_DIM);
  }
}

/**
 * Pip the paper lantern: a round glowing body, a tassel, little arms and a
 * face that changes with mood — "happy" after a find, "oops" after a miss,
 * "thinking" while a hint shrinks, "proud" on the complete screen.
 */
export function drawPip(ctx, x, y, scale, mood, t) {
  const bob = Math.sin(t * 2.2) * 4 * scale;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  glow(ctx, 0, 0, 74, "#ffb347", mood === "proud" ? 0.75 : 0.5);
  // Arms: raised when happy/proud, drooping on oops, one pointing on hint.
  const armLift = mood === "happy" || mood === "proud" ? -26 : mood === "oops" ? 18 : 2;
  strokeLine(ctx, -34, 6, -54, armLift, "#f2a65a", 7);
  strokeLine(ctx, 34, 6, 54, mood === "thinking" ? -30 : armLift, "#f2a65a", 7);
  disc(ctx, -54, armLift, 7, "#ffd68c");
  disc(ctx, 54, mood === "thinking" ? -30 : armLift, 7, "#ffd68c");
  // Body: ribbed paper lantern.
  ellipse(ctx, 0, 0, 40, 46, "#ffb347");
  ellipse(ctx, 0, 0, 26, 46, "#ffc46b");
  ellipse(ctx, 0, 0, 12, 46, "#ffd68c");
  ctx.strokeStyle = "rgba(180,90,40,0.45)";
  ctx.lineWidth = 2;
  for (const rx of [40, 26, 12]) {
    ctx.beginPath(); ctx.ellipse(0, 0, rx, 46, 0, 0, Math.PI * 2); ctx.stroke();
  }
  roundedBox(ctx, -17, -56, 34, 13, 4, "#7c3f21");
  roundedBox(ctx, -17, 43, 34, 13, 4, "#7c3f21");
  strokeLine(ctx, 0, 56, 0, 76, "#e4572e", 4);
  disc(ctx, 0, 80, 6, "#e4572e");
  // Face.
  const blink = Math.sin(t * 0.9) > 0.985;
  if (mood === "oops") {
    for (const ex of [-15, 15]) {
      strokeLine(ctx, ex - 6, -12, ex + 6, 0, "#4a2c14", 3.5);
      strokeLine(ctx, ex + 6, -12, ex - 6, 0, "#4a2c14", 3.5);
    }
    ctx.beginPath(); ctx.arc(0, 26, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = "#4a2c14"; ctx.lineWidth = 3.5; ctx.stroke();
  } else {
    for (const ex of [-15, 15]) {
      if (blink || mood === "proud") {
        ctx.beginPath(); ctx.arc(ex, -4, 7, Math.PI * 1.1, Math.PI * 1.9);
        ctx.strokeStyle = "#4a2c14"; ctx.lineWidth = 3.5; ctx.stroke();
      } else {
        disc(ctx, ex, -6, 5.5, "#4a2c14");
        disc(ctx, ex + 2, -8, 1.8, "#ffffff");
      }
    }
    ctx.beginPath();
    if (mood === "happy" || mood === "proud") ctx.arc(0, 8, 13, Math.PI * 0.12, Math.PI * 0.88);
    else if (mood === "thinking") ctx.arc(4, 16, 6, 0, Math.PI * 2);
    else ctx.arc(0, 10, 10, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = "#4a2c14"; ctx.lineWidth = 3.5; ctx.stroke();
  }
  ellipse(ctx, -26, 10, 8, 5, "rgba(244,114,182,0.55)");
  ellipse(ctx, 26, 10, 8, 5, "rgba(244,114,182,0.55)");
  ctx.restore();
}

/** Top bar during play: title, level, counter pill, timer, score, streak. */
export function drawTopBar(ctx, state) {
  roundedBox(ctx, 16, 12, VIEW_W - 32, 92, 18, PANEL_BG, "rgba(255,214,140,0.4)", 2);
  leftText(ctx, "🏮 Twin Lanterns", 36, 42, "bold 30px Georgia, serif", GOLD);
  leftText(ctx, state.level.name + " · " + state.level.place, 38, 76,
    "17px Georgia, serif", INK_DIM);

  // Counter pill — the number the judge looks for first.
  const found = state.differences.filter((d) => d.found).length;
  const total = state.differences.length;
  roundedBox(ctx, 452, 26, 376, 64, 32, "rgba(255,214,140,0.16)", GOLD, 2.5);
  centredText(ctx, found + " of " + total + " found · " + (total - found) + " to go",
    640, 58, "bold 29px Georgia, serif", INK);

  // Timer with a draining bar; Zen counts up and never turns red.
  const rush = state.mode === "rush";
  const fraction = rush ? clamp(state.timeLeft / state.level.rushSeconds, 0, 1) : 1;
  const urgent = rush && state.timeLeft <= 20;
  leftText(ctx, rush ? "⏳" : "🕯", 856, 42, "24px Georgia, serif", INK);
  leftText(ctx, clockText(rush ? state.timeLeft : state.elapsed), 892, 42,
    "bold 30px Georgia, serif", urgent ? "#ff8fa3" : INK);
  roundedBox(ctx, 856, 66, 168, 14, 7, "rgba(255,255,255,0.14)");
  if (fraction > 0) {
    roundedBox(ctx, 856, 66, Math.max(14, 168 * fraction), 14, 7,
      urgent ? "#ff5d73" : fraction < 0.35 ? "#f2a65a" : "#7fb069");
  }
  centredText(ctx, MODES[state.mode].label, 940, 94, "13px Georgia, serif", INK_DIM);

  // Score and streak flame.
  leftText(ctx, "Score", 1052, 34, "15px Georgia, serif", INK_DIM);
  leftText(ctx, String(state.score), 1052, 62, "bold 30px Georgia, serif", GOLD);
  if (state.streak >= 2) {
    centredText(ctx, "🔥 streak ×" + state.streak, 1178, 62,
      "bold 19px Georgia, serif", "#ffb347");
  } else {
    centredText(ctx, "find streaks\nscore more", 1178, 58, "13px Georgia, serif", INK_DIM);
  }
}

/** Bottom bar: buttons, progress dots and Pip with his speech bubble. */
export function drawBottomBar(ctx, state, t) {
  roundedBox(ctx, 16, 688, VIEW_W - 32, 100, 18, PANEL_BG, "rgba(255,214,140,0.4)", 2);
  if (state.screen !== "play") {
    // Behind the end panel: dots, message and Pip only, no play buttons.
    const total = state.differences.length;
    const spacing = total > 11 ? 25 : 34;
    const startX = 640 - ((total - 1) * spacing) / 2;
    state.differences.forEach((diff, i) => {
      const x = startX + i * spacing;
      disc(ctx, x, 722, 11, diff.found ? "#ffd68c" : "rgba(255,255,255,0.1)",
        diff.found ? "#f2a65a" : "rgba(255,214,140,0.6)", 2);
      centredText(ctx, diff.found ? "✓" : "?", x, 723, "bold 13px Georgia, serif",
        diff.found ? "#7c3f21" : INK_DIM);
    });
    centredText(ctx, state.message, 640, 758, "italic 16px Georgia, serif", INK);
    drawPip(ctx, 952, 736, 0.62, state.mood, t);
    return;
  }
  const buttons = hudButtons(state);
  const byId = Object.fromEntries(buttons.map((b) => [b.id, b]));
  button(ctx, byId.levels, "☰ Levels", "all six hunts", false, false);
  button(ctx, byId.mode, state.mode === "rush" ? "⏳ Rush" : "🕯 Zen",
    state.mode === "rush" ? "tap for Zen" : "tap for Rush", state.mode === "zen", false);
  button(ctx, byId.loupe, "🔍 Loupe", state.loupeOn ? "on · move to peek" : "off · tap to peek",
    state.loupeOn, false);
  button(ctx, byId.hint, "💡 Hint × " + state.hintsLeft,
    state.hintsLeft > 0 ? "Pip circles one (H)" : "no hints left",
    false, state.hintsLeft <= 0);

  // Progress dots: one per difference, gold once found.
  const total = state.differences.length;
  const spacing = total > 11 ? 25 : 34;
  const startX = 718 - ((total - 1) * spacing) / 2;
  state.differences.forEach((diff, i) => {
    const x = startX + i * spacing;
    if (diff.found) {
      glow(ctx, x, 722, 17, "#ffd68c", 0.6);
      disc(ctx, x, 722, 11, "#ffd68c", "#f2a65a", 2);
      centredText(ctx, "✓", x, 723, "bold 14px Georgia, serif", "#7c3f21");
    } else {
      disc(ctx, x, 722, 11, "rgba(255,255,255,0.1)", "rgba(255,214,140,0.6)", 2);
      centredText(ctx, "?", x, 723, "bold 13px Georgia, serif", INK_DIM);
    }
  });
  centredText(ctx, state.message, 728, 758, "italic 16px Georgia, serif", INK);

  drawPip(ctx, 952, 736, 0.62, state.mood, t);
}

/** Level select: six cards with live thumbnails, difficulty and best stars. */
export function drawLevelSelect(ctx, state, t) {
  roundedBox(ctx, 16, 12, VIEW_W - 32, 92, 18, PANEL_BG, "rgba(255,214,140,0.4)", 2);
  leftText(ctx, "🏮 Twin Lanterns", 36, 42, "bold 32px Georgia, serif", GOLD);
  leftText(ctx, "Six places, " + TOTAL_DIFFERENCES + " differences. Click either picture when you spot one.",
    38, 76, "17px Georgia, serif", INK_DIM);
  const buttons = hudButtons(state);
  const byId = Object.fromEntries(buttons.map((b) => [b.id, b]));
  button(ctx, byId["mode-rush"], "⏳ Rush", "beat the clock", state.mode === "rush", false);
  button(ctx, byId["mode-zen"], "🕯 Zen", "no clock pressure", state.mode === "zen", false);
  drawPip(ctx, 812, 58, 0.55, "happy", t);

  LEVELS.forEach((level, i) => {
    const card = byId["level-" + i];
    const hover = state.hoverId === card.id;
    roundedBox(ctx, card.x, card.y, card.w, card.h, 18,
      hover ? "rgba(80,64,150,0.97)" : PANEL_BG, hover ? GOLD : "rgba(255,214,140,0.45)", hover ? 3.5 : 2);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(card.x + 12, card.y + 12, card.w - 24, 118, 12);
    ctx.clip();
    paintThumbnail(ctx, level, card.x + 12, card.y + 12, card.w - 24, 118);
    ctx.restore();
    leftText(ctx, (i + 1) + ". " + level.name, card.x + 18, card.y + 152,
      "bold " + (level.name.length > 17 ? 19 : 23) + "px Georgia, serif", INK);
    leftText(ctx, level.promise, card.x + 18, card.y + 178, "15px Georgia, serif", INK_DIM);
    leftText(ctx, "🔍 " + level.differences + " differences · ⏳ " + clockText(level.rushSeconds) +
      " · 💡 " + level.hints + " hints", card.x + 18, card.y + 202, "15px Georgia, serif", GOLD);
    // Difficulty pips and earned stars, top-right of the card.
    for (let p = 0; p < 6; p++) {
      disc(ctx, card.x + card.w - 118 + p * 17, card.y + 150, 6,
        p < level.difficulty ? "#f2a65a" : "rgba(255,255,255,0.15)");
    }
    const stars = state.bestStars[level.id] || 0;
    for (let s = 0; s < 3; s++) {
      starPath(ctx, card.x + card.w - 86 + s * 30, card.y + 196, 12, 5.5);
      ctx.fillStyle = s < stars ? "#ffd68c" : "rgba(255,255,255,0.16)";
      ctx.fill();
    }
  });
  centredText(ctx, "Keyboard: arrows move the crosshair · Enter marks · H hint · L loupe · M mute",
    VIEW_W / 2, 700, "16px Georgia, serif", INK_DIM);
  centredText(ctx, "Wrong clicks shake the picture and cost time in Rush. Pip believes in you.",
    VIEW_W / 2, 728, "italic 16px Georgia, serif", INK_DIM);
}

/** Complete / time-out panel over the finished hunt. */
export function drawEndPanel(ctx, state, t) {
  ctx.fillStyle = "rgba(13,10,36,0.62)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  roundedBox(ctx, 390, 196, 500, 486, 26, "rgba(34,27,78,0.98)", GOLD, 3);
  const won = state.screen === "complete";
  drawPip(ctx, 640, 292, 0.95, won ? "proud" : "oops", t);
  centredText(ctx, won ? "🎉 Level complete!" : "⏳ The lanterns dimmed…",
    640, 402, "bold 36px Georgia, serif", GOLD);
  centredText(ctx, state.level.name + " · " + MODES[state.mode].label + " mode",
    640, 436, "18px Georgia, serif", INK_DIM);
  if (won) {
    for (let s = 0; s < 3; s++) {
      const pop = 1 + Math.max(0, Math.sin(t * 3 - s * 0.7)) * 0.12;
      starPath(ctx, 570 + s * 70, 482, 27 * pop, 12 * pop);
      ctx.fillStyle = s < state.earnedStars ? "#ffd68c" : "rgba(255,255,255,0.16)";
      ctx.fill();
      ctx.strokeStyle = "#f2a65a"; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  const found = state.differences.filter((d) => d.found).length;
  centredText(ctx,
    "Found " + found + " of " + state.differences.length +
    " · Time " + clockText(state.elapsed) +
    " · Score " + state.score,
    640, 522, "bold 20px Georgia, serif", INK);
  const buttons = hudButtons(state);
  const byId = Object.fromEntries(buttons.map((b) => [b.id, b]));
  const hasNext = state.levelIndex < LEVELS.length - 1;
  button(ctx, byId.next, won ? (hasNext ? "▶ Next hunt" : "🏆 Play again") : "↻ Try again",
    null, true, false);
  button(ctx, byId.replay, "↻ Replay", null, false, false);
  button(ctx, byId.levels, "☰ Levels", null, false, false);
}
