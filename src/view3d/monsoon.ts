import * as T from "three";
import { OVERLAY } from "./ascii";
import { mulberry } from "./garb";
import { COURT_SOLIDS } from "./arena";

/** Rain on the stone, with elongated lantern highlights seen at grazing angles.
 * Position and normal are evaluated per fragment so the glints follow the eye. */
export function rainStone(
  stone: T.MeshStandardMaterial,
  wind: { value: number },
  feet: T.Vector3,
  other: { value: T.Vector3 },
) {
  stone.roughness = 0.48;
  stone.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uRain: wind,
      uLead: { value: feet },
      uOther: other,
    });
    shader.vertexShader =
      "varying vec3 vStone;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vStone=position;",
      );
    shader.fragmentShader =
      `
 varying vec3 vStone;
 uniform vec3 uLead,uOther;
 uniform float uRain;
 float lampPath(vec2 at,vec2 uv,vec2 eye,float grit){
  vec2 axis=normalize(eye-at);
  vec2 diff=uv-at;
  float along=dot(axis,diff);
  float width=dot(vec2(axis.y,-axis.x),diff)+grit*.13;
  return exp(-abs(width)*4.8)*smoothstep(-.5,.7,along)*exp(-along*.38);
 }
 ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 vec2 pos=vStone.xz;
 vec2 tile=pos*1.86,cell=floor(tile);
 float salt=fract(sin(dot(cell,vec2(41.3,7.31)))*123.78);
 float phase=fract(uRain*1.58+salt);
 vec2 off=fract(tile)-.5+.22*sin(salt*vec2(132.,83.));
 float wave=abs(length(off)-.3*phase);
 float splash=(1.-smoothstep(.003,.018+fwidth(wave),wave))*(1.-phase)*step(.67,salt);
 float grain=normal.x+normal.y*.6;
 float puddle=smoothstep(-.46,.42,sin(pos.x*4.+sin(pos.y*3.))+sin(pos.y*4.1+pos.x*1.7)+grain*.4);
 float wet=.48+.48*puddle;
 vec2 eye=cameraPosition.xz;
 float gold=lampPath(vec2(-2.25,-5.6),pos,eye,grain)+lampPath(vec2(2.25,-5.6),pos,eye,grain)
 +lampPath(vec2(-3.4,-3.4),pos,eye,grain)+lampPath(vec2(3.4,-3.4),pos,eye,grain);
 float blue=lampPath(uOther.xz,pos,eye,grain);
 vec2 feetA=pos-uLead.xz,feetB=pos-uOther.xz;
 float ao=1.-.82*max(exp(-dot(feetA,feetA)*5.),exp(-dot(feetB,feetB)*4.));
 outgoingLight*=.66-.24*puddle;
 outgoingLight+=wet*(.37+.58*abs(grain))*(vec3(1.25,.29,.055)*gold+vec3(.13,.36,.65)*blue);
 outgoingLight+=vec3(.11,.21,.29)*(.52*splash+.13*puddle);
 outgoingLight*=ao;
 #include <opaque_fragment>
 `,
      );
  };
  stone.customProgramCacheKey = () => "storm-flagstone";
}

export function monsoon(
  height: (x: number, z: number) => number,
  wind: { value: number },
  bake: (g: T.Group) => T.Group,
  low: boolean,
) {
  const root = new T.Group(),
    buildings = new T.Group(),
    rand = mulberry(3189);
  const wood = new T.MeshStandardMaterial({
      name: "Lacquer_Pagoda",
      color: 0x56211c,
      roughness: 0.62,
    }),
    tiles = new T.MeshStandardMaterial({
      name: "Stone_Tiles",
      color: 0x151c29,
      roughness: 0.39,
      metalness: 0.33,
      side: T.DoubleSide,
    }),
    brass = new T.MeshStandardMaterial({
      color: 0xd59447,
      metalness: 0.48,
      roughness: 0.35,
      emissive: 0x6e2606,
    }),
    paper = new T.MeshBasicMaterial({ color: new T.Color(3.3, 0.46, 0.035) }),
    amber = new T.MeshBasicMaterial({ color: new T.Color(2.4, 1, 0.2) });
  function prop(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(g, m);
    mesh.position.set(x, y, z);
    buildings.add(mesh);
    return mesh;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
  ) {
    return prop(new T.BoxGeometry(w, h, d), m, x, y, z);
  }
  function line(a: T.Vector3, b: T.Vector3, r: number, m: T.Material) {
    const mid = a.clone().lerp(b, 0.5),
      bar = prop(
        new T.CylinderGeometry(r, r, a.distanceTo(b), 6),
        m,
        mid.x,
        mid.y,
        mid.z,
      );
    bar.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
  }
  // Hip roofs built in strips. A raised corner at each eave catches the rim light.
  function tower(
    x: number,
    z: number,
    base: number,
    scale: number,
    levels: number,
  ) {
    for (let i = 0; i < levels; i++) {
      const s = scale * (1 - 0.105 * i),
        y = base + i * 1.78 * scale;
      box(x, y + 0.82 * scale, z, 3.45 * s, 1.7 * scale, 3.45 * s, wood);
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2,
          front = (dx: number, dy: number, dz: number) =>
            new T.Vector3(
              x + (Math.cos(a) * dx + Math.sin(a) * dz) * s,
              y + dy * scale,
              z + (-Math.sin(a) * dx + Math.cos(a) * dz) * s,
            );
        for (let k = -4; k <= 4; k++) {
          const w = front(k * 0.346, 0.79, 1.746);
          box(
            w.x,
            w.y,
            w.z,
            0.23 * s,
            0.63 * scale,
            0.034,
            k % 3 === 0 ? paper : amber,
          ).rotation.y = a;
        }
        const roof = new T.PlaneGeometry(1, 1, 14, 5),
          attr = roof.attributes.position;
        let prev: T.Vector3 | undefined;
        for (let k = 0; k < attr.count; k++) {
          const u = attr.getX(k) * 2,
            v = attr.getY(k) + 0.5,
            d = 3.08 - 2.63 * v;
          const p = front(
            u * d,
            1.35 + v * v * 1.1 + Math.pow(u, 4) * 0.51 * (1 - v),
            d,
          );
          attr.setXYZ(k, p.x, p.y, p.z);
          if (v === 0) {
            if (prev) line(prev, p, 0.043 * scale, brass);
            prev = p;
          }
        }
        roof.computeVertexNormals();
        prop(roof, tiles, 0, 0, 0);
        line(
          front(-1.64, 0.04, 1.76),
          front(-1.64, 1.54, 1.76),
          0.086 * scale,
          brass,
        );
      }
    }
    prop(
      new T.ConeGeometry(0.23 * scale, 2.8 * scale, 8),
      brass,
      x,
      base + (levels * 1.78 + 1.6) * scale,
      z,
    );
  }
  tower(-1.6, -21, 0.43, 1.08, 4);
  tower(10, -16, 0.56, 1.24, 3);
  tower(-12, -14, 0.65, 0.97, 3);
  const glows: T.Vector3[] = [];
  function lantern(x: number, y: number, z: number, s: number) {
    glows.push(new T.Vector3(x, y, z));
    prop(new T.SphereGeometry(0.182 * s, 16, 12), paper, x, y, z).scale.y =
      1.47;
    for (const k of [-1, 1]) {
      prop(
        new T.CylinderGeometry(0.116 * s, 0.116 * s, 0.056 * s, 12),
        tiles,
        x,
        y + k * 0.239 * s,
        z,
      );
      prop(
        new T.CylinderGeometry(0.126 * s, 0.126 * s, 0.016 * s, 12),
        amber,
        x,
        y + k * 0.204 * s,
        z,
      );
    }
    for (let i = -2; i <= 2; i++)
      prop(
        new T.TorusGeometry(
          0.184 * s * Math.sqrt(1 - i * i * 0.088),
          0.006 * s,
          3,
          16,
        ),
        wood,
        x,
        y + i * 0.08 * s,
        z,
      ).rotation.x = Math.PI / 2;
    prop(new T.ConeGeometry(0.04 * s, 0.24 * s, 6), wood, x, y - 0.369 * s, z);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const point = (t: number) =>
        i === 0
          ? new T.Vector3(
              side * (2.27 + 6.6 * t),
              3.66 - 1.11 * Math.sin(t * Math.PI) + 0.44 * t,
              -5.64 + 3.1 * t,
            )
          : new T.Vector3(
              side * (2.23 + 3 * t),
              3.38 - 0.85 * Math.sin(t * Math.PI),
              -5.68 - 8 * t,
            );
      for (let k = 1; k <= 20; k++)
        line(point((k - 1) / 20), point(k / 20), 0.019, wood);
      for (let k = 1; k < 9; k++) {
        const v = point(k / 9);
        line(v, v.clone().add(new T.Vector3(0, -0.26, 0)), 0.012, brass);
        lantern(v.x, v.y - 0.49, v.z, k % 2 ? 0.82 : 1);
      }
      const end = point(1);
      box(end.x, end.y / 2, end.z, 0.14, end.y + 0.4, 0.14, wood);
    }
    for (const z of [-4.36, -8.2]) {
      const x = side * (z === -4.36 ? 3.17 : 3.73);
      box(x, 1.72, z, 0.065, 3.44, 0.065, wood);
      box(x, 3.28, z, 0.86, 0.04, 0.04, brass);
      prop(new T.SphereGeometry(0.077, 8, 8), amber, x, 3.49, z);
      // Dyed silk banners, circular sun crest with three mountain peaks.
      const canvas = document.createElement("canvas");
      canvas.width = 192;
      canvas.height = 576;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#8e191a";
      ctx.fillRect(0, 0, 192, 576);
      ctx.strokeStyle = "#f5c278";
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 8, 172, 557);
      ctx.strokeRect(17, 18, 158, 535);
      for (const r of [62, 55, 22]) {
        ctx.beginPath();
        ctx.arc(96, 180, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(34, 216);
      ctx.lineTo(96, 144);
      ctx.lineTo(158, 216);
      ctx.fillStyle = "#8e191a";
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f5c278";
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.translate(96, 320 + 43 * k);
        ctx.rotate(0.7854);
        ctx.fillRect(-10, -10, 20, 20);
        ctx.restore();
      }
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      const silk = new T.MeshStandardMaterial({
        map,
        color: 0xffffff,
        side: T.DoubleSide,
        emissiveMap: map,
        emissive: 0x7c6650,
      });
      silk.onBeforeCompile = (shader) => {
        shader.uniforms.uWind = wind;
        shader.vertexShader =
          "uniform float uWind;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `
 #include <begin_vertex>
 float d=1.-uv.y;
 transformed.z+=d*.126*sin(uv.x*7.+d*6.-uWind*3.)+d*.09;
 transformed.x+=d*d*(.18+.085*sin(d*7.-uWind*2.));
 transformed.y+=d*.045*sin(uv.x*4.+d*9.-uWind*3.);`,
          );
      };
      const flag = new T.Mesh(new T.PlaneGeometry(0.71, 2.15, 14, 24), silk);
      flag.position.set(x, 2.18, z + 0.08);
      flag.rotation.y = -side * 0.42;
      root.add(flag);
    }
  }
  for (const [x, z] of COURT_SOLIDS)
    glows.push(new T.Vector3(x, height(x, z) + 1.38, z));
  root.add(bake(buildings));
  // Camera-facing halos in one draw call.
  const dots = new T.BufferGeometry().setFromPoints(glows);
  const halo = new T.Points(
    dots,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(900./max(.1,-mv.z),2.,200.);}`,
      fragmentShader: `void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.45,.23,.026)*pow(max(0.,1.-r),3.),.8);}`,
    }),
  );
  halo.layers.set(OVERLAY);
  root.add(halo);
  for (const side of [-1, 1]) {
    const light = new T.PointLight(0xff7234, 9, 7, 1.7);
    light.position.set(side * 3.23, 2.36, -3.06);
    root.add(light);
  }
  const rain: number[] = [];
  for (let i = 0; i < (low ? 850 : 2200); i++) {
    const x = rand() * 22 - 11,
      z = rand() * 20 - 13,
      y = rand() * 9;
    rain.push(x, y, z, x, y, z);
  }
  const drops = new T.BufferGeometry();
  drops.setAttribute("position", new T.Float32BufferAttribute(rain, 3));
  const drizzle = new T.LineSegments(
    drops,
    new T.ShaderMaterial({
      uniforms: { uRain: wind },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float uRain; varying float light;
 void main(){float t=float(gl_VertexID%2);float phase=mod(position.y-uRain*(7.9+fract(position.x)*2.),9.);
 vec3 p=vec3(position.x-.127*phase,phase,position.z)+t*vec3(.022,-.15,0.);
 vec4 mv=modelViewMatrix*vec4(p,1.);light=(.16-.15*t)*smoothstep(.4,2.8,-mv.z)*smoothstep(0.,.4,phase);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `varying float light;void main(){gl_FragColor=vec4(.45,.64,.82,light);}`,
    }),
  );
  drizzle.frustumCulled = false;
  drizzle.layers.set(OVERLAY);
  root.add(drizzle);
  return { root, drizzle };
}

/** Two narrow silk strips. Exponential follow is evaluated on a short chain
 * in world space. Reset when scrubbing, teleporting or switching scenes. */
export function sashRibbon() {
  const root = new T.Group(),
    N = 17;
  const tails = [0, 1].map((k) => {
    const g = new T.PlaneGeometry(1, 1, 1, N);
    const m = new T.MeshStandardMaterial({
      color: k ? 0xc44927 : 0x97181a,
      roughness: 0.52,
      side: T.DoubleSide,
      emissive: 0x270402,
    });
    const mesh = new T.Mesh(g, m);
    mesh.frustumCulled = false;
    root.add(mesh);
    const points = Array.from({ length: N + 1 }, () => new T.Vector3());
    return { g, points };
  });
  let prev = -100;
  const update = (
    t: number,
    hip: T.Vector3,
    waist: T.Vector3,
    angle: number,
    reset: boolean,
  ) => {
    const back = new T.Vector3(-Math.sin(angle), 0, -Math.cos(angle));
    const axis = new T.Vector3(Math.cos(angle), 0, -Math.sin(angle));
    const start = hip.clone().lerp(waist, 0.46).addScaledVector(back, 0.176);
    for (const [k, { g, points }] of tails.entries()) {
      const attr = g.attributes.position;
      const jump =
        reset ||
        t <= prev ||
        t - prev > 0.15 ||
        points[0].distanceTo(start) > 0.65;
      points[0].copy(start);
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          phase = 5.6 * u - 4.8 * t + k;
        if (i) {
          const direction = back
            .clone()
            .multiplyScalar(0.73 - u * 0.38)
            .addScaledVector(axis, 0.51 - k * 0.67 + 0.31 * Math.sin(phase));
          direction.y = -0.88 + u * 0.47 + 0.28 * Math.sin(phase);
          const goal = points[i - 1]
            .clone()
            .addScaledVector(direction.normalize(), 0.041 - 0.009 * k);
          points[i].lerp(goal, jump ? 1 : 1 - Math.exp(-(t - prev) * 54));
          const tangent = points[i].sub(points[i - 1]).normalize();
          points[i]
            .copy(tangent)
            .multiplyScalar(0.041 - 0.009 * k)
            .add(points[i - 1]);
          points[i].y = Math.max(0.044, points[i].y);
        }
        const across = axis
          .clone()
          .multiplyScalar(Math.cos(0.59 * Math.sin(phase)))
          .addScaledVector(back, 0.42 * Math.sin(phase));
        for (let j = 0; j < 2; j++) {
          const v = points[i]
            .clone()
            .addScaledVector(across, (j - 0.5) * (0.083 - 0.018 * u));
          attr.setXYZ(i * 2 + j, v.x, v.y, v.z);
        }
      }
      attr.needsUpdate = true;
      g.computeVertexNormals();
    }
    prev = t;
  };
  return { root, update };
}
