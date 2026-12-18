import assert from "node:assert/strict";
import test from "node:test";
import {
  routines,
  routineById,
  sampleRoutine,
  crossedImpact,
} from "../src/view3d/martial";

test("the reference library includes 30 unique routines, 18 with sketched poses", () => {
  assert.deepEqual(
    routines.map((r) => r.id),
    Array.from({ length: 30 }, (_, i) => i + 1),
  );
  assert.equal(routines.filter((r) => r.source === "sketch").length, 18);
  assert.equal(routineById(28).title, "Kuda-kuda depan + pukulan lurus");
  assert.ok(routines.some((r) => r.duel && r.paired));
});
test("all lead and partner keyframes have ordered, finite samples across time", () => {
  for (const r of routines) {
    assert.ok(r.seconds > 0 && r.gap > 0, r.title);
    assert.equal(r.cues[0][0], 0);
    assert.equal(r.cues.at(-1)![0], 1);
    for (let i = 1; i < r.cues.length; i++)
      assert.ok(r.cues[i][0] > r.cues[i - 1][0], r.title);
    for (let i = 0; i <= 60; i++) {
      const [a, b] = sampleRoutine(r, i / 60);
      for (const p of [a, b])
        assert.ok(Object.values(p).every(Number.isFinite), r.title);
    }
    assert.deepEqual(sampleRoutine(r, 0), [r.cues[0][1], r.cues[0][2]]);
    assert.deepEqual(sampleRoutine(r, 1), [
      r.cues.at(-1)![1],
      r.cues.at(-1)![2],
    ]);
  }
});
test("a low-FPS step detects a strike crossed once, with spin angles preserved", () => {
  const r = routineById(6);
  assert.equal(crossedImpact(r, 0.2, 0.29), true);
  assert.equal(crossedImpact(r, 0.29, 0.4), false);
  assert.equal(crossedImpact(r, 0.58, 0.66), true);
  assert.equal(crossedImpact(r, 0.66, 0.8), false);
  assert.ok(sampleRoutine(r, 0.61)[0].turn > 180);
  assert.equal(sampleRoutine(r, 1)[0].turn, 360);
});
