import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { OVERLAY } from "../src/view3d/ascii";
import { aura } from "../src/view3d/aura";
import { elements } from "../src/view3d/elementFx";

const atlas = {
  texture: new T.CanvasTexture(),
  ramp: new T.DataTexture(),
  grid: new T.Vector2(16, 6),
  index: (ch: string) => ch.charCodeAt(0) - 33,
};
const head = new T.Vector3(0, 1.746, 0),
  left = new T.Vector3(-0.32, 0.91, 0),
  right = new T.Vector3(0.32, 0.94, 0);

test("aura tracks all three anchors in a single bounded, depth-tested overlay", () => {
  for (const low of [false, true]) {
    const fx = aura(low, atlas);
    assert.equal(fx.root.children.length, 1);
    const mesh = fx.root.children[0] as T.Mesh<
      T.InstancedBufferGeometry,
      T.ShaderMaterial
    >;
    assert.ok(mesh.layers.isEnabled(OVERLAY));
    assert.ok(mesh.material.depthTest && !mesh.material.depthWrite);
    const g = mesh.geometry,
      pose = g.getAttribute("aPose");
    for (const element of [null, ...elements]) {
      for (const ascii of [true, false]) {
        for (let i = 0; i < 60; i++) {
          fx.draw(i / 13, element, head, left, right, ascii, false);
          assert.ok(g.instanceCount <= pose.count);
          assert.ok((g.instanceCount * g.index!.count) / 3 < 1500);
          const anchors = new Set<number>();
          for (let j = 0; j < g.instanceCount; j++) anchors.add(pose.getW(j));
          assert.deepEqual(anchors, new Set([0, 1, 2]));
        }
      }
    }
    assert.equal(pose, g.getAttribute("aPose"));
    for (const a of Object.values(g.attributes))
      assert.ok(a.array.every(Number.isFinite));
  }
});

test("seeking reproduces the same particles, reduced motion keeps a static cue", () => {
  const fx = aura(false, atlas);
  const g = (fx.root.children[0] as T.Mesh<T.InstancedBufferGeometry>).geometry;
  const sample = (
    t: number,
    e: (typeof elements)[number] | null,
    ascii: boolean,
    quiet: boolean,
  ) => {
    fx.draw(t, e, head, left, right, ascii, quiet);
    return Object.values(g.attributes).map((a) =>
      a.array.slice(0, g.instanceCount * a.itemSize),
    );
  };
  for (const e of [null, ...elements]) {
    const original = sample(0.46, e, true, false);
    const n = g.instanceCount;
    assert.notDeepEqual(sample(0.46, e, false, false), original);
    const quiet = sample(1, e, true, true);
    assert.ok(g.instanceCount > 0 && g.instanceCount < n);
    assert.deepEqual(sample(18, e, true, true), quiet);
    assert.deepEqual(sample(0.46, e, true, false), original);
  }
});
