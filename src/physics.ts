import R from "@dimforge/rapier3d-compat";
import { V, objects, walkable } from "./world";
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
  const free = (x: number, z: number) =>
    walkable(x, z) &&
    !objects.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.32);
  return (p: V, x: number, z: number) => {
    pawn.setTranslation({ x: p.x, y: 0, z: p.z });
    ctrl.computeColliderMovement(pawn, { x, y: 0, z });
    const v = ctrl.computedMovement();
    // At the edge of the ground (the valley's shore, the bridge rails, the
    // fortress bounds) the move slides along it on whichever axis stays on land.
    for (const [nx, nz] of [
      [p.x + v.x, p.z + v.z],
      [p.x + v.x, p.z],
      [p.x, p.z + v.z],
    ])
      if (free(nx, nz)) {
        p.x = nx;
        p.z = nz;
        return;
      }
  };
}
