import { Vector3 } from "three";

/** Analytic two-link IK; preserve lengths and direct the knee toward the
 * authored bend plane. A reachable target is exact, unreachable ones clamp. */
export function solveKnee(
  hip: Vector3,
  authoredKnee: Vector3,
  target: Vector3,
  upper: number,
  lower: number,
) {
  const line = target.clone().sub(hip);
  const original = line.length();
  if (original < 1e-7) line.set(0, -1, 0);
  else line.divideScalar(original);
  const distance = Math.min(
    upper + lower - 1e-5,
    Math.max(Math.abs(upper - lower) + 1e-5, original),
  );
  const along =
    (upper * upper + distance * distance - lower * lower) / (2 * distance);
  const bend = authoredKnee.clone().sub(hip);
  bend.addScaledVector(line, -bend.dot(line));
  if (bend.lengthSq() < 1e-9) {
    bend.set(0, 0, 1).addScaledVector(line, -line.z);
    if (bend.lengthSq() < 1e-9)
      bend.set(1, 0, 0).addScaledVector(line, -line.x);
  }
  bend.normalize();
  return {
    knee: hip
      .clone()
      .addScaledVector(line, along)
      .addScaledVector(
        bend,
        Math.sqrt(Math.max(0, upper * upper - along * along)),
      ),
    ankle: hip.clone().addScaledVector(line, distance),
  };
}
