import * as T from "three";
import { markKind, OVERLAY, type Atlas } from "./ascii";
import { sampleInk } from "./veil";
import { mulberry } from "./garb";

/** Water leaves a shelf at shoulder height above the bank. Three curved
 * sheets overlap. Distance along the sheet varies quadratically with
 * flight time so a row of glyphs stretches as it accelerates. */
export function cascade(
  atlas: Atlas,
  time: { value: number },
  low: boolean,
  bed: T.MeshStandardMaterial,
) {
  const root = new T.Group(),
    ink = { value: false },
    rand = mulberry(7071);
  const uniforms = {
    uTime: time,
    uInk: ink,
    tAtlas: { value: atlas.texture },
    uGrid: { value: atlas.grid },
  };
  const basalt = bed.clone();
  basalt.color.setHex(0x465860);
  basalt.roughness = 0.47;
  if (basalt.map) {
    basalt.map = basalt.map.clone();
    basalt.map.repeat.set(3, 3);
  }
  markKind(basalt, "stone");
  const geo = new T.DodecahedronGeometry(1, 1);
  const positions = geo.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      y = positions.getY(i),
      z = positions.getZ(i);
    const d = 1 + 0.07 * Math.sin(6 * x + 5 * y) * Math.cos(9 * z - 2 * y);
    positions.setXYZ(i, x * d, Math.max(-0.83, Math.min(0.86, y * d)), z * d);
  }
  geo.computeVertexNormals();
  const cliff = new T.InstancedMesh(geo, basalt, 44);
  const o = new T.Object3D();
  let n = 0;
  function rock(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    o.scale.set(w, h, d);
    o.position.set(x, y, z);
    o.rotation.set(rand() * 0.27, rand() * 1.9, rand() * 0.3 - 0.15);
    o.updateMatrix();
    cliff.setMatrixAt(n++, o.matrix);
  }
  // A recessed, broken cliff face leaves the lip and impact visible from
  // the front, and a dark shoulder of rock on each side of the water.
  for (let i = 0; i < 8; i++) {
    const w = 0.58 + rand() * 0.37,
      x = 1 + i * 0.58,
      h = 1.95 + 0.92 * Math.sin(i * 0.81) + rand() * 0.6;
    rock(x, h * 0.47, -2.28 + 0.27 * rand(), w, h * 0.94, w);
    rock(x, 0.8, -1.65 + rand() * 0.45, w, 1.54, w);
  }
  rock(2.32, 3.25, -1.37, 1.27, 0.57, 1.08);
  for (let i = 0; i < 2; i++) {
    const x = i ? 3.34 : 1.37;
    rock(x, 1.61, -0.96, 0.56, 2.35, 0.62);
    rock(x, 0.52, -0.36, 0.68, 0.94, 0.57);
  }
  for (let i = 0; i < 23; i++) {
    const a = rand() * 2.3,
      w = 0.23 + rand() * 0.55;
    rock(
      2.45 + Math.cos(a) * 1.37,
      0.05 + rand() * 0.24,
      -0.38 + Math.sin(a) * 0.94,
      w,
      w * (0.47 + rand()),
      w,
    );
  }
  cliff.count = n;
  cliff.castShadow = cliff.receiveShadow = true;
  root.add(cliff);
  const body = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 38, 36),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `uniform float uTime;varying vec3 vStream;
    void main(){
      float band=float(gl_InstanceID);
      float t=1.-uv.y;
      float x=(uv.x-.5)*(1.07+.18*t)+.108*band;
      float curl=.048*sin(x*19.+t*9.-uTime*2.)+.023*sin(x*43.+band*3.);
      curl+=.068*sin(8.*t-2.6*uTime+band)*t+.032*sin(t*14.+band*4.+uTime*3.);
      vec3 p=vec3(2.27+x-t*.97+curl*t,3.68-3.74*t*t,-.98+2.17*t+.47*x+.106*band+curl);
      vStream=vec3(uv.x,t,band);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `uniform float uTime;uniform bool uInk;uniform sampler2D tAtlas;uniform vec2 uGrid;
    varying vec3 vStream;
    ${sampleInk}
    void main(){
      float x=vStream.x,t=vStream.y,b=vStream.z;
      float edge=smoothstep(.0,.15,min(x,1.-x))*smoothstep(0.,.19,t);
      float u=x+b*.53+.024*sin(t*9.+b+uTime*2.4)+.021*sin(x*17.+t*8.-uTime*3.1);
      float a=u*28.+.24*sin(17.*u+6.*t-1.5*uTime);
      float lane=.49+.24*sin(a*2.145)+.18*cos(5.38*a)+.13*sin(8.*a);
      float flow=.91*uTime-t;
      float plume=.58+.23*sin(flow*16.+a)+.14*sin(a*3.14-flow*37.)+.09*cos(a*6.28+flow*95.);
      vec2 g=vec2(a*1.78,flow*52.+5.*b+.58*sin(1.7*a));
      g.y+=.26*sin(4.*a+uTime);
      float code=mod(floor(g.x)+floor(g.y*.37),5.);
      float ink=inkMark(tAtlas,uGrid,code<2.?91.:code<3.?73.:code<4.?25.:0.,g,dFdx(g),dFdy(g));
      float breaks=.65+.31*sin(19.*u+2.*b+.85*uTime+.48*sin(flow*13.));
      float amount=edge*(.035+breaks*smoothstep(.17,.72,lane*plume+.15*lane));
      vec3 ice=mix(vec3(.09,.25,.36),vec3(.83,1.17,1.47),plume);
      float stroke=uInk?.26+1.64*ink:.86;
      gl_FragColor=vec4(ice*stroke,amount*.72);
    }`,
    }),
    low ? 2 : 3,
  );
  for (let i = 0; i < body.count; i++) body.setMatrixAt(i, new T.Matrix4());
  body.frustumCulled = false;
  body.layers.set(OVERLAY);
  body.renderOrder = 3;
  root.add(body);
  const seeds = new T.BufferGeometry(),
    data = Float32Array.from({ length: (low ? 200 : 540) * 3 }, () => rand());
  seeds.setAttribute("position", new T.BufferAttribute(data, 3));
  const mist = new T.Points(
    seeds,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float uTime;varying vec3 vDrop;
    void main(){
      float f=fract(position.z+uTime*(.79+position.y*.67));
      float a=position.x*6.283;
      float fog=step(.88,position.y);
      vec3 p=vec3(1.23+.35*sin(38.*a),.025,1.27+.16*sin(38.*a));
      p.xz+=vec2(cos(a),sin(a))*(.09+f*(.34+position.y*.78));
      p.y+=f*(1.-f)*(position.y*2.42+.41)+f*.26*fog;
      vec4 c=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*c;
      gl_PointSize=clamp(mix(26.+21.*position.y,580.,fog)/max(-c.z,1.),2.,136.);
      vDrop=vec3(f,fog,position.x);
    }`,
      fragmentShader: `uniform bool uInk;uniform sampler2D tAtlas;uniform vec2 uGrid;
    varying vec3 vDrop;
    ${sampleInk}
    void main(){
      vec2 uv=gl_PointCoord;
      float splash=pow(max(0.,1.-2.*length(uv-.5)),2.);
      float dust=inkMark(tAtlas,uGrid,vDrop.z<.44?9.:13.,uv,dFdx(uv),dFdy(uv));
      float s=vDrop.y>.5?splash*.104:uInk?dust:splash;
      gl_FragColor=vec4(.61,.86,1.,s*4.*vDrop.x*(1.-vDrop.x));
    }`,
    }),
  );
  mist.frustumCulled = false;
  mist.layers.set(OVERLAY);
  mist.renderOrder = 4;
  const glow = new T.PointLight(0x7bcfff, 4.65, 5.4, 1.64);
  glow.position.set(1.74, 0.86, 0.96);
  glow.layers.enableAll();
  root.add(mist, glow);
  return { root, ink };
}

/** One stable, camera-facing slash per drop. Slower foreground drops
 * resolve into individual fine stems and recede to silver dust. */
export function rainInk(atlas: Atlas, time: { value: number }, low: boolean) {
  const g = new T.BufferGeometry(),
    rand = mulberry(831);
  const points = Float32Array.from(
    { length: (low ? 660 : 1660) * 3 },
    (_, i) =>
      i % 3 === 0
        ? rand() * 22 - 11
        : i % 3 === 1
          ? rand() * 9
          : rand() * 20 - 13,
  );
  g.setAttribute("position", new T.BufferAttribute(points, 3));
  const rain = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: {
        uTime: time,
        tAtlas: { value: atlas.texture },
        uGrid: { value: atlas.grid },
      },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float uTime;varying vec2 vDrop;
    void main(){
      float seed=fract(position.x*12.3);
      float h=mod(position.y-uTime*(5.4+seed*1.86),9.);
      vec3 p=vec3(position.x-.127*h+.11*sin(position.z+uTime*.58),h,position.z);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(86./max(.1,-mv.z),3.,13.);
      vDrop=vec2(seed,smoothstep(.52,2.9,-mv.z)*smoothstep(.06,.53,h)*(.12+.19*seed));
    }`,
      fragmentShader: `uniform sampler2D tAtlas;uniform vec2 uGrid;varying vec2 vDrop;
    ${sampleInk}
    void main(){
      vec2 uv=gl_PointCoord;uv.x-=.145*(uv.y-.5);
      float drop=inkMark(tAtlas,uGrid,vDrop.x>.6?91.:0.,uv,dFdx(uv),dFdy(uv));
      gl_FragColor=vec4(.45,.70,.92,drop*vDrop.y);
    }`,
    }),
  );
  rain.frustumCulled = false;
  rain.layers.set(OVERLAY);
  return rain;
}

/** A few segmented culms and drooping, folded leaves in two instanced draws.
 * The per-instance tint uses the nearby stone lantern as the warm key. */
export function grove(time: { value: number }, low: boolean) {
  const root = new T.Group(),
    rand = mulberry(5643);
  const stems = new T.MeshStandardMaterial({
    color: 0x819d72,
    roughness: 0.64,
  });
  const leaves = new T.MeshLambertMaterial({
    color: 0xb6d99c,
    side: T.DoubleSide,
  });
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.uBreeze = time;
    shader.vertexShader =
      "uniform float uBreeze;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
     float swing=uBreeze*1.54+instanceMatrix[3].x*2.6+instanceMatrix[3].y;
     transformed.y+=.12*position.x*position.x*sin(swing);
     transformed.z+=.10*position.x*cos(swing*1.17);`,
      );
  };
  leaves.customProgramCacheKey = () => "telaga-bamboo";
  markKind(stems, "wood");
  markKind(leaves, "plant");
  const leaf = new T.BufferGeometry();
  leaf.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, 0, 0.42, 0.065, -0.073, 0.46, 0.091, 0, 0.42, 0.065, 0.073, 1,
        -0.19, 0,
      ],
      3,
    ),
  );
  leaf.setIndex([0, 1, 2, 2, 1, 4, 0, 2, 3, 3, 2, 4]);
  leaf.computeVertexNormals();
  const shafts = new T.InstancedMesh(
    new T.CylinderGeometry(0.84, 1, 1, 7, 1, true),
    stems,
    256,
  );
  const tips = new T.InstancedMesh(leaf, leaves, 1400);
  const o = new T.Object3D(),
    tint = new T.Color();
  let a = 0,
    b = 0;
  for (let i = 0; i < (low ? 12 : 19); i++) {
    const rear = i > 7;
    const x = rear ? rand() * 2.84 - 2.12 : -3.1 + rand() * 1.12;
    const z = rear ? -3.1 - rand() * 1.1 : -1.65 + rand() * 2.82;
    const lean = rand() * 0.17 - 0.11;
    const radius = 0.037 + rand() * 0.034;
    const amber = Math.exp(-Math.hypot(x + 1.94, z + 2.31) * 0.77);
    const sections = 7 + Math.floor(rand() * 5);
    for (let j = 0; j < sections; j++) {
      const y = j * 0.494 + 0.175,
        scale = radius * (1 - j * 0.041);
      o.position.set(x + lean * y, y, z);
      o.scale.set(scale, 0.49, scale);
      o.rotation.set(0, 0, -lean);
      o.updateMatrix();
      shafts.setMatrixAt(a, o.matrix);
      shafts.setColorAt(
        a++,
        tint.setRGB(0.21 + amber, 0.49 + 0.24 * amber, 0.32),
      );
      if (j < 2 || (j % 2 !== 0 && j < sections - 1)) continue;
      const side = rand() > 0.5 ? 1 : -1;
      const reach = 0.4 + rand() * 0.53;
      for (let k = 0; k < 12; k++) {
        const r = k / 13,
          phi = rand() * 1.53 - 0.76;
        o.position.set(
          x + lean * y + side * reach * r,
          y + 0.18 + 0.31 * r - 0.29 * r * r,
          z + 0.21 * r,
        );
        o.rotation.set(
          0.68 + rand() * 1.38,
          (side === 1 ? 0 : Math.PI) + phi,
          rand() * 0.54 - 0.25 - 0.58 * r,
        );
        const s = 0.19 + rand() * 0.43;
        o.scale.set(s, s, s * 0.77);
        o.updateMatrix();
        tips.setMatrixAt(b, o.matrix);
        tips.setColorAt(
          b++,
          tint.setRGB(
            0.16 + amber * 0.87,
            0.37 + rand() * 0.45,
            0.23 + 0.22 * rand(),
          ),
        );
      }
    }
  }
  shafts.count = a;
  tips.count = b;
  shafts.castShadow = shafts.receiveShadow = tips.receiveShadow = true;
  root.add(shafts, tips);
  return root;
}
