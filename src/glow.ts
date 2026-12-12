// A light bloom and vignette laid over the glyph world. The scene is drawn
// into a texture; its brightest glyphs (the ronin's white edge, a blade's
// streak, an echo's red) are picked out at quarter size, blurred twice and
// added back, and the corners are darkened. Five small draws in all, so it
// stays cheap; the low quality setting skips it and draws straight to screen.
import * as T from "three";

const quad = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// Bright parts only, gathered from four texels so thin glyphs are not lost.
const pick = `uniform sampler2D src;uniform vec2 texel;uniform float threshold;
varying vec2 vUv;
void main(){
vec3 c=vec3(0.);
for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2)-.5,float(i/2)-.5)*texel;
vec3 s=texture2D(src,vUv+o).rgb;c+=max(s-threshold,0.);}
gl_FragColor=vec4(c*.25,1.);
}`;

const blur = `uniform sampler2D src;uniform vec2 step;
varying vec2 vUv;
void main(){
vec3 c=texture2D(src,vUv).rgb*.227;
c+=(texture2D(src,vUv+step*1.385).rgb+texture2D(src,vUv-step*1.385).rgb)*.316;
c+=(texture2D(src,vUv+step*3.231).rgb+texture2D(src,vUv-step*3.231).rgb)*.07;
gl_FragColor=vec4(c,1.);
}`;

const join = `uniform sampler2D scene;uniform sampler2D bloom;
uniform float strength;uniform float vignette;uniform vec2 aspect;
varying vec2 vUv;
void main(){
vec3 c=texture2D(scene,vUv).rgb+texture2D(bloom,vUv).rgb*strength;
float r=length((vUv-.5)*aspect);
c*=1.-vignette*smoothstep(.42,.95,r);
gl_FragColor=vec4(c,1.);
}`;

export const glowLook = { threshold: 0.62, strength: 1.1, vignette: 0.38 };

export class Glow {
  scene: T.WebGLRenderTarget;
  a: T.WebGLRenderTarget;
  b: T.WebGLRenderTarget;
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  pick: T.ShaderMaterial;
  blur: T.ShaderMaterial;
  join: T.ShaderMaterial;
  stage = new T.Scene();
  constructor() {
    const opts = { depthBuffer: false, type: T.UnsignedByteType };
    this.scene = new T.WebGLRenderTarget(1, 1, {
      type: T.UnsignedByteType,
      depthBuffer: true,
    });
    this.a = new T.WebGLRenderTarget(1, 1, opts);
    this.b = new T.WebGLRenderTarget(1, 1, opts);
    const material = (fragmentShader: string, uniforms: object) =>
      new T.ShaderMaterial({
        vertexShader: quad,
        fragmentShader,
        uniforms: uniforms as Record<string, T.IUniform>,
        depthTest: false,
        depthWrite: false,
      });
    this.pick = material(pick, {
      src: { value: null },
      texel: { value: new T.Vector2() },
      threshold: { value: glowLook.threshold },
    });
    this.blur = material(blur, {
      src: { value: null },
      step: { value: new T.Vector2() },
    });
    this.join = material(join, {
      scene: { value: null },
      bloom: { value: null },
      strength: { value: glowLook.strength },
      vignette: { value: glowLook.vignette },
      aspect: { value: new T.Vector2(1, 1) },
    });
    this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2), this.pick);
    this.mesh.frustumCulled = false;
    this.stage.add(this.mesh);
  }
  /** Match the drawing buffer; the bloom works at a quarter of its size. */
  size(w: number, h: number) {
    this.scene.setSize(w, h);
    const qw = Math.max(1, Math.round(w / 4)),
      qh = Math.max(1, Math.round(h / 4));
    this.a.setSize(qw, qh);
    this.b.setSize(qw, qh);
    this.pick.uniforms.texel.value.set(1 / w, 1 / h);
    const long = Math.max(w, h);
    this.join.uniforms.aspect.value.set(w / long, h / long);
  }
  private pass(
    gl: T.WebGLRenderer,
    m: T.ShaderMaterial,
    to: T.WebGLRenderTarget | null,
  ) {
    this.mesh.material = m;
    gl.setRenderTarget(to);
    gl.render(this.stage, this.camera);
  }
  render(gl: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
    gl.setRenderTarget(this.scene);
    gl.render(scene, camera);
    this.pick.uniforms.src.value = this.scene.texture;
    this.pass(gl, this.pick, this.a);
    const w = this.a.width,
      h = this.a.height;
    this.blur.uniforms.src.value = this.a.texture;
    this.blur.uniforms.step.value.set(1 / w, 0);
    this.pass(gl, this.blur, this.b);
    this.blur.uniforms.src.value = this.b.texture;
    this.blur.uniforms.step.value.set(0, 1 / h);
    this.pass(gl, this.blur, this.a);
    this.join.uniforms.scene.value = this.scene.texture;
    this.join.uniforms.bloom.value = this.a.texture;
    this.pass(gl, this.join, null);
  }
  dispose() {
    this.scene.dispose();
    this.a.dispose();
    this.b.dispose();
  }
}
