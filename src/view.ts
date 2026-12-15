import { clamp } from "./world";

/**
 * Mode Lihat: a free camera over the paused world. Zoom and pan ease toward
 * their targets, so wheel steps, pinches and drags glide instead of jumping,
 * and leaving the mode glides back to the play camera.
 */
export const VIEW = { min: 0.75, max: 3.5, reach: 10, ease: 12 };

export type View = {
  /** Shown zoom and pan, easing toward `want`, `wx`, `wz`. */
  zoom: number;
  x: number;
  z: number;
  want: number;
  wx: number;
  wz: number;
};

export const view = (): View => ({
  zoom: 1,
  x: 0,
  z: 0,
  want: 1,
  wx: 0,
  wz: 0,
});

export function zoomBy(v: View, k: number) {
  v.want = clamp(v.want * k, VIEW.min, VIEW.max);
}

/** Moves the target by a world offset, kept within reach of the ronin. */
export function panBy(v: View, dx: number, dz: number) {
  let x = v.wx + dx,
    z = v.wz + dz;
  const d = Math.hypot(x, z);
  if (d > VIEW.reach) {
    x *= VIEW.reach / d;
    z *= VIEW.reach / d;
  }
  v.wx = x;
  v.wz = z;
}

export function reset(v: View) {
  v.want = 1;
  v.wx = v.wz = 0;
}

export function settle(v: View, dt: number) {
  const k = 1 - Math.exp(-dt * VIEW.ease);
  // Zoom eases in log space so zooming in and out feel equally fast.
  v.zoom = Math.exp(
    Math.log(v.zoom) + (Math.log(v.want) - Math.log(v.zoom)) * k,
  );
  v.x += (v.wx - v.x) * k;
  v.z += (v.wz - v.z) * k;
}
