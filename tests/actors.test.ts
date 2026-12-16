import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { driver } from "../src/view3d/actors";

test("pose: a clip listed twice in a crossfade keeps its whole weight", () => {
  const root = new T.Group(),
    bone = new T.Bone();
  bone.name = "b";
  root.add(bone);
  const turned = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 1),
    q = turned.toArray();
  const clip = new T.AnimationClip("Turn", 1, [
    new T.QuaternionKeyframeTrack("b.quaternion", [0, 1], [...q, ...q]),
  ]);
  const { pose } = driver(root, [clip]);
  pose([
    ["Turn", 0.5, 0.7],
    ["Turn", 0.2, 0.3],
  ]);
  // Before the fix the second entry set the weight to 0.3 and the bone
  // fell 0.7 of the way back to its bind rotation.
  assert.ok(
    bone.quaternion.angleTo(turned) < 1e-3,
    `off by ${bone.quaternion.angleTo(turned)}`,
  );
});
