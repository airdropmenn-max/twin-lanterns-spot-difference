// differences.js — chooses which objects quietly change on the right panel.
// Changes are fair but not obvious: a recolour to a neighbouring palette
// colour, a vanished object, a gentle grow/shrink, a small shift, swapped
// accent colours, and always the hanging sign's wording. Picks are spaced
// apart so no two changes crowd each other, and later levels lean subtler.

import { seededRandom } from "./paint-kit.js";
import { SCENES, sceneObjects } from "./scenes.js";

const CHANGE_CYCLE = [
  "recolour", "hide", "grow", "shift", "swap-accent",
  "recolour", "shrink", "hide", "shift", "recolour",
  "swap-accent", "grow", "hide", "recolour", "shrink",
];

const FRIENDLY = {
  recolour: "changed colour",
  hide: "vanished",
  grow: "grew bigger",
  shrink: "shrank smaller",
  shift: "moved a little",
  "swap-accent": "swapped its colours",
  sign: "the sign reads differently",
};

/**
 * Build the difference list for a level: one sign change plus
 * (level.differences - 1) object changes, each with a click target.
 */
export function buildDifferences(level) {
  const scene = SCENES[level.id];
  const rand = seededRandom(level.seed * 31 + 7);
  const objects = sceneObjects(level).filter((o) => o.size >= 16);
  // Shuffle a copy so the hunt is not biased to one band of the picture.
  const shuffled = [...objects];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const wanted = level.differences - 1;
  const picked = [];
  // Two passes: strict spacing first, then relax so hard levels still fill.
  for (const minGap of [118, 84, 56]) {
    for (const object of shuffled) {
      if (picked.length >= wanted) break;
      if (picked.includes(object)) continue;
      if (Math.abs(object.x - scene.sign.x) < 150 && Math.abs(object.y - scene.sign.y) < 70) continue;
      if (picked.some((p) => Math.hypot(p.x - object.x, p.y - object.y) < minGap)) continue;
      picked.push(object);
    }
    if (picked.length >= wanted) break;
  }

  const differences = picked.map((object, index) => {
    const type = CHANGE_CYCLE[index % CHANGE_CYCLE.length];
    const palette = scene.palette;
    let altColour = palette[(palette.indexOf(object.colour) + 3) % palette.length];
    if (altColour === object.colour) altColour = palette[(palette.indexOf(object.colour) + 1) % palette.length];
    return {
      id: "diff-" + index,
      type,
      objectId: object.id,
      kind: object.kind,
      x: object.x,
      y: object.y,
      radius: Math.max(30, object.size * 1.55),
      altColour,
      dx: (index % 2 === 0 ? 1 : -1) * (16 + (index % 3) * 5),
      dy: (index % 3 === 0 ? -1 : 1) * 12,
      label: "The " + object.kind + " " + FRIENDLY[type] + ".",
      found: false,
    };
  });

  differences.push({
    id: "diff-sign",
    type: "sign",
    objectId: -1,
    kind: "sign",
    x: scene.sign.x,
    y: scene.sign.y,
    radius: 62,
    label: "Careful reading: " + FRIENDLY.sign + ".",
    found: false,
  });
  return differences;
}

/** Map of object id -> difference, the form paintScene consumes. */
export function changesByObject(differences) {
  const map = new Map();
  for (const diff of differences) {
    if (diff.objectId >= 0) map.set(diff.objectId, diff);
  }
  return map;
}

/** The unfound difference a click at (x, y) in panel space hits, if any. */
export function differenceAt(differences, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const diff of differences) {
    if (diff.found) continue;
    const distance = Math.hypot(diff.x - x, diff.y - y);
    if (distance <= diff.radius && distance < bestDistance) {
      best = diff;
      bestDistance = distance;
    }
  }
  return best;
}

/** How many differences are still hiding. */
export function remainingCount(differences) {
  return differences.filter((d) => !d.found).length;
}
