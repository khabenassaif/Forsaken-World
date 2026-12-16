/** The 3D view needs WebGL 2; without it the Glyph view carries on. */
export function supports3d(canvas: { getContext(id: string): unknown }) {
  try {
    return !!canvas.getContext("webgl2");
  } catch {
    return false;
  }
}
