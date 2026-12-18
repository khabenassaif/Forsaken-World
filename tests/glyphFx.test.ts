import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { AMBIENT, letterSize, particles, pulse } from "../src/view3d/glyphFx";

function batch() {
  return particles(
    {
      texture: new T.CanvasTexture(),
      ramp: new T.DataTexture(),
      grid: new T.Vector2(16, 6),
      index: (ch) => ch.charCodeAt(0) - 33,
    },
    4,
  );
}

test("small screens and low quality increase world lettering consistently", () => {
  for (const low of [true, false]) {
    const small = letterSize(390, 844, low);
    assert.equal(small, letterSize(844, 390, low));
    assert.ok(small > letterSize(1280, 720, low));
  }
  assert.equal(letterSize(1280, 720, false), 0.15);
  assert.ok(letterSize(1280, 720, true) > 0.15);
});

test("only recent contact pushes the orbit outward, including after a reset", () => {
  assert.equal(pulse(-3), 0);
  assert.equal(pulse(0), 0);
  assert.ok(pulse(0.25) > 0.9);
  assert.ok(pulse(0.9) < pulse(0.5));
  assert.equal(pulse(1.25), 0);
  assert.equal(pulse(9), 0);
});

test("contact sparks stay with the hit, expire, and reproduce when seeking", () => {
  const f = batch(),
    p = new T.Vector3(-1, 2, 4);
  f.mode(true);
  const sparks = () => f.colour.array.slice(AMBIENT * 3, -12);
  f.update(1, -2, p, false);
  assert.ok(sparks().every((c) => c === 0));
  f.update(3, 0.12, p, false);
  const before = f.pos.array.slice();
  assert.ok(sparks().some((c) => c > 1));
  assert.ok(Math.abs(f.pos.getZ(AMBIENT) - p.z) < 1);
  f.update(4, 1, p, false);
  assert.ok(sparks().every((c) => c === 0));
  f.update(3, 0.12, p, false);
  assert.deepEqual(f.pos.array, before);
});

test("ASCII reuses the particle buffer, excludes 3D leaf duplicates and respects reduced motion", () => {
  const f = batch(),
    p = new T.Vector3(),
    g = f.points.geometry;
  f.update(2, 0, p, false);
  const normal = g.drawRange.count;
  f.mode(true);
  assert.equal(g.drawRange.count, normal + 4);
  f.leaf(0, 1, 2, 3, 0.45);
  assert.equal(f.pos.getX(normal), 1);
  assert.ok(f.colour.getX(normal) > 1);
  f.mode(false);
  assert.equal(g.drawRange.count, normal);
  f.update(3, 0.1, p, true);
  f.mode(true);
  assert.equal(g.drawRange.count, AMBIENT);
  assert.equal(f.points.geometry, g);
  assert.ok(g.attributes.aGlyph.array.every(Number.isFinite));
});
