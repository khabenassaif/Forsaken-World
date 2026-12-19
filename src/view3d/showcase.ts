import { rainInk } from "./cascade";
import {
  sampleInk,
  baselinePitch,
  bindWeave,
  follow,
  turnToward,
} from "./veil";
import { stormHud } from "./stormHud";
import { signs } from "./stormIcons";
import { stormMenu } from "./stormMenu";
import { stormSound } from "./stormSound";
import { monsoon, rainStone, sashRibbon } from "./monsoon";
import { waypoint, clearPath, solids } from "./navigation";
import { pattern } from "./duel";
import { releasePose, tourCue, spiritFlight } from "./spiritFlight";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeRonin, makeYurei, type Actor } from "./actors";
import {
  OVERLAY,
  ViewPass,
  markFigure,
  markKind,
  type Kind,
  glyphAtlas,
  grassStrokes,
  leafLetters,
  lettersMaterial,
} from "./ascii";
import {
  cedarRidge,
  pathX,
  paving,
  shrineLights,
  silverGrass,
} from "./approach";
import { AMBIENT, FIREFLIES, SPIRITS, particles, pulse } from "./glyphFx";
import { mulberry } from "./garb";
import { ishidoro, torii } from "./props";
import { supports3d } from "./support";
import { aura } from "./aura";
import { echoes } from "./echoes";
import { telaga, MIRROR, framing } from "./telaga";
import { elementFx, elementOf, elements } from "./elementFx";
import { controls } from "./controls";
import {
  routines,
  routineById,
  sampleRoutine,
  performancePose,
  crossedImpact,
} from "./martial";
import { martialControls } from "./martialControls";
import { textures } from "./textures";
import { courtyard, COURT_SOLIDS } from "./courtyard";
import { resetVitals, spend, recover, strikeResult } from "./duel";
import { pose as martialPose } from "./martial";

/**
 * Tahap 1A showcase corner (PRD revisi 2): a moonlit shrine path where the
 * Ronin meets one yurei under a torii, beside a lit stone lantern. Time is
 * a pure input (window.__fw.set) so stills and motion are reproducible.
 */
const q = new URLSearchParams(location.search);
// ?q=low: no bloom, no shadows, sparse grass (PRD v3 budget for weak GPUs).
const storm =
  (q.get("place") ?? document.documentElement.dataset.place) === "storm";
const LOW =
  q.get("q") === "low" ||
  (storm && !q.has("q") && matchMedia("(pointer:coarse)").matches);
const LOOP = 9;
// Ronin swing: 3.4 s into the loop; the blade meets the spirit at HIT.
const SWING = 3.4,
  // Blade tip peaks at 56 m/s 0.42 s into Sword_Attack: contact just after.
  HIT = SWING + 0.44,
  // Hitstop: the figures hold for 70 ms at contact, the world keeps going.
  STOP = 0.07;
const warp = (t: number) =>
  t < HIT ? t : t < HIT + STOP ? HIT + (t - HIT) * 0.12 : t - STOP * 0.88;

/** Gentle ground: flat clearing, rising banks toward the woods. */
function noise2(x: number, z: number) {
  const s = (a: number, b: number) => {
    const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz,
    u = fx * fx * (3 - 2 * fx),
    v = fz * fz * (3 - 2 * fz);
  return (
    (s(ix, iz) * (1 - u) + s(ix + 1, iz) * u) * (1 - v) +
    (s(ix, iz + 1) * (1 - u) + s(ix + 1, iz + 1) * u) * v
  );
}
function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function height(x: number, z: number) {
  const r = Math.hypot(x * 0.9, z + 2),
    bank = smooth(6, 16, r),
    roll = noise2(x * 0.18, z * 0.18) * 0.7 + noise2(x * 0.5, z * 0.5) * 0.18;
  return bank * (roll * 1.6 + smooth(10, 22, r) * 2.4) + roll * 0.08 - 0.05;
}

/**
 * A cluster of maple leaves on a transparent card: five pointed, toothed
 * lobes, veins, and a red gradient from stem to tip per leaf.
 */
function mapleCluster() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!,
    rand = mulberry(21),
    grads = [
      ["#4a0a0b", "#9c1b14"],
      ["#62100e", "#c32f1a"],
      ["#7a160e", "#de5a20"],
      ["#560c0c", "#b2241c"],
      ["#8c2a0c", "#e8893a"],
    ];
  const leaf = (x: number, y: number, r: number, rot: number, k: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2,
        // five lobes, the bottom one cut short for the stem
        lobes = Math.pow(Math.abs(Math.cos(2.5 * a)), 0.7),
        stem = 1 - 0.55 * Math.pow(Math.max(0, Math.cos(a - Math.PI / 2)), 6),
        teeth = 1 + 0.07 * Math.abs(Math.sin(a * 22)),
        rr = r * (0.38 + 0.62 * lobes) * stem * teeth;
      const px = Math.sin(a) * rr,
        py = -Math.cos(a) * rr;
      if (i) g.lineTo(px, py);
      else g.moveTo(px, py);
    }
    g.closePath();
    const [base, tip] = grads[k % grads.length],
      fill = g.createRadialGradient(0, r * 0.25, r * 0.05, 0, 0, r * 1.05);
    fill.addColorStop(0, base);
    fill.addColorStop(1, tip);
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = "rgba(40,6,8,0.55)";
    g.lineWidth = Math.max(0.8, r * 0.035);
    for (let v = 0; v < 5; v++) {
      const a = (v / 5) * Math.PI * 2;
      g.beginPath();
      g.moveTo(0, r * 0.2);
      g.lineTo(Math.sin(a) * r * 0.85, -Math.cos(a) * r * 0.85);
      g.stroke();
    }
    g.restore();
  };
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2,
      d = Math.sqrt(rand()) * 175;
    leaf(
      256 + Math.cos(a) * d,
      256 + Math.sin(a) * d,
      24 + rand() * 20,
      rand() * 6.3,
      i,
    );
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Play HUD: design tokens from src/tokens.css (gold, spirit, muted, line). */
const HUD_CSS = `
@font-face{font-family:Plex;src:url(ibm-plex-mono.woff2)}
@font-face{font-family:Cinzel;src:url(cinzel.woff2)}
.hud{position:fixed;inset:0;pointer-events:none;font-family:Plex,ui-monospace,monospace;color:#f2ede6;text-shadow:0 1px 3px #000}
.hud .where{position:absolute;left:max(20px,env(safe-area-inset-left));top:max(18px,env(safe-area-inset-top));padding-left:12px;border-left:2px solid #e0b567;display:flex;flex-direction:column;gap:2px}
.hud .small{font-size:14px;letter-spacing:.24em;text-transform:uppercase;color:#b9aea3}
.hud .name{font-family:Cinzel,serif;font-size:clamp(24px,2.3vw,30px);color:#e0b567;letter-spacing:.06em}
.hud .foe{position:absolute;left:50%;top:max(10px,env(safe-area-inset-top));transform:translate(-50%,-6px);display:flex;flex-direction:column;align-items:center;gap:7px;padding:8px 48px 10px;background:radial-gradient(closest-side,rgba(14,12,13,.72),rgba(14,12,13,0));opacity:0;transition:opacity .35s,transform .35s}
.hud .foe.on{opacity:1;transform:translate(-50%,0)}
.hud .label{font-family:Cinzel,serif;font-size:20px;color:#9fd8ff;letter-spacing:.16em}
.hud .pips{display:flex;gap:15px}
.hud .pips i{width:11px;height:11px;transform:rotate(45deg);background:#9fd8ff;box-shadow:0 0 10px #9fd8ff;transition:background .25s,box-shadow .25s}
.hud .pips i.spent{background:#261f20;box-shadow:inset 0 0 0 1px #4a3c3a}
.hud .pips i.crack{animation:crack .45s ease-out}
@keyframes crack{0%{transform:rotate(45deg) scale(1.9);background:#fff;box-shadow:0 0 18px #fff}100%{transform:rotate(45deg) scale(1)}}
.hud .note{font-size:14px;letter-spacing:.18em;text-transform:uppercase;color:#b9aea3}
.hud .mode{position:absolute;right:max(20px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));pointer-events:auto;display:flex;padding:0;border:1px solid #4a3c3a;background:rgba(14,12,13,.72);color:inherit;font:inherit;font-size:14px;letter-spacing:.16em;cursor:pointer}
@media (max-width:600px){.hud .small,.hud .note{font-size:12px}.hud .label{font-size:17px}.hud .name{font-size:22px}.hud .foe{left:auto;right:max(12px,env(safe-area-inset-right));align-items:flex-end;padding:8px 12px 10px;transform:translateY(-6px)}.hud .foe.on{transform:none}}
.hud .vitals{position:absolute;left:var(--pad,20px);top:135px;display:grid;gap:6px;width:min(205px,43vw);padding:10px 12px;background:linear-gradient(90deg,#0b1118d9,#0b11187d);border-left:2px solid #d8bd87;font-size:11px;letter-spacing:.04em}
.hud .vitals[hidden],.hud .retry[hidden],.hud .minimap[hidden]{display:none}
.hud .meter{display:grid;grid-template-columns:43px 1fr;align-items:center;gap:6px}
.hud .rail{height:8px;background:#33313b;border:1px solid #645a50;overflow:hidden}
.hud .rail i{display:block;width:100%;height:100%;background:linear-gradient(90deg,#9c493a,#eeb17a);transition:width .12s}
.hud .stamina .rail i{background:linear-gradient(90deg,#4c8c7b,#badb9e)}
.hud .wave{color:#dec797}.hud .feedback{min-height:1.1em;color:#dfe9ed;letter-spacing:0}
.hud .retry{pointer-events:auto;min-height:44px;background:#d7bb89;color:#171411;border:0;text-shadow:none}
.hud .minimap{position:absolute;right:var(--pad,20px);top:90px;width:115px;height:115px;background:#101720b5;border:1px solid #b99d695c;border-radius:50%;overflow:hidden}
.hud .minimap canvas{position:static;width:100%;height:100%;display:block}
.hud.lake .vitals,.hud.lake .minimap,.hud.dojo .vitals,.hud.dojo .minimap{display:none!important}
@media(max-width:720px){.hud .minimap{display:none}.hud .vitals{top:118px;padding:6px 8px;gap:4px;width:min(160px,42vw);font-size:10px}.hud .meter{grid-template-columns:39px 1fr}}
@media(max-height:525px){.hud .vitals{top:108px;width:140px;padding:6px 8px}.hud .minimap{top:65px;width:85px;height:85px}}
@media (prefers-reduced-motion: reduce){.hud .foe,.hud .pips i{transition:none}.hud .pips i.crack{animation:none}}
`;

/** Merges a prop's meshes per material: one draw call per material. */
function bake(group: T.Group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(),
    byMat = new Map<T.Material, T.BufferGeometry[]>(),
    drop: T.Mesh[] = [];
  group.traverse((o) => {
    const m = o as T.Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return;
    let g = m.geometry
      .clone()
      .applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes))
      if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv)
      g.setAttribute(
        "uv",
        new T.BufferAttribute(
          new Float32Array(g.attributes.position.count * 2),
          2,
        ),
      );
    const list = byMat.get(m.material) ?? [];
    list.push(g);
    byMat.set(m.material, list);
    drop.push(m);
  });
  for (const m of drop) m.removeFromParent();
  for (const [mat, list] of byMat) {
    const merged = mergeGeometries(list);
    for (const g of merged ? [merged] : list) {
      const mesh = new T.Mesh(g, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}

async function build() {
  const sound = storm ? stormSound() : null;
  let surface: ReturnType<typeof stormHud> | undefined;
  let menu: ReturnType<typeof stormMenu> | undefined,
    introT = 0;
  const renderer = new T.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, storm && LOW ? 1 : 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = !LOW;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  // The view pass asks for the shadow map once a frame (two draws in ASCII).
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  renderer.info.autoReset = false;
  document.body.append(renderer.domElement);

  const scene = new T.Scene();
  // Lifted haze: the far woods glow instead of going black (1A+ fix 2).
  const fogColour = new T.Color(0x24375b);
  scene.fog = new T.FogExp2(fogColour, 0.04);
  const studio = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.04).texture;
  studio.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.16;

  const texLoader = new T.TextureLoader(),
    tex = textures(texLoader),
    gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

  // ---- light: cold moon key behind the gate, cool fill from the camera
  // side, a rim behind the figures, the lantern warm (PRD v3 lighting).
  const moonDir = new T.Vector3(-0.15, 0.42, -0.95).normalize();
  scene.add(new T.HemisphereLight(0x5a6aa6, 0x2a1d12, 1.0));
  const moon = new T.DirectionalLight(0xa9bcff, 2.7);
  moon.position.copy(moonDir).multiplyScalar(30);
  moon.castShadow = true;
  // The one shadowed light: 1024 px, its box follows the play (v3 budget).
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 5,
    far: 70,
  });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.035;
  scene.add(moon, moon.target);
  const focus = (x: number, z: number) => {
    moon.target.position.set(x, 0, z);
    moon.position.copy(moonDir).multiplyScalar(30).add(moon.target.position);
  };
  const fill = new T.DirectionalLight(0xc9d4ff, 0.85);
  fill.position.set(6, 5, 11);
  scene.add(fill);
  const rim = new T.DirectionalLight(0x9fc0ff, 1.5);
  rim.position.set(3, 2.4, -10);
  scene.add(rim);

  // ---- sky: gradient, moon disc and halo, stars, thin cloud bands
  const sky = new T.Mesh(
    new T.SphereGeometry(140, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMoon: { value: moonDir },
        uTime: { value: 0 },
        uFog: { value: fogColour },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position - cameraPosition); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 uMoon; uniform vec3 uFog; uniform float uTime; varying vec3 vDir;
float h(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
 vec3 d = normalize(vDir);
 float up = clamp(d.y, 0.0, 1.0);
 vec3 col = mix(uFog * 1.45, vec3(0.012, 0.018, 0.04), pow(up, 0.55));
 float m = max(dot(d, uMoon), 0.0);
 col += vec3(0.55, 0.65, 0.95) * (pow(m, 18.0) * 0.15 + pow(m, 190.0) * 0.76);
 float disc = smoothstep(0.9985, 0.99874, m);
 float crater = 0.48 + 0.28 * n3(d * 220.0) + 0.44 * n3(d * 80.0);
 col = mix(col, vec3(1.65, 1.85, 2.1) * crater, disc);
 float st = step(0.9965, h(floor(d * 420.0))) * smoothstep(0.08, 0.4, up);
 col += vec3(0.9, 0.95, 1.2) * st * (0.6 + 0.4 * sin(uTime * 2.0 + h(floor(d * 420.0)) * 40.0));
 float cl = n3(vec3(d.x * 3.0 + uTime * 0.01, d.y * 9.0, d.z * 3.0)) * n3(d * 7.0 + 3.0);
 col = mix(col, vec3(0.16, 0.19, 0.3) + vec3(0.25, 0.28, 0.4) * pow(m, 6.0), smoothstep(0.32, 0.6, cl) * smoothstep(0.02, 0.25, up) * 0.55);
 gl_FragColor = vec4(col, 1.0);
}`,
    }),
  );
  scene.add(sky);

  // ---- distant ridges: layered silhouettes, aerial perspective by hand
  [
    [34, 7, 0x0f1626, 1],
    [52, 12, 0x172036, 2],
    [78, 20, 0x222c47, 3],
  ].forEach(([r, h, c, k]) => {
    const n = 90,
      pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI * 0.05 - (i / n) * Math.PI * 0.9 - Math.PI * 0.0,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        top =
          h * (0.45 + 0.55 * noise2(i * 0.11 * k, k * 7.3)) +
          h * 0.25 * noise2(i * 0.37, k);
      pos.push(x, -2, z, x, top, z);
      if (i < n)
        idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    scene.add(
      new T.Mesh(
        g,
        new T.MeshBasicMaterial({
          name: "Ridge",
          color: c,
          fog: false,
          side: T.DoubleSide,
        }),
      ),
    );
  });

  // ---- moonlit haze between the far tree rows: depth, never a black hole
  const haze = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // Colour blends as usual; the alpha below (Mode ASCII kinds) is kept.
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
    fog: false,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColour: { value: new T.Color(0x5d7ba2) },
    },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColour; varying vec2 vUv; varying vec3 vW;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
 vec2 p = vec2(vW.x * 0.18 + uTime * 0.02, vW.y * 0.35);
 float cloud = 0.55 * n(p) + 0.3 * n(p * 2.3 + 7.0) + 0.15 * n(p * 5.1);
 float band = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
 float side = smoothstep(0.0, 0.2, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
 gl_FragColor = vec4(uColour, smoothstep(0.25, 0.75, cloud) * band * side * 0.64);
}`,
  });
  for (const [x, z, w, hgt] of [
    [-7, -13, 22, 9],
    [7, -15, 24, 10],
    [0, -20, 34, 12],
    [0, -9, 30, 5],
    [7.5, 0, 23, 5],
    [-14, -5, 16, 8],
    [16, -7, 16, 8],
    [-11, 6, 18, 8],
  ]) {
    const card = new T.Mesh(new T.PlaneGeometry(w, hgt), haze);
    card.position.set(x, height(x, z) + hgt * 0.38, z);
    card.rotation.y = Math.atan2(-x, -z);
    card.renderOrder = 1;
    scene.add(card);
  }

  // ---- ground
  const votives = shrineLights(height);
  votives.panes.layers.set(OVERLAY);
  votives.halos.layers.set(OVERLAY);
  scene.add(votives.group);
  const ground = new T.PlaneGeometry(64, 64, 80, 80);
  ground.rotateX(-Math.PI / 2);
  const gp = ground.attributes.position,
    gcol = new Float32Array(gp.count * 3),
    moss = new T.Color(0x56603e),
    earth = new T.Color(0xa08a72),
    c = new T.Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i),
      z = gp.getZ(i);
    gp.setY(i, height(x, z));
    const m = smooth(0.45, 0.75, noise2(x * 0.35 + 9, z * 0.35)),
      path = 1 - smooth(0.6, 1.4, Math.abs(x - pathX(z)));
    c.copy(earth).lerp(moss, m * 0.8 * (1 - path * 0.7));
    c.multiplyScalar(0.85 + 0.3 * noise2(x * 1.7, z * 1.7));
    // Grade the shaded banks separately from the moonlit lane.
    c.multiplyScalar(0.54 + 0.46 * path);
    for (const light of votives.lights) {
      const d2 = (light.x - x) ** 2 + (light.z - z) ** 2;
      const energy = Math.exp(-d2 * 0.74);
      c.r += 3.8 * energy;
      c.g += 0.9 * energy;
      c.b += 0.07 * energy;
    }
    c.toArray(gcol, i * 3);
  }
  ground.setAttribute("color", new T.BufferAttribute(gcol, 3));
  ground.computeVertexNormals();
  // Moss patches and a worn, edged path over the forest floor (1A+ fix 4).
  const groundMat = new T.MeshStandardMaterial({
    ...tex("forest_ground_04", [18, 18]),
    vertexColors: true,
  });
  const mossMap = tex("mossy_rock", [18, 18]).map!;
  groundMat.onBeforeCompile = (sh) => {
    sh.uniforms.tMoss = { value: mossMap };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGW;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n\tvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform sampler2D tMoss;
varying vec3 vGW;
float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
// One fallen maple leaf per cell (when the cell is chosen): five pointed
// lobes, random turn and size, red to orange. rgb colour, a coverage.
vec4 leafCell(vec2 p, float size, float seed, float density){
 vec2 g = p / size, id = floor(g), f = fract(g) - 0.5;
 float h1 = gh(id + seed), h2 = gh(id + seed + 17.3), h3 = gh(id + seed + 41.7);
 if (h1 > density) return vec4(0.0);
 vec2 q = f - (vec2(h2, h3) - 0.5) * 0.3;
 float a = h2 * 6.2831, cs = cos(a), sn = sin(a);
 q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
 float th = atan(q.x, q.y), d = length(q);
 float r = 0.23 * (0.42 + 0.58 * pow(abs(cos(2.5 * th)), 0.8)) * (0.75 + 0.5 * h3);
 float aa = fwidth(d) * 1.2 + 1e-4;
 vec3 c = mix(mix(vec3(0.32, 0.03, 0.02), vec3(0.72, 0.07, 0.03), h2), vec3(0.85, 0.28, 0.04), step(0.72, h3));
 c *= 0.75 + 0.35 * smoothstep(0.0, r, d);
 return vec4(c, 1.0 - smoothstep(r - aa, r + aa, d));
}`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
\tfloat pd = abs(vGW.x - sin(vGW.z * 0.35) * 0.25 + 4.2 * smoothstep(8.0,18.0,-vGW.z));
\tfloat zone = smoothstep(-18.8, -17.9, vGW.z) * (1.0 - smoothstep(6.0, 6.9, vGW.z));
\tfloat worn = (1.0 - smoothstep(0.5, 1.0, pd)) * zone;
\tfloat edge = smoothstep(0.72, 1.0, pd) * (1.0 - smoothstep(1.05, 1.55, pd)) * zone;
\tfloat tl = dot(texture2D(tMoss, vMapUv * 0.7).rgb, vec3(0.333));
\tfloat moss = smoothstep(0.42, 0.58, gn(vGW.xz * 0.28) * 0.65 + gn(vGW.xz * 0.9 + 3.1) * 0.35) * (1.0 - worn) * (1.0 - 0.6 * edge);
\tvec2 m1 = vGW.xz - vec2(-4.7, -3.9), m2 = vGW.xz - vec2(5.1, -6.6);
\tfloat under = max(1.0 - smoothstep(1.2, 5.2, length(m1)), 1.0 - smoothstep(1.2, 4.6, length(m2)));
\tfloat damp = smoothstep(0.56, 0.76, gn(vGW.xz * 0.45 + 21.0)) * (1.0 - worn);
\tdiffuseColor.rgb *= vec3(1.08, 1.0, 0.86);
\tdiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.26, 0.04) * (0.8 + 1.6 * tl), moss * 0.9);
\tdiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.11, 0.05) * (0.7 + 0.6 * tl), under * 0.55 * smoothstep(0.25, 0.6, gn(vGW.xz * 0.8 + 11.0)));
\tdiffuseColor.rgb *= (1.0 - 0.28 * damp) * mix(1.0, 1.3, worn) * (1.0 - 0.5 * edge);
\tfloat strew = 0.08 + 0.6 * under + 0.35 * edge + 0.1 * moss;
\tvec4 l1 = leafCell(vGW.xz, 0.27, 3.0, strew), l2 = leafCell(vGW.xz + 0.11, 0.36, 9.0, strew * 0.8);
\tdiffuseColor.rgb = mix(mix(diffuseColor.rgb, l2.rgb, l2.a), l1.rgb, l1.a);`,
      );
  };
  const groundMesh = new T.Mesh(ground, groundMat);
  groundMesh.receiveShadow = true;
  const lane = paving(height, tex);
  scene.add(groundMesh, lane, cedarRidge(height));

  // ---- nature kit (Quaternius CC0)
  const kit = new Map<string, T.Group>();
  const names = [
    "pine_1",
    "pine_3",
    "pine_5",
    "twistedtree_1",
    "twistedtree_3",
    "deadtree_1",
    "rock_medium_1",
    "rock_medium_2",
    "rock_medium_3",
    "bush_common",
    "fern_1",
    "mushroom_common",
    "pebble_round_1",
    "pebble_round_3",
  ];
  const atlasP = glyphAtlas();
  const actorsP = Promise.all([
    makeRonin(gl, tex, texLoader),
    makeYurei(gl, tex),
    makeRonin(gl, tex, texLoader, true),
  ]);
  await Promise.all(
    names.map(async (n) => {
      const g = await gl.loadAsync(`assets3d/nature/${n}.glb`);
      g.scene.updateMatrixWorld(true);
      kit.set(n, g.scene);
    }),
  );
  // Keep the pine canopy cool behind the warm maples.
  const tint: Record<string, [number, number, number]> = {
    Leaves_Pine: [0.62, 0.74, 0.78],
  };
  for (const model of kit.values())
    model.traverse((o) => {
      const m = (o as T.Mesh).material as T.MeshStandardMaterial | undefined;
      if (m && tint[m.name]) m.color.setRGB(...tint[m.name]);
    });
  // Maple and bush cards: drawn leaves in graded reds, not flat blobs
  // (1A+ fix 5). Same UV layout: each card maps the whole texture.
  // Lambert: leaves take no specular sheen from the cold lights, which read
  // as a lavender film at grazing angles.
  const maple = new T.MeshLambertMaterial({
    name: "Leaves_TwistedTree",
    map: mapleCluster(),
    alphaTest: 0.4,
    side: T.DoubleSide,
  });
  // A little moonlight through the leaves keeps the canopy red, not black.
  maple.emissiveMap = maple.map;
  maple.emissive.setRGB(0.3, 0.26, 0.26);
  for (const model of kit.values())
    model.traverse((o) => {
      const mesh = o as T.Mesh;
      if ((mesh.material as T.Material | undefined)?.name === maple.name)
        mesh.material = maple;
    });
  const leafCards: T.InstancedMesh[] = [];
  // Every model is drawn once, instanced at all its places.
  const batches = new Map<string, number[][]>();
  const place = (
    n: string,
    x: number,
    z: number,
    s: number,
    yaw = 0,
    sink = 0.02,
  ) => {
    const list = batches.get(n) ?? [];
    list.push([x, z, s, yaw, sink]);
    batches.set(n, list);
  };
  const casts = (n: string) => /tree|rock_medium|bush/.test(n);
  const flush = () => {
    const m = new T.Matrix4(),
      qy = new T.Quaternion(),
      up = new T.Vector3(0, 1, 0);
    for (const [n, list] of batches)
      kit.get(n)!.traverse((o) => {
        const mesh = o as T.Mesh;
        if (!mesh.isMesh) return;
        const inst = new T.InstancedMesh(
          mesh.geometry,
          mesh.material,
          list.length,
        );
        list.forEach(([x, z, s, yaw, sink], k) => {
          qy.setFromAxisAngle(up, yaw);
          m.compose(
            new T.Vector3(x, height(x, z) - sink, z),
            qy,
            new T.Vector3(s, s, s),
          ).multiply(mesh.matrixWorld);
          inst.setMatrixAt(k, m);
        });
        if ((mesh.material as T.Material).name === "Leaves_TwistedTree")
          list.forEach((_, k) =>
            inst.setColorAt(
              k,
              new T.Color(1, 0.74 + 0.08 * (k % 3), 0.55 + 0.08 * (k % 2)),
            ),
          );
        inst.castShadow = casts(n);
        inst.receiveShadow = true;
        inst.computeBoundingSphere();
        scene.add(inst);
        if (inst.material === maple) leafCards.push(inst);
      });
  };
  const rand = mulberry(11);
  // Trees: momiji framing the gate, pines in the haze behind.
  place("twistedtree_1", -4.7, -3.9, 0.36, 1.24);
  place("twistedtree_3", 5.1, -6.6, 0.34, -1.0);
  place("deadtree_1", -6.6, 2.6, 0.42, 2.0);
  for (const [n, x, z, s] of [
    ["pine_1", -6.2, -11, 1.15],
    ["pine_3", 4.5, -13, 1.28],
    ["pine_5", 8, -10, 1.25],
    ["pine_1", -9, -6.5, 1.3],
    ["pine_3", -6.6, -18, 1.1],
    ["pine_5", 10, -2.5, 1.3],
    ["pine_3", -11, 1.5, 1.4],
    ["pine_1", 6.5, -16, 1.5],
    ["pine_5", -7.5, -15, 1.4],
    ["pine_1", -8.5, 7.5, 1.3],
    ["pine_3", 9.5, 5, 1.35],
    ["pine_5", -12, -3, 1.4],
  ] as [string, number, number, number][])
    place(n, x, z, s, rand() * 6);
  for (const [n, x, z, s] of [
    ["bush_common", 3.3, -0.3, 0.5],
    ["bush_common", -2.9, -1.7, 0.44],
    ["bush_common", 2.5, -4.4, 0.4],
    ["bush_common", -3.8, 3.4, 0.5],
    ["rock_medium_1", -2.7, 1.1, 0.32],
    ["rock_medium_2", 3.5, 2.5, 0.3],
    ["rock_medium_3", -2.1, -5.8, 0.42],
    ["rock_medium_1", 2.6, -7.2, 0.5],
    ["fern_1", -3.5, -3.0, 0.4],
    ["fern_1", 4.0, -5.3, 0.38],
    ["fern_1", -5.7, 2.2, 0.45],
    ["fern_1", 2.8, 1.3, 0.35],
    ["mushroom_common", -5.8, 1.7, 0.34],
    ["mushroom_common", -6.0, 2.1, 0.24],
  ] as [string, number, number, number][])
    place(n, x, z, s, rand() * 6, 0.05);
  // Fist-sized stones across the clearing, off the path.
  for (let k = 0; k < 16; k++) {
    const a = rand() * 6.3,
      r = 1.6 + rand() * 6.5,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r - 1;
    if (Math.abs(x - pathX(z)) < 1.3) continue;
    place(
      `rock_medium_${1 + (k % 3)}`,
      x,
      z,
      0.06 + rand() * 0.07,
      rand() * 6,
      0.02,
    );
  }
  // Pebbles among the flagstones and along their edges.
  const scatter = (
    n: string,
    count: number,
    s0: number,
    s1: number,
    ok: (x: number, z: number) => boolean,
  ) => {
    let mesh: T.Mesh | undefined;
    kit.get(n)!.traverse((o) => {
      if (!mesh && (o as T.Mesh).isMesh) mesh = o as T.Mesh;
    });
    const inst = new T.InstancedMesh(mesh!.geometry, mesh!.material, count),
      m = new T.Matrix4(),
      base = mesh!.matrixWorld,
      qy = new T.Quaternion();
    let k = 0;
    while (k < count) {
      const x = (rand() - 0.5) * 26,
        z = (rand() - 0.5) * 26 - 2;
      if (!ok(x, z)) continue;
      const s = s0 + (s1 - s0) * rand();
      qy.setFromAxisAngle(new T.Vector3(0, 1, 0), rand() * 6.3);
      m.compose(
        new T.Vector3(x, height(x, z) - 0.03, z),
        qy,
        new T.Vector3(s, s, s),
      ).multiply(base);
      inst.setMatrixAt(k++, m);
    }
    inst.castShadow = false;
    inst.receiveShadow = true;
    scene.add(inst);
    return inst;
  };
  flush();
  const uWind = { value: 0 };
  const grass: T.InstancedMesh[] = [silverGrass(height, noise2, uWind, LOW)];
  scene.add(...grass);
  scatter(
    "pebble_round_1",
    40,
    0.25,
    0.45,
    (x, z) => Math.abs(x) < 2.2 && Math.hypot(x, z + 1) < 7,
  );
  scatter(
    "pebble_round_3",
    40,
    0.25,
    0.45,
    (x, z) => Math.abs(x) < 2.6 && Math.hypot(x, z + 1) < 8,
  );

  // Small stones along the path edges (1A+ fix 4).
  scatter("pebble_round_3", 40, 0.35, 0.6, (x, z) => {
    const d = Math.abs(x - pathX(z));
    return d > 0.8 && d < 1.3 && z < 6 && z > -5.2;
  });

  // ---- shrine pieces
  const gate = bake(torii(tex));
  gate.position.set(0, height(0, -5.6) - 0.02, -5.6);
  gate.traverse((m) => {
    if ((m as T.Mesh).isMesh) m.castShadow = m.receiveShadow = true;
  });
  scene.add(gate);
  const lamp = ishidoro(tex);
  bake(lamp.group);
  lamp.group.position.set(1.75, height(1.75, -0.6) - 0.02, -0.6);
  lamp.group.rotation.y = -0.5;
  lamp.group.traverse((m) => {
    if ((m as T.Mesh).isMesh) m.castShadow = m.receiveShadow = true;
  });
  lamp.light.intensity = 14;
  lamp.light.distance = 11;

  scene.add(lamp.group);
  lamp.group.position.set(3.62, height(3.62, 1.1) - 0.02, 1.1);
  const court = courtyard(height, tex);
  scene.add(court);
  const otherFeet = { value: new T.Vector3() };
  const rain = storm ? monsoon(height, uWind, bake, LOW) : null;
  const tails = storm ? sashRibbon() : null;
  if (rain && tails) scene.add(rain.root, tails.root);

  // ---- maple leaves: a carpet on the ground and a few falling
  const leafShape = new T.Shape();
  for (let i = 0; i <= 15; i++) {
    const a = (i / 15) * Math.PI * 2 - Math.PI / 2,
      lobe = Math.pow(0.5 + 0.5 * Math.cos(5 * (a + Math.PI / 2)), 1.8),
      r = 0.32 + 0.68 * lobe;
    const p = [Math.cos(a) * r, Math.sin(a) * r * 0.95 + 0.1] as const;
    if (i) leafShape.lineTo(...p);
    else leafShape.moveTo(...p);
  }
  const leafGeo = new T.ShapeGeometry(leafShape, 1);
  leafGeo.rotateX(-Math.PI / 2);
  leafGeo.scale(0.055, 0.055, 0.055);
  const leafMat = new T.MeshStandardMaterial({
    roughness: 0.7,
    side: T.DoubleSide,
  });
  const leafColours = [0xb3261e, 0xd4471f, 0x8e1b1b, 0xe07a2a, 0x6e2a1a].map(
    (h) => new T.Color(h),
  );
  const carpet = new T.InstancedMesh(leafGeo, leafMat, 440),
    lm = new T.Matrix4(),
    lq = new T.Quaternion(),
    le = new T.Euler();
  for (let k = 0; k < 440; k++) {
    // Thick under the momiji, thin along the path.
    const tree = k % 3 === 0 ? [5.1, -6.6] : [-4.7, -3.9],
      spread = k % 5 === 0 ? 7 : 3.2,
      a = rand() * 6.3,
      r = Math.sqrt(rand()) * spread,
      x = k % 7 === 0 ? (rand() - 0.5) * 3 : tree[0] + Math.cos(a) * r,
      z = k % 7 === 0 ? (rand() - 0.5) * 11 - 0.5 : tree[1] + Math.sin(a) * r;
    le.set((rand() - 0.5) * 0.4, rand() * 6.3, (rand() - 0.5) * 0.4);
    lq.setFromEuler(le);
    const s = 0.7 + rand() * 0.7;
    lm.compose(
      new T.Vector3(x, height(x, z) + 0.012, z),
      lq,
      new T.Vector3(s, s, s),
    );
    carpet.setMatrixAt(k, lm);
    carpet.setColorAt(k, leafColours[Math.floor(rand() * leafColours.length)]);
  }
  carpet.receiveShadow = true;
  scene.add(carpet);
  const FALL = 40,
    falling = new T.InstancedMesh(leafGeo, leafMat, FALL),
    fallSeed = Array.from({ length: FALL }, () => [
      rand(),
      rand(),
      rand(),
      rand(),
      rand(),
    ]);
  for (let k = 0; k < FALL; k++) falling.setColorAt(k, leafColours[k % 4]);
  falling.castShadow = false;
  scene.add(falling);

  // ---- mist: three drifting sheets and soft banks between the trees
  const atlas = await atlasP;
  const mistInk = { value: false };
  const mistMat = (alpha: number, scale: number) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      // Colour blends as usual; the alpha below (Mode ASCII kinds) is kept.
      blending: T.CustomBlending,
      blendSrc: T.SrcAlphaFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
      uniforms: {
        uTime: { value: 0 },
        uColour: { value: new T.Color(0x7586b0) },
        uAlpha: { value: alpha },
        uInk: mistInk,
        tAtlas: { value: atlas.texture },
        uGrid: { value: atlas.grid },
        uScale: { value: scale },
      },
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform bool uInk;uniform sampler2D tAtlas;uniform vec2 uGrid;
${sampleInk}
uniform float uTime; uniform vec3 uColour; uniform float uAlpha; uniform float uScale; varying vec2 vUv; varying vec3 vW;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
void main(){
 vec2 p = vW.xz * uScale;
 float m = fbm(p + vec2(uTime * 0.05, uTime * 0.018)) * fbm(p * 0.6 - vec2(uTime * 0.03, 0.0) + 4.0);
 float edge = 1.0 - smoothstep(0.2, 0.5, length(vUv - 0.5));
  float a = smoothstep(0.2, 0.55, m) * edge * uAlpha;
 if(uInk){
   vec2 g=(vW.xz+vec2(.05,.018)*uTime/uScale)/vec2(.079,.154);
   float k=mod(floor(g.x)+floor(g.y)*3.,7.);
   float grain=inkMark(tAtlas,uGrid,k<3.?13.:k<5.?93.:12.,g,dFdx(g),dFdy(g));
   a*=.74+1.9*grain;
 }
 gl_FragColor = vec4(uColour, a);
}`,
    });
  const mists: T.ShaderMaterial[] = [];
  for (const [y, a, s] of [
    [0.12, 0.3, 0.22],
    [0.42, 0.2, 0.17],
    [0.9, 0.12, 0.12],
  ]) {
    const m = mistMat(a, s);
    mists.push(m);
    const sheet = new T.Mesh(new T.PlaneGeometry(34, 34), m);
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set(0, y, -3);
    sheet.renderOrder = 2;
    scene.add(sheet);
  }

  // ---- motes: fireflies, spirit sparks, lantern embers

  const drops = rain ? rainInk(atlas, uWind, LOW) : null;
  if (drops) scene.add(drops);
  const fx = particles(atlas, FALL),
    motes = fx.points;
  const liveContact = new T.Vector3();
  const moteSeed = Array.from({ length: AMBIENT }, () => [
    rand(),
    rand(),
    rand(),
    rand(),
  ]);
  scene.add(motes);

  // ---- slash trail along the blade
  const TRAIL = 18,
    trailPos = new Float32Array(TRAIL * 2 * 3),
    trailUv = new Float32Array(TRAIL * 2 * 2),
    trailFade = new Float32Array(TRAIL * 2),
    trailGeo = new T.BufferGeometry(),
    trailIdx: number[] = [];
  for (let k = 0; k < TRAIL; k++) {
    trailUv.set([k / (TRAIL - 1), 0, k / (TRAIL - 1), 1], k * 4);
    if (k + 1 < TRAIL)
      trailIdx.push(
        k * 2,
        k * 2 + 1,
        k * 2 + 2,
        k * 2 + 1,
        k * 2 + 3,
        k * 2 + 2,
      );
  }
  trailGeo.setAttribute("position", new T.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute("uv", new T.BufferAttribute(trailUv, 2));
  trailGeo.setAttribute("aFade", new T.BufferAttribute(trailFade, 1));
  trailGeo.setIndex(trailIdx);
  const bladeFx = elementFx(LOW);
  scene.add(bladeFx.mesh);
  let element = elementOf(
    q.get("element") ?? document.documentElement.dataset.element ?? null,
  );
  bladeFx.choose(element);
  const trailMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uGain: { value: 0 }, uEdge: bladeFx.edge, uCore: bladeFx.core },
    vertexShader: `attribute float aFade; varying vec2 vUv; varying float vFade; void main(){ vUv = uv; vFade = aFade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uEdge,uCore; uniform float uGain; varying vec2 vUv; varying float vFade;
void main(){
 float age = 1.0 - vUv.x;           // 0 at the blade, 1 at the tail
 float edge = pow(max(0.0001, vUv.y), 2.6);  // hot at the cutting edge
 float body = (1.0 - smoothstep(0.0,1.0,age)) * vFade;
 float bevel = 1.0 - smoothstep(0.0, 0.024 + fwidth(vUv.y), abs(vUv.y - .96));
 float thread = 1.0 - smoothstep(.0, .012 + fwidth(vUv.y), abs(vUv.y - .79 + .1*age));
 vec3 c = uEdge * (.045 + .82*edge*edge);
 c += uCore * (bevel + .28*thread);
 gl_FragColor = vec4(c * body * uGain, 1.0);
}`,
  });
  const trail = new T.Mesh(trailGeo, trailMat);
  trail.frustumCulled = false;
  scene.add(trail);

  // ---- claw warning on the ground (A-6): a sector in front of the spirit
  // that fills while she winds up; the same in both modes, never lettered.
  const WARN_R = 1.7,
    WARN_HALF = Math.PI / 3;
  const warnMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: { uFill: { value: 0 }, uAlpha: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uFill; uniform float uAlpha; varying vec2 vP;
void main(){
 float r = length(vP) / ${WARN_R.toFixed(2)}, a = abs(atan(vP.x, vP.y));
 float rim = min(1.0, smoothstep(0.9, 0.95, r) + smoothstep(${(WARN_HALF - 0.07).toFixed(3)}, ${(WARN_HALF - 0.02).toFixed(3)}, a) * step(0.12, r));
 float aa = max(.004,fwidth(r));
 float fill = 1. - smoothstep(uFill-aa, uFill+aa, r);
 float wave = 1. - smoothstep(.0, .032+aa, abs(uFill-r));
 // Three tapering claw marks point along the attack direction.
 float side = vP.x/${WARN_R.toFixed(2)} - .085*sin(r*3.14);
 float lines = min(abs(side),abs(abs(side) - .15));
 float cuts = (1. - smoothstep(.0,.024+aa,lines)) * smoothstep(.18,.48,r) * (1.-smoothstep(.68,.9,r));
 vec3 red = vec3(1.45,.075,.032) * (.76*rim + .18*fill);
 vec3 gold = vec3(1.25,.42,.105) * (wave*.75 + cuts*(.45+.65*fill));
 gl_FragColor = vec4((red+gold)*uAlpha,1.);
}`,
  });
  const warnGeo = new T.CircleGeometry(
    WARN_R,
    40,
    -Math.PI / 2 - WARN_HALF,
    WARN_HALF * 2,
  );
  warnGeo.rotateX(-Math.PI / 2);
  const warn = new T.Mesh(warnGeo, warnMat);
  warn.frustumCulled = false;
  warn.visible = false;
  scene.add(warn);
  /** Shows the warning for a scratch s seconds in (hit lands at 0.75 s). */
  const warnAt = (x: number, z: number, face: number, s: number) => {
    warn.visible = s >= 0 && s < 1.05;
    if (!warn.visible) return;
    // Clear the raised stones and the small variation across the sector.
    warn.position.set(x, height(x, z) + 0.085, z);
    warn.rotation.y = face;
    warnMat.uniforms.uFill.value = Math.min(1, s / 0.75);
    warnMat.uniforms.uAlpha.value =
      s < 0.75 ? smooth(0, 0.15, s) : 1.6 * (1 - smooth(0.75, 1.05, s));
  };

  // ---- figures
  const [ronin, yurei, partner] = await actorsP;
  if (rain)
    rainStone(
      (court.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>)
        .material,
      uWind,
      ronin.root.position,
      otherFeet,
    );
  // Local contact shade remains under the sandals when the moon shadow
  // is off. Both receivers have world-space geometry and identity transforms.
  for (const mat of [lane.material, groundMat]) {
    const compile = mat.onBeforeCompile.bind(mat),
      key = mat.customProgramCacheKey();
    mat.onBeforeCompile = (sh, render) => {
      compile(sh, render);
      sh.uniforms.uFeet = { value: ronin.root.position };
      sh.vertexShader =
        "varying vec2 vFloor;\n" +
        sh.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n vFloor = position.xz;",
        );
      sh.fragmentShader =
        "uniform vec3 uFeet; varying vec2 vFloor;\n" +
        sh.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          vec2 gap = vFloor - uFeet.xz;
          outgoingLight *= 1. - 0.72 * exp(-dot(gap,gap)*4.2);
          #include <opaque_fragment>`,
        );
    };
    mat.customProgramCacheKey = () => key + "|foot-contact";
  }
  // Knocked flat, the spirit gets up with LayToIdle (1.3x); same lying pose
  // as the end of Hit_Knockback, so the two join without a pop.
  const layLen = yurei.clips.get("LayToIdle")!.duration,
    UP = layLen / 1.3;
  ronin.root.position.set(-0.18, height(-0.18, 1.9), 1.9);
  ronin.root.rotation.y = Math.PI;
  scene.add(ronin.root);
  scene.add(yurei.root);
  for (const a of [ronin, yurei])
    a.root.traverse((o) => {
      if ((o as T.Mesh).isMesh) (o as T.Mesh).receiveShadow = true;
    });

  // ---- post: HDR bloom on emissive cores, grade, vignette
  const target = new T.WebGLRenderTarget(innerWidth, innerHeight, {
    type: T.HalfFloatType,
    samples: 4,
  });
  // Mode ASCII rebuilds world positions from this depth, and reads each
  // letter's light from a mip level the size of the letter.
  target.depthTexture = new T.DepthTexture(innerWidth, innerHeight);
  target.texture.generateMipmaps = true;
  target.texture.minFilter = T.LinearMipmapLinearFilter;
  const composer = new EffectComposer(renderer, target);
  const camera = new T.PerspectiveCamera(
    40,
    innerWidth / innerHeight,
    0.05,
    400,
  );
  const viewPass = new ViewPass(scene, camera, lettersMaterial(atlas));
  viewPass.letters.uniforms.uFog.value = (scene.fog as T.FogExp2).density;
  composer.addPass(viewPass);
  const bloom = new UnrealBloomPass(
    new T.Vector2(innerWidth / 2, innerHeight / 2),
    0.32,
    0.25,
    1.05,
  );
  // Guard the HDR buffer: no NaN, Inf or runaway highlight reaches bloom.
  composer.addPass(
    new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
void main(){
 vec4 c = texture2D(tDiffuse, vUv);
 if (any(isnan(c.rgb)) || any(isinf(c.rgb))) c.rgb = vec3(0.0);
  gl_FragColor = vec4(min(c.rgb, vec3(4.0)), c.a);
}`,
    }),
  );
  composer.addPass(bloom);
  bloom.enabled = !LOW && q.get("bloom") !== "0";
  const grade = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uTear: { value: 0 },
      uInk: { value: false },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform bool uInk;uniform float uTime,uTear; varying vec2 vUv;
void main(){
 vec2 uv=vUv;
 if(uTear>0.){
   float h=fract(sin(dot(vec2(floor(uv.y*45.),floor(uTime*21.)),vec2(19.9,61.3)))*12513.);
   uv.x+=uTear*.056*(h-.5)*step(.75,h);
 }
 vec4 c = texture2D(tDiffuse, uv);
 float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
 c.rgb = mix(c.rgb * vec3(0.9, 0.97, 1.12), c.rgb * vec3(1.08, 1.0, 0.9), smoothstep(0.04, 0.7, l));
 if (uInk){
   vec3 split=mix(vec3(.85,1.09,1.03),vec3(1.11,1.01,.89),smoothstep(.045,.41,l));
   c.rgb=max(vec3(.001,.0015,.003),c.rgb*split-vec3(.003,.004,.005));
 }
 vec2 d = vUv - 0.5; d.x *= 1.3;
 c.rgb *= mix(0.5, 1.0, 1.0 - smoothstep(0.22, 0.82, length(d)));
 float g = fract(sin(dot(floor(vUv * vec2(1280.0, 720.0)) + uTime * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
 if(!uInk)c.rgb += (g - 0.5) * 0.002;
 gl_FragColor = c;
}`,
  });
  grade.enabled = !LOW;
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  // ---- Mode ASCII (Tahap 1B): the same scene, lettered. What must stay
  // independent of the depth pass sits on OVERLAY, including the spectral shell.
  scene.traverse((o) => {
    if ((o as T.Light).isLight) o.layers.enableAll();
  });
  yurei.root.traverse((o) => {
    if ((o as T.Mesh).isMesh) o.layers.set(OVERLAY);
  });
  const weave = bindWeave(atlas, viewPass.letters.uniforms.uCell);
  for (const actor of [ronin, partner, yurei]) {
    weave.attach(actor.root);
    markFigure(actor.root);
  }
  viewPass.letters.uniforms.uFast.value = LOW;

  // Each material kind gets its own letters in Mode ASCII.
  const kindOf = (name: string): Kind | undefined =>
    name === "Ridge"
      ? "ground"
      : /^(Bark|Lacquer)/.test(name)
        ? "wood"
        : /^(Rocks|PathRocks|Stone)/.test(name)
          ? "stone"
          : /^(Leaves|Mushrooms)/.test(name)
            ? "plant"
            : undefined;
  scene.traverse((o) => {
    if ((o as T.Mesh).isMesh && o.layers.isEnabled(0))
      for (const m of [(o as T.Mesh).material].flat()) {
        const kind = kindOf(m.name);
        if (kind) markKind(m, kind);
      }
  });
  markKind(groundMat, "ground");
  markKind(leafMat, "plant");
  for (const o of [trail, motes, falling, warn, ...grass])
    o.layers.set(OVERLAY);
  lamp.group.traverse((o) => {
    const m = (o as T.Mesh).material as T.MeshStandardMaterial | undefined;
    if ((o as T.Mesh).isMesh && (m?.emissiveIntensity ?? 0) > 1)
      o.layers.set(OVERLAY);
  });
  // Wind clock for the ASCII grass and leaf strokes (set in ambient).
  const strokes = grassStrokes(uWind, atlas),
    grassMats = grass.map((g) => g.material),
    // Leaf cards: letters on the overlay; the layer-0 card turns invisible
    // but still casts its leaf-shaped shadow.
    leafShadow = new T.MeshBasicMaterial({
      map: maple.map,
      alphaTest: 0.4,
      side: T.DoubleSide,
      colorWrite: false,
      depthWrite: false,
    }),
    leafTwins = leafCards.map((card) => {
      const twin = new T.InstancedMesh(
        card.geometry,
        leafLetters(maple.map!, atlas, uWind),
        card.count,
      );
      twin.instanceMatrix = card.instanceMatrix;
      twin.instanceColor = card.instanceColor;
      twin.boundingSphere = card.boundingSphere;
      twin.layers.set(OVERLAY);
      twin.visible = false;
      scene.add(twin);
      return twin;
    }),
    fogBase = fogColour.clone();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fitLetters = () => {
    const h =
      baselinePitch(renderer.domElement.height, renderer.getPixelRatio(), LOW) *
      0.82;
    viewPass.letters.uniforms.uCell.value = h;
    for (const twin of leafTwins) twin.material.uniforms.uCell.value = h * 0.93;
    motes.material.uniforms.uHeight.value = innerHeight;
  };
  fitLetters();
  let ascii = false,
    syncMode = () => {};
  const setMode = (on: boolean) => {
    ascii = viewPass.ascii = on;
    if (drops && rain) {
      drops.visible = on && !reduced.matches;
      rain.drizzle.visible = !on && !reduced.matches;
    }
    mistInk.value = weave.enabled.value = on;
    grade.uniforms.uInk.value = on;
    yurei.root.traverse((o) => {
      const m = o as T.Mesh;
      if (m.isMesh && ![m.material].flat().some((a) => a.transparent))
        o.layers.set(on ? 0 : OVERLAY);
    });
    fx.mode(on);
    falling.visible = !on && !reduced.matches;
    grass.forEach((g, i) => (g.material = on ? strokes : grassMats[i]));
    leafCards.forEach((card, i) => {
      card.material = on ? leafShadow : maple;
      leafTwins[i].visible = on;
    });
    // Near-black background in ASCII: darker haze, so the far woods thin out.
    fogColour.copy(fogBase).multiplyScalar(on ? 0.25 : 1);
    (scene.fog as T.FogExp2).color.copy(fogColour);
    document.documentElement.dataset.view = on ? "ascii" : "3d";
    syncMode();
  };
  addEventListener("keydown", (e) => {
    if (
      e.code === "KeyT" &&
      !(e.target instanceof HTMLSelectElement) &&
      !e.repeat &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey
    )
      setMode(!ascii);
  });

  // Two locations share the rig, light rig, lettering and output passes.
  // Only the actor and its aura are visible to the water's reflection camera.
  const shrine = new T.Group();
  for (const obj of [...scene.children]) {
    if (obj === ronin.root || obj === moon.target || (obj as T.Light).isLight)
      continue;
    shrine.add(obj);
  }
  const pond = telaga(LOW, tex, kit, grass[0], uWind, atlas),
    spirit = aura(LOW, atlas),
    shades = echoes(LOW, atlas);
  // Capture the natural reed material before ASCII swaps the grass shader.
  setMode((q.get("mode") ?? document.documentElement.dataset.view) === "ascii");
  scene.add(shrine, pond.root, spirit.root, shades.root, partner.root);

  partner.root.visible = false;
  partner.training!(true);
  partner.stance!(0);
  // A little light on the training pair to read palm and leg silhouettes.
  const trainingLight = new T.PointLight(0xffddaf, 14, 8, 1.5);
  trainingLight.position.set(0, 3.2, 2.2);
  trainingLight.visible = false;
  trainingLight.layers.enableAll();
  scene.add(trainingLight);
  const pondGate = gate.clone();
  pondGate.position.set(0.32, -0.06, -4.9);
  pondGate.scale.setScalar(0.66);
  pond.root.add(pondGate);
  const lantern = lamp.group.clone();
  lantern.position.set(-1.94, -0.08, -2.31);
  lantern.scale.setScalar(0.88);
  lantern.traverse((o) => {
    if ((o as T.PointLight).isPointLight) (o as T.PointLight).intensity = 3.9;
  });
  pond.root.add(lantern);
  for (const root of [ronin.root, spirit.root, shades.root])
    root.traverse((o) => o.layers.enable(MIRROR));
  const flight = spiritFlight(LOW, atlas);
  flight.mesh.layers.enable(MIRROR);
  pond.root.add(flight.mesh);
  const releaseOrigin = new T.Vector3();
  const brim = new T.Vector3(),
    palmL = new T.Vector3(),
    palmR = new T.Vector3();
  let lake = false,
    lakeTime = 0,
    echoAt = -99,
    releaseAt = -99,
    tourStart: number | null = null,
    arenaEcho = -99,
    angle = 0.14,
    elevation = 0,
    magnify = 1;
  let refresh = () => {};
  let dojo = false,
    dojoTime = 0,
    dojoPaused = false,
    dojoSlow = false,
    chosen = storm ? 15 : 28,
    activeTechnique = storm ? 15 : 28,
    resumeLake = false,
    orbitYaw = 0.14,
    orbitPitch = 0,
    orbitScale = 1,
    matYaw = 0,
    matGap = 0,
    dojoYaw = 0,
    dojoGap = 0;
  let dojoSync = () => {};
  const phaseOf = () => Math.min(1, dojoTime / routineById(chosen).seconds);
  const pickRoutine = (id: number) => {
    chosen = routineById(id).id;
    dojoTime = 0;
    dojoPaused = false;
    dojoSync();
  };
  const nextRoutine = (delta: number) =>
    pickRoutine(((chosen - 1 + delta + routines.length) % routines.length) + 1);

  const stopTour = () => {
    if (tourStart === null) return;
    tourStart = null;
    echoAt = releaseAt = -99;
    refresh();
  };
  const select = (v: string | null) => {
    element = elementOf(v);
    bladeFx.choose(element);
    refresh();
    return element;
  };
  pond.root.visible = false;
  const enter = (on: boolean) => {
    if (lake === on) return;
    stopTour();
    lake = on;
    shrine.visible = !on;
    pond.root.visible = on;
    ronin.ceremonial!(on);
    grade.uniforms.uTear.value = 0;
    if (!on) poseArena(false);
    refresh();
  };
  const charge = (t: number, age: number, blue = false) => {
    ronin.anchors!(brim, palmL, palmR);
    spirit.root.visible = lake || element !== null;
    if (spirit.root.visible)
      spirit.draw(
        t,
        blue ? null : element,
        brim,
        palmL,
        palmR,
        ascii,
        reduced.matches,
      );
    shades.draw(
      t,
      age,
      ronin.root.position,
      ronin.root.rotation.y,
      ascii,
      reduced.matches,
    );
  };
  function atWater(
    t: number,
    age: number,
    release = t - releaseAt,
    tour: number | null = tourStart === null ? null : t - tourStart,
  ) {
    enter(true);
    lakeTime = t;
    let orbit = 0;
    if (tour !== null) {
      const cue = tourCue(tour);
      age = cue.echo;
      release = cue.flight;
      if (element !== cue.element) select(cue.element);
      if (!reduced.matches) orbit = cue.orbit;
    }
    const motion = reduced.matches ? 0 : t,
      cam = framing(age, reduced.matches),
      action = releasePose(release, reduced.matches);
    ronin.stance!(0);
    ronin.root.position.set(0, 0, 0);
    ronin.root.rotation.y = action.rotation;
    ronin.pose([
      ["Idle_Loop", motion % idleLen, 1 - action.weight],
      ["Sword_Attack", action.clip, action.weight],
    ]);
    const casting = action.glow > 0;
    charge(t, age, casting);
    flight.draw(
      release,
      release < 0.5 ? palmR : releaseOrigin,
      ascii,
      reduced.matches,
    );
    pond.update(
      motion,
      casting ? null : element,
      ascii,
      action.glow,
      flight.head,
      reduced.matches ? -1 : release,
    );
    focus(0, 0);
    const easeOrbit = live && !reduced.matches;
    orbitYaw = easeOrbit ? follow(orbitYaw, angle, frameGap) : angle;
    orbitPitch = easeOrbit
      ? follow(orbitPitch, elevation, frameGap)
      : elevation;
    orbitScale = easeOrbit ? follow(orbitScale, magnify, frameGap) : magnify;
    const r = (cam.distance + action.pull * 1.4) * orbitScale,
      azimuth = orbitYaw + orbit - action.pull * 0.11,
      tilt = cam.pitch + orbitPitch + action.pull * 0.065;
    cam.targetZ -= action.pull * 1.07;
    cam.lift += action.pull * 0.15;
    camera.position.set(
      r * Math.sin(azimuth) * Math.cos(tilt),
      cam.lift + r * Math.sin(tilt),
      cam.targetZ + r * Math.cos(azimuth) * Math.cos(tilt),
    );
    camera.lookAt(0, cam.lift, cam.targetZ);
    camera.fov = 38 + Math.max(0, 0.55 - camera.aspect) * 29;
    camera.updateProjectionMatrix();
    grade.uniforms.uTime.value = motion;
    grade.uniforms.uTear.value = cam.glitch;
  }
  // ---- cameras
  // Main is a chase camera close behind the Ronin (at least a fifth of the
  // screen high); the wide framing is only for Mode Lihat (1A+ fix 1).
  const views: Record<string, [number[], number[], number]> = {
    vista: [[2.65, 1.25, 7.3], [0, 2.38, -4], 46],
    hero: [[1.4, 1.6, 4.6], [-0.15, 1.3, -2.0], 42],
    duel: [[-4.6, 1.45, 0.4], [0.35, 1.2, -0.1], 40],
    wide: [[4.3, 5.4, 8.8], [0.1, 1.45, -1.7], 40],
  };

  let view = q.get("v") ?? "main";
  const portrait = () => 1 - smooth(0.45, 1, camera.aspect);
  const chaseFov = () => 46 + 12 * portrait();
  const aimX = () => 0.05 + 0.41 * portrait();
  const chaseX = () => 2 - 0.5 * portrait();
  const CHASE = new T.Vector3(chaseX(), 1.55, 7.65),
    look = new T.Vector3();
  const setView = (name: string, t: number) => {
    view = name in views ? name : "main";
    if (view === "main") {
      const r = ronin.root.position;
      look.set(r.x + aimX(), r.y + 1.39, r.z - 2.0);
      camera.position.copy(look).add(CHASE);
      camera.fov = chaseFov();
    } else {
      const [p, l, fov] = views[view];
      look.set(l[0], l[1], l[2]);
      camera.position.set(p[0], p[1], p[2]);
      camera.fov = fov;
    }
    camera.updateProjectionMatrix();
    // A short, small shake on contact.
    const k = t - HIT,
      shake = k > 0 ? 0.03 * Math.exp(-k * 12) : 0;
    camera.position.x += (reduced.matches ? 0 : shake) * Math.sin(k * 95);
    camera.position.y += (reduced.matches ? 0 : shake) * Math.cos(k * 77);
    camera.lookAt(look);
  };

  // ---- the timeline: every moving thing is a function of t
  const tip = new T.Vector3(),
    guard = new T.Vector3(),
    tmpM = new T.Matrix4(),
    tmpQ = new T.Quaternion(),
    tmpE = new T.Euler(),
    v3 = new T.Vector3();
  const roninAt = (t: number) => {
    const s = t - SWING,
      dur = ronin.clips.get("Sword_Attack")!.duration;
    if (s < -0.18 || s > dur + 0.25)
      return [["Sword_Idle", t % 1.667, 1]] as [string, number, number][];
    const into = smooth(-0.18, 0.02, s),
      out = 1 - smooth(dur - 0.1, dur + 0.25, s);
    const w = Math.min(into, out);
    return [
      ["Sword_Attack", s, w],
      ["Sword_Idle", t % 1.667, 1 - w],
    ] as [string, number, number][];
  };
  const roninZ = (t: number) =>
    1.9 - 0.55 * smooth(SWING + 0.22, SWING + 0.46, t);
  const spiritZ = (t: number) =>
    // Drifts in from the gate, is thrown back by the cut.
    -3.0 + 0.8 * Math.min(t, 3.75) - 0.9 * smooth(HIT, HIT + 0.45, t);
  const yureiAt = (t: number) => {
    const k = t - HIT;
    if (t < 3.5)
      return [["Zombie_Walk_Fwd_Loop", t % 1.333, 1]] as [
        string,
        number,
        number,
      ][];
    if (k < 0)
      return [
        ["Zombie_Walk_Fwd_Loop", t % 1.333, 1 - smooth(3.5, 3.8, t)],
        ["Zombie_Idle_Loop", (t - 3.5) % 1.333, smooth(3.5, 3.8, t)],
      ] as [string, number, number][];
    if (k < 0.9) {
      const w = smooth(0.78, 0.9, k);
      return [
        ["Hit_Knockback", Math.min(k, 0.82), 1 - w],
        ["LayToIdle", Math.max(0, k - 0.83) * 1.3, w],
      ] as [string, number, number][];
    }
    const s = k - 0.83;
    if (s < UP)
      return [["LayToIdle", s * 1.3, 1]] as [string, number, number][];
    const r = s - UP;
    return [
      ["LayToIdle", layLen - 0.01, 1 - smooth(0, 0.25, r)],
      ["Zombie_Scratch", Math.min(r, 1.79), smooth(0, 0.25, r)],
    ] as [string, number, number][];
  };
  // Leaves, motes, embers, mist and lamp flicker: a function of the clock.
  const scriptContact = new T.Vector3(
    0.15,
    height(0.15, spiritZ(HIT)) + 1.16,
    spiritZ(HIT),
  );
  const ambient = (t: number, burstAt: number, contact: T.Vector3) => {
    const age = t - burstAt;
    const spread = reduced.matches ? 0 : pulse(age);
    uWind.value = reduced.matches ? 0 : t;
    if (rain) {
      const [hips, spine] = ronin.jointPoints!(["hips", "spine1"]);
      tails!.update(
        uWind.value,
        hips,
        spine,
        ronin.root.rotation.y,
        dojoPaused || reduced.matches,
      );
      rain.drizzle.visible = !ascii && !reduced.matches;
      if (drops) drops.visible = ascii && !reduced.matches;
      otherFeet.value.copy(
        partner.root.visible ? partner.root.position : yurei.root.position,
      );
      if (
        (dojo && !partner.root.visible) ||
        (!dojo && live && F.mode === "gone")
      )
        otherFeet.value.set(100, 0, 100);
    }
    falling.visible = !ascii && !reduced.matches;
    // Falling leaves: each drifts from the canopy on its own period.
    for (let k = 0; !reduced.matches && k < FALL; k++) {
      const [a, b, cc, d, e] = fallSeed[k],
        period = 6 + a * 5,
        f = ((t + b * period) % period) / period,
        tree = k % 3 === 0 ? [5.1, -6.6] : [-4.7, -3.9],
        x = tree[0] + (cc - 0.5) * 5 + Math.sin(f * 9 + d * 6) * 0.5 + f * 1.5,
        zz = tree[1] + (d - 0.5) * 5 + Math.cos(f * 7 + e * 6) * 0.4,
        y = height(x, zz) + 5.2 * (1 - f) + 0.02;
      tmpE.set(
        t * (1 + e * 2) + a * 6,
        t * 0.7 + b * 6,
        t * (0.8 + d) + cc * 6,
      );
      tmpQ.setFromEuler(tmpE);
      tmpM.compose(
        v3.set(x, y, zz),
        tmpQ,
        new T.Vector3(1, 1, 1).multiplyScalar(f > 0.98 ? 0 : 1),
      );
      falling.setMatrixAt(k, tmpM);
      fx.leaf(k, x, y, zz, f);
    }
    falling.instanceMatrix.needsUpdate = true;

    // Motes: fireflies drift, spirit sparks circle her, burst on the hit.
    const sp = yurei.root.position,
      lp = lamp.group.position;
    for (let k = 0; k < AMBIENT; k++) {
      const [a, b, cc, d] = moteSeed[k];
      let x: number, y: number, zz: number, r: number, g: number, bl: number;
      if (k < FIREFLIES) {
        // fireflies over the grass
        x = (a - 0.5) * 14 + Math.sin(t * 0.4 + d * 9) * 0.6;
        zz = (b - 0.5) * 12 - 2 + Math.cos(t * 0.33 + a * 9) * 0.6;
        y = height(x, zz) + 0.3 + cc * 1.4 + Math.sin(t * 0.9 + b * 7) * 0.15;
        const on = Math.max(0, Math.sin(t * (1.3 + d) + a * 20)) ** 3;
        [r, g, bl] = [1.6 * on, 2.2 * on, 0.7 * on];
      } else if (k < FIREFLIES + SPIRITS) {
        // spirit motes, flung outward at the hit
        const ang = a * 6.3 + t * (0.6 + b * 0.5),
          burst = spread * (0.8 + cc * 1.6),
          rad = 0.35 + b * 0.5 + burst;
        x = sp.x + Math.cos(ang) * rad;
        zz = sp.z + Math.sin(ang) * rad;
        y = sp.y + 0.3 + cc * 1.5 + ((t * 0.35 + d) % 1) * 0.6;
        const fade =
          (0.6 + 0.4 * Math.sin(t * 3 + a * 30)) *
          (1 - 0.7 * (1 - smooth(0, 0.22, Math.abs(y - sp.y - 1.55))));
        [r, g, bl] = [0.45 * fade, 0.95 * fade, 1.6 * fade];
      } else {
        // embers rising out of the lantern's windows
        const life = (t * (0.35 + a * 0.3) + b) % 1;
        x = lp.x + (cc - 0.5) * 0.3 + Math.sin(life * 6 + d * 6) * 0.08;
        zz = lp.z + (d - 0.5) * 0.3;
        y = lp.y + 1.35 + life * 1.6;
        const glow = (1 - life) * 2.4;
        [r, g, bl] = [glow, glow * 0.45, glow * 0.12];
      }
      fx.pos.setXYZ(k, x, y, zz);
      fx.colour.setXYZ(k, r, g, bl);
    }
    fx.update(t, age, contact, reduced.matches);
    for (const m of mists) m.uniforms.uTime.value = uWind.value;
    haze.uniforms.uTime.value = uWind.value;
    (sky.material as T.ShaderMaterial).uniforms.uTime.value = t;
    grade.uniforms.uTime.value = t;
    lamp.light.intensity =
      14 * (0.92 + 0.05 * Math.sin(t * 7.1) + 0.03 * Math.sin(t * 17.3));
  };
  const drawTrail = (
    tips: T.Vector3[],
    guards: T.Vector3[],
    fades: number[],
    gain: number,
  ) => {
    for (let k = 0; k < TRAIL; k++) {
      // ribbon over the outer half of the blade
      v3.copy(guards[k]).lerp(tips[k], 0.5);
      trailPos.set([v3.x, v3.y, v3.z, tips[k].x, tips[k].y, tips[k].z], k * 6);
      trailFade[k * 2] = trailFade[k * 2 + 1] = fades[k];
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.aFade.needsUpdate = true;
    trailMat.uniforms.uGain.value = gain;
  };
  // The strike only: not the wind-up, not the recovery.
  const strike = (c: number) =>
    smooth(0.34, 0.39, c) * (1 - smooth(0.5, 0.6, c));

  // ---- scripted exchange (?still captures, ?demo plays it)
  const set = (t: number) => {
    if (view === "release" || view === "tour") {
      atWater(t, -1, view === "release" ? t : -1, view === "tour" ? t : null);
      return;
    }
    if (view === "pond" || view === "echo") {
      atWater(t, view === "echo" ? t : Infinity);
      return;
    }
    enter(false);
    ronin.root.rotation.y = Math.PI;
    t = ((t % LOOP) + LOOP) % LOOP;
    ronin.stance!(1);
    const ta = warp(t),
      tips: T.Vector3[] = [],
      guards: T.Vector3[] = [],
      fades: number[] = [];
    for (let k = TRAIL - 1; k >= 0; k--) {
      const tk = ta - k * 0.008;
      ronin.root.position.set(-0.18, height(-0.18, roninZ(tk)), roninZ(tk));
      ronin.pose(roninAt(tk));
      ronin.blade!(tip, guard);
      tips.push(tip.clone());
      guards.push(guard.clone());
      fades.push(strike(tk - SWING));
    }
    const cut = ta - SWING;
    drawTrail(
      tips,
      guards,
      fades,
      0.5 * smooth(0.34, 0.37, cut) * (1 - smooth(0.6, 0.72, cut)),
    );
    const z = spiritZ(ta),
      flash = ta > HIT ? Math.exp(-(ta - HIT) * 6) : 0;
    yurei.root.position.set(
      0.15,
      height(0.15, z) + 0.1 + 0.035 * Math.sin(ta * 1.7),
      z,
    );
    yurei.root.rotation.y = 0.06 * Math.sin(ta * 0.7);
    yurei.pose(yureiAt(ta));
    warnAt(0.15, z, yurei.root.rotation.y, ta - HIT - 0.83 - UP);
    yurei.tick(ta, flash);
    yurei.light!.intensity = 2.4 + 2 * flash + 0.5 * Math.sin(t * 5.3);
    ambient(t, HIT, scriptContact);
    focus(0, (roninZ(ta) + z) / 2);
    ronin.root.position.set(-0.18, height(-0.18, roninZ(ta)), roninZ(ta));
    ronin.root.rotation.y = Math.PI;
    ronin.pose(roninAt(ta));
    ronin.blade!(tip, guard);
    bladeFx.draw(
      t,
      t - HIT,
      scriptContact,
      ronin.root.position,
      guard,
      tip,
      true,
      reduced.matches,
    );
    charge(t, Infinity);
    setView(view, t);
  };

  // ---- live play: the same corner under real input, fixed 60 Hz steps
  type Input = Record<
    "up" | "down" | "left" | "right" | "run" | "cut" | "guard",
    boolean
  >;
  const held: Input = {
    up: false,
    down: false,
    left: false,
    right: false,
    run: false,
    cut: false,
    guard: false,
  };
  const keymap: Record<string, keyof Input> = {
    KeyW: "up",
    ArrowUp: "up",
    KeyS: "down",
    ArrowDown: "down",
    KeyA: "left",
    ArrowLeft: "left",
    KeyD: "right",
    ArrowRight: "right",
    ShiftLeft: "run",
    ShiftRight: "run",
    KeyJ: "cut",
    KeyQ: "guard",
    Space: "cut",
  };
  let queued = false,
    queuedRoll = false,
    queuedTechnique = false;
  addEventListener("keydown", (e) => {
    const k = keymap[e.code];
    if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
    if (
      lake ||
      dojo ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLInputElement
    )
      return;
    if (e.code === "Space") {
      if (!e.repeat) queuedRoll = true;
      e.preventDefault();
      return;
    }
    if (e.code === "KeyK") {
      if (!e.repeat) queuedTechnique = true;
      e.preventDefault();
      return;
    }
    if (k) {
      held[k] = true;
      if (k === "cut") queued = true;
      e.preventDefault();
    }
  });
  addEventListener("keyup", (e) => {
    const k = keymap[e.code];
    if (k) held[k] = false;
  });
  // Mode Lihat (V): the wide framing, wheel zoom and drag pan.
  let wide = false,
    zoom = 1,
    drag: [number, number] | null = null;
  const pan = new T.Vector3();
  addEventListener("keydown", (e) => {
    if (lake || dojo || e.code !== "KeyV" || e.repeat) return;
    wide = !wide;
    if (!wide) pan.set(0, 0, 0);
  });
  renderer.domElement.addEventListener(
    "wheel",
    (e) => {
      if (dojo) {
        dojoGap = T.MathUtils.clamp(dojoGap + e.deltaY * 0.003, -0.7, 2);
        e.preventDefault();
        return;
      }
      if (lake) {
        magnify = T.MathUtils.clamp(
          magnify * Math.exp(e.deltaY * 0.00084),
          0.82,
          1.48,
        );
        e.preventDefault();
        return;
      }
      if (!wide) return;
      zoom = T.MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.001), 0.7, 1.8);
      e.preventDefault();
    },
    { passive: false },
  );
  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (lake) stopTour();
    if (dojo || lake || wide) {
      renderer.domElement.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY];
    } else if (e.pointerType === "touch" && e.clientX < innerWidth * 0.52) {
      surface?.joystick(e.clientX, e.clientY);
      stick = { x: e.clientX, y: e.clientY, id: e.pointerId };
      renderer.domElement.setPointerCapture(e.pointerId);
    } else if (e.button === 2) held.guard = true;
    else queued = true;
  });
  renderer.domElement.addEventListener("contextmenu", (e) =>
    e.preventDefault(),
  );
  renderer.domElement.style.touchAction = "none";
  let stick: { x: number; y: number; id: number } | null = null;
  const release = (e: PointerEvent) => {
    drag = null;
    if (e.button === 2) held.guard = false;
    if (stick?.id === e.pointerId) {
      surface?.joystick();
      stick = null;
      held.up = held.down = held.right = held.left = held.run = false;
    }
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  function clearInput() {
    drag = null;
    surface?.joystick();
    stick = null;
    queued = queuedRoll = queuedTechnique = false;
    for (const k of Object.keys(held) as (keyof Input)[]) held[k] = false;
  }
  addEventListener("blur", clearInput);
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (stick?.id === e.pointerId) {
      const dx = e.clientX - stick.x,
        dy = e.clientY - stick.y;
      surface?.joystick(stick.x, stick.y, dx, dy);
      held.up = dy < -13;
      held.down = dy > 13;
      held.left = dx < -13;
      held.right = dx > 13;
      held.run = Math.hypot(dx, dy) > 55;
    }
    if (!drag) return;
    if (dojo) {
      dojoYaw += (e.clientX - drag[0]) * 0.006;
      drag = [e.clientX, e.clientY];
      return;
    }
    if (lake) {
      angle = T.MathUtils.clamp(
        angle - (e.clientX - drag[0]) * 0.006,
        -1.34,
        1.34,
      );
      elevation = T.MathUtils.clamp(
        elevation + (e.clientY - drag[1]) * 0.004,
        -0.21,
        0.44,
      );
      drag = [e.clientX, e.clientY];
      return;
    }
    const k = 0.012 * zoom;
    pan.x = T.MathUtils.clamp(pan.x - (e.clientX - drag[0]) * k, -6, 6);
    pan.z = T.MathUtils.clamp(pan.z - (e.clientY - drag[1]) * k, -6, 6);
    drag = [e.clientX, e.clientY];
  });
  const attackLen = ronin.clips.get("Sword_Attack")!.duration,
    hitLen = ronin.clips.get("Hit_Chest")!.duration,
    idleLen = ronin.clips.get("Idle_Loop")!.duration,
    rollLen = ronin.clips.get("Roll")!.duration;
  type Parts = [string, number, number][];
  const P = {
    x: -0.18,
    z: 1.9,
    face: Math.PI,
    speed: 0,
    idleT: 0,
    walkT: 0,
    jogT: 0,
    cutT: -1,
    struck: false,
    // 0 calm (Idle_Loop, sword sheathed), 1 on guard (Sword_Idle, drawn)
    combat: 0,
    hitT: -1,
    rollT: -1,
    martialT: -1,
    martialId: 28,
    martialFace: 0,
    vx: 0,
    vz: 0,
    guardTime: 0,
    guardWeight: 0,
    deathT: 0,
    vitals: resetVitals(),
    wins: 0,
    focus: 0,
    counter: 0,
    feedback: "",
    feedbackUntil: 0,
  };
  const F = {
    x: 0.15,
    z: -4.6,
    face: 0,
    mode: "walk",
    modeT: 0,
    clipT: 0,
    hits: 0,
    flashAt: -9,
    from: [] as Parts,
    fadeT: 1,
    spawn: 0,
    round: 1,
    attacks: 0,
  };
  const ring = Array.from({ length: TRAIL }, () => ({
    tip: new T.Vector3(),
    guard: new T.Vector3(),
    fade: 0,
  }));
  const camAim = new T.Vector3(P.x + aimX(), height(P.x, P.z) + 1.39, P.z - 2),
    aimTo = new T.Vector3(),
    camOff = CHASE.clone(),
    camWide = new T.Vector3(),
    WIDE = new T.Vector3(4.2, 3.95, 10.5);
  let lastAspect = camera.aspect,
    camClock = 0,
    frameGap = 1 / 60;
  let hudSync = () => {},
    hurtAt = -9;
  let clock = 0,
    stopUntil = -1,
    hitAt = -9,
    live = false,
    lastFoe: Parts = [];
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  // The clearing, the lantern and the gate's pillars are solid.
  const keepOut = (o: { x: number; z: number }, r: number) => {
    const d = Math.hypot(o.x, o.z + 1.5);
    if (d > 8.5) {
      o.x *= 8.5 / d;
      o.z = -1.5 + (o.z + 1.5) * (8.5 / d);
    }
    for (const [x, z, rr] of solids) {
      const dx = o.x - x,
        dz = o.z - z,
        dd = Math.hypot(dx, dz),
        min = rr + r;
      if (dd < min && dd > 1e-4) {
        o.x = x + (dx / dd) * min;
        o.z = z + (dz / dd) * min;
      }
    }
  };
  const cleared = () => storm && P.wins >= 3;
  const attackPattern = () =>
    pattern(storm ? F.round : 1, Math.max(0, F.attacks - 1));
  const scratchTime = () => (F.modeT * 0.75) / attackPattern().windup;
  const foeMode = (m: string) => {
    F.from = lastFoe;
    F.fadeT = 0;
    F.mode = m;
    if (m === "scratch") {
      F.attacks++;
      sound?.play("threat");
    }
    F.modeT = 0;
  };
  const feedback = (message: string) => {
    P.feedback = message;
    P.feedbackUntil = clock + 1.65;
  };
  const restart = () => {
    Object.assign(P, {
      x: -0.18,
      z: 1.9,
      face: Math.PI,
      speed: 0,
      vx: 0,
      vz: 0,
      cutT: -1,
      hitT: -1,
      rollT: -1,
      martialT: -1,
      guardTime: 0,
      guardWeight: 0,
      deathT: 0,
      vitals: resetVitals(),
      wins: 0,
      focus: 0,
      counter: 0,
    });
    Object.assign(F, {
      x: 0.15,
      z: -4.6,
      face: 0,
      hits: 0,
      round: 1,
      attacks: 0,
      spawn: clock,
    });
    foeMode("walk");
    clearInput();
    stopUntil = hitAt = hurtAt = arenaEcho = F.flashAt = -99;
    camClock = 0;
    P.combat = 0;
    P.idleT = P.walkT = P.jogT = 0;
    F.clipT = 0;
    F.fadeT = 1;
    for (const joint of ring) joint.fade = 0;
    feedback("Duel dimulai");
    poseArena(false);
  };
  const hitSpirit = (damage: number, impact: number, echo = false) => {
    if (F.hits >= 3 || F.mode === "gone") return;
    sound?.play(echo ? "echo" : "hit");
    const counter = storm && clock < P.counter && !echo;
    if (!counter && !echo)
      surface?.flash(
        F.hits === 2
          ? "Serangan penentu"
          : P.martialT >= 0
            ? "Jurus kena"
            : "Tebasan kena",
        "aura",
      );
    F.hits = Math.min(3, F.hits + damage + Number(counter));
    if (!echo) P.focus = Math.min(100, P.focus + 34);
    P.counter = 0;
    if (counter) feedback("Serangan balik ×2");
    F.flashAt = hitAt = clock;
    liveContact.set(F.x, height(F.x, F.z) + impact, F.z);
    stopUntil = clock + 0.075;
    foeMode("hit");
  };
  const step = (dt: number) => {
    clock += dt;
    const slow = clock < stopUntil ? 0.12 : 1,
      da = dt * slow;
    if (P.vitals.hp <= 0) {
      P.deathT += da;
      poseArena(false);
      return;
    }
    if (cleared()) {
      F.modeT += da;
      P.idleT += da;
      P.guardWeight = P.speed = 0;
      P.martialT = P.rollT = P.cutT = -1;
      P.combat *= 0.94;
      poseArena(false);
      return;
    }
    recover(P.vitals, da, held.guard);
    // Player: move relative to the camera, cut on press.
    const fwd = camera.getWorldDirection(new T.Vector3()).setY(0).normalize(),
      right = new T.Vector3(-fwd.z, 0, fwd.x),
      dir = right
        .multiplyScalar(+held.right - +held.left)
        .addScaledVector(fwd, +held.up - +held.down);
    const free = P.cutT < 0 && P.hitT < 0 && P.rollT < 0 && P.martialT < 0;
    P.guardTime = free && held.guard ? P.guardTime + da : 0;
    P.guardWeight +=
      (+(free && held.guard) - P.guardWeight) * Math.min(1, da * 13);
    const guarding = free && held.guard;
    if (queuedRoll && free && spend(P.vitals, 22)) {
      sound?.play("roll");
      P.rollT = 0;
      if (dir.lengthSq() > 0.01) P.face = Math.atan2(dir.x, dir.z);
      queuedRoll = false;
      queued = false;
      queuedTechnique = false;
    } else if (queuedTechnique && free && !guarding && spend(P.vitals, 24)) {
      P.martialT = 0;
      P.martialId = activeTechnique;
      if (F.mode !== "gone" && Math.hypot(F.x - P.x, F.z - P.z) < 3.5)
        P.face = Math.atan2(F.x - P.x, F.z - P.z);
      P.martialFace = P.face;
      queuedTechnique = false;
      queued = false;
    }
    if (free && queuedRoll && P.vitals.stamina < 22) {
      queuedRoll = false;
      feedback("Stamina kurang");
    }
    if (free && queuedTechnique && P.vitals.stamina < 24) {
      queuedTechnique = false;
      feedback("Stamina kurang");
    }
    if (!free) {
      queuedRoll = false;
      queuedTechnique = false;
    }
    if (
      queued &&
      free &&
      !guarding &&
      P.rollT < 0 &&
      P.martialT < 0 &&
      spend(P.vitals, 15)
    ) {
      sound?.play("blade");
      P.cutT = 0;
      P.struck = false;
      queued = false;
    }
    if (queued && free && P.vitals.stamina < 15) {
      queued = false;
      feedback("Stamina kurang");
    }
    // A press in the last 0.4 s of a cut is kept for the next one.
    if (P.cutT >= 0 && P.cutT < attackLen - 0.4) queued = false;
    // Soft lock: a cut turns toward a spirit within reach.
    const reach = Math.hypot(F.x - P.x, F.z - P.z);
    if (P.cutT >= 0 && P.cutT < 0.3 && F.mode !== "gone" && reach < 3)
      P.face +=
        wrap(Math.atan2(F.x - P.x, F.z - P.z) - P.face) * Math.min(1, da * 14);
    if (!free || P.rollT >= 0 || P.martialT >= 0 || P.cutT >= 0) {
      P.vx = P.vz = 0;
    }
    if (P.rollT >= 0) {
      P.rollT += da * 1.35;
      const v = 4.4 * Math.sin(Math.PI * Math.min(1, P.rollT / rollLen));
      P.x += Math.sin(P.face) * v * da;
      P.z += Math.cos(P.face) * v * da;
      if (P.rollT >= rollLen) P.rollT = -1;
      P.speed = 0;
    } else if (P.martialT >= 0) {
      const r = routineById(P.martialId),
        from = P.martialT / r.seconds;
      P.martialT += da;
      const to = Math.min(1, P.martialT / r.seconds),
        a = sampleRoutine(r, from)[0],
        b = sampleRoutine(r, to)[0],
        dv = b.forward - a.forward;
      P.x += Math.sin(P.martialFace) * dv;
      P.z += Math.cos(P.martialFace) * dv;
      if (crossedImpact(r, from, to)) {
        const dx = F.x - P.x,
          dz = F.z - P.z,
          d = Math.hypot(dx, dz);
        if (
          F.mode !== "gone" &&
          d < 1.55 &&
          clearPath(P, F, 0.06) &&
          (Math.sin(P.martialFace) * dx + Math.cos(P.martialFace) * dz) /
            (d || 1) >
            0.3
        ) {
          hitSpirit(1, 1.14);
        }
      }
      if (to >= 1) P.martialT = -1;
      P.speed = 0;
    } else if (P.cutT >= 0) {
      P.cutT += da;
      if (P.cutT > 0.22 && P.cutT < 0.46) {
        P.x += Math.sin(P.face) * 2.3 * da;
        P.z += Math.cos(P.face) * 2.3 * da;
      }
      if (!P.struck && P.cutT >= 0.44) {
        P.struck = true;
        const dx = F.x - P.x,
          dz = F.z - P.z,
          d = Math.hypot(dx, dz),
          ahead = (Math.sin(P.face) * dx + Math.cos(P.face) * dz) / (d || 1);
        if (
          F.mode !== "gone" &&
          d < 2.0 &&
          clearPath(P, F, 0.06) &&
          ahead > 0.45
        ) {
          hitSpirit(1, 1.16);
        }
      }
      if (P.cutT > attackLen + 0.1) P.cutT = -1;
      P.speed *= 0.8;
    } else if (P.hitT >= 0) {
      // Staggered by a claw: pushed back, no steering.
      P.hitT += da;
      const back = 1.6 * Math.exp(-P.hitT * 7);
      P.x -= Math.sin(P.face) * back * da;
      P.z -= Math.cos(P.face) * back * da;
      if (P.hitT > hitLen) P.hitT = -1;
      P.speed *= 0.8;
    } else {
      const moving = dir.lengthSq() > 0.01;
      if (moving) dir.normalize();
      const v = guarding ? 0.9 : held.run && P.vitals.stamina > 5 ? 3.6 : 1.7;
      if (moving && v > 3) {
        P.vitals.stamina = Math.max(0, P.vitals.stamina - da * 9);
        P.vitals.cooldown = 0.35;
      }
      const response = 1 - Math.exp(-da * (moving ? 12 : 18));
      P.vx += (dir.x * v - P.vx) * response;
      P.vz += (dir.z * v - P.vz) * response;
      P.x += P.vx * da;
      P.z += P.vz * da;
      P.speed = Math.hypot(P.vx, P.vz);
      if (guarding && F.mode !== "gone")
        P.face +=
          wrap(Math.atan2(F.x - P.x, F.z - P.z) - P.face) *
          Math.min(1, da * 15);
      else if (moving)
        P.face +=
          wrap(Math.atan2(dir.x, dir.z) - P.face) * Math.min(1, da * 13);
    }
    keepOut(P, 0.35);
    P.idleT += da;
    P.walkT += (da * Math.max(P.speed, 0.4)) / 1.7;
    P.jogT += (da * Math.max(P.speed, 0.4)) / 3.6;

    // Yurei: drift in, claw when close, reel when cut, fade after three.
    F.modeT += da;
    F.fadeT += da;
    F.clipT += da;
    const toP = Math.hypot(P.x - F.x, P.z - F.z);
    const target = F.mode === "walk" ? waypoint(F, P) : P;
    const attack = attackPattern();
    if (
      F.mode === "walk" ||
      F.mode === "idle" ||
      (F.mode === "scratch" && scratchTime() < 0.34)
    ) {
      F.face +=
        wrap(Math.atan2(target.x - F.x, target.z - F.z) - F.face) *
        Math.min(1, da * 7);
    }
    if (F.mode === "walk") {
      const next = pattern(storm ? F.round : 1, F.attacks);
      if (toP > next.range - 0.4 || !clearPath(F, P, 0.08)) {
        const d = Math.hypot(target.x - F.x, target.z - F.z);
        const speed =
          0.95 + Math.min(0.7, (F.round - 1) * (storm ? 0.31 : 0.12));
        const f = Math.min(1, (speed * da) / Math.max(0.001, d));
        F.x += (target.x - F.x) * f;
        F.z += (target.z - F.z) * f;
      } else foeMode("scratch");
    } else if (F.mode === "scratch" && scratchTime() > 1.8) foeMode("idle");
    else if (
      F.mode === "scratch" &&
      F.modeT - da < attack.windup &&
      F.modeT >= attack.windup &&
      toP < attack.range &&
      clearPath(F, P, 0.06) &&
      P.hitT < 0 &&
      (Math.sin(F.face) * (P.x - F.x) + Math.cos(F.face) * (P.z - F.z)) /
        (toP || 1) >
        attack.cosine
    ) {
      const faceOK =
        Math.cos(wrap(Math.atan2(F.x - P.x, F.z - P.z) - P.face)) > 0.35;
      const result = strikeResult(
        P.vitals,
        guarding,
        P.guardTime,
        faceOK,
        P.rollT >= 0.05 && P.rollT < rollLen * 0.83,
      );
      if (result === "parry") {
        sound?.play("parry");
        P.counter = clock + 1.5;
        P.focus = Math.min(100, P.focus + 50);
        feedback(storm ? "Tangkis! Balas sekarang" : "Tangkisan tepat!");
        foeMode("hit");
        stopUntil = clock + 0.09;
        F.flashAt = hitAt = clock;
        liveContact.set(F.x, height(F.x, F.z) + 1.12, F.z);
      } else if (result === "block") {
        feedback("Ditahan");
        hurtAt = clock;
      } else if (result === "dodge") feedback("Terhindar");
      else {
        P.cutT = P.rollT = P.martialT = -1;
        sound?.play("wound");
        P.hitT = 0;
        P.face = Math.atan2(F.x - P.x, F.z - P.z);
        hurtAt = clock;
        feedback(P.vitals.hp <= 0 ? "Ronin tumbang" : "Terkena serangan");
      }
    } else if (
      F.mode === "idle" &&
      F.modeT > (storm ? 0.95 - F.round * 0.15 : 0.9)
    )
      foeMode("walk");
    else if (F.mode === "hit") {
      const push = 2.2 * Math.exp(-F.modeT * 5);
      F.x -= Math.sin(F.face) * push * da;
      F.z -= Math.cos(F.face) * push * da;
      if (F.hits >= 3 && F.modeT > 0.83) {
        P.wins++;
        if (cleared()) sound?.play("win");
        feedback("Roh terusir");
        foeMode("gone");
      } else if (F.modeT > 0.83 + UP) foeMode("idle");
    } else if (F.mode === "gone" && F.modeT > 3.2) {
      P.vitals.hp = Math.min(100, P.vitals.hp + 22);
      Object.assign(F, {
        x: 0.15,
        z: -4.4,
        face: 0,
        hits: 0,
        spawn: clock,
        round: F.round + 1,
        attacks: 0,
      });
      feedback("Gelombang " + F.round);
      foeMode("walk");
    }
    if (F.mode !== "gone") {
      const dx = F.x - P.x,
        dz = F.z - P.z,
        dist = Math.hypot(dx, dz);
      if (dist > 0.001 && dist < 0.73) {
        const push = (0.73 - dist) * 0.5;
        P.x -= (dx / dist) * push;
        P.z -= (dz / dist) * push;
        F.x += (dx / dist) * push;
        F.z += (dz / dist) * push;
      }
      keepOut(P, 0.35);
      keepOut(F, 0.35);
    }
    // Draw when a spirit comes near; sheathe when it is gone or far.
    const want = (F.mode !== "gone" && toP < 5.5) || P.cutT >= 0 ? 1 : 0;
    P.combat += (want - P.combat) * Math.min(1, da * 4);

    poseArena(true);
  };
  // Re-enter the arena at the saved pose without taking an extra combat
  // step or advancing the sword trail in the middle of a swing.
  function poseArena(advance: boolean) {
    const wWalk = smooth(0.1, 1.2, P.speed),
      wJog = smooth(2.0, 3.4, P.speed),
      move: Parts = [
        ["Idle_Loop", P.idleT % idleLen, (1 - wWalk) * (1 - P.combat)],
        ["Sword_Idle", P.idleT % 1.667, (1 - wWalk) * P.combat],
        ["Walk_Loop", P.walkT % 1.333, wWalk * (1 - wJog)],
        ["Jog_Fwd_Loop", P.jogT % 0.933, wWalk * wJog],
      ];
    let parts = move;
    if (P.cutT >= 0) {
      const w = Math.min(
        smooth(0, 0.12, P.cutT),
        1 - smooth(attackLen - 0.15, attackLen + 0.1, P.cutT),
      );
      parts = [
        ["Sword_Attack", P.cutT, w],
        ...move.map(
          ([n, t, m]) => [n, t, m * (1 - w)] as [string, number, number],
        ),
      ];
    }
    if (P.hitT >= 0) {
      const w = Math.min(
        smooth(0, 0.08, P.hitT),
        1 - smooth(hitLen - 0.15, hitLen, P.hitT),
      );
      parts = [
        ["Hit_Chest", P.hitT, w],
        ...parts.map(
          ([n, t, m]) => [n, t, m * (1 - w)] as [string, number, number],
        ),
      ];
    }
    ronin.root.position.set(
      P.x,
      height(P.x, P.z) + (Math.hypot(P.x, P.z + 0.6) < 3.15 ? 0.04 : 0),
      P.z,
    );
    // Ease only the rendered idle/walk turn. All attacks, guards and
    // contact tests keep their simulated headings and exact active frames.
    const cruising =
      advance &&
      P.martialT < 0 &&
      P.rollT < 0 &&
      P.cutT < 0 &&
      P.hitT < 0 &&
      P.guardWeight < 0.01;
    ronin.root.rotation.y = cruising
      ? turnToward(ronin.root.rotation.y, P.face, 1 / 60)
      : P.face;
    ronin.stance!(
      P.martialT >= 0 || P.rollT >= 0 || P.guardWeight > 0.35 ? 0 : P.combat,
    );
    if (P.rollT >= 0) {
      const w = Math.min(
        smooth(0, 0.12, P.rollT),
        1 - smooth(rollLen - 0.14, rollLen, P.rollT),
      );
      parts = [
        ["Roll", P.rollT, w],
        ...move.map(
          ([n, t, m]) => [n, t, m * (1 - w)] as [string, number, number],
        ),
      ];
    }
    if (P.vitals.hp <= 0) {
      const death = ronin.clips.get("Death01")!;
      parts = [["Death01", Math.min(death.duration - 0.01, P.deathT), 1]];
    }
    ronin.pose(parts);
    if (P.martialT >= 0) {
      const r = routineById(P.martialId),
        a = performancePose(r, P.martialT / r.seconds)[0];
      ronin.root.rotation.y = P.martialFace + (a.turn * Math.PI) / 180;
      const blend = Math.min(
        smooth(0, 0.17, P.martialT),
        1 - smooth(r.seconds - 0.2, r.seconds, P.martialT),
      );
      ronin.martial!(a, blend, r.style.includes("silat") ? 0.6 : 0.94);
    } else if (
      P.guardWeight > 0.01 &&
      P.hitT < 0 &&
      P.cutT < 0 &&
      P.rollT < 0
    ) {
      ronin.martial!(
        martialPose({
          lean: 10,
          la: 57,
          lf: 155,
          ra: 55,
          rf: 153,
          lt: 27,
          ls: -19,
          rt: -17,
          rs: -6,
          latL: 0.09,
          latR: -0.09,
        }),
        P.guardWeight,
      );
    }
    ronin.blade!(tip, guard);
    if (advance) {
      const r0 = ring.shift()!;
      r0.tip.copy(tip);
      r0.guard.copy(guard);
      r0.fade = P.cutT >= 0 ? strike(P.cutT) : 0;
      ring.push(r0);
    }

    const now: Parts =
      F.mode === "walk"
        ? [["Zombie_Walk_Fwd_Loop", F.clipT % 1.333, 1]]
        : F.mode === "scratch"
          ? [["Zombie_Scratch", Math.min(scratchTime(), 1.79), 1]]
          : F.mode === "hit"
            ? [
                [
                  "Hit_Knockback",
                  Math.min(F.modeT, 0.82),
                  1 - smooth(0.78, 0.9, F.modeT),
                ],
                [
                  "LayToIdle",
                  Math.min(Math.max(0, F.modeT - 0.83) * 1.3, layLen - 0.01),
                  smooth(0.78, 0.9, F.modeT),
                ],
              ]
            : F.mode === "gone"
              ? // Banished: stays down where the last cut threw it and
                // dissolves.
                [["Hit_Knockback", 0.82, 1]]
              : [["Zombie_Idle_Loop", F.clipT % 1.333, 1]];
    const f = smooth(0, 0.2, F.fadeT),
      foeParts: Parts = [
        ...now.map(([n, t, w]) => [n, t, w * f] as [string, number, number]),
        ...F.from.map(
          ([n, t, w]) => [n, t, w * (1 - f)] as [string, number, number],
        ),
      ];
    lastFoe = now;
    yurei.root.position.set(
      F.x,
      height(F.x, F.z) + 0.1 + 0.035 * Math.sin(clock * 1.7),
      F.z,
    );
    yurei.root.rotation.y = F.face;
    yurei.pose(foeParts);
    warn.scale.setScalar(attackPattern().range / WARN_R);
    warnAt(F.x, F.z, F.face, F.mode === "scratch" ? scratchTime() : -1);
  }
  const liveFrame = () => {
    const flash = clock > F.flashAt ? Math.exp(-(clock - F.flashAt) * 6) : 0,
      gone =
        F.mode === "gone"
          ? smooth(0.7, 2.2, F.modeT)
          : 1 - smooth(0, 1, clock - F.spawn);
    yurei.tick(clock, flash, F.spawn ? gone : F.mode === "gone" ? gone : 0);
    yurei.light!.intensity =
      (2.4 + 2 * flash + 0.5 * Math.sin(clock * 5.3)) *
      (1 - (F.mode === "gone" ? gone : 0));
    drawTrail(
      ring.map((r) => r.tip),
      ring.map((r) => r.guard),
      ring.map((r) => r.fade),
      0.5 * (P.cutT >= 0 ? 1 : 0),
    );
    ambient(clock, hitAt, liveContact);
    ronin.blade!(tip, guard);
    bladeFx.draw(
      clock,
      clock - hitAt,
      liveContact,
      ronin.root.position,
      guard,
      tip,
      P.combat >= 0.5 && P.martialT < 0 && P.rollT < 0 && P.guardWeight < 0.4,
      reduced.matches,
    );
    charge(clock, clock - arenaEcho);
    // Chase camera close behind the Ronin; Mode Lihat pulls back to the
    // wide framing. Eased by time, so frame rate does not change the feel.
    aimTo.set(P.x + aimX(), height(P.x, P.z) + 1.39, P.z - 2.0);
    if (storm && !wide) {
      const near = 1 - smooth(2.5, 6, Math.hypot(F.x - P.x, F.z - P.z));
      const track = F.mode === "gone" ? 1 - smooth(0.5, 2, F.modeT) : 1;
      aimTo.set(
        P.x +
          aimX() +
          (F.x - P.x) * 0.36 * track -
          0.54 * (1 - near) * (1 - portrait()),
        height(P.x, P.z) + 1.09,
        P.z -
          1.4 +
          near * 1.22 +
          (F.z - P.z) * 0.35 * track +
          0.88 * (1 - near) * (1 - portrait()),
      );
      const narrow = portrait();
      const dx = F.x - P.x,
        dz = F.z - P.z;
      // Frame both silhouettes on a narrow device. Widen the lens distance
      // as the actors separate across the screen, with a cap for the arena.
      aimTo.y -= narrow * 0.38;
      aimTo.x += narrow * (-aimX() + dx * 0.04 * track);
      aimTo.z += narrow * (1.22 - near * 1.22 + dz * 0.035 * track);
      const spread = Math.min(3.6, Math.abs(dx) * 0.78) * track;
      CHASE.set(
        (1 - narrow) * (2.65 + near * 0.34) + narrow * 0.9,
        1.39 - 0.35 * near + narrow * (1.2 - 0.42 * near),
        5.98 -
          1.74 * near +
          narrow * (1.42 + spread) +
          0.72 * (1 - narrow) * (1 - near),
      );
    }
    if (wide) aimTo.add(pan);
    const snap =
      storm && (camClock === 0 || Math.abs(camera.aspect - lastAspect) > 0.15);
    lastAspect = camera.aspect;
    camAim.lerp(aimTo, snap ? 1 : 1 - Math.exp(-(clock - camClock) * 5));
    camClock = clock;
    camOff.lerp(
      wide ? camWide.copy(WIDE).multiplyScalar(zoom) : CHASE,
      snap ? 1 : 1 - Math.exp(-frameGap * 6),
    );
    camera.position.copy(camAim).add(camOff);
    camera.fov = chaseFov();
    camera.updateProjectionMatrix();
    const k = clock - hitAt,
      h = clock - hurtAt,
      shake =
        (k > 0 ? 0.03 * Math.exp(-k * 12) : 0) +
        (h > 0 ? 0.025 * Math.exp(-h * 10) : 0);
    camera.position.x +=
      (reduced.matches ? 0 : shake) * Math.sin(k * 95 + h * 60);
    camera.position.y +=
      (reduced.matches ? 0 : shake) * Math.cos(k * 77 + h * 50);
    camera.lookAt(camAim);
    hudSync();
  };

  const dojoContact = new T.Vector3();
  const offsets = new Map<string, { dx: number; dz: number; hit: T.Vector3 }>();
  function dojoFrame() {
    const r = routineById(chosen),
      phase = phaseOf(),
      [a, b] = performancePose(r, phase),
      midZ = -0.6,
      solo = !r.paired;
    const put = (actor: Actor, p: typeof a, partnerSide: boolean) => {
      const sign = partnerSide ? -1 : 1,
        base = solo ? 0 : (-sign * r.gap) / 2;
      const x = base + sign * p.forward,
        z = midZ - sign * p.lateral;
      actor.root.position.set(x, height(x, z) + 0.04, z);
      actor.root.rotation.y = (sign * Math.PI) / 2 + (p.turn * Math.PI) / 180;
      actor.martial!(
        p,
        1,
        r.style.includes("Gulat") || r.style.includes("BJJ")
          ? 0.24
          : r.style.includes("silat")
            ? 0.52
            : 0.86,
      );
    };
    partner.root.visible = !solo;
    put(ronin, a, false);
    if (!solo) put(partner, b, true);
    // Contact-aware staging for strikes. At the authored impact only, align
    // the closest striking limb to the receiver's upper-body volume. The
    // small capped correction disappears smoothly on either side of contact.
    // Ground grapples keep their individually authored paired offsets.
    const contactPhase = r.impacts.reduce(
      (nearest, v) =>
        Math.abs(v - phase) < Math.abs(nearest - phase) ? v : nearest,
      -10,
    );
    const contactW =
      r.duel && !solo
        ? 1 - smooth(0.018, 0.13, Math.abs(phase - contactPhase))
        : 0;
    const signature = r.id + "/" + contactPhase;
    if (r.duel && !solo && contactPhase >= 0 && !offsets.has(signature)) {
      // Measure once at the exact impact key. Re-selecting the nearest
      // joint on every frame can jump between opposite arms mid-strike.
      const [leadPose, receivePose] = sampleRoutine(r, contactPhase);
      put(ronin, leadPose, false);
      put(partner, receivePose, true);
      const lead = ronin.jointPoints!([
        "hand.L",
        "hand.R",
        "fore.L",
        "fore.R",
        "toe.L",
        "toe.R",
        "shin.L",
        "shin.R",
      ]);
      const receive = partner.jointPoints!([
        "spine1",
        "spine2",
        "spine3",
        "head",
      ]);
      let best = Infinity,
        limb = lead[0],
        target = receive[0];
      for (const l of lead)
        for (const t of receive) {
          const score =
            Math.abs(l.x - t.x) +
            1.8 * Math.abs(l.y - t.y) +
            1.2 * Math.abs(l.z - t.z);
          if (score < best) {
            best = score;
            limb = l;
            target = t;
          }
        }
      const dx = T.MathUtils.clamp(limb.x - target.x + 0.16, -0.4, 0.15);
      const dz = T.MathUtils.clamp(limb.z - target.z, -0.12, 0.12);
      offsets.set(signature, { dx, dz, hit: limb.clone() });
      put(ronin, a, false);
      put(partner, b, true);
    }
    const offset = offsets.get(signature);
    if (offset && contactW > 0) {
      partner.root.position.x += offset.dx * contactW;
      partner.root.position.z += offset.dz * contactW;
      partner.root.updateMatrixWorld(true);
    }
    warn.visible = false;
    spirit.root.visible = false;
    shades.root.visible = false;
    drawTrail(
      ring.map((v) => v.tip),
      ring.map((v) => v.guard),
      ring.map(() => 0),
      0,
    );
    const t = r.impacts.filter((v) => v <= phase).at(-1);
    dojoContact.set(
      (ronin.root.position.x +
        (solo ? ronin.root.position.x : partner.root.position.x)) *
        0.5,
      1.18,
      midZ,
    );
    const contact = t === undefined ? undefined : offsets.get(r.id + "/" + t);
    if (contact) dojoContact.copy(contact.hit);
    ambient(dojoTime, t === undefined ? -99 : t * r.seconds, dojoContact);
    bladeFx.draw(
      dojoTime,
      99,
      dojoContact,
      ronin.root.position,
      guard,
      tip,
      false,
      true,
    );
    // Mid-side camera allows both a clear full-body silhouette and a view of the shrine.
    const portrait = innerWidth / innerHeight < 0.85;
    matYaw = reduced.matches ? dojoYaw : follow(matYaw, dojoYaw, frameGap);
    matGap = reduced.matches ? dojoGap : follow(matGap, dojoGap, frameGap);
    const distance =
      (portrait ? 7.3 : innerHeight < 510 ? 6.2 : 5.45) +
      matGap +
      (surface ? (innerHeight < 560 ? 1.58 : 0.44) : 0);
    camera.fov = portrait ? 43 : 38;
    camera.updateProjectionMatrix();
    camera.position.set(
      Math.sin(matYaw + 0.17) * distance,
      2.63 + (portrait ? 0.25 : 0),
      midZ + Math.cos(matYaw + 0.17) * distance,
    );
    camera.lookAt(
      0,
      (portrait ? 0.53 : innerHeight < 510 ? 0.18 : 0.38) -
        (surface
          ? innerHeight < 560
            ? 0.54
            : innerHeight < 720
              ? 0.21
              : 0.09
          : 0) +
        0.24 * Math.max(a.lift, b.lift),
      midZ,
    );
    dojoSync();
  }
  function setDojo(on: boolean) {
    if (dojo === on) return;
    clearInput();
    if (on) {
      resumeLake = lake;
      enter(false);
      stopTour();
      dojo = true;
      ronin.ceremonial!(false);
      ronin.training!(true);
      yurei.root.visible = false;
      trainingLight.visible = true;
      dojoTime = 0;
      dojoPaused = false;
      dojoGap = 0;
      matYaw = matGap = dojoYaw = 0;
      dojoFrame();
    } else {
      dojo = false;
      partner.root.visible = false;
      trainingLight.visible = false;
      ronin.training!(false);
      yurei.root.visible = true;
      if (resumeLake) {
        enter(true);
        atWater(lakeTime, lakeTime - echoAt);
      } else {
        poseArena(false);
        liveFrame();
      }
    }
    refresh();
    dojoSync();
  }
  const render = () => {
    renderer.info.reset();
    const t0 = performance.now();
    if (lake)
      pond.reflect(
        renderer,
        scene,
        camera,
        reduced.matches ? 0 : lakeTime,
        ascii,
        grade.uniforms.uTear.value,
      );
    const air = viewPass.letters.uniforms;
    air.uMistTime.value = reduced.matches ? 0 : grade.uniforms.uTime.value;
    air.uLake.value = lake;
    air.uLamp.value.copy(lake ? lantern.position : lamp.group.position);
    air.uLamp.value.y += 1.36;
    composer.render();
    return performance.now() - t0;
  };
  let frameMs = 0;
  const api = {
    ready: false,
    element: select,
    state: () => ({
      menu: menu?.current(),
      wheel: surface?.opened(),
      lake,
      dojo,
      chosen,
      activeTechnique,
      dojoPhase: phaseOf(),
      roll: P.rollT,
      technique: P.martialT,
      element,
      ascii,
      lakeTime,
      clock,
      x: P.x,
      z: P.z,
      hits: F.hits,
      hp: P.vitals.hp,
      stamina: P.vitals.stamina,
      wins: P.wins,
      wave: F.round,
      guard: P.guardWeight,
      foeMode: F.mode,
      foeTime: F.modeT,
      foeX: F.x,
      foeZ: F.z,
      focus: P.focus,
      cleared: cleared(),
      windup: attackPattern().windup,
      cut: P.cutT,
      echo: lake ? lakeTime - echoAt : clock - arenaEcho,
      tour: tourStart !== null,
      release: lakeTime - releaseAt,
    }),
    practice: (id: number, phase: number) => {
      setDojo(true);
      pickRoutine(id);
      dojoPaused = true;
      dojoTime = Math.max(0, Math.min(1, phase)) * routineById(chosen).seconds;
      dojoFrame();
      frameMs = render();
      return {
        id: chosen,
        phase: phaseOf(),
        paired: routineById(chosen).paired,
      };
    },
    set: (t: number, v?: string) => {
      if (dojo) setDojo(false);
      if (v) view = v;
      live = false;
      set(t);
      frameMs = render();
      return frameMs;
    },
    /** Mode Lihat on or off, at a zoom of 0.7..1.8 (evidence captures). */
    lihat: (on: boolean, z = 1) => {
      wide = on;
      zoom = T.MathUtils.clamp(z, 0.7, 1.8);
      if (!on) pan.set(0, 0, 0);
    },
    /**
     * The Ronin's height on screen as a share of the canvas height, from
     * every posed vertex of his visible meshes (PRD v3: at least 1/5).
     */
    heroShare: () => {
      const v = new T.Vector3();
      let lo = Infinity,
        hi = -Infinity;
      ronin.root.updateMatrixWorld(true);
      camera.updateMatrixWorld();
      ronin.root.traverseVisible((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh) return;
        const n = m.geometry.attributes.position.count;
        for (let i = 0; i < n; i += 2) {
          m.getVertexPosition(i, v);
          v.applyMatrix4(m.matrixWorld).project(camera);
          lo = Math.min(lo, v.y);
          hi = Math.max(hi, v.y);
        }
      });
      return (hi - lo) / 2;
    },
    /** Steps live play by n frames of 1/60 s with these keys held. */
    play: (n: number, keys: Partial<Input> = {}, cut = false) => {
      if (dojo) setDojo(false);
      enter(false);
      live = true;
      Object.assign(
        held,
        {
          up: false,
          down: false,
          left: false,
          right: false,
          run: false,
          cut: false,
          guard: false,
        },
        keys,
      );
      if (cut) queued = true;
      for (let i = 0; i < n; i++) step(1 / 60);
      frameGap = n / 60;
      liveFrame();
      frameMs = render();
      return {
        player: [+P.x.toFixed(2), +P.z.toFixed(2)],
        foe: [F.mode, F.hits, +F.x.toFixed(2), +F.z.toFixed(2)],
        hurt: P.hitT >= 0,
        stance: +P.combat.toFixed(2),
      };
    },
    /**
     * Turns the camera about the world up axis on the spot and draws (A-1:
     * a pure turn moves the picture by a known homography, nothing else).
     */
    yaw: (deg: number) => {
      camera.rotateOnWorldAxis(new T.Vector3(0, 1, 0), (deg * Math.PI) / 180);
      camera.updateMatrixWorld();
      frameMs = render();
      return { m: camera.matrixWorld.elements.slice(), fov: camera.fov };
    },
    /**
     * A-1 probe for the world grid only (excludes bind-space actors and effects). Each cell with the glyph most
     * of its pixels show, as [cell key, glyph, pixels sampled, of them showing it].
     */
    glyphs: () => {
      viewPass.probe = true;
      frameMs = render();
      viewPass.probe = false;
      const px = viewPass.readProbe(renderer),
        votes = new Map<string, Map<number, number>>();
      for (let i = 0; i < px.length; i += 8) {
        if (px[i + 3] < 0) continue;
        const key = `${px[i]},${px[i + 1]},${px[i + 2]}`;
        const v = votes.get(key) ?? new Map<number, number>();
        v.set(px[i + 3], (v.get(px[i + 3]) ?? 0) + 1);
        votes.set(key, v);
      }
      return [...votes].map(([key, v]) => {
        const [glyph, most] = [...v].sort((a, b) => b[1] - a[1])[0];
        return [key, glyph, [...v.values()].reduce((a, b) => a + b, 0), most];
      });
    },
    /** Re-deals every cell's glyph (same light, same layout): A-1 control. */
    glyphSeed: (n: number) => {
      viewPass.letters.uniforms.uSeed.value = n;
    },
    /** Draws the current state again, e.g. after a mode switch. */
    redraw: () => (frameMs = render()),
    /**
     * Slides the camera sideways by dx metres, still facing the same point
     * (A-1 evidence: letters must hold to surfaces while the camera moves).
     */
    dolly: (dx: number) => {
      const fwd = camera.getWorldDirection(new T.Vector3()),
        aim = camera.position.clone().addScaledVector(fwd, 8);
      camera.position.addScaledVector(
        new T.Vector3().crossVectors(fwd, camera.up).normalize(),
        dx,
      );
      camera.lookAt(aim);
      return (frameMs = render());
    },
    /** One figure (or the claw mark) alone, white on black: A-3/5/6. */
    mask: (who: "ronin" | "yurei" | "warn") => {
      const root =
          who === "ronin" ? ronin.root : who === "yurei" ? yurei.root : warn,
        fog = scene.fog,
        bg = scene.background;
      root.traverse((o) => o.layers.enable(2));
      scene.fog = null;
      scene.background = new T.Color(0);
      scene.overrideMaterial = new T.MeshBasicMaterial({ color: 0xffffff });
      camera.layers.set(2);
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      scene.fog = fog;
      scene.background = bg;
      camera.layers.enableAll();
      root.traverse((o) => o.layers.disable(2));
    },
    /** Mode Tampilan: "ascii" or "3d" (the same scene, no reload). */
    mode: (m?: "ascii" | "3d") => {
      if (m) setMode(m === "ascii");
      return ascii ? "ascii" : "3d";
    },
    stats: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs?.length ?? 0,
      frameMs,
    }),
  };
  (window as unknown as { __fw: typeof api }).__fw = api;
  // Blade tip speed through the attack clip, to time the trail and hit.
  (window as unknown as { __swing: () => string }).__swing = () => {
    const out: string[] = [],
      prev = new T.Vector3();
    for (let s = 0; s < 1.55; s += 0.03) {
      ronin.pose([["Sword_Attack", s, 1]]);
      ronin.blade!(tip, guard);
      out.push(
        `${s.toFixed(2)} ${(tip.distanceTo(prev) / 0.03).toFixed(1)} y${tip.y.toFixed(2)} z${tip.z.toFixed(2)}`,
      );
      prev.copy(tip);
    }
    return out.join("\n");
  };
  // Triangle budget by object, for the evidence report.
  (window as unknown as { __tris: () => string[] }).__tris = () => {
    const rows: [string, number, boolean][] = [];
    scene.traverse((o) => {
      const m = o as T.Mesh;
      if (!m.isMesh || !m.visible) return;
      const g = m.geometry,
        n = (g.index ? g.index.count : g.attributes.position.count) / 3,
        k = (m as T.InstancedMesh).isInstancedMesh
          ? (m as T.InstancedMesh).count
          : 1;
      rows.push([
        `${m.name || (m.material as T.Material).name || m.type}`,
        n * k,
        m.castShadow,
      ]);
    });
    return rows
      .sort((a, b) => b[1] - a[1])
      .slice(0, 18)
      .map(([n, t, c]) => `${n} ${Math.round(t)}${c ? " shadow" : ""}`);
  };
  addEventListener("resize", () => {
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    CHASE.x = chaseX();
    if (!dojo && (view === "main" || live)) camera.fov = chaseFov();
    if (menu?.current() === "pause") liveFrame();
    fitLetters();
    camera.updateProjectionMatrix();
  });
  const togglePlace = () => {
    if (dojo) {
      setDojo(false);
      return;
    }
    clearInput();
    enter(!lake);
    if (lake) atWater(lakeTime, lakeTime - echoAt);
    else liveFrame();
  };
  const releaseSpirit = () => {
    if (!lake) return;
    stopTour();
    echoAt = -99;
    releaseAt = lakeTime;
    angle = 0.14;
    elevation = 0;
    magnify = 1;
  };
  const toggleTour = () => {
    if (!lake) return;
    if (tourStart !== null) {
      stopTour();
      return;
    }
    angle = 0.14;
    elevation = 0;
    magnify = 1;
    echoAt = releaseAt = -99;
    tourStart = lakeTime;
    refresh();
  };
  const manualSelect = (e: string | null) => {
    stopTour();
    select(e);
  };
  const cast = () => {
    stopTour();
    releaseAt = -99;
    if (lake) {
      angle = 0.14;
      elevation = 0;
      magnify = 1;
      echoAt = lakeTime;
    } else if (storm) {
      if (P.vitals.hp <= 0 || cleared()) return;
      if (P.focus < 100) {
        feedback("Gema belum penuh");
        return;
      }
      if (
        F.mode === "gone" ||
        F.hits >= 3 ||
        Math.hypot(F.x - P.x, F.z - P.z) > 5 ||
        !clearPath(F, P, 0.08)
      ) {
        feedback("Dekati roh tanpa penghalang");
        return;
      }
      P.focus = 0;
      arenaEcho = clock;
      hitSpirit(2, 1.12, true);
      feedback("Gema ×2");
    } else arenaEcho = clock;
  };
  addEventListener("keydown", (e) => {
    if (
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLInputElement
    )
      return;
    if (e.code === "KeyM") {
      setDojo(!dojo);
      return;
    }
    if (dojo) {
      if (e.code === "Escape") setDojo(false);
      return;
    }
    if (e.code === "KeyR" && !lake) restart();
    if (e.code === "KeyP") togglePlace();
    if (e.code === "KeyE") cast();
    if (e.code === "KeyJ") releaseSpirit();
    if (e.code === "KeyC") toggleTour();
    if (/^Digit[0-4]$/.test(e.code)) {
      manualSelect(elements[Number(e.code.slice(5)) - 1] ?? null);
      sound?.play((Number(e.code.slice(5)) + 4) % 5);
    }
  });
  // Play HUD (and for play captures with ?hint): where you are, the
  // yurei's remaining cuts, the controls. Only real state is shown.
  if (!q.has("demo") && (!q.has("still") || q.has("hint"))) {
    const css = document.createElement("style");
    css.textContent = HUD_CSS;
    document.head.append(css);
    const hud = document.createElement("div");
    hud.className = "hud";
    hud.innerHTML =
      '<div class="where"><span class="small">Lembah Ronin</span><span class="name">Gerbang Roh</span></div>' +
      '<div class="foe" role="status" aria-live="polite"><span class="label">Yūrei</span><span class="pips"><i></i><i></i><i></i></span><span class="note"></span></div>' +
      '<div class="vitals" aria-label="Status duel"><div class="meter"><span>NYAWA</span><div class="rail" role="meter" aria-label="Nyawa" aria-valuemin="0" aria-valuemax="100"><i></i></div></div><div class="meter stamina"><span>DAYA</span><div class="rail" role="meter" aria-label="Stamina" aria-valuemin="0" aria-valuemax="100"><i></i></div></div><div class="wave"></div><div class="feedback" role="status"></div><button class="retry" hidden>Ulangi duel · R</button></div><div class="minimap"><canvas width="180" height="180" aria-label="Peta Gerbang Roh"></canvas></div>' +
      '<div class="mode" role="group" aria-label="Tampilan (T)"><button type="button" title="3D (T)">3D</button><button type="button" title="ASCII (T)">ASCII</button></div>';
    document.body.append(hud);
    const hpBar = hud.querySelector<HTMLElement>(".meter .rail")!,
      staminaBar = hud.querySelector<HTMLElement>(".stamina .rail")!,
      waveText = hud.querySelector<HTMLElement>(".wave")!,
      feedbackText = hud.querySelector<HTMLElement>(".feedback")!,
      retryButton = hud.querySelector<HTMLButtonElement>(".retry")!,
      mapCanvas = hud.querySelector<HTMLCanvasElement>(".minimap canvas")!,
      map = mapCanvas.getContext("2d")!;
    retryButton.onclick = restart;
    const drawMap = () => {
      map.clearRect(0, 0, 180, 180);
      map.save();
      map.translate(90, 90);
      map.scale(9.2, 9.2);
      map.translate(0, 1.5);
      map.strokeStyle = "#9d9a8666";
      map.lineWidth = 0.11;
      map.beginPath();
      map.arc(0, -1.5, 8.5, 0, Math.PI * 2);
      map.stroke();
      map.fillStyle = "#7d85874f";
      map.beginPath();
      map.arc(0, -0.6, 3.15, 0, Math.PI * 2);
      map.fill();
      map.stroke();
      map.strokeStyle = "#cdb48599";
      map.beginPath();
      map.moveTo(0, 6);
      map.lineTo(0, -5.6);
      map.stroke();
      map.strokeStyle = "#d18670";
      map.lineWidth = 0.37;
      map.beginPath();
      map.moveTo(-2.3, -5.6);
      map.lineTo(2.3, -5.6);
      map.stroke();
      map.fillStyle = "#bcb7a4";
      for (const [x, z] of COURT_SOLIDS) {
        map.fillRect(x - 0.2, z - 0.2, 0.4, 0.4);
      }
      if (F.mode !== "gone") {
        map.fillStyle = "#fc8775";
        map.beginPath();
        map.arc(F.x, F.z, 0.3, 0, Math.PI * 2);
        map.fill();
      }
      map.translate(P.x, P.z);
      map.rotate(-P.face);
      map.fillStyle = "#e6e8d2";
      map.beginPath();
      map.moveTo(0, 0.55);
      map.lineTo(-0.35, -0.3);
      map.lineTo(0.35, -0.3);
      map.closePath();
      map.fill();
      map.restore();
      map.fillStyle = "#e4c98e";
      map.font = "12px monospace";
      map.textAlign = "center";
      map.fillText("N", 90, 14);
    };
    const plate = hud.querySelector(".foe")!,
      pips = [...hud.querySelectorAll<HTMLElement>(".pips i")],
      note = hud.querySelector(".note")!,
      modeBtn = hud.querySelector<HTMLElement>(".mode")!;
    Array.from(modeBtn.children).forEach((button, index) =>
      button.addEventListener("click", () => setMode(index === 1)),
    );
    syncMode = () => {
      Array.from(modeBtn.children).forEach((button, index) => {
        const on = index === Number(ascii);
        button.classList.toggle("on", on);
        button.setAttribute("aria-pressed", String(on));
      });
    };
    addEventListener("keydown", (e) => {
      if (
        e.code === "KeyH" &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      )
        hud.hidden = !hud.hidden;
    });
    const panel = controls(
      hud,
      manualSelect,
      togglePlace,
      cast,
      releaseSpirit,
      toggleTour,
    );
    const practicePanel = martialControls(hud, {
      toggle: () => setDojo(!dojo),
      choose: pickRoutine,
      previous: () => nextRoutine(-1),
      next: () => nextRoutine(1),
      pause: () => {
        dojoPaused = !dojoPaused;
        if (!dojoPaused && phaseOf() >= 1) dojoTime = 0;
        dojoSync();
      },
      slow: () => {
        dojoSlow = !dojoSlow;
        dojoSync();
      },
      seek: (p) => {
        dojoPaused = true;
        dojoTime = p * routineById(chosen).seconds;
        dojoFrame();
      },
      duel: () => {
        if (routineById(chosen).duel) {
          activeTechnique = chosen;
          resumeLake = false;
          setDojo(false);
        }
      },
    });
    dojoSync = () => {
      practicePanel(dojo, routineById(chosen), phaseOf(), dojoPaused, dojoSlow);
      if (dojo) surface?.training(chosen, phaseOf());
    };
    refresh = () => {
      panel(lake, element, wide, tourStart !== null);
      surface?.sync();
      if (storm && !lake)
        hud.querySelector(".name")!.textContent = "Hujan Bara";
      dojoSync();
    };
    refresh();
    syncMode();
    for (const pip of pips)
      pip.addEventListener("animationend", () => pip.classList.remove("crack"));
    const choose = (i: number, commit: boolean) => {
      if (signs[i].id !== element) manualSelect(signs[i].id);
      if (commit) {
        sound?.start();
        sound?.play(i);
      }
    };
    if (storm) {
      surface = stormHud(hud, {
        canOpen: () =>
          !lake &&
          !dojo &&
          !cleared() &&
          P.vitals.hp > 0 &&
          (!menu || menu.current() === "game"),
        resetInput: clearInput,
        getAura: () => element,
        choose,
        moment: (t) => {
          dojoPaused = true;
          dojoTime = t * routineById(chosen).seconds;
          dojoFrame();
        },
      });
      surface.sync();
    }
    if (storm && !q.has("still"))
      menu = stormMenu(hud, {
        choose,
        getAura: () => element,
        flip: () => setMode(!ascii),
        isAscii: () => ascii,
        pause: () => {
          clearInput();
          sound?.pause(true);
        },
        resume: (again, practice) => {
          clearInput();
          sound?.start();
          if (again) restart();
          if (practice) setDojo(true);
          else poseArena(false);
        },
        mute: () => sound!.toggle(),
        action: (key, down) => {
          if (key === "guard") held.guard = down;
          else if (down && key === "cut") queued = true;
          else if (down && key === "roll") queuedRoll = true;
          else if (down && key === "tech") queuedTechnique = true;
        },
        canPause: () =>
          !surface?.opened() && !dojo && !lake && !cleared() && P.vitals.hp > 0,
      });
    let shown = 3,
      said = "",
      looking: boolean | null = null;
    hudSync = () => {
      if (menu?.current() === "game" && !dojo && !lake) {
        const score =
          "ROH " + P.wins + "/3    ·    NYAWA " + P.vitals.hp + "/100";
        if (cleared() && F.modeT > 2.25) menu.show("win", score);
        if (P.vitals.hp <= 0 && P.deathT > 1.42) menu.show("loss", score);
      }
      for (const [bar, value] of [
        [hpBar, P.vitals.hp],
        [staminaBar, P.vitals.stamina],
      ] as const) {
        bar.firstElementChild!.setAttribute(
          "style",
          "width:" + value.toFixed(1) + "%",
        );
        bar.setAttribute("aria-valuenow", Math.round(value).toString());
      }
      if (!storm)
        waveText.textContent = "Gelombang " + F.round + " · " + P.wins + " roh";
      surface?.status({
        hp: P.vitals.hp,
        focus: P.focus,
        foeTime: F.mode === "scratch" ? F.modeT : -1,
        windup: attackPattern().windup,
        guard: held.guard,
        action:
          P.cutT >= 0
            ? "cut"
            : P.martialT >= 0
              ? "tech"
              : P.rollT >= 0
                ? "roll"
                : P.guardWeight > 0.3
                  ? "guard"
                  : "",
        wave: F.round,
        dead: cleared() || P.vitals.hp <= 0,
        feedback: clock < P.feedbackUntil ? P.feedback : "",
        counter: P.counter - clock,
      });
      if (storm)
        hud.querySelector(".cast")!.classList.toggle("charged", P.focus >= 100);
      feedbackText.textContent = cleared()
        ? "Gerbang terselamatkan"
        : P.vitals.hp <= 0
          ? "Ronin tumbang"
          : clock < P.feedbackUntil
            ? P.feedback
            : held.guard
              ? "Bertahan [Q]"
              : "";
      retryButton.hidden = P.vitals.hp > 0 && !cleared();
      drawMap();
      const near = Math.hypot(F.x - P.x, F.z - P.z) < 7,
        gone = F.mode === "gone",
        left = 3 - F.hits;
      plate.classList.toggle("on", gone ? F.modeT < 2.4 : near);
      if (left !== shown) {
        if (left < shown) pips[left]?.classList.add("crack");
        pips.forEach((pip, i) => pip.classList.toggle("spent", i >= left));
        shown = left;
      }
      const text = gone
        ? "terusir"
        : F.mode === "scratch"
          ? scratchTime() < 0.75
            ? storm
              ? attackPattern().name
              : "Waspada"
            : "Pemulihan"
          : left < 3
            ? `${left} serangan lagi`
            : "mendekat";
      if (text !== said) note.textContent = said = text;
      if (wide !== looking) {
        looking = wide;
        refresh();
      }
    };
  }
  // Sample the exact launch joint once. A slow frame or a seek must never
  // move the starting point of the spirit's path beyond the release frame.
  const launch = releasePose(0.5, false);
  const prev = ronin.root.position.clone(),
    prevYaw = ronin.root.rotation.y;
  ronin.root.rotation.y = launch.rotation;
  ronin.root.position.set(0, 0, 0);
  ronin.stance!(0);
  ronin.pose([["Sword_Attack", launch.clip, 1]]);
  ronin.anchors!(brim, palmL, releaseOrigin);
  ronin.root.position.copy(prev);
  ronin.root.rotation.y = prevYaw;
  poseArena(false);
  const startLake =
    (q.get("place") ?? document.documentElement.dataset.place) === "pond";
  if (startLake && !q.has("demo")) {
    view = "pond";
    enter(true);
    if (q.has("tour") && !q.has("still")) toggleTour();
  }
  const startDojo =
    (q.get("place") ?? document.documentElement.dataset.place) === "dojo";
  if (startDojo && !q.has("demo")) setDojo(true);
  const titleFrame = () => {
    // A live reverse angle on the gate. Keep the combat clock at zero.
    const t = reduced.matches ? 0 : introT;
    ronin.root.position.set(-0.18, height(-0.18, 1.9) + 0.04, 1.9);
    ronin.root.rotation.y = 3.56;
    ronin.stance!(1);
    ronin.pose([["Sword_Idle", t % 1.667, 1]]);
    yurei.root.position.set(0.15, height(0.15, -4.6) + 0.1, -4.6);
    yurei.pose([["Zombie_Idle_Loop", t % 1.333, 1]]);
    yurei.tick(t);
    ambient(t, -9, liveContact);
    charge(t, 99);
    warn.visible = false;
    const small = camera.aspect < 0.88;
    const [tiltX, tiltY] = menu?.tilt() ?? [0, 0];
    camera.position.set(
      -1.65 + 0.12 * Math.sin(t * 0.32) + tiltX * 0.35,
      1.53 + 0.04 * Math.sin(t * 0.52) - tiltY * 0.18,
      small ? 5.65 : 4.15,
    );
    camera.fov = small ? 46 : 40;
    camera.lookAt(
      small ? 0.48 : -0.05,
      small ? 0.37 : 1.25,
      small ? -0.7 : -1.15,
    );
    camera.updateProjectionMatrix();
  };
  // Play by default; ?demo loops the scripted exchange; ?still waits
  // for a capture script to drive the clock.
  if (q.has("demo")) {
    const start = performance.now();
    renderer.setAnimationLoop(() => {
      set((performance.now() - start) / 1000);
      render();
    });
  } else if (!q.has("still")) {
    live = true;
    let last = performance.now(),
      acc = 0;
    renderer.setAnimationLoop((now: number) => {
      frameGap = T.MathUtils.clamp((now - last) / 1000, 0, 0.1);
      acc = Math.min(acc + frameGap, 0.1);
      last = now;
      if (surface?.opened()) {
        acc = 0;
        // Repaint the preview at the saved instant. No attack or timer advances.
        liveFrame();
        render();
        return;
      }
      if (menu && menu.current() !== "game") {
        acc = 0;
        if (menu.current() === "intro") {
          introT += frameGap;
          titleFrame();
        }
        render();
        return;
      }
      if (dojo) {
        if (!dojoPaused) {
          dojoTime += frameGap * (dojoSlow ? 0.5 : 1);
          const limit = routineById(chosen).seconds;
          if (dojoTime > limit + 0.65) dojoTime = 0;
        }
        dojoFrame();
        acc = 0;
        render();
        return;
      }
      if (lake) {
        lakeTime += frameGap;
        atWater(lakeTime, lakeTime - echoAt);
        acc = 0;
        render();
        return;
      }
      while (acc >= 1 / 60) {
        step(1 / 60);
        acc -= 1 / 60;
      }
      liveFrame();
      render();
    });
  }
  // Let textures arrive before the first frame counts as ready.
  await new Promise((r) => setTimeout(r, 400));
  if (menu?.current() === "intro") titleFrame();
  else if (dojo) dojoFrame();
  else if (live && lake) atWater(lakeTime, lakeTime - echoAt);
  else if (live) liveFrame();
  else set(+(q.get("t") ?? 2));
  render();
  document.getElementById("loading")?.remove();
  api.ready = true;
}

export type { Actor };

if (!supports3d(document.createElement("canvas"))) {
  document.body.style.color = "#fff";
  document.body.textContent = "Aktifkan WebGL 2 untuk membuka Forsaken World.";
} else
  build().catch((error: unknown) => {
    console.error(error);
    document.body.style.color = "#fff";
    document.body.textContent =
      "Adegan gagal dimuat. Buka versi HTML lengkap dengan WebGL 2 aktif, kemudian muat ulang.";
  });
