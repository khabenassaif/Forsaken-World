import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { framing, wet } from "../src/view3d/telaga";
import { elementOf, elements, elementFx } from "../src/view3d/elementFx";
test("pool lies in front of both sandals, banks leave room for rushes", () => {
  for (const x of [-0.16, 0.16]) {
    assert.ok(wet(x, 0.02) < 0);
    assert.ok(wet(x, 0.72) > 0);
  }
  assert.ok(wet(0, 2) > 0);
  assert.ok(wet(3, 2) < 0);
});
test("echo camera shows the pair first, then closes on the ronin and restores framing", () => {
  const base = framing(Infinity, false);
  assert.ok(framing(1, false).distance > base.distance);
  assert.ok(framing(2.8, false).distance < base.distance);
  assert.deepEqual(framing(4.5, false), base);
  assert.deepEqual(framing(1, true), base);
  assert.deepEqual(framing(2.8, true), base);
});
test("all four selectable elements produce a bounded single batch that clears on reset", () => {
  assert.equal(elementOf("other"), null);
  const p = new T.Vector3(),
    end = new T.Vector3(0, 1, 0);
  for (const low of [true, false]) {
    const fx = elementFx(low);
    for (const e of elements) {
      assert.equal(elementOf(e), e);
      fx.choose(e);
      fx.draw(3, 0.15, p, p, p, end, true, false);
      const n = fx.mesh.geometry.instanceCount;
      assert.ok(n > 3 && n <= fx.mesh.geometry.getAttribute("aStart").count);
      fx.draw(3, 0.15, p, p, p, end, false, true);
      assert.equal(fx.mesh.geometry.instanceCount, 0);
    }
    fx.choose(null);
    fx.draw(3, 0.15, p, p, p, end, true, false);
    assert.equal(fx.mesh.visible, false);
  }
});
