import test from "node:test";
import assert from "node:assert/strict";
import { follow, baselinePitch, turnToward } from "../src/view3d/veil";

// The LOD ladder is measured against CSS pixels, not the size of the
// drawing buffer. Two pixels per CSS pixel must not halve the type size.
test("six metres under a 45 degree lens resolves a fine row at 720p and 1440p", () => {
  for (const h of [720, 1440]) {
    const pitch = baselinePitch(h, 1, false);
    const projected = (pitch * h) / (12 * Math.tan(Math.PI / 8));
    assert.ok(projected >= 7 && projected <= 9);
    assert.equal(pitch, baselinePitch(h * 2, 2, false));
  }
  assert.ok(baselinePitch(720, 1, true) > baselinePitch(720, 1, false));
});
test("orbit easing has the same response at 30 and 120 Hz and stops when paused", () => {
  function sim(n: number) {
    let x = 0;
    for (let i = 0; i < n; i++) x = follow(x, 1, 0.1 / n);
    return x;
  }
  assert.ok(sim(3) > 0.6 && sim(3) < 0.9);
  assert.ok(Math.abs(sim(3) - sim(12)) < 1e-8);
  assert.equal(follow(0.4, 1, 0), 0.4);
});
test("turning across south takes the short way, never an extra spin", () => {
  const a = turnToward(Math.PI - 0.1, -Math.PI + 0.1, 1 / 60);
  assert.ok(a > Math.PI - 0.1 && a < Math.PI + 0.1);
});
