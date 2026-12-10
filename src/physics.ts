import R from "@dimforge/rapier3d-compat";
import { V, objects, clamp } from "./world";
export async function physics() {
  await R.init();
  let world = new R.World({ x: 0, y: 0, z: 0 });
  for (let o of objects)
    world.createCollider(
      R.ColliderDesc.cylinder(4, o.r).setTranslation(o.x, 0, o.z),
    );
  let body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  let pawn = world.createCollider(R.ColliderDesc.ball(0.36), body);
  let ctrl = world.createCharacterController(0.013);
  ctrl.setSlideEnabled(true);
  world.step();
  return (p: V, x: number, z: number) => {
    pawn.setTranslation({ x: p.x, y: 0, z: p.z });
    ctrl.computeColliderMovement(pawn, { x, y: 0, z });
    const v = ctrl.computedMovement();
    const nextX = clamp(p.x + v.x, -18, 18);
    const nextZ = clamp(p.z + v.z, -18, 18);
    if (objects.some((o) => Math.hypot(o.x - nextX, o.z - nextZ) < o.r + 0.32))
      return;
    p.x = nextX;
    p.z = nextZ;
  };
}
