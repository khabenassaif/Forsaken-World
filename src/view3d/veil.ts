import * as T from "three";
import type { Atlas } from "./ascii";

/** World pitch for an 8 CSS pixel row at the six-metre calibration plane.
 * The perspective shader selects nested grids around this base spacing. */
export function baselinePitch(bufferHeight: number, dpr: number, low: boolean) {
  return ((low ? 45 : 39.6) * dpr) / Math.max(1, bufferHeight);
}

export function follow(from: number, to: number, dt: number, rate = 14) {
  return from + (to - from) * -Math.expm1(-rate * Math.max(0, dt));
}

export function turnToward(from: number, to: number, dt: number) {
  const a = to - from;
  return from + follow(0, Math.atan2(Math.sin(a), Math.cos(a)), dt, 28);
}

// Plex atlas laid out in ASCII order from '!' upwards. g is measured in
// whole letter cells. Explicit derivatives never cross atlas tiles.
export const sampleInk = /* glsl */ `
float inkMark(sampler2D atlas, vec2 grid, float code, vec2 g, vec2 dx, vec2 dy){
  vec2 tile=vec2(mod(code,grid.x),grid.y-1.-floor(code/grid.x));
  vec2 uv=tile+vec2(.5,.529)+.8*(fract(g)-.5);
  float a=textureGrad(atlas,uv/grid,clamp(dx,-.42,.42)*.68/grid,clamp(dy,-.42,.42)*.68/grid).a;
  return smoothstep(.055,.73,a);
}`;

// The resting position and normal are attributes BEFORE skeleton / cloth
// displacement. Their interpolation follows each deformed triangle.
const weave = /* glsl */ `
uniform sampler2D fwAtlas;
uniform vec2 fwGrid;
uniform bool fwOn;
uniform float fwPitch;
varying vec3 fwRest,fwNormal;
varying float fwZ;
${sampleInk}
float thread(vec2 p, vec2 dx, vec2 dy, float lum){
  vec2 id=floor(p);
  float row=mod(floor(id.y*.43)+floor(id.x*.27)+floor(id.y*.22+id.x*.38),4.);
  // Group strokes into seams. Light alters stroke weight continuously.
  float k=row<1.?87.:row<2.?10.:row<3.?28.:2.;
  float v=inkMark(fwAtlas,fwGrid,k,p,dx,dy);
  return v*(.76+.24*lum);
}
vec3 inkFabric(vec3 src){
  vec3 axis=abs(fwNormal);
  vec2 q=axis.y>max(axis.x,axis.z)?fwRest.xz:axis.x>axis.z?fwRest.zy:fwRest.xy;
  float tier=clamp(log2(max(fwZ,.25)/4.9),-4.,5.);
  vec2 p=(q+vec2(.16*q.y,.009*sin(q.x*21.+q.y*8.)))/(vec2(.64,1.)*fwPitch*exp2(floor(tier))*.91);
  vec2 dx=dFdx(p),dy=dFdy(p);
  float m=max(max(src.r,src.g),src.b);
  float l=clamp(sqrt(m)*1.42,0.,1.);
  float cov=mix(thread(p,dx,dy,l),thread(p*.5,dx*.5,dy*.5,l),smoothstep(.35,.95,fract(tier)));
  vec3 pigment=src/max(m,.002);
  vec3 hue=mix(vec3(.69,.79,1.),pigment,.76);
  return .21*src+hue*(.064+.66*l+min(.6,m*.27))*cov;
}`;

/** Chain the kit's original onBeforeCompile hooks. Preserve cloth folds,
 * spectral dissolve, normals, shadowing and material identity on mode change. */
export function bindWeave(atlas: Atlas, pitch: { value: number }) {
  const enabled = { value: false },
    seen = new WeakSet<T.Material>();
  const attach = (root: T.Object3D) =>
    root.traverse((o) => {
      const mesh = o as T.Mesh;
      if (!mesh.isMesh) return;
      for (const m of [mesh.material].flat()) {
        if (
          m.transparent ||
          seen.has(m) ||
          (m as T.ShaderMaterial).isShaderMaterial
        )
          continue;
        seen.add(m);
        const prev = m.onBeforeCompile.bind(m),
          key = m.customProgramCacheKey();
        m.onBeforeCompile = (s, r) => {
          prev(s, r);
          Object.assign(s.uniforms, {
            fwOn: enabled,
            fwPitch: pitch,
            fwGrid: { value: atlas.grid },
            fwAtlas: { value: atlas.texture },
          });
          s.vertexShader =
            "varying vec3 fwRest,fwNormal;varying float fwZ;\n" +
            s.vertexShader.replace(
              "#include <project_vertex>",
              `#include <project_vertex>
          fwRest=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
          fwNormal=normal;
          fwZ=-mvPosition.z;`,
            );
          s.fragmentShader =
            weave +
            "\n" +
            s.fragmentShader.replace(
              "#include <fog_fragment>",
              `#include <fog_fragment>
          if(fwOn) gl_FragColor.rgb=inkFabric(gl_FragColor.rgb);`,
            );
        };
        m.customProgramCacheKey = () => key + "|rest-weave";
      }
    });
  return { enabled, attach };
}

// World-space height fog. Integrate to the actual depth, not the far plane.
// Sampling positions are deterministic even while the wind is moving.
export const atmosphere = /* glsl */ `
uniform float uMistTime;
uniform bool uLake;
uniform bool uFast;
uniform vec3 uLamp;
float occlusion(vec3 c,vec3 n){
  float sum=0.;
  float rad=clamp(uFocal*.48/max(-c.z,.1),3.,49.);
  vec2 dir=vec2(.8,.6);
  int count=uFast?4:8;
  for(int k=0;k<8;k++){
    if(k>=count)break;
    vec2 s=vUv+dir*rad*(.14+.86*float(k)/float(count))/uRes;
    vec3 dv=viewAt(clamp(s,0.,1.))-c;
    float d=length(dv);
    sum+=max(0.,dot(n,dv)/max(d,.001)-.085)*(1.-smoothstep(.12,.78,d));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return max(.43,1.-2.7*sum/float(count));
}
vec3 veil(vec3 src,vec3 pos){
  vec3 ray=pos-uCam;
  float len=min(length(ray),32.);
  vec3 rd=normalize(ray);
  int count=uFast?4:8;
  float stride=len/float(count);
  vec3 scatter=vec3(0.);
  float tr=1.;
  for(int i=0;i<8;i++){
    if(i>=count)break;
    vec3 p=uCam+rd*((float(i)+.5)*stride);
    float drift=sin(1.43*p.x+.83*p.z-.45*uMistTime+sin(1.7*p.z+.28*uMistTime));
    float mist=exp(-max(0.,p.y)*.92)*(.85+.36*drift);
    vec3 light=vec3(.039,.071,.108);
    vec3 d=p-uLamp;
    float fire=exp(-dot(d,d)*.86);
    if(!uLake){
      d=vec3(abs(p.x)-2.25,p.y-2.,p.z+5.6);
      fire+=exp(-dot(d,d)*.49);
    }else{
      d=p-vec3(1.32,.41,1.16);
      float spray=exp(-dot(d,d)*.65);
      light+=vec3(.19,.31,.41)*spray;
      mist+=1.85*spray;
    }
    light+=vec3(1.85,.54,.097)*fire*(1.+.042*sin(uMistTime*3.1));
    float fade=exp(-stride*(.009+.046*mist));
    scatter+=tr*light*(1.-fade);
    tr*=fade;
  }
  return src*tr+scatter;
}`;
