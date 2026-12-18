import * as T from "three";
import type { Rig } from "./garb";
import type { MartialPose } from "./martial";

const RAD = Math.PI / 180;
const q0 = new T.Quaternion();
const v0 = new T.Vector3();
const v1 = new T.Vector3();
const up = new T.Vector3(0, 1, 0);
const axisX = new T.Vector3(1, 0, 0);
const axisZ = new T.Vector3(0, 0, 1);

/** Procedural keyframes for the existing skinned actor. Restoring the saved
 * mixer pose before returning to clip playback prevents stale joint transforms. */
export function martialRig(root: T.Group, rig: Rig) {
  root.updateMatrixWorld(true);
  const bones = rig.skeleton.bones;
  const rest = bones.map(
    (b) => [b.position.clone(), b.quaternion.clone()] as const,
  );
  const joint = (n: string) => bones[rig.i(n)];
  const localQ = root.getWorldQuaternion(new T.Quaternion()).invert();
  const roles = [
    "hips",
    "spine1",
    "spine2",
    "spine3",
    "neck",
    "head",
    ...["L", "R"].flatMap((s) =>
      ["clav", "arm", "fore", "hand", "thigh", "shin", "foot", "toe"].map(
        (n) => n + "." + s,
      ),
    ),
  ];
  const ref = new Map(
    roles.map((n) => [
      n,
      localQ.clone().multiply(joint(n).getWorldQuaternion(new T.Quaternion())),
    ]),
  );
  const parentQ = new T.Quaternion(),
    yaw = new T.Quaternion(),
    want = new T.Quaternion();
  let saved: ReturnType<typeof snapshot> | null = null;
  const snapshot = () =>
    bones.map((b) => [b.position.clone(), b.quaternion.clone()] as const);
  const restore = (state: typeof rest) =>
    bones.forEach((b, i) => {
      b.position.copy(state[i][0]);
      b.quaternion.copy(state[i][1]);
    });
  const finish = () => {
    if (saved) {
      restore(saved);
      saved = null;
      root.updateMatrixWorld(true);
    }
  };
  const orient = (name: string, world: T.Quaternion) => {
    const b = joint(name);
    b.parent!.getWorldQuaternion(parentQ).invert();
    b.quaternion.copy(parentQ).multiply(world);
    b.updateWorldMatrix(false, true);
  };
  // Swing the child's rest axis to an authored direction while retaining
  // the joint's bind twist; upper-arm and lower-arm angles are independent.
  const point = (
    name: string,
    child: string,
    angle: number,
    lateral: number,
  ) => {
    const b = joint(name),
      c = joint(child);
    want.copy(yaw).multiply(ref.get(name)!);
    v0.copy(c.position).normalize().applyQuaternion(want);
    v1.set(lateral, -Math.cos(angle * RAD), Math.sin(angle * RAD))
      .normalize()
      .applyQuaternion(yaw);
    q0.setFromUnitVectors(v0, v1).multiply(want);
    orient(name, q0);
  };
  function apply(p: MartialPose) {
    if (!saved) saved = snapshot();
    restore(rest);
    root.updateMatrixWorld(true);
    root.getWorldQuaternion(yaw);
    want
      .copy(yaw)
      .multiply(new T.Quaternion().setFromAxisAngle(axisZ, p.side * RAD))
      .multiply(new T.Quaternion().setFromAxisAngle(axisX, p.lean * RAD))
      .multiply(ref.get("hips")!);
    orient("hips", want);
    // Split twist across the torso to preserve the clothes and spine.
    for (const n of ["spine1", "spine2", "spine3"]) {
      const b = joint(n);
      b.quaternion.multiply(
        new T.Quaternion().setFromAxisAngle(up, (p.twist * RAD) / 3),
      );
      b.updateWorldMatrix(false, true);
    }
    for (const [s, a, f, lat, t, sh, sp] of [
      ["L", p.la, p.lf, p.latL, p.lt, p.ls, p.spread],
      ["R", p.ra, p.rf, p.latR, p.rt, p.rs, -p.spread],
    ] as const) {
      point("arm." + s, "fore." + s, a, lat);
      point("fore." + s, "hand." + s, f, lat * 0.28);
      point("thigh." + s, "shin." + s, t, sp);
      point("shin." + s, "foot." + s, sh, sp * 0.28);
      // Sandals remain horizontal when planted. Airborne or downed poses
      // can follow the leg angle so the foot isn't unnaturally twisted.
      want
        .copy(yaw)
        .multiply(
          new T.Quaternion().setFromAxisAngle(
            axisX,
            (Math.abs(p.lean) > 60
              ? -sh
              : -Math.max(0, Math.abs(sh) - 26) * Math.sign(sh) * 0.65) * RAD,
          ),
        )
        .multiply(ref.get("foot." + s)!);
      orient("foot." + s, want);
    }
    root.updateMatrixWorld(true);
    // Align the lowest body point with the terrain. Account for hat, knees,
    // hands, and foot geometry so acrobatic poses do not sink into the ground.
    let min = Infinity;
    for (const [n, pad] of [
      ["hips", 0.18],
      ["head", 0.19],
      ["neck", 0.12],
      ...["L", "R"].flatMap((s) => [
        ["foot." + s, 0.074],
        ["toe." + s, 0.05],
        ["shin." + s, 0.09],
        ["hand." + s, 0.08],
        ["fore." + s, 0.08],
      ]),
    ] as [string, number][]) {
      min = Math.min(min, joint(n).getWorldPosition(v0).y - pad);
    }
    root.position.y += root.getWorldPosition(v0).y - min + p.lift;
    root.updateMatrixWorld(true);
  }
  return { apply, finish };
}
