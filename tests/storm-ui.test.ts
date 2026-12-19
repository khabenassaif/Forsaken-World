import { test } from "node:test";
import assert from "node:assert/strict";
import {
  radialIndex,
  parryHint,
  quickSlot,
  stickOffset,
} from "../src/view3d/stormInput";
test("Radial sectors start at north and wrap around the dead zone", () => {
  assert.equal(radialIndex(0, 0, 80), null);
  assert.equal(radialIndex(-9, -2, 80), null);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    assert.equal(radialIndex(Math.sin(a) * 88, -Math.cos(a) * 88, 80), i);
  }
  assert.equal(radialIndex(-1, -320, 80), 0);
});
test("Button shortcuts match the original five auras", () => {
  assert.deepEqual(
    ["Digit1", "Digit2", "Digit3", "Digit4", "Digit0", "Digit5", "KeyJ"].map(
      quickSlot,
    ),
    [0, 1, 2, 3, 4, null, null],
  );
});
test("Parry cue follows the live attack, disappearing at contact", () => {
  for (const duration of [0.51, 0.75, 1.08]) {
    assert.equal(parryHint(-1, duration), null);
    assert.equal(parryHint(duration - 0.25, duration)?.now, false);
    assert.equal(parryHint(duration - 0.18, duration)?.now, true);
    assert.equal(parryHint(duration, duration), null);
  }
});
test("Touch stick knob stays under the finger until the outer limit", () => {
  assert.deepEqual(stickOffset(5, 6), [5, 6]);
  assert.ok(Math.abs(Math.hypot(...stickOffset(63, 84)) - 30) < 1e-6);
});
