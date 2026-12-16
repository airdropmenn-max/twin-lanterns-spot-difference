// levels.js — the six Twin Lanterns hunts, easiest first. Each level names
// its scene painter, how many differences hide in it, the Rush clock, how
// many hints Pip carries, and the one-line promise shown on the level card.

export const LEVELS = [
  {
    id: "lantern-harbor",
    name: "Lantern Harbor",
    place: "Dusk on the pier",
    promise: "Warm lamps, bobbing boats, gentle first hunt.",
    differences: 8,
    rushSeconds: 150,
    hints: 3,
    seed: 121601,
    difficulty: 1,
  },
  {
    id: "spice-market",
    name: "Spice Market",
    place: "Noon under the awnings",
    promise: "Jars, sacks and bunting in every colour.",
    differences: 9,
    rushSeconds: 165,
    hints: 3,
    seed: 121602,
    difficulty: 2,
  },
  {
    id: "snowy-tram-depot",
    name: "Snowy Tram Depot",
    place: "First snow, last tram",
    promise: "Frosty windows and a yard full of crates.",
    differences: 11,
    rushSeconds: 180,
    hints: 3,
    seed: 121603,
    difficulty: 3,
  },
  {
    id: "coral-aquarium",
    name: "Coral Aquarium",
    place: "Behind the great glass",
    promise: "Fish, shells and bubbles that will not sit still.",
    differences: 12,
    rushSeconds: 195,
    hints: 2,
    seed: 121604,
    difficulty: 4,
  },
  {
    id: "balloon-meadow",
    name: "Balloon Meadow",
    place: "Festival morning",
    promise: "A sky crowded with stripes and baskets.",
    differences: 13,
    rushSeconds: 210,
    hints: 2,
    seed: 121605,
    difficulty: 5,
  },
  {
    id: "midnight-observatory",
    name: "Midnight Observatory",
    place: "Charts, brass and starlight",
    promise: "The final hunt: fifteen quiet changes.",
    differences: 15,
    rushSeconds: 240,
    hints: 2,
    seed: 121606,
    difficulty: 6,
  },
];

/** Total differences across the whole campaign, for the level-select header. */
export const TOTAL_DIFFERENCES = LEVELS.reduce((sum, level) => sum + level.differences, 0);

/** Two play modes: Rush races the clock, Zen never fails you. */
export const MODES = {
  rush: { id: "rush", label: "Rush", blurb: "Beat the clock · wrong clicks cost 5s" },
  zen: { id: "zen", label: "Zen", blurb: "No clock pressure · hunt at your pace" },
};

/** Score for one find before the streak multiplier. */
export const FIND_POINTS = 100;
/** Seconds a wrong click burns in Rush mode. */
export const WRONG_CLICK_SECONDS = 5;
/** Points a wrong click costs in either mode. */
export const WRONG_CLICK_POINTS = 25;
