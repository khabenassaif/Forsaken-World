import * as T from "three";
import { mulberry } from "./garb";
import type { Textures } from "./props";

// The duel occupies a distinctly readable stone court, with a walkable
// perimeter and an approach to the torii. All masonry shares two batches.
export const COURT = { x: 0, z: -0.6, radius: 3.15 };
export const COURT_SOLIDS: [number, number, number][] = [
  [-3.75, -0.6, 0.52],
  [3.75, -0.6, 0.52],
  [-3.4, -3.4, 0.44],
  [3.4, -3.4, 0.44],
  [-4.65, 2.4, 0.42],
  [4.65, 2.4, 0.42],
];
export function courtyard(
  height: (x: number, z: number) => number,
  tex: Textures,
) {
  const root = new T.Group(),
    rand = mulberry(271);
  const stone = new T.MeshStandardMaterial({
    name: "Stone_Courtyard",
    ...tex("japanese_stone_wall", [2, 2]),
    color: 0xb2bbc1,
    roughness: 0.93,
    vertexColors: true,
  });
  const pos: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  const add = (points: [number, number][], color: T.Color, raise: number) => {
    for (const [x, z] of points) {
      pos.push(x, height(x, z) + raise, z);
      uv.push(x * 0.42, z * 0.42);
      colors.push(color.r, color.g, color.b);
    }
  };
  // Hand-laid irregular stone bands, with intentionally open joints.
  for (const [r0, r1, n] of [
    [0.02, 0.72, 8],
    [0.74, 1.4, 12],
    [1.42, 2.12, 18],
    [2.14, 2.74, 24],
    [2.76, 3.15, 32],
  ]) {
    for (let i = 0; i < n; i++) {
      const step = (2 * Math.PI) / n,
        a = (i + 0.025) * step + (n % 3) * 0.1,
        b = (i + 0.975) * step + (n % 3) * 0.1;
      const tint = new T.Color().setHSL(0.6, 0.045, 0.53 + rand() * 0.24);
      for (let j = 0; j < 4; j++) {
        const s = a + ((b - a) * j) / 4,
          e = a + ((b - a) * (j + 1)) / 4;
        const at = (r: number, t: number): [number, number] => [
          Math.cos(t) * r,
          COURT.z + Math.sin(t) * r,
        ];
        const A = at(r0, s),
          B = at(r0, e),
          C = at(r1, s),
          D = at(r1, e);
        add([A, B, C, C, B, D], tint, 0.041);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const slabs = new T.Mesh(geometry, stone);
  slabs.receiveShadow = true;
  root.add(slabs);
  // Engraved brass ring and four compass motifs define the playable area.
  const brass = new T.MeshStandardMaterial({
    name: "Stone_Inlay",
    color: 0xae9966,
    metalness: 0.37,
    roughness: 0.64,
    emissive: 0x34240d,
    emissiveIntensity: 0.35,
  });
  const inlay = new T.RingGeometry(2.68, 2.71, 90);
  inlay.rotateX(-Math.PI / 2);
  const p = inlay.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i) + COURT.z;
    p.setZ(i, z);
    p.setY(i, height(x, z) + 0.049);
  }
  inlay.computeVertexNormals();
  root.add(new T.Mesh(inlay, brass));
  const edge = new T.MeshStandardMaterial({
    name: "Stone_Boundary",
    ...tex("japanese_stone_wall"),
    color: 0x697778,
    roughness: 0.95,
  });
  const blocks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), edge, 92);
  const mat = new T.Matrix4(),
    rot = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    place = (
      i: number,
      x: number,
      z: number,
      y: number,
      sx: number,
      sy: number,
      sz: number,
      a = 0,
    ) => {
      rot.setFromAxisAngle(up, a);
      mat.compose(
        new T.Vector3(x, height(x, z) + y, z),
        rot,
        new T.Vector3(sx, sy, sz),
      );
      blocks.setMatrixAt(i, mat);
    };
  // Low segmented curb with four entrances. The curb is shallow enough to walk over.
  let index = 0;
  for (let i = 0; i < 56; i++) {
    const a = (i * Math.PI * 2) / 56;
    if (Math.abs(Math.sin(a * 2)) < 0.16) continue;
    place(
      index++,
      3.23 * Math.cos(a),
      COURT.z + 3.23 * Math.sin(a),
      0.06,
      0.16,
      0.16,
      0.34,
      -a,
    );
  }
  // Six weathered boundary pillars, each topped by an offering cap.
  for (const [x, z] of COURT_SOLIDS) {
    place(index++, x, z, 0.11, 0.84, 0.24, 0.84);
    place(index++, x, z, 0.55, 0.5, 0.78, 0.5, 0.08);
    place(index++, x, z, 0.99, 0.68, 0.16, 0.68);
    place(index++, x, z, 1.14, 0.28, 0.18, 0.28);
  }
  // Branching stepping paths to the side pillars, and a broad shrine approach.
  for (const side of [-1, 1])
    for (let k = 0; k < 6; k++) {
      const x = side * (3.2 + 0.4 * k),
        z = 1.8 + 0.17 * k;
      place(index++, x, z, 0.025, 0.37, 0.07, 0.72, side * 0.58);
    }
  blocks.count = index;
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  root.add(blocks);
  // Warm lantern flames in the caps, not extra dynamic lights.
  const gems = new T.InstancedMesh(
    new T.OctahedronGeometry(0.115),
    new T.MeshStandardMaterial({
      color: 0xffcd7c,
      emissive: 0xffa133,
      emissiveIntensity: 2.4,
      roughness: 0.8,
    }),
    COURT_SOLIDS.length,
  );
  COURT_SOLIDS.forEach(([x, z], i) =>
    gems.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(x, height(x, z) + 1.38, z),
    ),
  );
  root.add(gems);
  return root;
}
