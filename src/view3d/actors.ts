import * as T from "three";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  band,
  collar,
  hair,
  headWrap,
  kasa,
  kimonoBody,
  loft,
  mulberry,
  Rig,
  rigid,
  type Fit,
  type Ring,
  skirt,
  sleeve,
  trouser,
} from "./garb";
import type { Textures } from "./props";
import { martialRig } from "./martialRig";
import type { MartialPose } from "./martial";

/**
 * The two figures of the 3D showcase, on CC0 Quaternius mannequins with
 * their own Universal Animation Library clips: the Ronin (UAL 1, male) and
 * a yurei (UAL 2, female) in white burial robes.
 */
export interface Actor {
  root: T.Group;
  clips: Map<string, T.AnimationClip>;
  /** Shows clips at given times and weights: same input, same pose. */
  pose(parts: [clip: string, time: number, weight: number][]): void;
  /**
   * Shader clock for cloth and spirit effects; flash is the hit glow,
   * gone (0..1) dissolves the whole figure.
   */
  tick(t: number, flash?: number, gone?: number): void;
  martial?: (p: MartialPose, blend?: number, grip?: number) => void;
  jointPoints?: (names: string[]) => T.Vector3[];
  training?: (on: boolean) => void;
  /** 0 calm (sword sheathed), 1 on guard (Ronin only). */
  stance?: (w: number) => void;
  /** Blade tip and guard in world space (Ronin only). */
  blade?: (tip: T.Vector3, guard: T.Vector3) => void;
  /** The same skinned actor in ceremonial dress or combat clothes. */
  ceremonial?: (on: boolean) => void;
  anchors?: (hat: T.Vector3, left: T.Vector3, right: T.Vector3) => void;
  /** Point light that travels with the figure, if any. */
  light?: T.PointLight;
}

// Measured on ronin.glb (male mannequin, 1.83 m). Rows top down.
const MALE: Fit = {
  top: [
    [1.53, 0.112, 0.102, -0.035],
    [1.505, 0.168, 0.13, -0.04],
    [1.465, 0.214, 0.152, -0.035],
    [1.4, 0.214, 0.168, -0.022],
    [1.32, 0.206, 0.162, -0.008],
    [1.22, 0.182, 0.147, 0.01],
    [1.12, 0.172, 0.142, 0.018],
    [1.02, 0.174, 0.142, 0.005],
    [0.93, 0.176, 0.142, 0],
  ],
  sleeve: [
    [0.13, 0.1, 0],
    [0.22, 0.106, 0.01],
    [0.34, 0.113, 0.045],
    [0.48, 0.123, 0.085],
    [0.6, 0.131, 0.115],
    [0.7, 0.136, 0.13],
    [0.745, 0.136, 0.13],
  ],
  skirt: [
    [1.035, 0.181, 0.151, 0.005, 0],
    [0.99, 0.187, 0.157, 0.005, 0.004],
    [0.9, 0.206, 0.171, 0.005, 0.014],
    [0.78, 0.229, 0.186, 0, 0.024],
    [0.64, 0.249, 0.199, 0, 0.032],
  ],
  head: [
    [1.648, 0.087, 0.12, 0.01],
    [1.62, 0.091, 0.126, 0.006],
    [1.58, 0.093, 0.135, 0],
    [1.54, 0.093, 0.128, -0.012],
    [1.5, 0.082, 0.094, -0.02],
    [1.47, 0.072, 0.08, -0.02],
  ],
};
// Hakama legs: [y, centre x, radius, pleat depth].
const LEGS = [
  [0.82, 0.086, 0.13, 0.006],
  [0.7, 0.092, 0.15, 0.016],
  [0.56, 0.099, 0.166, 0.026],
  [0.42, 0.105, 0.182, 0.033],
  [0.25, 0.112, 0.195, 0.038],
  [0.1, 0.118, 0.205, 0.04],
  [0.062, 0.12, 0.207, 0.04],
];
// Measured on yurei.glb (female mannequin, 1.81 m).
const FEMALE: Fit = {
  top: [
    [1.525, 0.102, 0.092, -0.025],
    [1.495, 0.16, 0.126, -0.01],
    [1.45, 0.19, 0.153, 0],
    [1.38, 0.181, 0.173, 0.03],
    [1.28, 0.166, 0.169, 0.035],
    [1.18, 0.159, 0.153, 0.03],
    [1.09, 0.171, 0.149, 0.008],
    [1.0, 0.18, 0.151, 0],
  ],
  sleeve: [
    [0.11, 0.092, 0],
    [0.2, 0.096, 0.02],
    [0.3, 0.104, 0.06],
    [0.42, 0.114, 0.11],
    [0.54, 0.122, 0.15],
    [0.63, 0.126, 0.17],
    [0.655, 0.126, 0.17],
  ],
  skirt: [
    [1.04, 0.178, 0.15, 0.004, 0],
    [0.94, 0.2, 0.163, 0, 0.004],
    [0.8, 0.212, 0.17, 0, 0.008],
    [0.6, 0.222, 0.176, 0, 0.012],
    [0.4, 0.232, 0.183, 0, 0.016],
    [0.2, 0.242, 0.19, 0, 0.02],
    [0.05, 0.25, 0.196, 0, 0.022],
  ],
  head: [
    [1.822, 0.028, 0.03, 0.02],
    [1.805, 0.068, 0.085, 0.02],
    [1.765, 0.089, 0.112, 0.02],
    [1.725, 0.093, 0.122, 0.02],
    [1.69, 0.093, 0.122, 0.02],
  ],
};

/** Woven cloth: Poly Haven maps tinted, the inside of a garment darker. */
function cloth(
  tex: Textures,
  name: string,
  color: number,
  extra: T.MeshStandardMaterialParameters = {},
  rim = 0,
) {
  const m = new T.MeshStandardMaterial({
    ...tex(name),
    color,
    vertexColors: true,
    side: T.DoubleSide,
    ...extra,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\n\tif (!gl_FrontFacing) diffuseColor.rgb *= 0.3;",
    );
    // Moonlit edge so a dark figure still reads against dark ground.
    if (rim)
      s.fragmentShader = s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
\tfloat rimF = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0);
\ttotalEmissiveRadiance += vec3(0.42, 0.52, 0.8) * rimF * ${rim.toFixed(2)} * (gl_FrontFacing ? 1.0 : 0.0);`,
      );
  };
  m.customProgramCacheKey = () => "cloth" + rim;
  return m;
}

/** Colours the body by its strongest bone (skin, tekko, tabi). */
function paint(
  mesh: T.SkinnedMesh,
  bones: T.Bone[],
  tone: (bone: string) => number,
) {
  const g = mesh.geometry,
    si = g.attributes.skinIndex,
    sw = g.attributes.skinWeight,
    col = new Float32Array(si.count * 3),
    c = new T.Color();
  for (let v = 0; v < si.count; v++) {
    let best = 0;
    for (let k = 1; k < 4; k++)
      if (sw.getComponent(v, k) > sw.getComponent(v, best)) best = k;
    c.setHex(tone(bones[si.getComponent(v, best)].name)).toArray(col, v * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(col, 3));
}
const isFinger = (n: string) => /f_|thumb|index|middle|pinky|ring/i.test(n),
  isHand = (n: string) => /hand/i.test(n),
  isFoot = (n: string) => /foot|toe|ball/i.test(n),
  isHead = (n: string) => /head|neck/i.test(n);

/** Float copy of a (possibly quantized) geometry, safe to transform. */
function floats(src: T.BufferGeometry) {
  const g = new T.BufferGeometry();
  for (const [name, a] of Object.entries(src.attributes)) {
    const f = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < a.itemSize; k++)
        f[i * a.itemSize + k] = a.getComponent(i, k);
    g.setAttribute(name, new T.BufferAttribute(f, a.itemSize));
  }
  if (src.index) g.setIndex(src.index.clone());
  return g;
}

/**
 * Drops body triangles hidden under the clothes: fewer triangles, and no
 * skin pushing through cloth when a joint bends hard.
 */
function trim(mesh: T.SkinnedMesh, bones: T.Bone[], keep: RegExp) {
  const g = mesh.geometry,
    si = g.attributes.skinIndex,
    sw = g.attributes.skinWeight,
    idx = g.index!,
    seen = (v: number) => {
      let best = 0;
      for (let k = 1; k < 4; k++)
        if (sw.getComponent(v, k) > sw.getComponent(v, best)) best = k;
      return keep.test(bones[si.getComponent(v, best)].name);
    },
    out: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i),
      b = idx.getX(i + 1),
      c = idx.getX(i + 2);
    if (seen(a) || seen(b) || seen(c)) out.push(a, b, c);
  }
  g.setIndex(out);
}

function load(loader: GLTFLoader, path: string) {
  return loader.loadAsync(path);
}

function bodiesOf(root: T.Object3D) {
  const out: T.SkinnedMesh[] = [];
  root.traverse((o) => {
    if ((o as T.SkinnedMesh).isSkinnedMesh) out.push(o as T.SkinnedMesh);
  });
  return out;
}

/** Clip control shared by both figures. */
export function driver(
  root: T.Group,
  clips: T.AnimationClip[],
  after?: () => void,
) {
  const mixer = new T.AnimationMixer(root),
    map = new Map(clips.map((c) => [c.name, c])),
    actions = new Map(
      clips.map((c) => {
        const a = mixer.clipAction(c);
        a.play();
        a.setEffectiveWeight(0);
        return [c.name, a];
      }),
    );
  const pose = (parts: [string, number, number][]) => {
    for (const a of actions.values()) a.setEffectiveWeight(0);
    // A clip listed twice (a crossfade into the same clip) adds its weights
    // and plays at the time of its heavier entry; the last entry must not
    // overwrite the first, or the figure drops to its bind pose.
    const heaviest = new Map<string, number>();
    for (const [name, t, w] of parts) {
      const a = actions.get(name);
      if (!a || !(w > 0)) continue;
      if (w > (heaviest.get(name) ?? 0)) {
        a.time = Math.min(Math.max(0, t), a.getClip().duration - 1e-4);
        heaviest.set(name, w);
      }
      a.setEffectiveWeight(a.getEffectiveWeight() + w);
    }
    mixer.update(0);
    after?.();
    root.updateMatrixWorld(true);
  };
  return { map, pose };
}

/** A tube along a curve, every point on one bone (saya, cords). */
function tube(
  points: T.Vector3[],
  rx: number,
  ry: number,
  bone: number,
  from = 0,
  to = 1,
) {
  const curve = new T.CatmullRomCurve3(points),
    n = 28,
    up = new T.Vector3(0, 1, 0),
    rings: Ring[] = [];
  for (let k = 0; k <= n; k++) {
    const u = from + ((to - from) * k) / n,
      t = curve.getTangentAt(u),
      y = up.clone().addScaledVector(t, -up.dot(t)).normalize(),
      x = new T.Vector3().crossVectors(y, t);
    rings.push({
      c: curve.getPointAt(u),
      x,
      y,
      at: (a) => [rx * Math.cos(a), ry * Math.sin(a)],
      w: () => new Map([[bone, 1]]),
    });
  }
  return loft(rings, 12, 1, 0.2);
}

export async function makeRonin(
  loader: GLTFLoader,
  tex: Textures,
  texLoader: T.TextureLoader,
  partner = false,
): Promise<Actor> {
  const [gltf, sword] = await Promise.all([
      load(loader, "assets3d/chars/ronin.glb"),
      load(loader, "assets3d/chars/katana.glb"),
    ]),
    root = gltf.scene,
    bodies = bodiesOf(root),
    rig = new Rig(bodies[0]);
  const skin = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
  });
  for (const b of bodies) {
    // Bare fingers with darker knuckles, an indigo tekko over the back of
    // the hand, dark tabi.
    const knuckles = (b.material as T.Material).name === "M_Joints";
    paint(b, rig.skeleton.bones, (n) =>
      isFinger(n)
        ? knuckles
          ? 0x6e4d3e
          : 0x9a735c
        : isHand(n)
          ? 0x262634
          : isFoot(n)
            ? 0x33333a
            : isHead(n)
              ? 0x7a5545
              : 0x1b1a1e,
    );
    trim(b, rig.skeleton.bones, /hand|f_|thumb|head|neck|foot|toe/i);
    b.material = skin;
    b.castShadow = b.receiveShadow = true;
    b.frustumCulled = false;
  }
  // Indigo cotton kimono, charcoal wool hakama, crimson obi, gold cords.
  const kimono = cloth(
      tex,
      "denim_fabric",
      partner ? 0x86443e : 0x45526f,
      {},
      0.2,
    ),
    hakama = cloth(
      tex,
      "poly_wool_herringbone",
      partner ? 0x7b514e : 0x6d635c,
      {},
      0.16,
    ),
    obi = cloth(tex, "crepe_satin", 0x9e1c1e, { roughness: 0.55 }),
    gold = cloth(tex, "crepe_satin", 0xd9b062, {
      roughness: 0.45,
      metalness: 0.25,
    }),
    black = cloth(tex, "crepe_satin", 0x141314, { roughness: 0.5 }),
    white = cloth(tex, "crepe_satin", 0xe6e0d2, { roughness: 0.6 }),
    wrap = cloth(tex, "poly_wool_herringbone", 0x2c2a2b);
  const silk = cloth(tex, "crepe_satin", 0xd7dedb, { roughness: 0.67 }, 0.24);
  // Indigo seigaiha waves and gold piping in bind coordinates. The weave
  // deforms with the fabric instead of sliding along the world-space grid.
  const baseSilk = silk.onBeforeCompile.bind(silk);
  silk.onBeforeCompile = (sh, renderer) => {
    baseSilk(sh, renderer);
    sh.vertexShader =
      "varying vec3 vRest;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vRest=position;",
      );
    sh.fragmentShader =
      "varying vec3 vRest;\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        `
     #include <color_fragment>
     float hem=vRest.y-.104;
     float cuff=.745-abs(vRest.x);
     float h=abs(vRest.x)>.29 && vRest.y>1.05?cuff:hem;
     vec2 clothP=(abs(vRest.x)>.29 && vRest.y>1.05?vec2(vRest.y+vRest.z*.37,h):vec2(atan(vRest.x,vRest.z)*.305,h))*8.;
     float row=floor(clothP.y*2.);
     vec2 cell=vec2(fract(clothP.x+.5*row)-.5,fract(clothP.y*2.)*.5);
     float rad=length(cell);
     float threads=.5+.5*cos(rad*62.832);
     float fade=1.-smoothstep(.11,.36,h);
     float dark=1.-smoothstep(.025,.03,h);
     float gold=1.-smoothstep(.001,.003,min(abs(h-.016),abs(h-.043)));
     vec3 tint=mix(vec3(1.),vec3(.09,.19,.29),fade*(.32+.64*threads)*(1.-smoothstep(.48,.51,rad)));
     tint=mix(tint,vec3(.013,.02,.042),dark);
     tint=mix(tint,vec3(.95,.5,.093),gold);
     diffuseColor.rgb*=tint;
    `,
      );
  };
  silk.customProgramCacheKey = () => "ceremonial-waves";
  const sash = cloth(tex, "crepe_satin", 0x30232a, { roughness: 0.5 });
  const festival: Fit = {
    ...MALE,
    skirt: [
      ...MALE.skirt,
      [0.51, 0.275, 0.212, 0.015, 0.033],
      [0.27, 0.293, 0.227, 0.01, 0.035],
      [0.129, 0.318, 0.24, 0.003, 0.032],
      [0.104, 0.316, 0.24, 0.003, 0.018],
    ],
  };
  rig.wear(kimonoBody(rig, MALE), silk);
  for (const side of ["L", "R"] as const)
    rig.wear(sleeve(rig, MALE, side), silk);
  rig.wear(skirt(rig, festival, 18, 0.06), silk);
  rig.wear(band(rig, 1.108, 0.996, 0.19, 0.161, 0.005), sash);
  // Close-fitting training robes share the same rig and make knee and
  // elbow silhouettes readable during the martial arts exhibition.
  const fittedTop = cloth(
      tex,
      "denim_fabric",
      partner ? 0x91453c : 0x405b7d,
      {},
      0.2,
    ),
    fittedPants = cloth(
      tex,
      "poly_wool_herringbone",
      partner ? 0x63504e : 0x414652,
      {},
      0.16,
    );
  // Embroidered hems stay in bind coordinates while the silk deforms.
  for (const [material, legs] of [
    [kimono, false],
    [fittedTop, false],
    [hakama, true],
    [fittedPants, true],
  ] as const) {
    const original = material.onBeforeCompile.bind(material);
    material.onBeforeCompile = (shader, renderer) => {
      original(shader, renderer);
      shader.vertexShader =
        "varying vec3 vTailor;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n vTailor=position;",
        );
      shader.fragmentShader =
        "varying vec3 vTailor;\n" +
        shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `
       #include <emissivemap_fragment>
       vec2 plane=vTailor.xy;
       bool arm=abs(plane.x)>.245 && plane.y>1.06;
       float seam=${legs ? "abs(plane.y-.146)" : "arm?.746-abs(plane.x):abs(plane.y-1.105)"};
       vec2 thread=vec2(arm?vTailor.z+plane.y:plane.x+vTailor.z*.4,seam);
       vec2 stitch=fract(vec2(thread.x+thread.y,thread.x-thread.y)*11.)-.5;
       float edge=min(abs(seam-.025),abs(seam-.058));
       float trim=1.-smoothstep(.002,.005+fwidth(edge),edge);
       float weave=1.-smoothstep(.035,.092,abs(length(stitch)-.32));
       float jacquard=weave*(.008+.17*(1.-smoothstep(.044,.148,seam)));
       float badge=0.;
       ${
         legs
           ? ""
           : `
       if(vTailor.z<-.095 && !arm){
         vec2 mon=plane-vec2(0.,1.344);
         float circle=length(mon);
         float peaks=max(abs(mon.x)-.057,abs(abs(mon.x)*.95+mon.y-.025));
         badge=1.-smoothstep(.002,.006,min(abs(circle-.077),min(abs(circle-.067),peaks)));
         badge=max(badge,1.-smoothstep(.014,.017,length(mon-vec2(0.,.023))));
       }
       `
       }
       float embroidery=max(badge,max(trim*.46,jacquard));
       totalEmissiveRadiance+=vec3(.73,.355,.086)*embroidery;
       `,
        );
    };
    material.customProgramCacheKey = () => "brocade-" + legs;
  }
  const fitted: Fit = {
    ...MALE,
    sleeve: MALE.sleeve.map(([d, r]) => [
      d,
      Math.min(r, d > 0.57 ? 0.073 : 0.094),
      0.008,
    ]),
    skirt: MALE.skirt.filter(([y]) => y >= 0.9),
  };
  fitted.skirt = [...fitted.skirt, [0.855, 0.192, 0.151, 0, 0.004]];
  rig.wear(kimonoBody(rig, fitted), fittedTop);
  for (const side of ["L", "R"] as const) {
    rig.wear(sleeve(rig, fitted, side), fittedTop);
    rig.wear(
      trouser(
        rig,
        [
          [0.9, 0.089, 0.126, 0.002],
          ...LEGS.map(([y, x, r, d]) => [y, x, Math.min(r, 0.117), d * 0.45]),
        ],
        side,
      ),
      fittedPants,
    );
  }
  rig.wear(skirt(rig, fitted, 12), fittedTop);
  rig.wear(kimonoBody(rig, MALE), kimono);
  // Shorter cuffs leave space for lacquered bracers.
  const field: Fit = {
    ...MALE,
    sleeve: [
      [0.13, 0.1, 0],
      [0.255, 0.109, 0.01],
      [0.34, 0.115, 0.024],
      [0.44, 0.096, 0.021],
      [0.51, 0.092, 0.012],
      [0.63, 0.082, 0.008],
      [0.744, 0.073, 0.008],
    ],
  };
  for (const side of ["L", "R"] as const)
    rig.wear(sleeve(rig, field, side), kimono);
  rig.wear(skirt(rig, MALE, 14, 0.06), hakama);
  rig.wear(trouser(rig, LEGS, "L"), hakama);
  rig.wear(trouser(rig, LEGS, "R"), hakama);
  rig.wear(band(rig, 1.108, 0.996, 0.19, 0.161, 0.005), obi);
  rig.wear(band(rig, 1.081, 1.069, 0.196, 0.167, 0.005), gold);
  rig.wear(band(rig, 1.03, 1.018, 0.196, 0.166, 0.005), gold);
  const neck: [number, number, number, number] = [1.515, 0.106, 0.098, -0.032];
  rig.wear(collar(rig, MALE, 1, neck, 1.0, -0.021, 0.021, 0.0045), black);
  rig.wear(collar(rig, MALE, 1, neck, 1.0, -0.031, -0.014, 0.003), white);
  rig.wear(headWrap(rig, MALE.head), wrap);

  // Kasa on the crown, cords under the chin.
  const head = rig.i("head"),
    hat = kasa(0.31, 0.15);
  hat.translate(0, 1.857, 0.006);
  const straw = new T.MeshStandardMaterial({
    ...tex("tatami_mat", [5, 2]),
    color: 0x986f42,
    side: T.DoubleSide,
  });
  rig.wear(rigid(hat, head), straw);
  // A tied hood extends under the hat. The brows and the front of the
  // face remain clear while the back follows the head during rolls.
  const hood = new T.MeshStandardMaterial({
    color: 0x1d1920,
    roughness: 0.86,
    side: T.DoubleSide,
  });
  const wrapBack = new T.SphereGeometry(
    1,
    28,
    14,
    Math.PI * 0.88,
    Math.PI * 1.24,
    0.11,
    2.46,
  )
    .scale(0.104, 0.157, 0.142)
    .translate(0, 1.694, 0.006);
  rig.wear(rigid(wrapBack, head), hood);
  rig.wear(
    rigid(
      new T.TorusGeometry(0.106, 0.012, 6, 28, Math.PI * 1.18)
        .rotateX(Math.PI / 2)
        .rotateY(Math.PI * 0.09)
        .scale(1, 1, 1.27)
        .translate(0, 1.715, 0.006)
        .rotateY(Math.PI),
      head,
    ),
    hood,
  );
  const midnight = new T.MeshStandardMaterial({
    ...tex("tatami_mat", [7, 2]),
    color: 0x29242a,
    side: T.DoubleSide,
  });
  const inlay = new T.MeshStandardMaterial({
    color: 0xb99b66,
    metalness: 0.48,
    roughness: 0.46,
  });
  for (const r of [0.071, 0.275, 0.284]) {
    const h = 1.877 - 0.113 * Math.pow(r / 0.323, 0.88) - (0.012 * r) / 0.323;
    rig.wear(
      rigid(
        new T.TorusGeometry(r, 0.0028, 4, 64)
          .rotateX(Math.PI / 2)
          .translate(0, h, 0.006),
        head,
      ),
      inlay,
    );
  }
  const halo = new T.MeshBasicMaterial({ color: new T.Color(1.4, 2, 2.7) });
  rig.wear(
    rigid(kasa(0.323, 0.113).translate(0, 1.857, 0.006), head),
    midnight,
  );
  rig.wear(
    rigid(
      new T.TorusGeometry(0.325, 0.008, 5, 64)
        .rotateX(Math.PI / 2)
        .translate(0, 1.746, 0.006),
      head,
    ),
    halo,
  );

  for (const s of [1, -1])
    rig.wear(
      tube(
        [
          new T.Vector3(0.1 * s, 1.722, -0.005),
          new T.Vector3(0.088 * s, 1.63, 0.035),
          new T.Vector3(0.055 * s, 1.56, 0.08),
          new T.Vector3(0.004 * s, 1.538, 0.098),
        ],
        0.0035,
        0.0035,
        head,
      ),
      gold,
    );

  // Katana in the right hand: guard at the thumb, edge down, tip forward.
  let blade: T.Mesh | undefined;
  sword.scene.traverse((o) => {
    if (!blade && (o as T.Mesh).isMesh) blade = o as T.Mesh;
  });
  sword.scene.updateMatrixWorld(true);
  // Quantized mesh: its node holds the scale back to centimetres, and its
  // int16 attributes would clamp if transformed in place.
  const bg = floats(blade!.geometry).applyMatrix4(blade!.matrixWorld),
    grip = new T.Vector3(-0.815, 1.415, -0.06);
  bg.scale(0.01, 0.01, 0.01);
  bg.rotateX(Math.PI / 2);
  bg.translate(grip.x, grip.y, grip.z + 0.31);
  const steel = (n: string, colour = false) => {
    const t = texLoader.load(`assets3d/chars/katana_${n}.webp`);
    if (colour) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const katana = new T.MeshStandardMaterial({
    map: steel("diff", true),
    normalMap: steel("nor"),
    roughnessMap: steel("rough"),
    metalnessMap: steel("metal"),
    metalness: 1,
    roughness: 1,
    envMapIntensity: 1.6,
  });
  rig.wear(rigid(bg, rig.i("hand.R")), katana);
  // Sheathed: only the hilt shows, out of the saya's mouth, edge up.
  const hilt = floats(blade!.geometry).applyMatrix4(blade!.matrixWorld),
    keep: number[] = [],
    hp = hilt.attributes.position,
    // The converted katana has no index: triangles are vertex triples.
    hi =
      hilt.index ??
      new T.BufferAttribute(
        Uint32Array.from({ length: hp.count }, (_, i) => i),
        1,
      );
  for (let i = 0; i < hi.count; i += 3)
    if ([0, 1, 2].every((k) => hp.getY(hi.getX(i + k)) < -22.5))
      keep.push(hi.getX(i), hi.getX(i + 1), hi.getX(i + 2));
  hilt.setIndex(keep);
  hilt.scale(0.01, 0.01, 0.01);
  // Blade tip and guard in bind space, for the slash trail.
  const tipBind = new T.Vector3(grip.x, grip.y - 0.03, grip.z + 0.31 + 0.54),
    guardBind = new T.Vector3(grip.x, grip.y, grip.z + 0.31 - 0.2),
    hand = rig.skeleton.bones[rig.i("hand.R")],
    handInv = rig.skeleton.boneInverses[rig.i("hand.R")],
    bodyBind = rig.bindW;

  // Black lacquer saya through the obi on the left hip.
  const lacquer = new T.MeshStandardMaterial({
      ...tex("lacquered_cherry_wood"),
      color: 0x121012,
      roughness: 0.35,
      side: T.DoubleSide,
    }),
    brass = new T.MeshStandardMaterial({
      color: 0xc39a4a,
      metalness: 0.9,
      roughness: 0.35,
    }),
    hips = rig.i("hips"),
    path = [
      new T.Vector3(0.11, 1.035, 0.172),
      new T.Vector3(0.19, 0.995, 0.03),
      new T.Vector3(0.232, 0.93, -0.2),
      new T.Vector3(0.262, 0.865, -0.47),
      new T.Vector3(0.27, 0.842, -0.56),
    ];
  const into = path[1].clone().sub(path[0]).normalize(),
    edge = new T.Vector3(0, 1, 0).addScaledVector(into, -into.y).normalize(),
    side = new T.Vector3().crossVectors(into, edge);
  hilt.applyMatrix4(
    new T.Matrix4()
      .makeBasis(side, into, edge)
      .setPosition(path[0].clone().addScaledVector(into, 0.23)),
  );
  const sheathed = katana.clone();
  rig.wear(rigid(hilt, hips), sheathed);
  rig.wear(tube(path, 0.0125, 0.0185, hips, 0, 0.965), lacquer);
  rig.wear(tube(path, 0.0142, 0.0205, hips, 0.955, 1), brass);
  rig.wear(tube(path, 0.0142, 0.0205, hips, 0, 0.03), brass);
  const plates = new T.MeshStandardMaterial({
    color: partner ? 0x701f20 : 0x1c3142,
    roughness: 0.31,
    metalness: 0.45,
    side: T.DoubleSide,
  });
  const piping = new T.MeshStandardMaterial({
    color: 0xbf8038,
    metalness: 0.44,
    roughness: 0.31,
    emissive: 0x281407,
  });
  for (const side of ["L", "R"] as const) {
    const arm = rig.at("arm." + side),
      sign = side === "L" ? 1 : -1;
    const ring = (
      x: number,
      r: number,
      w: number,
      part: string,
      mat: T.Material,
    ) => {
      const g = new T.CylinderGeometry(r, r * 0.986, w, 16, 1, true)
        .rotateZ((-sign * Math.PI) / 2)
        .scale(1, 1, 0.9)
        .translate(sign * x, arm.y, arm.z);
      rig.wear(rigid(g, rig.i(part + "." + side)), mat);
    };
    for (let k = 0; k < 4; k++) {
      const x = 0.55 + k * 0.048,
        rad = 0.099 - k * 0.006;
      ring(x, rad, 0.049, "fore", plates);
      ring(x + 0.018, rad + 0.002, 0.006, "fore", piping);
    }
    for (let k = 0; k < 3; k++) {
      const x = 0.239 + k * 0.048,
        rad = 0.13 + 0.004 * k;
      ring(x, rad, 0.048, "arm", plates);
      ring(x + 0.018, rad + 0.002, 0.007, "arm", piping);
    }
  }
  for (const radius of [0.062, 0.272, 0.289, 0.309]) {
    const y =
      1.877 - 0.15 * Math.pow(radius / 0.31, 0.88) - (0.012 * radius) / 0.31;
    rig.wear(
      rigid(
        new T.TorusGeometry(radius, 0.004, 4, 56)
          .rotateX(Math.PI / 2)
          .translate(0, y, 0.006),
        head,
      ),
      radius === 0.289 ? plates : piping,
    );
  }
  const worn = rig.done(),
    drawn = worn.get(katana)!,
    held = worn.get(sheathed)!,
    leftHand = rig.rested(/^DEF-(f_|thumb).*L$/),
    rightHand = rig.rested(/^DEF-(f_|thumb).*R$/);
  const travel = [kimono, hakama, obi, straw, plates, piping].flatMap(
    (m) => worn.get(m)!,
  );
  const ritual = [silk, sash, midnight, halo, inlay].flatMap(
    (m) => worn.get(m)!,
  );
  const trainingClothes = [...worn.get(fittedTop)!, ...worn.get(fittedPants)!];
  for (const m of trainingClothes) m.visible = false;
  const ceremonial = (on: boolean) => {
    for (const m of travel) m.visible = !on;
    for (const m of ritual) m.visible = on;
  };
  for (const m of worn.get(halo)!) {
    m.castShadow = false;
    m.layers.set(1);
  }
  ceremonial(false);
  const headJoint = rig.skeleton.bones[head],
    leftJoint = rig.skeleton.bones[rig.i("hand.L")];
  // 0 = calm (sword sheathed, hands loose), 1 = on guard (sword drawn).
  let combat = 1,
    training = false;
  const martial = martialRig(root, rig);

  const clips = gltf.animations.map(
      (c) =>
        new T.AnimationClip(
          c.name,
          c.duration,
          c.tracks.filter((t) => !t.name.endsWith(".scale")),
        ),
    ),
    { map, pose } = driver(root, clips, () => {
      // Loose fingers: the free hand always, the sword hand when calm.
      for (const [b, q] of leftHand) b.quaternion.slerp(q, 0.55);
      for (const [b, q] of rightHand) b.quaternion.slerp(q, 0.6 * (1 - combat));
      for (const mesh of drawn) mesh.visible = !training && combat >= 0.5;
      for (const mesh of held) mesh.visible = !training && combat < 0.5;
    }),
    m = new T.Matrix4();
  return {
    root,
    clips: map,
    pose: (parts) => {
      martial.finish();
      pose(parts);
    },
    martial: (p, blend, grip) => {
      martial.apply(p, blend, grip);
    },
    training: (on) => {
      training = on;
      for (const m of trainingClothes) m.visible = on;
      for (const m of [...worn.get(kimono)!, ...worn.get(hakama)!])
        m.visible = !on;
      for (const m of [
        ...drawn,
        ...held,
        ...worn.get(lacquer)!,
        ...worn.get(brass)!,
      ])
        m.visible = !on;
      for (const m of worn.get(straw)!) m.visible = true;
      if (!on) {
        martial.finish();
        for (const mesh of drawn) mesh.visible = combat >= 0.5;
        for (const mesh of held) mesh.visible = combat < 0.5;
      }
    },
    tick: () => {},
    ceremonial,
    anchors: (brim, left, right) => {
      m.multiplyMatrices(
        headJoint.matrixWorld,
        rig.skeleton.boneInverses[head],
      ).multiply(bodyBind);
      brim.set(0, 1.746, 0.006).applyMatrix4(m);
      left.setFromMatrixPosition(leftJoint.matrixWorld);
      right.setFromMatrixPosition(hand.matrixWorld);
    },
    jointPoints: (names) =>
      names.map((name) =>
        rig.skeleton.bones[rig.i(name)].getWorldPosition(new T.Vector3()),
      ),
    stance: (w) => {
      combat = w;
    },
    blade: (tip, guard) => {
      // metres in the rest pose → bone → world, as skinning does it
      m.multiplyMatrices(hand.matrixWorld, handInv).multiply(bodyBind);
      tip.copy(tipBind).applyMatrix4(m);
      guard.copy(guardBind).applyMatrix4(m);
    },
  };
}

/** Spirit look: cool rim light, a burning dissolve below the knees. */
type SpiritUniforms = {
  uTime: { value: number };
  uFlash: { value: number };
  uGone: { value: number };
};

function spectral(
  m: T.MeshStandardMaterial,
  u: SpiritUniforms,
  fade: [number, number],
  rim: number,
) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBind;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n\tvBind = position;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vBind;
uniform float uTime;
uniform float uFlash;
uniform float uGone;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
\tvec3 q = vBind * vec3(13.0, 9.0, 13.0) + vec3(0.0, uTime * 0.55, uTime * 0.2);
\tfloat n = vn(q) * 0.62 + vn(q * 2.7) * 0.38;
\tfloat keep = smoothstep(${fade[0].toFixed(3)}, ${fade[1].toFixed(3)}, vBind.y) - uGone * 1.15;
\tif (n > keep) discard;
\tfloat edge = 1.0 - smoothstep(0.0, 0.07, keep - n);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
\tfloat fres = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.4);
\ttotalEmissiveRadiance += vec3(0.62, 0.85, 1.0) * (fres * ${rim.toFixed(2)} + edge * 1.2 + uFlash * (0.12 + fres * 0.6));`,
      );
  };
  m.customProgramCacheKey = () => "spectral" + fade.join() + rim;
  return m;
}

/** Additive fresnel shell a centimetre outside the spirit's cloth. */
function auraMaterial(u: SpiritUniforms) {
  return new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.FrontSide,
    vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vV; varying float vY;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  transformed += normalize(objectNormal) * 0.016;
  vY = position.y;
  vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
  vN = normalize(normalMatrix * objectNormal);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `uniform float uTime; uniform float uFlash; uniform float uGone; varying vec3 vN; varying vec3 vV; varying float vY;
void main() {
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float flick = 0.85 + 0.15 * sin(uTime * 3.1 + vY * 9.0);
  float fade = smoothstep(0.2, 0.75, vY);
  gl_FragColor = vec4(vec3(0.45, 0.75, 1.0) * f * flick * fade * (0.5 + uFlash * 0.45) * (1.0 - uGone), 1.0);
}`,
  });
}

/** Strands painted on a canvas: alpha-tested hair cards. */
function hairTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const g = c.getContext("2d")!,
    rand = mulberry(3);
  for (let i = 0; i < 200; i++) {
    const x = rand() * 128,
      l = 0.55 + rand() * 0.45,
      v = 14 + Math.floor(rand() * 40);
    g.strokeStyle = `rgba(${v},${v},${v + 10},${0.6 + rand() * 0.4})`;
    g.lineWidth = 0.7 + rand() * 1.2;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(
      x + (rand() - 0.5) * 8,
      80,
      x + (rand() - 0.5) * 12,
      170,
      x + (rand() - 0.5) * 16,
      256 * l,
    );
    g.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export async function makeYurei(
  loader: GLTFLoader,
  tex: Textures,
): Promise<Actor> {
  const [gltf, lib] = await Promise.all([
      load(loader, "assets3d/chars/yurei.glb"),
      load(loader, "assets3d/chars/roh.glb"),
    ]),
    root = gltf.scene,
    bodies = bodiesOf(root),
    rig = new Rig(bodies[0]),
    u: SpiritUniforms = {
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uGone: { value: 0 },
    };
  // Robes fade from the knee down: the dead have no feet.
  const fade: [number, number] = [0.14, 0.66],
    body = spectral(
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
      u,
      fade,
      0.55,
    );
  for (const b of bodies) {
    paint(b, rig.skeleton.bones, (n) =>
      isFinger(n) || isHand(n)
        ? 0xb9c6d2
        : isHead(n) || isFoot(n)
          ? 0xb4c0cc
          : 0xa9b6c4,
    );
    trim(
      b,
      rig.skeleton.bones,
      /hand|index|middle|pinky|ring|thumb|head|neck|lowerarm/i,
    );
    b.material = body;
    b.castShadow = true;
    b.frustumCulled = false;
  }
  const robe = spectral(
      cloth(tex, "rough_linen", 0xe4eaf0, { roughness: 0.9 }),
      u,
      fade,
      0.5,
    ),
    sash = spectral(
      cloth(tex, "rough_linen", 0xb9c2cc, { roughness: 0.9 }),
      u,
      fade,
      0.35,
    ),
    aura = auraMaterial(u),
    garments: T.BufferGeometry[] = [
      kimonoBody(rig, FEMALE),
      sleeve(rig, FEMALE, "L"),
      sleeve(rig, FEMALE, "R"),
      skirt(rig, FEMALE, 8),
    ];
  for (const g of garments) {
    rig.wear(g, robe);
    rig.wear(g, aura);
  }
  rig.wear(band(rig, 1.075, 1.005, 0.184, 0.155, 0.004), sash);
  // Burial robes close right over left.
  const neck: [number, number, number, number] = [1.51, 0.098, 0.088, -0.02];
  rig.wear(collar(rig, FEMALE, -1, neck, 1.01, -0.02, 0.02, 0.004), sash);
  // Hair: a dark cap and long strands over the face.
  // Hair, cap and brow paper only dissolve when the whole spirit goes.
  const whole = (m: T.MeshStandardMaterial, rim = 0) =>
    spectral(m, u, [-2, -1], rim);
  const strands = whole(
    new T.MeshStandardMaterial({
      map: hairTexture(),
      color: 0x24222a,
      alphaTest: 0.5,
      roughness: 0.82,
      envMapIntensity: 0.25,
      side: T.DoubleSide,
    }),
  );
  rig.wear(
    headWrap(rig, FEMALE.head),
    whole(
      new T.MeshStandardMaterial({
        color: 0x0d0c10,
        roughness: 0.92,
        envMapIntensity: 0.15,
        side: T.DoubleSide,
      }),
      0.25,
    ),
  );
  rig.wear(hair(rig, FEMALE, 96), strands);
  // Hitai-kakushi: the white paper triangle on the brow of the dead.
  const tri = new T.BufferGeometry().setFromPoints([
    new T.Vector3(-0.036, 1.768, 0.152),
    new T.Vector3(0.036, 1.768, 0.152),
    new T.Vector3(0, 1.716, 0.166),
  ]);
  tri.computeVertexNormals();
  rig.wear(
    rigid(tri, rig.i("head")),
    whole(
      new T.MeshStandardMaterial({
        color: 0xf2f0e8,
        emissive: 0x6f8396,
        emissiveIntensity: 0.6,
        side: T.DoubleSide,
      }),
    ),
  );
  // Out in front of her, not on her: a light on the robe burns white.
  const light = new T.PointLight(0x9fd8ff, 3.2, 6, 1.2);
  light.position.set(0, 1.75, 0.85);
  root.add(light);
  // Her clips come from the male UAL 2 rig: keep rotations and the pelvis
  // height, not his bone lengths.
  const clips = lib.animations.map(
      (c) =>
        new T.AnimationClip(
          c.name,
          c.duration,
          c.tracks.filter(
            (t) =>
              t.name.endsWith(".quaternion") || t.name === "pelvis.position",
          ),
        ),
    ),
    // The zombie clips hunch the back and bow the head; a yurei stands
    // nearly upright and hangs her head behind her hair.
    calm = rig.calm([
      ["head", 0.6],
      ["neck", 0.6],
      ["spine3", 0.5],
      ["spine2", 0.4],
      ["spine1", 0.3],
    ]);
  rig.done();
  const { map, pose } = driver(root, clips, calm);
  return {
    root,
    clips: map,
    pose,
    light,
    tick: (t, flash = 0, gone = 0) => {
      u.uTime.value = t;
      u.uFlash.value = flash;
      u.uGone.value = gone;
    },
  };
}
