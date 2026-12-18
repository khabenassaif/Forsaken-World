import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  pathX,
  paving,
  shrineLights,
  silverGrass,
} from "../src/view3d/approach";

const slope = (x: number, z: number) => 0.016 * x - 0.09 * z;
const texture = new T.Texture();

test("flagstones follow the lane and stay seated in a slope", () => {
  const path = paving(slope, () => ({
    map: texture,
    normalMap: texture,
    roughnessMap: texture,
  }));
  const g = path.geometry,
    p = g.attributes.position;
  assert.ok(g.index && g.index.count / 3 < 3500);
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  g.computeBoundingBox();
  assert.ok(g.boundingBox!.min.z < -17 && g.boundingBox!.max.z > 6);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    assert.ok(Math.abs(x - pathX(z)) < 0.93);
    const rise = p.getY(i) - slope(x, z);
    assert.ok(rise >= -0.06 && rise <= 0.05);
  }
});

test("grass leaves the path clear and low quality uses a stable subset", () => {
  const field = (low: boolean) =>
    silverGrass(slope, () => 0.6, { value: 0 }, low);
  const high = field(false),
    low = field(true);
  assert.ok(low.count > 0 && low.count < high.count / 2);
  assert.ok((high.count * high.geometry.index!.count) / 3 < 46000);
  assert.deepEqual(
    low.instanceMatrix.array,
    high.instanceMatrix.array.slice(0, low.count * 16),
  );
  const m = new T.Matrix4();
  for (let i = 0; i < high.count; i++) {
    high.getMatrixAt(i, m);
    const { x, y, z } = new T.Vector3().setFromMatrixPosition(m);
    assert.ok(Math.abs(x - pathX(z)) > 1);
    assert.ok(Math.abs(y - slope(x, z) + 0.025) < 0.001);
  }
});

test("votives flank the path outside the duel and share glow transforms", () => {
  const { group, lights, panes, halos } = shrineLights(slope);
  assert.equal(lights.length, 6);
  assert.equal(panes.instanceMatrix, halos.instanceMatrix);
  assert.equal(
    group.children.some((o) => o instanceof T.Light),
    false,
  );
  lights.forEach(({ x, y, z }, i) => {
    assert.ok(Math.hypot(x, z + 1.5) > 8.5);
    assert.ok(Math.abs(x - pathX(z)) > 1.2);
    assert.ok(Math.abs((x + lights[i ^ 1].x) / 2 - pathX(z)) < 1e-6);
    assert.equal(y, slope(x, z));
  });
});
