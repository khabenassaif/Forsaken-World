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
