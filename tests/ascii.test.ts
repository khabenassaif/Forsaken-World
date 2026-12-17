import test from "node:test";
import assert from "node:assert/strict";
import { buildRamp } from "../src/view3d/ascii";

// Ink coverage of 12 made-up glyphs; index 7 is the emptiest, 2 the fullest.
const coverage = [
  0.3, 0.12, 0.55, 0.05, 0.4, 0.22, 0.18, 0.0, 0.33, 0.47, 0.09, 0.26,
];

test("buildRamp: brighter steps never pick a glyph with less ink", () => {
  const steps = 64,
    variants = 4,
    ramp = buildRamp(coverage, steps, variants);
  assert.equal(ramp.length, steps * variants);
  for (let k = 0; k < variants; k++)
    for (let s = 1; s < steps; s++)
      assert.ok(
        coverage[ramp[k * steps + s]] >= coverage[ramp[k * steps + s - 1]],
        `variant ${k}, step ${s}`,
      );
});

test("buildRamp: dark steps are blank, the brightest reaches dense glyphs", () => {
  const ramp = buildRamp(coverage, 64, 4);
  for (let k = 0; k < 4; k++) {
    assert.equal(ramp[k * 64], 7, "darkest step is the emptiest glyph");
    assert.ok(coverage[ramp[k * 64 + 63]] >= 0.4, `variant ${k} top`);
  }
  // Above the blank band no variant falls back to the empty glyph.
  for (let s = 8; s < 64; s++)
    for (let k = 0; k < 4; k++) assert.notEqual(ramp[k * 64 + s], 7);
});

test("buildRamp: a material's subset keeps to its glyphs and to the light", () => {
  // Glyph 7 is the blank; the subset is the blank plus five glyphs.
  const allowed = [7, 1, 6, 0, 4, 2],
    ramp = buildRamp(coverage, 10, 8, 0.08, allowed);
  for (const g of ramp) assert.ok(allowed.includes(g), `glyph ${g}`);
  for (let k = 0; k < 8; k++) {
    assert.equal(ramp[k * 10], 7, "darkest step is blank");
    for (let s = 1; s < 10; s++)
      assert.ok(
        coverage[ramp[k * 10 + s]] >= coverage[ramp[k * 10 + s - 1]],
        `variant ${k}, step ${s}`,
      );
  }
  // The brightest step reaches the subset's densest glyph in some variant.
  assert.ok([...Array(8).keys()].some((k) => ramp[k * 10 + 9] === 2));
});

test("buildRamp: a material reads as dark as the full set at each step", () => {
  const allowed = [7, 1, 6, 0, 4, 2],
    full = buildRamp(coverage, 10, 8),
    sub = buildRamp(coverage, 10, 8, 0.08, allowed);
  for (let s = 1; s < 10; s++) {
    // The middle variant carries the step's own ink.
    const want = coverage[full[4 * 10 + s]],
      got = coverage[sub[4 * 10 + s]],
      best = Math.min(
        ...allowed
          .filter((g) => g !== 7)
          .map((g) => Math.abs(coverage[g] - want)),
      );
    assert.ok(Math.abs(got - want) <= best + 1e-9, `step ${s}`);
  }
});
