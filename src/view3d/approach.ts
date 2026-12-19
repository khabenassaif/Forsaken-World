import * as T from "three";
import { mulberry } from "./garb";
import type { Textures } from "./props";
import { WIND } from "./ascii";

type Field = (x: number, z: number) => number;
const ramp = T.MathUtils.smoothstep;

/** One centreline for the paving, grass exclusion and ground shading. */
export const pathX = (z: number) =>
  0.25 * Math.sin(0.35 * z) - 4.2 * ramp(-z, 8, 18);

/** Worn flagstones. Each course has a broken bond and chamfered corners.
 * Sample the height of each corner separately as the lane climbs the bank. */
export function paving(height: Field, tex: Textures) {
  const rand = mulberry(210);
  const pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    indices: number[] = [];
  const stone = (left: number, right: number, z: number, length: number) => {
    const w = (right - left) / 2,
      d = length / 2;
    const x = (left + right) / 2;
    const bevel = () => 0.04 + rand() * 0.085;
    const corners = [
      [-w + bevel(), -d],
      [-w, -d + bevel()],
      [-w, d - bevel()],
      [-w + bevel(), d],
      [w - bevel(), d],
      [w, d - bevel()],
      [w, -d + bevel()],
      [w - bevel(), -d],
    ];
    const first = pos.length / 3,
      grey = 0.3 + 0.31 * rand();
    const u = rand(),
      v = rand(),
      rise = 0.023 + rand() * 0.018;
    for (const [dx, dz] of corners) {
      const px = dx + (rand() - 0.5) * 0.04,
        pz = dz + (rand() - 0.5) * 0.04;
      const level = rise + (rand() - 0.5) * 0.014;
      for (const [scale, lift, shade] of [
        [1, -0.055, 0.16],
        [1, level - 0.024, 0.64],
        [0.9, level, 1],
      ]) {
        const zz = z + scale * pz,
          xx = pathX(zz) + x + scale * px;
        pos.push(xx, height(xx, zz) + lift, zz);
        uv.push(u + px * scale * 0.46, v - pz * scale * 0.46);
        rgb.push(grey * shade, grey * shade * 0.96, grey * shade * 0.91);
      }
    }
    for (let j = 0; j < 8; j++) {
      const a = first + j * 3,
        b = first + ((j + 1) % 8) * 3;
      for (let k = 0; k < 2; k++)
        indices.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1);
      if (j > 0 && j < 7) indices.push(first + 2, a + 2, b + 2);
    }
  };
  for (let end = 7, i = 0; end > -18; i++) {
    const len = 0.47 + rand() * 0.34,
      z = end - len / 2;
    const half = 0.71 + 0.15 * rand(),
      split = (i % 2 ? -1 : 1) * (rand() * 0.24 + 0.05);
    if (i % 4 === 1) stone(-half, half, z, len - 0.046);
    else {
      stone(-half, split - 0.023, z, len - 0.05);
      stone(split + 0.023, half, z, len - 0.05);
    }
    end -= len;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const path = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      name: "Stone_Approach",
      ...tex("grey_stone_path"),
      vertexColors: true,
      roughness: 1,
      normalScale: new T.Vector2(0.48, 0.48),
    }),
  );
  // The open seams need less specular light than polished stone.
  path.material.roughnessMap = null;
  path.receiveShadow = true;
  return path;
}

/** Field of arching blades. Three triangles per blade, UVs rooted at v=1
 * for the existing ASCII strokes. Both renderers share wind and placement. */
export function silverGrass(
  height: Field,
  noise: Field,
  wind: { value: number },
  low: boolean,
) {
  const rand = mulberry(927);
  const pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    idx: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = 2.4 * i,
      s = Math.sin(a),
      c = Math.cos(a);
    const r = rand() * 0.16,
      h = 0.18 + rand() * 0.24,
      w = 0.013 + rand() * 0.012;
    const first = pos.length / 3;
    for (const [t, side] of [
      [0, -1],
      [0, 1],
      [0.56, -0.76],
      [0.56, 0.76],
      [1, 0],
    ]) {
      const d = r + t * t * (0.065 + r * 0.9);
      pos.push(c * d - s * w * side, t * h, s * d + c * w * side);
      uv.push(0.5 + side * 0.5, 1 - t);
      rgb.push(0.055 + t * t * 0.7, 0.09 + t * 0.85, 0.065 + t * 0.72);
    }
    for (const id of [0, 1, 2, 2, 1, 3, 2, 3, 4]) idx.push(first + id);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    name: "SilverGrass",
    side: T.DoubleSide,
    vertexColors: true,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.vertexShader =
      WIND +
      "\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vec3 transformed = position;
      vec3 origin = instanceMatrix[3].xyz;
      float seed = fract(sin(dot(origin.xz, vec2(12.9898, 78.233))) * 43758.5453);
      vec4 root = instanceMatrix * vec4(position,1.);
      vec3 delta = windy(root, 1.0-uv.y, seed).xyz - root.xyz;
      // Transform back through the uniformly scaled, rotated instance.
      transformed += (delta * mat3(instanceMatrix)) / dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
    `,
      );
  };
  mat.customProgramCacheKey = () => "silvergrass-wind";
  const max = low ? 720 : 2550;
  const batch = new T.InstancedMesh(g, mat, max);
  const m = new T.Matrix4(),
    color = new T.Color();
  let n = 0;
  for (let i = 0; i < max * 5 && n < max; i++) {
    const x = (rand() - 0.5) * 23,
      z = rand() * 20 - 13;
    const distance = Math.abs(x - pathX(z));
    if (
      Math.hypot(x, z + 0.6) < 3.35 ||
      distance < 1.07 ||
      (Math.abs(x) < 2.5 && z < -5 && z > -6.2)
    )
      continue;
    const patch = noise(x * 0.49, z * 0.49);
    if (patch < 0.26 || rand() > 0.24 + patch) continue;
    const size =
      (0.48 + rand() * 0.9) *
      (0.44 + patch) *
      (0.38 + 0.62 * ramp(distance, 1, 3.8));
    m.makeRotationY(rand() * Math.PI * 2).scale(
      new T.Vector3(size, size, size),
    );
    m.setPosition(x, height(x, z) - 0.025, z);
    batch.setMatrixAt(n, m);
    color.setRGB(
      0.19 + patch * 0.22,
      0.41 + patch * 0.24,
      0.29 + rand() * 0.16,
    );
    if (rand() < 0.15) color.setRGB(0.78, 0.68, 0.35);
    batch.setColorAt(n++, color);
  }
  batch.count = n;
  batch.computeBoundingSphere();
  if (batch.boundingSphere) batch.boundingSphere.radius += 0.12;
  batch.receiveShadow = true;
  return batch;
}

/** A far tree line, drawn once into an alpha mask. All trees nearer than
 * the ridge use the existing three-dimensional nature kit. */
export function cedarRidge(height: Field) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!,
    rand = mulberry(485);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(128, 2);
  ctx.lineTo(134, 512);
  ctx.lineTo(123, 512);
  ctx.fill();
  // Each bough droops away from the trunk, then turns up at the tip.
  for (let i = 0; i < 92; i++) {
    const y = 7 + i * 4.7,
      side = i % 2 ? 1 : -1;
    const reach = (10 + 102 * Math.pow(y / 446, 0.78)) * (0.42 + rand() * 0.58);
    const pitch = 0.22 + rand() * 0.66;
    for (let j = 0; j < 34; j++) {
      const f = j / 34,
        x = 128 + side * f * reach,
        h = y + (pitch * f - 0.48 * f * f) * reach;
      const len = (2 + 0.15 * reach) * (1.15 - f * 0.72) * (0.45 + rand());
      ctx.beginPath();
      ctx.moveTo(x - side * 6, h + 3);
      ctx.lineTo(x + side * len, h - len * 0.75);
      ctx.lineTo(x + side * len * 0.4, h + len);
      ctx.closePath();
      ctx.fill();
    }
  }
  const map = new T.CanvasTexture(canvas);
  const trees = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      name: "Leaves_Ridge",
      map,
      alphaTest: 0.32,
      side: T.DoubleSide,
    }),
    200,
  );
  const matrix = new T.Matrix4(),
    colour = new T.Color();
  for (let i = 0; i < trees.count; i++) {
    const a = ((i + rand()) * Math.PI * 2) / trees.count,
      radius = 11.6 + rand() * 13,
      x = Math.sin(a) * radius,
      z = -Math.cos(a) * radius;
    // Leave the climbing lane open instead of slicing through the paving.
    const h = (4.6 + rand() * 7.0) * (0.75 + 0.25 * ramp(Math.abs(x), 0, 6));
    const behindLane = z < -8 && Math.abs(x - pathX(z)) < 2.7 + h * 0.24;
    const bankZ = behindLane ? z - 12 : z;
    matrix
      .makeRotationY(-a)
      .scale(new T.Vector3(h * (0.32 + rand() * 0.32), h, 1));
    matrix.setPosition(x, height(x, bankZ) + h / 2 - 1.15, bankZ);
    trees.setMatrixAt(i, matrix);
    trees.setColorAt(
      i,
      colour.setHex(0x101e30).multiplyScalar(0.45 + rand() * 1.05),
    );
  }
  return trees;
}

/** Paired votive lights beyond the combat area. The pools on the bank
 * are baked at terrain vertices, so the row uses no extra point lights. */
export function shrineLights(height: Field) {
  const lights: T.Vector3[] = [];
  for (const z of [-10.8, -13.6, -16.8])
    for (const side of [-1, 1]) {
      const x = pathX(z) + side * 1.42;
      lights.push(new T.Vector3(x, height(x, z), z));
    }
  const group = new T.Group();
  const frame = new T.MeshStandardMaterial({
    name: "Lacquer_Shrine",
    color: 0x712416,
    roughness: 0.78,
  });
  // Square eaves and flared base made from a single revolved profile.
  const timber = new T.LatheGeometry(
    [
      [0.32, -0.18],
      [0.32, 0.09],
      [0.24, 0.18],
      [0.1, 0.19],
      [0.098, 0.85],
      [0.31, 0.91],
      [0.31, 0.99],
      [0.09, 1],
      [0.09, 1.46],
      [0.4, 1.48],
      [0.41, 1.53],
      [0.21, 1.59],
      [0.08, 1.74],
      [0, 1.8],
    ].map(([x, y]) => new T.Vector2(x, y)),
    4,
    Math.PI / 4,
  );
  const posts = new T.InstancedMesh(timber, frame, lights.length);
  const paper = new T.ShaderMaterial({
    vertexShader: `varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 vUv;
      void main(){
        vec2 p = vUv - 0.5;
        float core = exp(-dot(p,p)*9.);
        float rib = 0.92+0.08*cos(vUv.y*37.7);
        gl_FragColor=vec4(mix(vec3(0.71,0.08,0.009),vec3(3.1,1.25,0.25),core)*rib,1.);
      }`,
  });
  const panes = new T.InstancedMesh(
    new T.BoxGeometry(0.34, 0.46, 0.34),
    paper,
    lights.length,
  );
  const lattice = new T.InstancedMesh(
    new T.BoxGeometry(0.032, 0.49, 0.032),
    frame,
    lights.length * 4,
  );
  // One camera-facing batch for the warm light diffused by the night mist.
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 vUv;
      void main(){
        vUv=uv;
        vec4 center = modelViewMatrix * instanceMatrix[3];
        center.xyz += vec3(position.xy,0.03);
        gl_Position=projectionMatrix*center;
      }`,
      fragmentShader: `varying vec2 vUv;
      void main(){
        float d = length(vUv-0.5)*2.;
        float power = (1.-smoothstep(0.1,1.,d))*exp(-d*3.);
        gl_FragColor=vec4(vec3(0.36,0.105,0.019)*power,1.);
      }`,
    }),
    lights.length,
  );
  const m = new T.Matrix4();
  lights.forEach(({ x, y, z }, i) => {
    posts.setMatrixAt(i, m.makeTranslation(x, y, z));
    panes.setMatrixAt(i, m.makeTranslation(x, y + 1.23, z));
    for (let j = 0; j < 4; j++)
      lattice.setMatrixAt(
        i * 4 + j,
        m.makeTranslation(
          x + (j & 1 ? 0.17 : -0.17),
          y + 1.23,
          z + (j & 2 ? 0.17 : -0.17),
        ),
      );
  });
  halos.instanceMatrix = panes.instanceMatrix;
  group.add(posts, panes, lattice, halos);
  return { group, panes, lights, halos };
}
