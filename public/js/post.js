// 画面最后一道工序：泛光、调色、暗角
import { T } from './build.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(renderer, low) {
    this.r = renderer; this.low = low; const o = { type: T.HalfFloatType, depthBuffer: false }; this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: low ? 2 : 4 }); this.a = [0, 1, 2].map(() => new T.WebGLRenderTarget(4, 4, o)); this.b = [0, 1, 2].map(() => new T.WebGLRenderTarget(4, 4, o));
    this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const mk = (f, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: `varying vec2 u;${f}` });
    this.pick = mk('uniform sampler2D map;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)*2.;vec3 s=min(texture2D(map,u+o*px).rgb,4.);float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.82,1.5,l);}gl_FragColor=vec4(c*.25,1.);}', { map: { value: null }, px: { value: new T.Vector2() } });
    this.blur = mk('uniform sampler2D map;uniform vec2 px;void main(){vec3 c=texture2D(map,u).rgb*.227;c+=(texture2D(map,u+px*1.385).rgb+texture2D(map,u-px*1.385).rgb)*.316;c+=(texture2D(map,u+px*3.23).rgb+texture2D(map,u-px*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { map: { value: null }, px: { value: new T.Vector2() } });
    this.mix = mk(`uniform sampler2D map,b0,b1,b2;uniform float night,iris;uniform vec2 eye;uniform float aspect;
      void main(){vec3 c=texture2D(map,u).rgb;vec3 b=texture2D(b0,u).rgb*.4+texture2D(b1,u).rgb*.5+texture2D(b2,u).rgb*.6;c+=b*mix(.5,.95,night);
      c=mix(c,1.-exp(-c*1.25),smoothstep(.65,1.4,max(c.r,max(c.g,c.b))));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.05);c=mix(c*vec3(.95,.97,1.1),c*vec3(1.035,1.01,.94),smoothstep(.05,.6,l));
      vec2 v=u-.5;c*=1.-dot(v,v)*mix(.34,.6,night);
      vec2 e=(u-eye)*vec2(aspect,1.);float d=length(e);c=mix(vec3(.0085,.06,.082),c,1.-smoothstep(iris-.004,iris,d));
      gl_FragColor=vec4(max(c,0.),1.);
      #include <colorspace_fragment>
      }`, { map: { value: this.main.texture }, b0: { value: this.a[0].texture }, b1: { value: this.a[1].texture }, b2: { value: this.a[2].texture }, night: { value: 0 }, iris: { value: 3 }, eye: { value: new T.Vector2(0.5, 0.5) }, aspect: { value: 1 } });
  }
  size(w, h) { this.main.setSize(w, h); this.a.concat(this.b).forEach((t, i) => t.setSize(Math.max(2, w >> (2 + (i % 3))), Math.max(2, h >> (2 + (i % 3))))); this.mix.uniforms.aspect.value = w / h; }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, camera);
    let from = this.main; for (let i = 0; i < 3; i++) { const t = this.a[i], q = this.b[i], m = i ? this.blur : this.pick; m.uniforms.map.value = from.texture; m.uniforms.px.value.set(1 / from.width, 1 / from.height); this.pass(m, t); this.blur.uniforms.map.value = t.texture; this.blur.uniforms.px.value.set(1 / t.width, 0); this.pass(this.blur, q); this.blur.uniforms.map.value = q.texture; this.blur.uniforms.px.value.set(0, 1 / t.height); this.pass(this.blur, t); from = t; }
    this.pass(this.mix, null);
  }
}
