// scenes.js — the six hand-painted places. Every scene is drawn procedurally
// on canvas: a layered backdrop (sky gradient, silhouettes, a landmark, a
// hanging sign) plus about a hundred named little objects scattered by a
// seeded generator, so the left and right panels match exactly until a
// difference changes one object on the right.

import {
  seededRandom, pickFrom, gradientRect, roundedBox, glow, ellipse, disc,
  strokeLine, centredText, paperGrain, starPath,
} from "./paint-kit.js";

export const PANEL_W = 600;
export const PANEL_H = 560;

const WARM = ["#ffb347", "#ff7e5f", "#ffd68c", "#f4845f", "#e4572e", "#f2cc8f"];
const JEWEL = ["#2ec4b6", "#4361ee", "#9b5de5", "#f15bb5", "#00bbf9", "#fee440"];
const PASTEL = ["#ffc8dd", "#bde0fe", "#caffbf", "#fdffb6", "#ffadad", "#a0c4ff"];
const EARTH = ["#bc6c25", "#606c38", "#dda15e", "#283618", "#9c6644", "#7f5539"];

// Each scene: sky gradient stops, the object kinds that live in its sky /
// middle / ground bands, its palette, and the hanging sign whose wording is
// always one of the differences.
export const SCENES = {
  "lantern-harbor": {
    sky: [[0, "#241b4d"], [0.45, "#59336e"], [0.72, "#c65d4e"], [1, "#f2a65a"]],
    skyKinds: ["star", "lantern", "flag", "kite"],
    midKinds: ["lantern", "crate", "jar", "flag", "candle"],
    groundKinds: ["crate", "jar", "shell", "lantern", "sack"],
    palette: [...WARM, "#7fb5b5", "#e9c46a"],
    sign: { x: 300, y: 64, text: "PIER 9 · FERRY", alt: "PIER 6 · FERRY" },
    ground: "#2e2a55", groundY: 438,
  },
  "spice-market": {
    sky: [[0, "#ffe8c2"], [0.5, "#ffd29d"], [1, "#f4a261"]],
    skyKinds: ["flag", "kite", "lantern", "star"],
    midKinds: ["jar", "sack", "crate", "cup", "flag"],
    groundKinds: ["jar", "sack", "crate", "flower", "cup"],
    palette: [...JEWEL, ...EARTH, "#e76f51"],
    sign: { x: 300, y: 60, text: "SPICES · TEA · SILK", alt: "SPICES · TEA · WOOL" },
    ground: "#8a5a3b", groundY: 452,
  },
  "snowy-tram-depot": {
    sky: [[0, "#a8c6e8"], [0.55, "#dbe9f6"], [1, "#f4f8fc"]],
    skyKinds: ["star", "flag", "lantern", "kite"],
    midKinds: ["pine", "crate", "lantern", "snowball", "jar"],
    groundKinds: ["crate", "snowball", "pine", "sack", "lantern"],
    palette: ["#c0392b", "#2471a3", "#148f77", "#b7950b", "#6c3483", "#935116"],
    sign: { x: 300, y: 60, text: "TRAM 4 · NORTH LOOP", alt: "TRAM 9 · NORTH LOOP" },
    ground: "#eef4fa", groundY: 446,
  },
  "coral-aquarium": {
    sky: [[0, "#063b5c"], [0.5, "#0a6e8c"], [1, "#12a5b4"]],
    skyKinds: ["bubble", "fish", "star", "shell"],
    midKinds: ["fish", "coral", "bubble", "shell", "jar"],
    groundKinds: ["coral", "shell", "flower", "crate", "bubble"],
    palette: ["#ff8fa3", "#ffb703", "#8ecae6", "#90e0a8", "#f15bb5", "#fee440"],
    sign: { x: 300, y: 58, text: "CORAL HALL · TANK 7", alt: "CORAL HALL · TANK 2" },
    ground: "#e9d8a6", groundY: 472,
  },
  "balloon-meadow": {
    sky: [[0, "#7ec8e3"], [0.55, "#bfe7f5"], [1, "#fef9e7"]],
    skyKinds: ["balloon", "kite", "flag", "star"],
    midKinds: ["balloon", "flag", "flower", "crate", "lantern"],
    groundKinds: ["flower", "crate", "sack", "jar", "mushroom"],
    palette: [...JEWEL, ...PASTEL],
    sign: { x: 300, y: 58, text: "BALLOON FEST · GATE A", alt: "BALLOON FEST · GATE B" },
    ground: "#7fb069", groundY: 458,
  },
  "midnight-observatory": {
    sky: [[0, "#0b1030"], [0.55, "#1d2a5e"], [1, "#3a4a8c"]],
    skyKinds: ["star", "lantern", "kite", "bubble"],
    midKinds: ["book", "candle", "gear", "jar", "star"],
    groundKinds: ["book", "crate", "candle", "gear", "mushroom"],
    palette: ["#e9c46a", "#a8dadc", "#f4a261", "#e76f51", "#cdb4db", "#90e0a8"],
    sign: { x: 300, y: 60, text: "OBSERVATORY · DOME 3", alt: "OBSERVATORY · DOME 8" },
    ground: "#232946", groundY: 462,
  },
};

const objectCache = new Map();

/**
 * The ~105 little objects of a scene, generated once per level from its seed.
 * Bands keep sky things in the sky and ground things near the floor, and a
 * minimum spacing keeps every object readable (and findable) on its own.
 */
export function sceneObjects(level) {
  if (objectCache.has(level.id)) return objectCache.get(level.id);
  const scene = SCENES[level.id];
  const rand = seededRandom(level.seed);
  const bands = [
    { kinds: scene.skyKinds, yMin: 96, yMax: 210, count: 30 },
    { kinds: scene.midKinds, yMin: 205, yMax: 400, count: 42 },
    { kinds: scene.groundKinds, yMin: 392, yMax: 522, count: 36 },
  ];
  const objects = [];
  let id = 0;
  for (const band of bands) {
    let placed = 0;
    let guard = 0;
    while (placed < band.count && guard < 900) {
      guard++;
      const x = 34 + rand() * (PANEL_W - 68);
      const y = band.yMin + rand() * (band.yMax - band.yMin);
      const size = 14 + rand() * 17;
      if (objects.some((o) => Math.hypot(o.x - x, o.y - y) < 37)) continue;
      if (Math.abs(x - scene.sign.x) < 128 && Math.abs(y - scene.sign.y) < 44) continue;
      objects.push({
        id: id++,
        kind: pickFrom(rand, band.kinds),
        x, y, size,
        colour: pickFrom(rand, scene.palette),
        accent: pickFrom(rand, scene.palette),
        tilt: (rand() - 0.5) * 0.35,
        flip: rand() < 0.5 ? -1 : 1,
      });
      placed++;
    }
  }
  objects.sort((a, b) => a.y - b.y);
  objectCache.set(level.id, objects);
  return objects;
}

/** Draw one little object; `change` is the difference applied to it, if any. */
function drawObject(ctx, object, change) {
  if (change && change.type === "hide") return;
  let { x, y, size, colour, accent } = object;
  if (change && change.type === "recolour") colour = change.altColour;
  if (change && change.type === "grow") size *= 1.45;
  if (change && change.type === "shrink") size *= 0.58;
  if (change && change.type === "shift") { x += change.dx; y += change.dy; }
  if (change && change.type === "swap-accent") { const t = colour; colour = accent; accent = t; }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(object.tilt);
  ctx.scale(object.flip, 1);
  const s = size;
  switch (object.kind) {
    case "lantern":
      glow(ctx, 0, 0, s * 1.9, colour, 0.35);
      ellipse(ctx, 0, 0, s * 0.72, s * 0.92, colour);
      ellipse(ctx, 0, 0, s * 0.4, s * 0.92, "rgba(255,255,255,0.28)");
      roundedBox(ctx, -s * 0.34, -s * 1.08, s * 0.68, s * 0.24, 3, "#3a2c4f");
      roundedBox(ctx, -s * 0.34, s * 0.86, s * 0.68, s * 0.24, 3, "#3a2c4f");
      strokeLine(ctx, 0, s * 1.1, 0, s * 1.45, accent, 2.5);
      break;
    case "star":
      starPath(ctx, 0, 0, s * 0.95, s * 0.42);
      ctx.fillStyle = colour; ctx.fill();
      disc(ctx, 0, 0, s * 0.2, "rgba(255,255,255,0.75)");
      break;
    case "flag":
      strokeLine(ctx, -s * 0.5, -s, -s * 0.5, s, "#5b4a3f", 3);
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s);
      ctx.lineTo(s * 0.95, -s * 0.62);
      ctx.lineTo(-s * 0.5, -s * 0.2);
      ctx.closePath();
      ctx.fillStyle = colour; ctx.fill();
      disc(ctx, -s * 0.05, -s * 0.6, s * 0.17, accent);
      break;
    case "crate":
      roundedBox(ctx, -s * 0.85, -s * 0.7, s * 1.7, s * 1.4, 4, colour, "rgba(0,0,0,0.35)", 2);
      strokeLine(ctx, -s * 0.85, -s * 0.7, s * 0.85, s * 0.7, "rgba(0,0,0,0.3)", 3);
      strokeLine(ctx, s * 0.85, -s * 0.7, -s * 0.85, s * 0.7, "rgba(0,0,0,0.3)", 3);
      roundedBox(ctx, -s * 0.85, -s * 0.16, s * 1.7, s * 0.32, 2, accent);
      break;
    case "jar":
      roundedBox(ctx, -s * 0.55, -s * 0.75, s * 1.1, s * 1.6, s * 0.32, colour, "rgba(0,0,0,0.25)", 2);
      roundedBox(ctx, -s * 0.62, -s * 1.0, s * 1.24, s * 0.34, 4, accent);
      ellipse(ctx, -s * 0.2, -s * 0.1, s * 0.16, s * 0.55, "rgba(255,255,255,0.4)");
      disc(ctx, s * 0.12, s * 0.42, s * 0.2, "rgba(255,255,255,0.55)");
      break;
    case "sack":
      ellipse(ctx, 0, s * 0.25, s * 0.8, s * 0.85, colour);
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, -s * 0.45); ctx.lineTo(0, -s * 1.05); ctx.lineTo(s * 0.3, -s * 0.45);
      ctx.closePath(); ctx.fillStyle = accent; ctx.fill();
      ellipse(ctx, 0, s * 0.3, s * 0.42, s * 0.3, "rgba(255,255,255,0.3)");
      break;
    case "fish":
      ellipse(ctx, 0, 0, s * 1.0, s * 0.55, colour);
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, 0); ctx.lineTo(-s * 1.5, -s * 0.55); ctx.lineTo(-s * 1.5, s * 0.55);
      ctx.closePath(); ctx.fillStyle = accent; ctx.fill();
      disc(ctx, s * 0.55, -s * 0.12, s * 0.13, "#12303f");
      strokeLine(ctx, s * 0.1, -s * 0.5, s * 0.1, s * 0.5, "rgba(255,255,255,0.5)", 3);
      break;
    case "shell":
      ctx.beginPath();
      ctx.arc(0, s * 0.35, s * 0.9, Math.PI, 0);
      ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
      for (let i = -2; i <= 2; i++) strokeLine(ctx, 0, s * 0.35, i * s * 0.38, -s * 0.45, accent, 2.5);
      roundedBox(ctx, -s * 0.9, s * 0.3, s * 1.8, s * 0.28, 5, accent);
      break;
    case "coral":
      ctx.strokeStyle = colour; ctx.lineWidth = s * 0.34; ctx.lineCap = "round";
      for (const [dx, dy] of [[-0.55, -0.9], [0, -1.25], [0.55, -0.8], [-0.3, -0.5], [0.32, -0.45]]) {
        ctx.beginPath(); ctx.moveTo(0, s * 0.8); ctx.quadraticCurveTo(dx * s * 0.4, 0, dx * s, dy * s); ctx.stroke();
        disc(ctx, dx * s, dy * s, s * 0.2, accent);
      }
      break;
    case "balloon":
      ellipse(ctx, 0, -s * 0.35, s * 0.85, s * 1.0, colour);
      ellipse(ctx, 0, -s * 0.35, s * 0.38, s * 1.0, accent);
      strokeLine(ctx, -s * 0.3, s * 0.6, -s * 0.28, s * 1.05, "#5b4a3f", 2);
      strokeLine(ctx, s * 0.3, s * 0.6, s * 0.28, s * 1.05, "#5b4a3f", 2);
      roundedBox(ctx, -s * 0.42, s * 1.02, s * 0.84, s * 0.55, 3, "#8a5a3b", "rgba(0,0,0,0.3)", 2);
      break;
    case "book":
      roundedBox(ctx, -s * 0.7, -s * 0.95, s * 1.4, s * 1.9, 4, colour, "rgba(0,0,0,0.35)", 2);
      roundedBox(ctx, -s * 0.7, -s * 0.95, s * 0.3, s * 1.9, 3, accent);
      roundedBox(ctx, -s * 0.18, -s * 0.55, s * 0.72, s * 0.5, 3, "rgba(255,248,220,0.9)");
      strokeLine(ctx, -s * 0.05, s * 0.35, s * 0.42, s * 0.35, "rgba(255,248,220,0.8)", 3);
      strokeLine(ctx, -s * 0.05, s * 0.62, s * 0.42, s * 0.62, "rgba(255,248,220,0.8)", 3);
      break;
    case "gear":
      ctx.fillStyle = colour;
      for (let i = 0; i < 8; i++) {
        ctx.save(); ctx.rotate((i * Math.PI) / 4);
        ctx.fillRect(-s * 0.18, -s * 1.05, s * 0.36, s * 0.42);
        ctx.restore();
      }
      disc(ctx, 0, 0, s * 0.78, colour);
      disc(ctx, 0, 0, s * 0.36, accent);
      disc(ctx, 0, 0, s * 0.16, "rgba(0,0,0,0.4)");
      break;
    case "cup":
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, -s * 0.55); ctx.lineTo(s * 0.7, -s * 0.55);
      ctx.lineTo(s * 0.5, s * 0.75); ctx.lineTo(-s * 0.5, s * 0.75);
      ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.85, 0, s * 0.38, -1.2, 1.2);
      ctx.strokeStyle = accent; ctx.lineWidth = s * 0.2; ctx.stroke();
      ellipse(ctx, 0, -s * 0.55, s * 0.7, s * 0.18, accent);
      break;
    case "pine":
      strokeLine(ctx, 0, s * 0.4, 0, s * 1.1, "#5b4a3f", s * 0.24);
      for (let i = 0; i < 3; i++) {
        const w = s * (1.05 - i * 0.26);
        const top = -s * 1.25 + i * s * 0.55;
        ctx.beginPath();
        ctx.moveTo(-w, top + s * 0.85); ctx.lineTo(0, top); ctx.lineTo(w, top + s * 0.85);
        ctx.closePath(); ctx.fillStyle = i === 1 ? accent : colour; ctx.fill();
      }
      disc(ctx, 0, -s * 1.28, s * 0.16, "#ffd68c");
      break;
    case "snowball":
      disc(ctx, 0, s * 0.35, s * 0.8, "#ffffff", "rgba(120,160,200,0.5)", 2);
      disc(ctx, 0, -s * 0.55, s * 0.52, "#ffffff", "rgba(120,160,200,0.5)", 2);
      disc(ctx, -s * 0.16, -s * 0.62, s * 0.07, "#223");
      disc(ctx, s * 0.16, -s * 0.62, s * 0.07, "#223");
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.48); ctx.lineTo(s * 0.55, -s * 0.4); ctx.lineTo(0, -s * 0.34);
      ctx.closePath(); ctx.fillStyle = "#e76f51"; ctx.fill();
      roundedBox(ctx, -s * 0.5, -s * 0.18, s, s * 0.24, 5, colour);
      break;
    case "bubble":
      disc(ctx, 0, 0, s * 0.8, "rgba(200,240,255,0.22)", "rgba(220,250,255,0.85)", 2.5);
      ellipse(ctx, -s * 0.3, -s * 0.35, s * 0.2, s * 0.34, "rgba(255,255,255,0.75)", -0.6);
      disc(ctx, s * 0.3, s * 0.35, s * 0.1, accent);
      break;
    case "kite":
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.1); ctx.lineTo(s * 0.75, 0); ctx.lineTo(0, s * 1.1); ctx.lineTo(-s * 0.75, 0);
      ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.1); ctx.lineTo(s * 0.75, 0); ctx.lineTo(0, 0);
      ctx.closePath(); ctx.fillStyle = accent; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, s * 1.1);
      ctx.quadraticCurveTo(s * 0.7, s * 1.6, s * 0.1, s * 2.0);
      ctx.strokeStyle = "rgba(60,50,80,0.7)"; ctx.lineWidth = 2; ctx.stroke();
      break;
    case "flower":
      strokeLine(ctx, 0, s * 0.2, 0, s * 1.15, "#3e7c4f", 3.5);
      ellipse(ctx, -s * 0.35, s * 0.7, s * 0.36, s * 0.16, "#57a773", -0.5);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ellipse(ctx, Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.52 - s * 0.25, s * 0.4, s * 0.26, colour, a);
      }
      disc(ctx, 0, -s * 0.25, s * 0.32, accent);
      break;
    case "mushroom":
      roundedBox(ctx, -s * 0.32, -s * 0.05, s * 0.64, s * 0.95, s * 0.28, "#f6ead2");
      ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.95, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = colour; ctx.fill();
      disc(ctx, -s * 0.42, -s * 0.42, s * 0.17, accent);
      disc(ctx, s * 0.3, -s * 0.62, s * 0.14, accent);
      disc(ctx, s * 0.52, -s * 0.22, s * 0.11, accent);
      break;
    case "candle":
      roundedBox(ctx, -s * 0.42, -s * 0.25, s * 0.84, s * 1.25, 5, colour, "rgba(0,0,0,0.2)", 2);
      glow(ctx, 0, -s * 0.75, s * 1.5, "#ffb347", 0.5);
      ellipse(ctx, 0, -s * 0.72, s * 0.24, s * 0.46, "#ffb347");
      ellipse(ctx, 0, -s * 0.62, s * 0.12, s * 0.26, "#fff3c4");
      roundedBox(ctx, -s * 0.42, s * 0.55, s * 0.84, s * 0.3, 4, accent);
      break;
    default:
      disc(ctx, 0, 0, s * 0.8, colour, accent, 3);
  }
  ctx.restore();
}

/** Distant silhouettes + landmark per scene, behind the little objects. */
function paintBackdrop(ctx, level, scene) {
  const rand = seededRandom(level.seed * 7 + 13);
  // Far band: soft hills / rooftops / dunes depending on the place.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = scene.ground;
  ctx.beginPath();
  ctx.moveTo(0, scene.groundY + 30);
  for (let x = 0; x <= PANEL_W; x += 60) {
    ctx.quadraticCurveTo(x + 30, scene.groundY - 46 - rand() * 54, x + 60, scene.groundY + 6 - rand() * 26);
  }
  ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // String lights / bunting swags across the top third: instant festivity.
  for (let row = 0; row < 2; row++) {
    const yBase = 118 + row * 74;
    ctx.beginPath();
    ctx.moveTo(-10, yBase - 26);
    ctx.quadraticCurveTo(PANEL_W / 2, yBase + 58, PANEL_W + 10, yBase - 26);
    ctx.strokeStyle = "rgba(40,30,60,0.55)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = -10 + t * (PANEL_W + 20);
      const y = (1 - t) * (1 - t) * (yBase - 26) + 2 * (1 - t) * t * (yBase + 58) + t * t * (yBase - 26);
      const colour = scene.palette[i % scene.palette.length];
      if (row === 0) {
        glow(ctx, x, y + 12, 20, colour, 0.4);
        ellipse(ctx, x, y + 12, 7, 9, colour);
      } else {
        ctx.beginPath();
        ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 20);
        ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
      }
    }
  }

  // Ground slab with a lighter lip and scattered texture.
  gradientRect(ctx, 0, scene.groundY, PANEL_W, PANEL_H - scene.groundY,
    [[0, scene.ground], [1, "rgba(0,0,0,0.55)"]]);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(0, scene.groundY, PANEL_W, 4);
  paperGrain(ctx, 0, scene.groundY, PANEL_W, PANEL_H - scene.groundY, level.seed + 99, 420, "#ffffff", 0.1);
  paperGrain(ctx, 0, 0, PANEL_W, scene.groundY, level.seed + 7, 260, "#ffffff", 0.06);
}

/** The hanging sign; on the right panel its wording quietly changes. */
function paintSign(ctx, scene, changed) {
  const { x, y } = scene.sign;
  strokeLine(ctx, x - 86, 0, x - 86, y - 18, "rgba(40,30,60,0.7)", 3);
  strokeLine(ctx, x + 86, 0, x + 86, y - 18, "rgba(40,30,60,0.7)", 3);
  roundedBox(ctx, x - 118, y - 24, 236, 48, 12, "#2b2350", "#ffd68c", 3);
  roundedBox(ctx, x - 110, y - 17, 220, 34, 8, "rgba(255,214,140,0.14)");
  const wording = changed ? scene.sign.alt : scene.sign.text;
  const fontSize = wording.length > 20 ? 15.5 : wording.length > 16 ? 17.5 : 19;
  centredText(ctx, wording, x, y + 1,
    "bold " + fontSize + "px Georgia, serif", "#ffe9bd");
  disc(ctx, x - 104, y, 4, "#ffd68c");
  disc(ctx, x + 104, y, 4, "#ffd68c");
}

/**
 * Paint one whole panel. `changes` maps object id -> difference for the
 * right-hand panel and is empty for the left; `signChanged` flips the sign.
 */
export function paintScene(ctx, level, changes, signChanged) {
  const scene = SCENES[level.id];
  gradientRect(ctx, 0, 0, PANEL_W, PANEL_H, scene.sky);
  // Big soft sun / moon disc high in a corner, same on both panels.
  glow(ctx, 512, 92, 120, "#ffe9bd", 0.5);
  disc(ctx, 512, 92, 34, "rgba(255,240,200,0.92)");
  disc(ctx, 500, 82, 7, "rgba(230,200,150,0.55)");
  disc(ctx, 524, 104, 5, "rgba(230,200,150,0.55)");
  paintBackdrop(ctx, level, scene);
  for (const object of sceneObjects(level)) {
    drawObject(ctx, object, changes.get(object.id));
  }
  paintSign(ctx, scene, signChanged);
  // Gentle vignette so the panel feels like a lit picture, not a flat fill.
  const v = ctx.createRadialGradient(300, 270, 240, 300, 280, 470);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(10,6,30,0.34)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

/** A small thumbnail of a scene for the level-select cards. */
export function paintThumbnail(ctx, level, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(w / PANEL_W, h / PANEL_H);
  paintScene(ctx, level, new Map(), false);
  ctx.restore();
}
