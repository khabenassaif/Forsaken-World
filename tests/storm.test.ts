import { test } from "node:test";
import assert from "node:assert/strict";
import { clearPath, waypoint, solids } from "../src/view3d/navigation";
import { pattern } from "../src/view3d/duel";
test("Pillars interrupt damage and pursuit, direct lines stay direct", () => {
  assert.equal(
    clearPath({ x: 2.9, z: -0.6 }, { x: 4.6, z: -0.6 }, 0.01),
    false,
  );
  const b = { x: 0, z: 2 };
  assert.equal(waypoint({ x: 0, z: -6 }, b), b);
});
test("Yurei can pursue around obstacles without clipping", () => {
  for (const [x, z, r] of solids.slice(0, 7)) {
    const p = { x: x - 1.25, z: z + 0.45 },
      b = { x: x + 1.25, z: z - 0.45 };
    for (let i = 0; i < 500 && Math.hypot(p.x - b.x, p.z - b.z) > 0.25; i++) {
      const q = waypoint(p, b),
        d = Math.hypot(p.x - q.x, p.z - q.z);
      assert.ok(d > 0);
      p.x += ((q.x - p.x) * 0.02) / d;
      p.z += ((q.z - p.z) * 0.02) / d;
      assert.ok(Math.hypot(p.x - x, p.z - z) >= r + 0.348);
    }
    assert.ok(
      Math.hypot(p.x - b.x, p.z - b.z) < 0.3,
      "blocked at " + x + "," + z,
    );
  }
});
test("The final spirit alternates telegraphs, sweeps have a longer wind-up", () => {
  const a = pattern(1, 0),
    b = pattern(3, 0),
    c = pattern(3, 1);
  assert.ok(b.windup > a.windup && b.range > a.range);
  assert.ok(c.windup < a.windup);
});
import {
  routines,
  sampleRoutine,
  performancePose,
} from "../src/view3d/martial";
test("Layered articulation preserves authored impacts, endpoints, and root travel", () => {
  for (const r of routines) {
    for (const key of [0, ...r.impacts, 1])
      assert.deepEqual(performancePose(r, key), sampleRoutine(r, key));
    for (let i = 0; i < 100; i++) {
      const p = performancePose(r, i / 100);
      assert.equal(p[0].forward, sampleRoutine(r, i / 100)[0].forward);
      assert.ok(p.every((a) => Object.values(a).every(Number.isFinite)));
    }
  }
});
