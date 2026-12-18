import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  tourCue,
  spiritFlight,
  releasePose,
  TOUR,
} from "../src/view3d/spiritFlight";

test("a tour replays both recorded beats with the four elements in order", () => {
  assert.equal(tourCue(1).echo, 1);
  assert.deepEqual(
    [5, 6.6, 8.2, 9.8].map((t) => tourCue(t).element),
    ["api", "petir", "es", "cahaya"],
  );
  assert.equal(tourCue(12).flight, 1);
  assert.deepEqual(tourCue(TOUR), tourCue(0));
  assert.deepEqual(releasePose(3, false), releasePose(-1, false));
  assert.equal(
    releasePose(0.55, true).rotation,
    releasePose(-1, false).rotation,
  );
  assert.ok(releasePose(0.55, false).weight > 0.8);
});
test("spirit trail leaves the hand, travels toward the gate and fully disperses", () => {
  const start = new T.Vector3(0.3, 1.2, 0.1);
  for (const low of [true, false]) {
    const f = spiritFlight(low);
    f.draw(0.2, start, false, false);
    assert.ok(f.mesh.visible);
    assert.ok(f.head.distanceTo(start) < 0.4);
    f.draw(1.25, start, true, false);
    assert.ok(f.head.z < -2.2);
    const g = f.mesh.geometry,
      p = g.getAttribute("aCenter"),
      saved = p.array.slice();
    assert.ok(
      g.instanceCount > 100 && g.instanceCount <= p.count && p.count <= 1000,
    );
    f.draw(1.6, start, true, true);
    assert.ok(!f.mesh.visible);
    f.draw(3, start, true, false);
    assert.ok(!f.mesh.visible);
    f.draw(1.25, start, true, false);
    assert.equal(p, g.getAttribute("aCenter"));
    assert.deepEqual(p.array, saved);
    assert.ok(p.array.every(Number.isFinite));
  }
});
