import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { OVERLAY } from "../src/view3d/ascii";
import { echoes } from "../src/view3d/echoes";

const actor = new T.Vector3(2, 1, -3);

test("the echoes follow the actor and can be sought across both phase boundaries", () => {
  const { root, draw } = echoes(false);
  const [figures, storm] = root.children;
  assert.ok(!root.visible);
  function show(age: number, quiet = false) {
    draw(4.2, age, actor, Math.PI / 2, true, quiet);
    return root.visible ? [figures.visible, storm.visible] : [];
  }
  assert.deepEqual(show(-1), []);
  assert.deepEqual(show(0.25), [true, false]);
  assert.deepEqual(show(1.5), [true, true]);
  assert.deepEqual(show(1.94), [false, true]);
  assert.deepEqual(show(3.7), []);
  assert.deepEqual(show(Infinity), []);
  assert.deepEqual(show(1.64), [true, true]);
  assert.deepEqual(show(1.64, true), [true, false]);
  assert.deepEqual(show(1.94, true), []);
  assert.ok(root.position.equals(actor));
  assert.ok(
    root
      .localToWorld(new T.Vector3(0.56, 0, 1.45))
      .distanceTo(new T.Vector3(3.45, 1, -3.56)) < 1e-6,
  );
});

test("one reusable storm samples both silhouettes and stays within budget", () => {
  function batch(low: boolean) {
    const { root, draw } = echoes(low);
    const [figures, storm] = root.children as T.Mesh<
      T.BufferGeometry,
      T.ShaderMaterial
    >[];
    const cloud = storm.geometry as T.InstancedBufferGeometry;
    const source = cloud.getAttribute("aSource");
    const triangles =
      (figures.geometry.index!.count +
        cloud.index!.count * cloud.instanceCount) /
      3;
    assert.ok(triangles < 4500);
    assert.ok(source.array.every(Number.isFinite));
    let left = 0;
    for (let i = 0; i < source.count; i++) if (source.getX(i) < 0) left++;
    assert.ok(left > source.count * 0.3 && left < source.count * 0.7);
    for (const mesh of [figures, storm])
      assert.ok(mesh.layers.isEnabled(OVERLAY));
    draw(5, 2, actor, 0, true, false);
    draw(2, 1, actor, 0, false, false);
    assert.equal(figures.material.uniforms.uAscii.value, false);
    assert.equal(cloud.getAttribute("aSource"), source);
    return source.array;
  }
  const full = batch(false),
    low = batch(true);
  assert.ok(low.length < full.length);
  assert.deepEqual(full.slice(0, low.length), low);
});
