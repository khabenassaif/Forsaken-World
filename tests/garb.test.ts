import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { kasa, loft, mulberry, type Ring } from "../src/view3d/garb";

// A downward cone of rings, weighted between two bones per ring.
const ring = (y: number, r: number, bone: number): Ring => ({
  c: new T.Vector3(0, y, 0),
  x: new T.Vector3(1, 0, 0),
  y: new T.Vector3(0, 0, 1),
  at: (a) => [r * Math.cos(a), r * Math.sin(a)],
  w: () =>
    new Map([
      [bone, 0.7],
      [bone + 1, 0.3],
    ]),
});

test("loft cloth faces outward, seam included, with whole skin weights", () => {
  const g = loft([ring(1, 0.2, 0), ring(0.5, 0.25, 1), ring(0, 0.3, 2)], 16, 2),
    p = g.attributes.position,
    n = g.attributes.normal,
    w = g.attributes.skinWeight,
    out = new T.Vector3(),
    nor = new T.Vector3();
  assert.equal(p.count, 3 * 17);
  for (let i = 0; i < p.count; i++) {
    out.set(p.getX(i), 0, p.getZ(i)).normalize();
    nor.set(n.getX(i), n.getY(i), n.getZ(i));
    assert.ok(nor.dot(out) > 0.8, `vertex ${i} faces inward`);
    const sum = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i);
    assert.ok(Math.abs(sum - 1) < 1e-6, `vertex ${i} weights sum ${sum}`);
  }
});

test("kasa: rolled brim at the radius, crown 2 cm above the underside apex", () => {
  const g = kasa(0.31, 0.15);
  g.computeBoundingBox();
  const b = g.boundingBox!;
  assert.ok(Math.abs(b.max.x - 0.31 * 1.012) < 0.002, `brim ${b.max.x}`);
  assert.ok(Math.abs(b.max.y - 0.02) < 1e-6, `crown ${b.max.y}`);
  assert.ok(b.min.y < -0.15 && b.min.y > -0.16, `brim height ${b.min.y}`);
});

test("strand placement repeats for a seed", () => {
  const a = mulberry(7),
    b = mulberry(7),
    c = mulberry(8);
  const xs = [a(), a(), a()];
  assert.deepEqual(xs, [b(), b(), b()]);
  assert.notDeepEqual(xs, [c(), c(), c()]);
  for (const x of xs) assert.ok(x >= 0 && x < 1);
});
