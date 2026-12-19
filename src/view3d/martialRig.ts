import * as T from "three";
import type { Rig } from "./garb";
import type { MartialPose } from "./martial";
import { solveKnee } from "./martialIK";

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
  const aimAt = (name: string, child: string, target: T.Vector3) => {
    const b = joint(name),
      c = joint(child);
    const current = c
      .getWorldPosition(new T.Vector3())
      .sub(b.getWorldPosition(new T.Vector3()))
      .normalize();
    const desired = target
      .clone()
      .sub(b.getWorldPosition(new T.Vector3()))
      .normalize();
    const rotation = new T.Quaternion()
      .setFromUnitVectors(current, desired)
      .multiply(b.getWorldQuaternion(new T.Quaternion()));
    orient(name, rotation);
  };
  function apply(p: MartialPose, blend = 1, grip = 0.78) {
    if (!saved) saved = snapshot();
    restore(rest);
    root.updateMatrixWorld(true);
    root.getWorldQuaternion(yaw);
    // Turn the pelvis first. Distribute the residual bend in world axes
    // so the spine does not fold around a single hinge at the belt.
    const curl = T.MathUtils.clamp(p.lean * 0.34, -13, 14);
    const belt = new T.Quaternion().setFromAxisAngle(up, p.twist * RAD * 0.28);
    want
      .copy(yaw)
      .multiply(belt)
      .multiply(new T.Quaternion().setFromAxisAngle(axisZ, p.side * RAD))
      .multiply(
        new T.Quaternion().setFromAxisAngle(axisX, (p.lean - curl) * RAD),
      )
      .multiply(ref.get("hips")!);
    orient("hips", want);
    // Split twist across the torso to preserve the clothes and spine.
    for (const n of ["spine1", "spine2", "spine3"]) {
      const b = joint(n);
      b.quaternion.multiply(
        new T.Quaternion()
          .setFromAxisAngle(up, p.twist * RAD * 0.24)
          .multiply(
            new T.Quaternion().setFromAxisAngle(axisX, (curl * RAD) / 3),
          ),
      );
      b.updateWorldMatrix(false, true);
    }
    // The head counter-rotates relative to the torso. The clavicles follow
    // reaching hands, rather than leaving the shoulders fixed like hinges.
    joint("neck").quaternion.multiply(
      new T.Quaternion()
        .setFromAxisAngle(up, -p.twist * RAD * 0.48)
        .multiply(
          new T.Quaternion().setFromAxisAngle(axisX, -curl * RAD * 0.82),
        ),
    );
    joint("neck").updateWorldMatrix(false, true);
    for (const [s, a, f, lat, t, sh, sp] of [
      ["L", p.la, p.lf, p.latL, p.lt, p.ls, p.spread],
      ["R", p.ra, p.rf, p.latR, p.rt, p.rs, -p.spread],
    ] as const) {
      const shoulder = joint("clav." + s);
      const reach = T.MathUtils.clamp((a - 30) / 85, 0, 1);
      const shift = new T.Quaternion().setFromAxisAngle(axisX, -reach * 0.13);
      shoulder.quaternion
        .multiply(shift)
        .multiply(
          new T.Quaternion().setFromAxisAngle(
            up,
            (s === "L" ? -1 : 1) * reach * 0.21,
          ),
        );
      shoulder.updateWorldMatrix(false, true);
      point("arm." + s, "fore." + s, a, lat);
      point("fore." + s, "hand." + s, f, lat * 0.28);
      const wrist = joint("hand." + s);
      wrist.quaternion.multiply(
        new T.Quaternion().setFromAxisAngle(
          axisX,
          T.MathUtils.clamp((f - a) * RAD * 0.145, -0.24, 0.29),
        ),
      );
      wrist.updateWorldMatrix(false, true);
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
    // Articulate every phalanx rather than presenting a flat, rigid palm.
    // Local +X curls these Rigify finger bones toward the palm on both hands.
    for (const b of bones) {
      const match = b.name
        .replace(/[.]/g, "")
        .match(/^DEF-f_.*(0[123])([LR])$/);
      if (!match) continue;
      const extended = match[2] === "L" ? p.la : p.ra;
      const drive = T.MathUtils.clamp(
        grip + T.MathUtils.smoothstep(extended, 50, 95) * 0.1,
        0,
        1,
      );
      const angle = match[1] === "01" ? 1.02 : match[1] === "02" ? 1.15 : 0.67;
      b.quaternion.multiply(
        new T.Quaternion().setFromAxisAngle(axisX, angle * drive),
      );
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
    const startY = root.position.y;
    const correction = root.getWorldPosition(v0).y - min + p.lift;
    root.position.y += correction;
    root.updateMatrixWorld(true);
    // Grounded foot IK: preserve segment lengths and correct the light
    // foot in low stances, without pulling elevated kicks or jumps down.
    if (Math.abs(p.lean) < 60 && p.lift < 0.18) {
      for (const [s, t, sh] of [
        ["L", p.lt, p.ls],
        ["R", p.rt, p.rs],
      ] as const) {
        const hip = joint("thigh." + s).getWorldPosition(new T.Vector3());
        const knee = joint("shin." + s).getWorldPosition(new T.Vector3());
        const ankle = joint("foot." + s).getWorldPosition(new T.Vector3());
        const footQ = joint("foot." + s).getWorldQuaternion(new T.Quaternion());
        const toe = joint("toe." + s).getWorldPosition(new T.Vector3());
        const sole = Math.min(ankle.y - 0.074, toe.y - 0.05);
        const groundY = startY + p.lift,
          gap = sole - groundY;
        const weight =
          (1 - T.MathUtils.smoothstep(Math.abs(p.lean), 42, 60)) *
          (1 - T.MathUtils.smoothstep(p.lift, 0, 0.18)) *
          (1 - T.MathUtils.smoothstep(Math.abs(t), 47, 74)) *
          (1 - T.MathUtils.smoothstep(Math.abs(sh), 41, 65)) *
          (1 - T.MathUtils.smoothstep(gap, 0.14, 0.38));
        if (weight < 0.005) continue;
        const target = ankle.clone();
        target.y -= gap * weight;
        // Planted feet resist forward slide. Release the rear heel on
        // a pivot and keep both knee poles in front of the pelvis.
        const plant =
          weight * (1 - T.MathUtils.smoothstep(Math.abs(p.turn), 8, 52));
        const drift =
          T.MathUtils.clamp(p.forward, -0.21, 0.27) * (s === "R" ? 0.67 : 0.26);
        const slide = new T.Vector3(
          -p.lateral * 0.34,
          0,
          -drift,
        ).applyQuaternion(yaw);
        target.addScaledVector(slide, plant);
        const pole = hip
          .clone()
          .add(
            new T.Vector3(
              (s === "L" ? 1 : -1) * p.spread * 0.92,
              -0.14,
              0.48,
            ).applyQuaternion(yaw),
          );
        const result = solveKnee(
          hip,
          knee.clone().lerp(pole, weight),
          target,
          hip.distanceTo(knee),
          knee.distanceTo(ankle),
        );
        aimAt("thigh." + s, "shin." + s, result.knee);
        aimAt("shin." + s, "foot." + s, result.ankle);
        orient("foot." + s, footQ);
      }
    }
    if (blend < 1 && saved) {
      const w = T.MathUtils.clamp(blend, 0, 1);
      bones.forEach((bone, i) => {
        bone.position.lerp(saved![i][0], 1 - w);
        bone.quaternion.slerp(saved![i][1], 1 - w);
      });
      root.position.y = startY + correction * w;
    }
    root.updateMatrixWorld(true);
  }
  return { apply, finish };
}
