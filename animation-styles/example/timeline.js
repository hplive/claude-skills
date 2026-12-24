// One source of truth for every timing (seconds). Each style gets the same slot; the walk never stops at a cut.
const ORDER = ["clay", "cel", "pixel", "vector", "ink", "feature3d", "sunday", "lowpoly", "watercolor", "brick"];
// Also available: "neon", "crayon", "sand", "felt", "tintoy", "rubberhose". Up to ten in one video; past that nobody remembers the first.
const SLOT = 1.2;
globalThis.TL = {
  width: 1080, height: 1920, fps: 24,
  order: ORDER, slot: SLOT, duration: ORDER.length * SLOT,
  stills: ORDER.map((_, i) => +(i * SLOT + 0.55).toFixed(2)),
  sheet: [0, 1, 2, 4, 7, 9].map((i) => +(i * SLOT + 0.55).toFixed(2)),
};
