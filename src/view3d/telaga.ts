import { cascade, grove } from "./cascade";
import { sampleInk } from "./veil";
import type { Atlas } from "./ascii";
import * as T from "three";
import { OVERLAY, grassStrokes, markKind } from "./ascii";
import { mulberry } from "./garb";
import type { Textures } from "./props";
import { type Element } from "../balance";
import { hues } from "./elementFx";

const smooth = T.MathUtils.smoothstep;
export const MIRROR = 4;
// Signed distance in the horizontal plane. Positive on water.
export function wet(x: number, z: number) {
  return (
    1.8 -
    Math.hypot(x + 0.18 * Math.sin(2.4 * z), (z - 2.55) * 0.775) +
    0.078 * Math.sin(4 * x + 1.7 * z) +
    0.035 * Math.sin(11 * x + 7 * z)
  );
}
export function framing(age: number, quiet: boolean) {
  const pull = quiet ? 0 : smooth(age, 0, 0.52) * (1 - smooth(age, 1.38, 2.71)),
    close = quiet ? 0 : smooth(age, 1.55, 2.82) * (1 - smooth(age, 3.34, 4.44));
  return {
    distance: 5.95 + 3.37 * pull - 1.91 * close,
    pitch: 0.495 + 0.288 * pull - 0.034 * close,
    lift: 0.79 + 0.02 * pull + 0.17 * close,
    targetZ: 0.12 + 0.75 * pull - 0.12 * close,
    glitch: quiet ? 0 : smooth(age, 1.44, 1.57) * (1 - smooth(age, 1.57, 1.95)),
  };
}

function pool(low: boolean, atlas: Atlas) {
  const reflection = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
  const mirror = new T.PerspectiveCamera();
  mirror.layers.set(MIRROR);
  const proj = { value: new T.Matrix4() },
    time = { value: 0 },
    ink = { value: false },
    pulse = { value: 0 },
    castAge = { value: -1 };
  // Subdivide only at the curved waterline. Each radius is fitted to the
  // same signed field used for the reeds and rocks.
  const vertices = [0, 0, 2.55],
    indices: number[] = [];
  for (let j = 0; j < 192; j++) {
    const a = (j * Math.PI) / 96,
      s = Math.sin(a),
      c = Math.cos(a);
    let lo = 0,
      hi = 3.6;
    for (let k = 0; k < 14; k++) {
      const r = 0.5 * (lo + hi);
      if (wet(c * r, 2.55 + s * r) > 0) lo = r;
      else hi = r;
    }
    vertices.push(c * lo, 0, 2.55 + s * lo);
    indices.push(0, ((j + 1) % 192) + 1, j + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  const surface = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: {
        tAtlas: { value: atlas.texture },
        uGrid: { value: atlas.grid },
        uProjection: proj,
        uMirror: { value: reflection.texture },
        uTime: time,
        uInk: ink,
        uPulse: pulse,
        uCastAge: castAge,
      },
      vertexShader: `varying vec3 vWorld;
  void main(){vWorld=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
  uniform sampler2D tAtlas;uniform vec2 uGrid;
  ${sampleInk}
  uniform sampler2D uMirror;uniform mat4 uProjection;
  uniform float uTime,uPulse,uCastAge;uniform bool uInk;varying vec3 vWorld;
  float ring(vec2 p,float offset){
    float t=mod(uTime+offset,3.9),r=length(p)-t*.44;
    return sin(79.*r)*exp(-36.*abs(r))*(1.-smoothstep(.45,3.75,t));
  }
  void main(){
   vec2 p=vWorld.xz; vec3 eye=normalize(cameraPosition-vWorld);
   float fresnel=pow(1.-clamp(eye.y,0.,1.),3.);
   float rip=ring(p-vec2(.43,1.39),.2)+ring(p-vec2(-.37,.6),2.2)+ring(p-vec2(-1.29,2.53),1.);
   float radius=length(p-vec2(.03,.18));
   float wake=radius-1.55*uCastAge;
   float front=step(0.,uCastAge)*(1.-smoothstep(1.,2.28,uCastAge))*exp(-4.6*abs(wake))*sin(wake*36.);
   vec2 foot=p-vec2(1.23,1.27);
   float dist=length(foot);
   float foam=exp(-dist*2.18);
   float wakeFall=sin(34.*dist-5.2*uTime+1.7*sin(p.x*12.))*exp(-dist*1.34);
   rip+=front+wakeFall;
   vec2 v=p;
   float tier=clamp(log2(max(distance(cameraPosition,vWorld),.1)/3.6),-2.,3.);
   vec2 tile=vec2(.021,.042)*exp2(floor(tier));

   float r=.54*sin(38.*v.y+2.9*v.x+uTime*1.2)+.39*sin(133.*v.y+9.*v.x-uTime*.83)+.23*cos(98.*v.y+uTime*.4);
   v.x+=r*.018+rip*.054;
   v.y+=sin(v.x*9.+uTime+v.y*16.)*.014+rip*.037;
   vec4 pos=uProjection*vec4(v.x,0.,v.y,1.);
   vec2 uv=pos.xy/pos.w*.5+.5;
   vec3 reflected=texture2D(uMirror,clamp(uv,0.,1.)).rgb;
   reflected*=step(0.,min(uv.x,uv.y))*step(max(uv.x,uv.y),1.);
   vec3 night=vec3(.004,.013,.026)*(1.+fresnel*2.+r*.2);
   vec3 glint=vec3(.16,.38,.55)*(pow(max(0.,rip),3.)*.35+max(0.,r-1.)*.12);
   float wave=sin(length(p)*20.-uTime*6.);
   glint+=vec3(.6,.12,.08)*uPulse*pow(max(0.,wave),16.);
   glint+=vec3(.014,.16,.42)*pow(max(0.,front),2.);
   vec3 col=night+glint+reflected*vec3(.26,.37,.45);
   vec3 ripples=vec3(.15,.31,.44)*(foam*(.74+.32*r)+max(wakeFall,.0)*.32);
   float reflection=exp(-4.3*abs(foot.x-.28*foot.y+.055*r))*smoothstep(-.38,.47,foot.y);
   ripples+=vec3(.12,.21,.27)*reflection*(.76+.51*r);
   col+=ripples;
   if(uInk){
     vec2 displaced=p+vec2(.0069*sin(p.y*13.+uTime),.027*sin(1.67*uTime+4.*dist)+rip*.0118+.0147*sin(4.*p.y+5.*p.x+uTime));
     vec2 g=displaced/tile;
     vec2 dx=dFdx(displaced)/tile,dy=dFdy(displaced)/tile;
     float code=mod(floor(g.y)+floor(g.x*.25),4.);
     float k=inkMark(tAtlas,uGrid,code<1.?12.:code<2.?28.:code<3.?93.:13.,g,dx,dy);
     vec2 g2=g*.5;
     float code2=mod(floor(g2.y)+floor(g2.x*.25),4.);
     float k2=inkMark(tAtlas,uGrid,code2<1.?12.:code2<2.?28.:code2<3.?93.:13.,g2,dx*.5,dy*.5);
     k=mix(k,k2,smoothstep(.32,.99,fract(tier)));
     col=(night*.89+glint+ripples+reflected*vec3(.41,.52,.67))*(.56+1.93*k);
   }
   gl_FragColor=vec4(col,1.);
  }`,
    }),
  );
  surface.layers.set(OVERLAY);
  const dir = new T.Vector3();
  function reflect(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    cam: T.PerspectiveCamera,
    t: number,
    ascii: boolean,
    glitch: number,
  ) {
    const h = low ? 272 : 480,
      w = Math.min(1024, Math.round(h * cam.aspect));
    if (reflection.width !== w || reflection.height !== h)
      reflection.setSize(w, h);
    time.value = t;
    ink.value = ascii;
    pulse.value = glitch;
    mirror.projectionMatrix.copy(cam.projectionMatrix);
    mirror.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    mirror.position.copy(cam.position);
    mirror.position.y *= -1;
    cam.getWorldDirection(dir);
    dir.y *= -1;
    mirror.lookAt(dir.add(mirror.position));
    mirror.updateMatrixWorld();
    proj.value.multiplyMatrices(
      mirror.projectionMatrix,
      mirror.matrixWorldInverse,
    );
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(reflection);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(target);
  }
  return { surface, reflect, castAge };
}

export function telaga(
  low: boolean,
  tex: Textures,
  kit: Map<string, T.Group>,
  tufts: T.InstancedMesh,
  wind: { value: number },
  atlas: Atlas,
) {
  const rand = mulberry(712),
    root = new T.Group(),
    water = pool(low, atlas);
  root.add(water.surface);
  const bed = new T.PlaneGeometry(50, 50, 68, 68).rotateX(-Math.PI / 2);
  const sand = new T.MeshStandardMaterial({
    ...tex("mossy_rock", [20, 20]),
    color: 0x172329,
    roughness: 1,
  });
  sand.roughnessMap = null;
  sand.normalScale.setScalar(0.33);
  const points = bed.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i);
    points.setY(
      i,
      -0.012 -
        0.13 * smooth(wet(x, z), -0.25, 0.46) +
        smooth(Math.hypot(x, z), 2, 9) *
          (0.12 + 0.34 * Math.sin(x * 2.2 + z) * Math.cos(z * 0.9)),
    );
  }
  bed.computeVertexNormals();
  markKind(sand, "ground");
  const earth = new T.Mesh(bed, sand);
  earth.receiveShadow = true;
  const falls = cascade(atlas, wind, low, sand);
  root.add(earth, falls.root, grove(wind, low));
  const mat = tufts.material as T.MeshLambertMaterial;
  const strokes = grassStrokes(wind, atlas);
  const n = low ? 1800 : 4800;
  const reeds = new T.InstancedMesh<T.BufferGeometry, T.Material>(
    tufts.geometry,
    mat,
    n,
  );
  reeds.layers.set(OVERLAY);
  reeds.receiveShadow = true;
  const m = new T.Matrix4(),
    v = new T.Vector3(),
    tint = new T.Color();
  for (let i = 0; i < n; ) {
    const far = i > n * 0.85;
    const x = (rand() - 0.5) * (far ? 13.5 : 7.8),
      z = far ? -3.94 - rand() * 3.7 : rand() * 6.9 - 4.2,
      r = Math.hypot(x, z);
    if (
      wet(x, z) > -0.04 ||
      r < 0.49 ||
      (z < 0 && Math.abs(x + Math.sin(z)) < 0.1)
    )
      continue;
    const patch =
      0.5 + 0.5 * Math.sin(x * 1.8 + z * 2.4) * Math.cos(2.25 * x - z);
    const s =
      (far ? 1.65 : 1) *
      (0.68 + rand() * 0.87) *
      (0.61 + 0.66 * patch) *
      smooth(r, 0.44, 1.37);
    m.makeRotationY(rand() * 6.283)
      .scale(v.set(0.72 * s, s * 1.32, 0.72 * s))
      .setPosition(x, far ? 0.008 : -0.048, z);
    reeds.setMatrixAt(i, m);
    reeds.setColorAt(
      i++,
      tint.setRGB(
        0.18 + 0.36 * patch,
        0.38 + 0.35 * patch,
        0.23 + 0.12 * rand(),
      ),
    );
  }
  reeds.computeBoundingSphere();
  root.add(reeds);
  // Weathered stepping stones, a lantern bank and a dark cedar backdrop.
  function place(name: string, at: number[][]) {
    kit.get(name)!.traverse((o) => {
      const b = o as T.Mesh;
      if (!b.isMesh) return;
      const mesh = new T.InstancedMesh(b.geometry, b.material, at.length);
      at.forEach(([x, z, s], i) => {
        const k = name.startsWith("rock") ? 0.294 : 1;
        m.makeRotationY(i * 2.17)
          .scale(v.set(s * k, s * k * (k === 1 ? 1 : 0.71), s * k))
          .setPosition(x, -0.065, z)
          .multiply(b.matrixWorld);
        mesh.setMatrixAt(i, m);
      });
      mesh.receiveShadow = true;
      mesh.castShadow = name.startsWith("rock");
      root.add(mesh);
    });
  }
  place("rock_medium_1", [
    [-1.14, 0.68, 0.67],
    [1.48, 1.22, 0.71],
    [1.28, 1.06, 0.27],
    [-1.96, -1.44, 1.25],
    [2.75, -1.8, 1.03],
    [-1.74, 1.8, 0.49],
  ]);
  place("rock_medium_3", [
    [1.72, 0.74, 0.52],
    [-1.24, 0.36, 0.48],
    [-2.17, -1.05, 0.73],
    [-2.88, 1.83, 0.73],
    [1.86, 2.2, 0.38],
  ]);
  place("fern_1", [
    [-1.58, 0.48, 0.65],
    [1.52, 0.56, 0.66],
    [-2.28, 1.8, 0.83],
    [1.98, 2, 0.86],
    [-1.38, -0.88, 0.55],
  ]);
  place(
    "pine_3",
    Array.from({ length: 11 }, (_, i) => [
      Math.cos(i * 2.4) * (6 + rand() * 4),
      Math.sin(i * 2.4) * (6 + rand() * 4),
      0.7 + rand() * 0.74,
    ]),
  );
  const light = new T.PointLight(0x72ceff, 2.2, 4.3);
  light.position.set(-0.37, 1.85, 0.45);
  light.layers.enableAll();
  root.add(light);
  function update(
    t: number,
    e: Element | null,
    ascii: boolean,
    pulse: number,
    head: T.Vector3,
    age: number,
  ) {
    falls.ink.value = ascii;
    water.castAge.value = age;
    light.position.set(-0.37, 1.85, 0.45);
    if (age >= 0 && pulse > 0) light.position.lerp(head, pulse);

    wind.value = t;
    light.color.set(e ? hues[e] : "#79cfff");
    light.intensity = 2.1 + 0.27 * Math.cos(4.6 * t) + pulse * 3.1;
    strokes.uniforms.uColour.value.setRGB(
      0.106 + 0.046 * light.color.r,
      0.176 + 0.046 * light.color.g,
      0.129 + 0.046 * light.color.b,
    );
    reeds.material = ascii ? strokes : mat;
  }
  return { root, reflect: water.reflect, update };
}
