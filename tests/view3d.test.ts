import test from "node:test";
import assert from "node:assert/strict";
import { segment } from "../src/view3d/bone";
import { supports3d } from "../src/view3d/support";

// Rotate v by the unit quaternion q = [x, y, z, w].
const turn = (q: number[], v: number[]) => {
  const [x, y, z, w] = q,
    [a, b, c] = v,
    // t = 2 (q.xyz × v); v' = v + w t + q.xyz × t
    t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)];
  return [
    a + w * t[0] + (y * t[2] - z * t[1]),
    b + w * t[1] + (z * t[0] - x * t[2]),
    c + w * t[2] + (x * t[1] - y * t[0]),
  ];
};
const near = (a: number[], b: number[]) =>
  a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

test("segment along +Y needs no turn", () => {
  const s = segment({ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 });
  assert.deepEqual(s.mid, { x: 0, y: 1, z: 0 });
  assert.equal(s.length, 2);
  assert.ok(near(s.quat, [0, 0, 0, 1]));
});

test("segment turns +Y onto the bone", () => {
  for (const b of [
    { x: 3, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 1, y: -2, z: 0.5 },
    { x: 0, y: -4, z: 0 }, // straight down: the opposite direction
  ]) {
    const s = segment(
      { x: 1, y: 1, z: 1 },
      { x: 1 + b.x, y: 1 + b.y, z: 1 + b.z },
    );
    const l = Math.hypot(b.x, b.y, b.z);
    assert.ok(Math.abs(s.length - l) < 1e-9);
    assert.ok(
      near(turn(s.quat, [0, 1, 0]), [b.x / l, b.y / l, b.z / l]),
      JSON.stringify(b),
    );
  }
});

test("a zero-length segment stays finite", () => {
  const s = segment({ x: 2, y: 3, z: 4 }, { x: 2, y: 3, z: 4 });
  assert.equal(s.length, 0);
  assert.ok(near(s.quat, [0, 0, 0, 1]));
  assert.ok(s.quat.every(Number.isFinite));
});

test("3D needs WebGL 2", () => {
  assert.equal(supports3d({ getContext: () => null }), false);
  assert.equal(supports3d({ getContext: () => ({}) }), true);
  assert.equal(
    supports3d({
      getContext: () => {
        throw new Error("blocked");
      },
    }),
    false,
  );
});
