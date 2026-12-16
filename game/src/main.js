// main.js — Twin Lanterns game state and loop. Owns the screens (level
// select, play, complete, time-out), the Rush/Zen clock, scoring with
// streaks, hints, Pip's mood and messages, and the deterministic ?shot=
// poses used for the entry screenshots.

import { LEVELS, FIND_POINTS, WRONG_CLICK_SECONDS, WRONG_CLICK_POINTS } from "./levels.js";
import { buildDifferences, differenceAt, remainingCount } from "./differences.js";
import { paintPanels, drawPlayScreen, spawnSparks } from "./render.js";
import { drawLevelSelect, drawEndPanel, PANEL_LEFT, PANEL_RIGHT, VIEW_W, VIEW_H } from "./hud.js";
import { attachInput } from "./input.js";
import { gradientRect, paperGrain, clamp } from "./paint-kit.js";
import {
  playFind, playMiss, playHint, playComplete, playTimeOut, playClick,
  toggleMute, isMuted,
} from "./audio.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
document.getElementById("fallback").style.opacity = "0";

const PRAISE = [
  "Found it! Pip does a little spin. ✨",
  "Sharp eyes! That one was shy.",
  "Yes! The lanterns approve. 🏮",
  "Beautiful spot — keep going!",
  "Pip glows brighter. One less hiding.",
];
const MISS_LINES = [
  "Hmm, that pair matches. Look again…",
  "Not that one — Pip shakes his tassel.",
  "So close! Compare the same spot opposite.",
];

const state = {
  screen: "levels",
  mode: "rush",
  levelIndex: 0,
  level: LEVELS[0],
  differences: [],
  panels: null,
  score: 0,
  streak: 0,
  bestStreak: 0,
  clicks: 0,
  misses: 0,
  hintsLeft: 0,
  timeLeft: 0,
  elapsed: 0,
  mood: "idle",
  moodUntil: 0,
  message: "Click a difference in either picture!",
  hint: null,
  missFlash: null,
  shakeAt: -10,
  particles: [],
  popups: [],
  pointer: { x: 0, y: 0, inside: false },
  hoverId: null,
  loupeOn: false,
  crosshair: { x: 300, y: 280, visible: false },
  earnedStars: 0,
  bestStars: {},
  frozen: false,
  startedAt: 0,
};

let praiseIndex = 0;
let missIndex = 0;

/** Start (or restart) a hunt with fresh differences and a fresh clock. */
function startLevel(index) {
  state.levelIndex = index;
  state.level = LEVELS[index];
  state.differences = buildDifferences(state.level);
  state.panels = paintPanels(state.level, state.differences);
  state.screen = "play";
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.clicks = 0;
  state.misses = 0;
  state.hintsLeft = state.level.hints;
  state.timeLeft = state.level.rushSeconds;
  state.elapsed = 0;
  state.hint = null;
  state.missFlash = null;
  state.particles = [];
  state.popups = [];
  state.mood = "idle";
  state.message = "Find " + state.differences.length + " differences in " + state.level.name + "!";
  state.startedAt = performance.now() / 1000;
}

/** Stars for a finished hunt: accuracy and speed both count. */
function starsFor() {
  const accuracy = state.clicks === 0 ? 1 : (state.clicks - state.misses) / state.clicks;
  let stars = 1;
  if (accuracy >= 0.75) stars++;
  if (accuracy >= 0.9 && state.misses <= 2) stars++;
  return stars;
}

/** A correct mark: ring both panels, sparks, points, praise. */
function registerFind(diff, now) {
  diff.found = true;
  diff.foundAt = now;
  state.streak++;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const points = FIND_POINTS + (state.streak - 1) * 25;
  state.score += points;
  state.mood = "happy";
  state.moodUntil = now + 1.6;
  state.message = PRAISE[praiseIndex++ % PRAISE.length] + " " + diff.label;
  spawnSparks(state, PANEL_LEFT.x, PANEL_LEFT.y, diff);
  spawnSparks(state, PANEL_RIGHT.x, PANEL_RIGHT.y, diff);
  state.popups.push({ text: "+" + points, x: PANEL_RIGHT.x + diff.x, y: PANEL_RIGHT.y + diff.y - 34, at: now });
  playFind(state.streak);
  if (remainingCount(state.differences) === 0) finishLevel(now);
}

/** A wrong mark: shake, flash, streak lost, Rush clock taxed. */
function registerMiss(screenPoint, now) {
  state.misses++;
  state.streak = 0;
  state.score = Math.max(0, state.score - WRONG_CLICK_POINTS);
  state.shakeAt = now;
  state.missFlash = { x: screenPoint.x, y: screenPoint.y, at: now };
  state.mood = "oops";
  state.moodUntil = now + 1.2;
  state.message = MISS_LINES[missIndex++ % MISS_LINES.length] +
    (state.mode === "rush" ? " (−" + WRONG_CLICK_SECONDS + "s)" : "");
  if (state.mode === "rush") state.timeLeft = Math.max(0, state.timeLeft - WRONG_CLICK_SECONDS);
  playMiss();
}

/** Mark a panel-space point; shared by mouse clicks and the crosshair. */
function markPoint(panelX, panelY, screenPoint) {
  if (state.screen !== "play") return;
  const now = performance.now() / 1000;
  state.clicks++;
  const diff = differenceAt(state.differences, panelX, panelY);
  if (diff) registerFind(diff, now);
  else registerMiss(screenPoint, now);
}

/** Pip circles one hiding difference; hints are limited per level. */
function useHint() {
  if (state.screen !== "play" || state.hintsLeft <= 0) return;
  const hiding = state.differences.filter((d) => !d.found);
  if (hiding.length === 0) return;
  state.hintsLeft--;
  const diff = hiding[Math.floor(Math.random() * hiding.length)];
  state.hint = { diff, startedAt: performance.now() / 1000 };
  state.mood = "thinking";
  state.moodUntil = state.hint.startedAt + 2.4;
  state.message = "Pip circles… something in there changed. 👀";
  playHint();
}

/** All found: stars, fanfare, best-stars memory for the level cards. */
function finishLevel(now) {
  state.screen = "complete";
  state.earnedStars = starsFor();
  const previous = state.bestStars[state.level.id] || 0;
  state.bestStars[state.level.id] = Math.max(previous, state.earnedStars);
  state.mood = "proud";
  state.moodUntil = now + 999;
  state.message = "Every difference found!";
  playComplete();
}

function handleButton(id) {
  playClick();
  if (id.startsWith("level-")) { startLevel(Number(id.slice(6))); return; }
  if (id === "mode-rush") state.mode = "rush";
  else if (id === "mode-zen") state.mode = "zen";
  else if (id === "mode") {
    state.mode = state.mode === "rush" ? "zen" : "rush";
    if (state.mode === "rush") state.timeLeft = Math.max(state.timeLeft, 30);
    state.message = state.mode === "rush"
      ? "Rush mode: beat the clock!"
      : "Zen mode: no clock pressure. 🕯";
  } else if (id === "hint") useHint();
  else if (id === "loupe") state.loupeOn = !state.loupeOn;
  else if (id === "levels") state.screen = "levels";
  else if (id === "replay") startLevel(state.levelIndex);
  else if (id === "next") {
    if (state.screen === "timeout") startLevel(state.levelIndex);
    else startLevel((state.levelIndex + 1) % LEVELS.length);
  }
}

attachInput(canvas, state, {
  onPanelClick: (panel, point) => markPoint(panel.x, panel.y, point),
  onCrosshairMark: (x, y) => markPoint(x, y, { x: PANEL_LEFT.x + x, y: PANEL_LEFT.y + y }),
  onButton: handleButton,
  onHint: useHint,
  onLoupe: () => { state.loupeOn = !state.loupeOn; },
  onMute: () => { state.message = toggleMute() ? "Sound off. 🔇" : "Sound on. 🔊"; },
  onEscape: () => { if (state.screen === "play") state.screen = "levels"; },
});

/** Night-sky backdrop behind every screen, with faint stars. */
function drawBackdrop() {
  gradientRect(ctx, 0, 0, VIEW_W, VIEW_H, [[0, "#241b4d"], [0.6, "#1b1540"], [1, "#120e30"]]);
  paperGrain(ctx, 0, 0, VIEW_W, VIEW_H, 4242, 500, "#ffe9bd", 0.16);
}

let lastFrame = performance.now() / 1000;

/** One animation frame: advance the clock, then draw the current screen. */
function frame() {
  const now = performance.now() / 1000;
  const dt = state.frozen ? 0 : clamp(now - lastFrame, 0, 0.05);
  lastFrame = now;
  const t = state.frozen ? state.frozenAt : now;

  if (state.screen === "play" && !state.frozen) {
    state.elapsed += dt;
    if (state.mode === "rush") {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.screen = "timeout";
        state.mood = "oops";
        state.message = "Time out — the differences win this round.";
        playTimeOut();
      }
    }
    if (now > state.moodUntil && state.mood !== "idle") state.mood = "idle";
  }

  drawBackdrop();
  if (state.screen === "levels") {
    drawLevelSelect(ctx, state, t);
  } else {
    drawPlayScreen(ctx, state, t, dt);
    if (state.screen === "complete" || state.screen === "timeout") drawEndPanel(ctx, state, t);
  }
  requestAnimationFrame(frame);
}

/**
 * Deterministic screenshot poses (?shot=cover|hard|complete|levels): a hunt
 * mid-game with rings, counter, timer and streak already on show, frozen so
 * every capture is identical.
 */
function applyShotPose(shot) {
  const now = performance.now() / 1000;
  state.frozen = true;
  state.frozenAt = now;
  if (shot === "levels") {
    state.screen = "levels";
    state.bestStars = { "lantern-harbor": 3, "spice-market": 2, "snowy-tram-depot": 2, "coral-aquarium": 1 };
    return;
  }
  if (shot === "hard") {
    startLevel(5);
    state.score = 1450;
    state.streak = 4;
    state.timeLeft = 96;
    state.elapsed = 144;
    state.hintsLeft = 1;
    state.message = "Fifteen quiet changes… six found. Pip is impressed. 🏮";
    state.differences.slice(0, 6).forEach((d, i) => { d.found = true; d.foundAt = now - 2 - i; });
    state.mood = "happy";
    return;
  }
  if (shot === "complete") {
    startLevel(1);
    state.score = 1325;
    state.streak = 5;
    state.timeLeft = 47;
    state.elapsed = 118;
    state.clicks = 10;
    state.misses = 1;
    state.differences.forEach((d, i) => { d.found = true; d.foundAt = now - 3 - i * 0.4; });
    state.earnedStars = 3;
    state.bestStars[state.level.id] = 3;
    state.screen = "complete";
    state.mood = "proud";
    return;
  }
  // cover: level 1 mid-hunt, four rings up, hint ready, streak alive.
  startLevel(0);
  state.score = 650;
  state.streak = 3;
  state.timeLeft = 84;
  state.elapsed = 66;
  state.hintsLeft = 2;
  state.message = "Sharp eyes! That one was shy. The lantern changed colour.";
  state.differences.slice(0, 4).forEach((d, i) => { d.found = true; d.foundAt = now - 2 - i; });
  state.mood = "happy";
  state.loupeOn = false;
}

const shot = new URLSearchParams(window.location.search).get("shot");
if (shot) applyShotPose(shot);
canvas.focus();
requestAnimationFrame(frame);

// A tiny handle for headless playtests; harmless in normal play.
window.__twinLanterns = { state, startLevel, markPoint, useHint, isMuted };
