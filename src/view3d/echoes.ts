import * as T from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { OVERLAY, type Atlas } from "./ascii";
import { mulberry } from "./garb";

const BURST = 1.5,
  GONE = 1.94,
  END = 3.7;
const SYMBOLS = "oS8X27%#*+/=";
type V = [number, number, number];
type Ring = [
  y: number,
  rx: number,
  rz: number,
  ink: V,
  x?: number,
  z?: number,
  pleat?: number,
];

// Linear light. The bright rims, eyes and steel must survive the HDR grade.
const black: V = [0.024, 0.011, 0.022],
  plum: V = [0.087, 0.008, 0.026],
  wine: V = [0.23, 0.006, 0.025],
  red: V = [0.58, 0.008, 0.045],
  scarlet: V = [0.89, 0.021, 0.065],
  ash: V = [0.39, 0.24, 0.26],
  steel: V = [0.84, 0.78, 0.88],
  hot: V = [3.8, 0.32, 0.26];

/** Bake both poses into one mesh. The profiles run from the hem up.
 * Alternating recessed pillars make real pleats visible from either side. */
function figures() {
  const xyz: number[] = [],
    rgb: number[] = [],
    panels: number[] = [],
    index: number[] = [];
  const p = new T.Vector3(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0);
  for (const side of [-1, 1]) {
    const hat = side > 0;
    const yaw = -side * (hat ? 0.23 : 0.27);
    function profile(n: number, rows: Ring[], panel = 0, pivot?: V) {
      const first = xyz.length / 3;
      for (const [y, rx, rz, c, x = 0, z = 0, pleat = 0] of rows) {
        const start = xyz.length / 3;
        for (let i = 0; i < n; i++) {
          const a = (i * Math.PI * 2) / n,
            fold = i % 2 ? pleat : 0;
          p.set(
            x + (rx - fold) * Math.sin(a),
            y,
            z + (rz - fold) * Math.cos(a),
          );
          if (pivot) {
            p.applyQuaternion(q);
            p.x += pivot[0];
            p.y += pivot[1];
            p.z += pivot[2];
          }
          p.applyAxisAngle(up, yaw);
          xyz.push(p.x + side * 0.56, p.y, p.z + 1.45);
          const k = fold ? 0.33 : 1;
          rgb.push(c[0] * k, c[1] * k, c[2] * k);
          panels.push(panel);
          if (start === first) continue;
          const u = start + i,
            v = start + ((i + 1) % n);
          index.push(u - n, v - n, u, u, v - n, v);
        }
      }
    }
    // Tapered segments for arms, wrappings and weapons.
    function span(a: V, b: V, r: number, s: number, c: V, d = c, n = 6) {
      p.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const len = p.length();
      q.setFromUnitVectors(up, p.normalize());
      profile(
        n,
        [
          [0, r, r, c],
          [len, s, s, d],
        ],
        0,
        a,
      );
    }

    for (const hand of [-1, 1]) {
      const foot = hand * (hat ? 0.126 : 0.155),
        step = hand * (hat ? 0.045 : 0.085);
      profile(6, [
        [0.005, 0.062, 0.132, black, foot, 0.06 + step],
        [0.072, 0.064, 0.128, plum, foot, 0.057 + step],
        [0.17, 0.048, 0.06, black, foot, step],
      ]);
      profile(16, [
        [0.085, 0.176, 0.181, wine, foot, step, 0.033],
        [0.117, 0.18, 0.187, hat ? red : ash, foot, step, 0.033],
        [0.29, 0.167, 0.17, hat ? ash : wine, foot, step, 0.036],
        [0.78, 0.144, 0.156, plum, hand * 0.09, 0, 0.019],
        [1.01, 0.114, 0.13, wine, hand * 0.076],
      ]);

      const elbow: V = [hand * 0.27, hat ? 1.11 : 1.12, hat ? 0.035 : 0.096];
      const palm: V = hat
        ? [hand * 0.251, hand > 0 ? 1.08 : 0.86, 0.158]
        : hand > 0
          ? [0.113, 1.034, 0.351]
          : [-0.085, 1.107, 0.321];
      profile(8, [
        [elbow[1] - 0.11, 0.111, 0.134, plum, elbow[0], elbow[2]],
        [elbow[1] - 0.078, 0.114, 0.139, red, elbow[0], elbow[2]],
        [1.27, 0.104, 0.128, hat ? wine : red, hand * 0.234, 0.038],
        [1.446, 0.098, 0.114, hat ? ash : scarlet, hand * 0.199],
        [1.487, 0.048, 0.061, wine, hand * 0.167],
      ]);
      span(elbow, palm, 0.082, 0.044, hat ? wine : ash, black, 8);
      const [x, y, z] = palm;
      profile(5, [
        [y - 0.061, 0, 0, black, x, z],
        [y - 0.034, 0.057, 0.06, plum, x, z + 0.009],
        [y + 0.032, 0.065, 0.061, ash, x, z + 0.008],
        [y + 0.061, 0, 0, black, x, z],
      ]);
      // Eye slits just above the scarf.
      span(
        [0.015 * hand, 1.658, 0.132],
        [0.075 * hand, 1.67, 0.115],
        0.008,
        0.004,
        hot,
        red,
        4,
      );
    }

    profile(
      16,
      [
        [0.52, 0.291, 0.225, hat ? ash : scarlet, 0, -0.034, 0.026],
        [0.557, 0.284, 0.213, plum, 0, -0.03, 0.027],
        [0.84, 0.222, 0.18, hat ? red : wine, 0, 0, 0.017],
        [0.988, 0.193, 0.153, red],
        [1, 0.199, 0.163, black],
        [1.089, 0.198, 0.163, plum],
        [1.106, 0.195, 0.158, hat ? ash : scarlet],
        [1.124, 0.175, 0.146, wine],
        [1.37, 0.228, 0.172, hat ? plum : red],
        [1.465, 0.218, 0.15, hat ? wine : scarlet],
        [1.53, 0.114, 0.09, black],
      ],
      1,
    );
    // Scarf, hood and hair.
    profile(10, [
      [1.47, 0.12, 0.121, wine],
      [1.515, 0.158, 0.16, red],
      [1.595, 0.128, 0.14, hat ? ash : scarlet, 0, 0.009],
      [1.631, 0.096, 0.127, wine, 0, 0.021],
      [1.642, 0.098, 0.126, black, 0, 0.014],
      [1.699, 0.11, 0.128, black],
      [1.717, 0.115, 0.13, hat ? plum : red],
      [1.793, 0.093, 0.115, black, 0, -0.017],
      [1.839, 0, 0, plum, 0, -0.031],
    ]);
    if (hat) {
      // Underside, incandescent lip and shadowed crown of the kasa.
      profile(
        20,
        [
          [1.806, 0.082, 0.082, plum],
          [1.716, 0.295, 0.295, red],
          [1.727, 0.309, 0.309, hot],
          [1.741, 0.305, 0.305, scarlet],
          [1.756, 0.282, 0.282, black],
          [1.88, 0.076, 0.076, plum],
          [1.909, 0, 0, red],
        ],
        2,
      );
      // A glowing hilt projects beyond the right sleeve.
      span(
        [0.17, 0.78, -0.564],
        [0.244, 1.049, 0.127],
        0.019,
        0.028,
        black,
        red,
      );
      span([0.24, 1.04, 0.12], [0.259, 1.065, 0.156], 0.064, 0.064, ash, black);
      span(
        [0.245, 1.04, 0.126],
        [0.415, 1.304, 0.284],
        0.027,
        0.023,
        wine,
        hot,
      );
      span(
        [0.414, 1.302, 0.279],
        [0.429, 1.324, 0.297],
        0.026,
        0.004,
        hot,
        [4, 1.7, 0.02],
      );
    } else {
      profile(7, [
        [1.781, 0.031, 0.032, red, 0, -0.067],
        [1.849, 0.04, 0.043, black, 0, -0.084],
        [1.901, 0, 0, ash, 0, -0.108],
      ]);
      // Two-handed low guard. Two segments give the blade a slight curve.
      span(
        [-0.179, 1.14, 0.31],
        [0.17, 1.011, 0.358],
        0.024,
        0.021,
        plum,
        scarlet,
      );
      span(
        [0.145, 1.02, 0.355],
        [0.172, 1.01, 0.358],
        0.07,
        0.067,
        ash,
        black,
        10,
      );
      span([0.17, 1.01, 0.358], [0.566, 0.884, 0.411], 0.02, 0.016, steel, ash);
      span(
        [0.566, 0.884, 0.411],
        [0.786, 0.814, 0.451],
        0.016,
        0.002,
        ash,
        hot,
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setAttribute("aPanel", new T.Float32BufferAttribute(panels, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// Small bitmap fallback for a standalone 3D scene without a loaded font.
function fallbackInk() {
  const bits = [
    [0, 0, 14, 17, 17, 17, 14],
    [15, 16, 16, 14, 1, 1, 30],
    [14, 17, 17, 14, 17, 17, 14],
    [17, 17, 10, 4, 10, 17, 17],
    [14, 17, 1, 2, 4, 8, 31],
    [31, 1, 2, 4, 8, 8, 8],
    [25, 26, 2, 4, 8, 11, 19],
    [10, 10, 31, 10, 31, 10, 10],
    [0, 21, 14, 31, 14, 21, 0],
    [0, 4, 4, 31, 4, 4, 0],
    [1, 1, 2, 4, 8, 16, 16],
    [0, 0, 31, 0, 31, 0, 0],
  ];
  const width = bits.length * 8,
    data = new Uint8Array(width * 10 * 4);
  bits.forEach((rows, i) =>
    rows.forEach((row, y) => {
      for (let x = 0; x < 5; x++)
        if (row & (16 >> x))
          data[4 * ((8 - y) * width + i * 8 + 1 + x) + 3] = 255;
    }),
  );
  const texture = new T.DataTexture(data, width, 10);
  texture.needsUpdate = true;
  return {
    texture,
    grid: new T.Vector2(bits.length, 1),
    index: (ch: string) => SYMBOLS.indexOf(ch),
  };
}

const shared = /* glsl */ `
  uniform float uAge, uTime, uCell;
  uniform bool uAscii, uQuiet;
  float hash(vec3 p){
    p = fract(p * vec3(.1031,.103,.0973));
    p += dot(p,p.yxz + 33.33);
    return fract((p.x + p.y)*p.z);
  }
  // A fragment and an ember sampled from it break away at the same time.
  float releaseAt(vec3 p) {
    float r = hash(floor(p * vec3(16.,12.,16.)));
    return ${BURST} + ${(GONE - BURST).toFixed(2)} * (.42 * clamp(1. - p.y*.52,0.,1.) + .58*r);
  }`;
const lettering = /* glsl */ `
  uniform sampler2D tAtlas;
  uniform vec2 uGrid;
  uniform float uGlyphs[${SYMBOLS.length}];
  float letter(float r, vec2 p, float pad) {
    float i=uGlyphs[int(floor(r*${SYMBOLS.length}.))];
    vec2 offset=vec2(mod(i,uGrid.x),uGrid.y-1.-floor(i/uGrid.x));
    vec2 uv=(fract(p)-.5)*pad + vec2(.5,.53);
    return textureGrad(tAtlas,(offset+uv)/uGrid,dFdx(p)*pad/uGrid,dFdy(p)*pad/uGrid).a;
  }`;

const bodyVertex = /* glsl */ `
  attribute float aPanel;
  ${shared}
  varying vec3 vInk, vRest, vNormal;
  varying float vPanel;
  void main(){
    vPanel=aPanel;
    vInk=color;
    vRest=position;
    vNormal=normal;
    vec3 p=position;
    if(!uQuiet){
      float breath=sin(3.7*uTime+sign(p.x));
      p.y+=.011*breath*smoothstep(.94,1.55,p.y);
      p.y-=.16*(1.-smoothstep(0.,.25,uAge));
      p.x+=.014*sin(4.*uTime+p.x*7.)*(1.-smoothstep(.22,.84,p.y));
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`;

const bodyFragment = /* glsl */ `
  uniform mat3 normalMatrix;
  ${shared}
  ${lettering}
  varying vec3 vInk, vRest, vNormal;
  varying float vPanel;
  void main(){
    vec3 n=normalize(vNormal+1e-6);
    vec3 a=abs(n);
    vec2 plane=a.y>max(a.x,a.z)? vRest.xz :
      a.x>a.z ? vec2(-sign(n.x)*vRest.z,vRest.y) : vec2(sign(n.z)*vRest.x,vRest.y);
    vec2 p=plane/vec2(.63*uCell,uCell);
    float seed=hash(vec3(floor(p),1.));
    float ink=letter(seed,p,.73);
    float reveal=uAge-(.095*vRest.y+.065*seed);
    float left=releaseAt(vRest)-uAge;
    if(min(reveal,left)<0.)discard;
    float light=.49+.57*max(0.,dot(n,vec3(-.51,.79,.34)));
    float rim=1.-abs(dot(normalize(normalMatrix*n),vec3(0.,0.,1.)));

    float side=sign(vRest.x);
    vec2 local=vRest.xz-vec2(side*.56,1.45);
    float x=dot(local,vec2(.97,.25*side)), y=vRest.y;
    vec3 dye=vInk;
    if(vPanel>.5 && vPanel<1.5){
      // Lapels follow the chest and tuck beneath the belt.
      if(local.y>.045 && y>1.103) {
        float under=abs(x+.69*(y-1.278)), over=abs(x-.69*(y-1.278));
        dye=mix(dye,vec3(.042,.009,.023),1.-smoothstep(.038,.046,under));
        dye=mix(dye,vec3(.37,.14,.13),1.-smoothstep(.034,.042,over));
        dye=mix(dye,vec3(.19,.006,.025),1.-smoothstep(.021,.029,over));
      }
      dye=mix(dye,vec3(.64,.18,.14),1.-smoothstep(.01,.016,abs(y-1.049)));
    }else if(vPanel>1.5){
      float slats=cos(32.*atan(local.y,local.x+1e-6));
      dye*=.77+.22*slats;
      if(length(local)>.293)dye+=vec3(.92,.027,.075)+vec3(2.4,.78,.8)*smoothstep(.46,1.,slats);
    }
    vec3 cloth=dye*light + vec3(.39,.012,.028)*rim*rim;
    float glow=smoothstep(.82,2.3,dye.r);
    vec3 c=mix(cloth,dye,glow);
    if(uAscii){
      float silver=smoothstep(.66,.97,seed);
      c=mix(c,vec3(.41,.35,.38)*light,silver*.73*(1.-glow));
      c*=.09+(1.81+.6*seed)*ink+.35*glow;
    }else {
      // Fine horizontal texture hints at lettering in the solid view.
      c*=.87+.13*ink+.045*sin(280.*y);
    }
    if(!uQuiet){
      float glint=1.-smoothstep(0.,.048,min(reveal,left));
      float row=hash(vec3(floor(vRest.y*22.),sign(vRest.x),floor(uTime*13.)));
      c*=.94+.06*sin(uTime*6.)+.24*step(.93,row);
      c+=vec3(1.28,.054,.09)*glint*(ink+.17);
    }
    gl_FragColor=vec4(c,1.);
  }`;

const emberVertex = /* glsl */ `
  ${shared}
  attribute vec4 aSource;
  varying vec2 vUv;
  varying float vSymbol;
  varying vec3 vInk;
  void main(){
    vec3 p=aSource.xyz;
    float r=aSource.w, s=hash(p*26.), h=hash(p.yzx*31.);
    float elapsed=uAge-releaseAt(p);
    float spread=1.-exp(-5.*max(elapsed,0.));
    float pull=smoothstep(.39+.14*r,1.44+.37*h,elapsed);
    float lift=spread*(1.-pull);
    float a=6.283*s;
    p.xz+=vec2(cos(a),sin(a))*(.095+.79*r)*spread;
    p.y=max(.06,p.y+(.82*h-.28)*lift);
    // Two opposing currents spiral around the actor, finally sinking
    // into the chest. Each symbol retains its own offset and flight time.
    float turn=sign(aSource.x)*(4.7+r*1.8)*pull;
    float c=cos(turn), b=sin(turn);
    p.xz=mat2(c,b,-b,c)*p.xz*(1.-.94*pull);
    p.y=mix(p.y,1.12+.48*(s-.5),pull);
    p.y+=.26*sin(3.14*pull);
    float gain=smoothstep(-.028,.045,elapsed)*(1.-smoothstep(1.05+.44*r,1.76,elapsed));
    gain*=(.8+.2*sin(18.*uTime+41.*h))*(1.-.68*pull);
    float size=(uAscii?.53:1.)*(.079+.055*s)*(.74+.26*spread-.25*pull);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    mv.xy+=position.xy*vec2(.70,1.)*size;
    vInk=mix(vec3(.39,.006,.039),vec3(.25,.121,.127),step(.73,h))*gain;
    vSymbol=r;
    vUv=uv;
    gl_Position=projectionMatrix*mv;
  }`;

const emberFragment = /* glsl */ `
  ${lettering}
  varying vec2 vUv;
  varying float vSymbol;
  varying vec3 vInk;
  void main(){
    float halo=1.-smoothstep(0.,.51,length(vUv-.5));
    gl_FragColor=vec4(vInk*(letter(vSymbol,vUv,.83)+.13*halo*halo),1.);
  }`;

/** Actor-local echoes. Time can be sought in either direction; the only
 * per-frame changes are the actor transform, uniforms and visibility. */
export function echoes(low: boolean, atlas?: Atlas) {
  const root = new T.Group();
  root.name = "Crimson echoes";
  root.layers.set(OVERLAY);
  root.visible = false;
  const font = atlas ?? fallbackInk();
  const uniforms = {
    tAtlas: { value: font.texture },
    uGrid: { value: font.grid },
    uGlyphs: { value: [...SYMBOLS].map(font.index) },
    uCell: { value: low ? 0.092 : 0.068 },
    uTime: { value: 0 },
    uAge: { value: 0 },
    uAscii: { value: false },
    uQuiet: { value: false },
  };
  const body = new T.Mesh(
    figures(),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: bodyVertex,
      fragmentShader: bodyFragment,
      vertexColors: true,
      side: T.DoubleSide,
    }),
  );

  const quad = new T.PlaneGeometry();
  const cloud = new T.InstancedBufferGeometry();
  cloud.setIndex(quad.getIndex());
  cloud.setAttribute("position", quad.attributes.position);
  cloud.setAttribute("uv", quad.attributes.uv);
  cloud.instanceCount = low ? 432 : 1024;
  const source = new T.InstancedBufferAttribute(
    new Float32Array(cloud.instanceCount * 4),
    4,
  );
  const rnd = mulberry(405);
  const sampler = new MeshSurfaceSampler(body).build();
  // r180 supports setRandomGenerator, but its type declarations omit it.
  (
    sampler as MeshSurfaceSampler & {
      setRandomGenerator(fn: () => number): void;
    }
  ).setRandomGenerator(rnd);
  const p = new T.Vector3();
  for (let i = 0; i < cloud.instanceCount; i++) {
    sampler.sample(p);
    source.setXYZW(i, p.x, p.y, p.z, rnd());
  }
  cloud.setAttribute("aSource", source);
  const storm = new T.Mesh(
    cloud,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: emberVertex,
      fragmentShader: emberFragment,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  storm.frustumCulled = false;
  body.layers.set(OVERLAY);
  storm.layers.set(OVERLAY);
  root.add(body, storm);

  function draw(
    t: number,
    age: number,
    actor: T.Vector3,
    yaw: number,
    ascii: boolean,
    quiet: boolean,
  ) {
    root.visible = age >= 0 && age < (quiet ? GONE : END);
    if (!root.visible) return;
    root.position.copy(actor);
    root.rotation.y = yaw;
    body.visible = age < GONE;
    storm.visible = age >= BURST && !quiet;
    uniforms.uTime.value = quiet ? 0 : t;
    uniforms.uAge.value = age;
    uniforms.uAscii.value = ascii;
    uniforms.uQuiet.value = quiet;
  }
  return { root, draw };
}
