// 从场景到屏幕：环境光、水面、光柱、泛光、调色、抗锯齿。低档只走最短的一条路
import { T } from './build.js';
import { TRACE, light } from './trace.js';
const VS = 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const V = (v) => ({ value: v }), G3 = T.GLSL3, half = T.HalfFloatType;
const mk = (f, uniforms, o = {}) => new T.ShaderMaterial({ glslVersion: G3, depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms, vertexShader: VS, fragmentShader: `in vec2 u;layout(location=0) out highp vec4 o0;${f}`, ...o });
const SPACE = `uniform highp sampler2D depth;uniform mat4 ivp,vp;uniform vec3 eyeP;
  vec3 world(vec2 q){vec4 p=ivp*vec4(vec3(q,textureLod(depth,q,0.).r)*2.-1.,1.);return p.xyz/p.w;}`;
const RAND = 'uniform float frame;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
const OCT = 'vec2 enc(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);}vec3 dec(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);return normalize(n);}';

export class Post {
  constructor(renderer) {
    this.r = renderer; const o = { type: half, depthBuffer: false }, rt = (e = {}) => new T.WebGLRenderTarget(4, 4, { ...o, ...e });
    this.main = new T.WebGLRenderTarget(4, 4, { type: half, samples: 4 }); this.a = [0, 1, 2].map(() => rt()); this.b = [0, 1, 2].map(() => rt()); this.q = { ao: 0, water: 0, rays: 0, bloom: 1 }; this.frame = 0;
    this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.view = { depth: V(null), ivp: V(new T.Matrix4()), vp: V(new T.Matrix4()), eyeP: V(new T.Vector3()), frame: V(0), px: V(new T.Vector2()) };
    this.pick = mk('uniform sampler2D map;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)*2.;vec3 s=min(texture(map,u+o*px).rgb,4.);float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.82,1.5,l);}o0=vec4(c*.25,1.);}', { map: V(null), px: V(new T.Vector2()) });
    this.blur = mk('uniform sampler2D map;uniform vec2 px;void main(){vec4 c=texture(map,u)*.227;c+=(texture(map,u+px*1.385)+texture(map,u-px*1.385))*.316;c+=(texture(map,u+px*3.23)+texture(map,u-px*3.23))*.0703;o0=c;}', { map: V(null), px: V(new T.Vector2()) });
    this.mix = mk(`uniform sampler2D map,b0,b1,b2,shafts;uniform float night,iris,bloom,shaftK,gray;uniform vec2 eye;uniform float aspect;
      void main(){vec3 c=texture(map,u).rgb;c+=texture(shafts,u).rgb*shaftK;vec3 b=texture(b0,u).rgb*.4+texture(b1,u).rgb*.5+texture(b2,u).rgb*.6;c+=b*mix(.5,.95,night)*bloom;
      c=mix(c,1.-exp(-c*1.25),smoothstep(.65,1.4,max(c.r,max(c.g,c.b))));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.05-gray*.72);c=mix(c,vec3(l*.72+.1,l*.72+.1,l*.74+.125),gray*.22);c=mix(c*vec3(.95,.97,1.1),c*vec3(1.035,1.01,.94),smoothstep(.05,.6,l));
      vec2 v=u-.5;c*=1.-dot(v,v)*mix(.34,.6,night);vec2 e=(u-eye)*vec2(aspect,1.);float d=length(e);c=mix(vec3(.0085,.06,.082),c,1.-smoothstep(iris-.004,iris,d));
      c=clamp(c,0.,1.);o0=vec4(mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c)),1.);}`, { map: V(null), b0: V(this.a[0].texture), b1: V(this.a[1].texture), b2: V(this.a[2].texture), shafts: V(null), shaftK: V(0), bloom: V(1), night: V(0), gray: V(0), iris: V(3), eye: V(new T.Vector2(0.5, 0.5)), aspect: V(1) });
    // 高分辨率下多重采样太贵，改在最后沿边缘抹平
    this.fxaa = mk(`uniform sampler2D map;uniform vec2 px;float L(vec2 q){return dot(textureLod(map,q,0.).rgb,vec3(.3,.59,.11));}
      void main(){vec3 m=texture(map,u).rgb;float a=L(u+px*vec2(-1.,-1.)),b=L(u+px*vec2(1.,-1.)),c=L(u+px*vec2(-1.,1.)),d=L(u+px*vec2(1.,1.)),e=dot(m,vec3(.3,.59,.11)),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
      if(hi-lo<max(.03,hi*.08)){o0=vec4(m,1.);return;}vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*px;
      vec3 x=.5*(texture(map,u+g*(1./3.-.5)).rgb+texture(map,u+g*(2./3.-.5)).rgb),y=x*.5+.25*(texture(map,u-g*.5).rgb+texture(map,u+g*.5).rgb);float l=dot(y,vec3(.3,.59,.11));o0=vec4(l<lo||l>hi?x:y,1.);}`, { map: V(null), px: V(new T.Vector2()) });
  }
  // 环境光这几道工序只在用到时才编译
  advanced() {
    if (this.adv) return; this.adv = true; const o = { type: half, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }, rt = (e = {}) => new T.WebGLRenderTarget(4, 4, { ...o, ...e });
    const dt = () => { const d = new T.DepthTexture(4, 4, T.FloatType); d.minFilter = d.magFilter = T.NearestFilter; return d; };
    this.main.dispose(); this.main.depthTexture = dt(); this.view.depth.value = this.main.depthTexture; this.full = new T.WebGLRenderTarget(4, 4, { type: half }); this.full.depthTexture = dt(); this.gi = [rt({ count: 2 }), rt({ count: 2 })]; this.soft = [rt(), rt()]; this.shaft = [0, 1].map(() => rt({ minFilter: T.LinearFilter, magFilter: T.LinearFilter })); this.ldr = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const W = this.view, giU = { ...W, ...light, map: V(this.main.texture), h0: V(null), h1: V(null), pvp: V(new T.Matrix4()), peye: V(new T.Vector3()), focal: V(1), keep: V(0) };
    // 每个像素朝半球里撒几条光线：碰到东西就把那东西的颜色带回来，碰不到就是天光；再和上一帧的结果攒在一起
    const gi = (ray) => mk(`layout(location=1) out highp vec4 o1;${SPACE}${RAND}${OCT}uniform vec2 px;uniform sampler2D map;uniform highp sampler2D h0,h1;uniform mat4 pvp;uniform vec3 peye;uniform float focal,keep;${ray ? TRACE : ''}
      void main(){float z=textureLod(depth,u,0.).r;if(z>=1.){o0=vec4(0.,0.,0.,1.);o1=vec4(1e4,0.,0.,0.);return;}vec3 P=world(u),l=P-world(u-vec2(px.x,0.)),r=world(u+vec2(px.x,0.))-P,d=P-world(u-vec2(0.,px.y)),t=world(u+vec2(0.,px.y))-P;
      vec3 N=normalize(cross(dot(l,l)<dot(r,r)?l:r,dot(d,d)<dot(t,t)?d:t));float D=distance(P,eyeP);if(dot(N,P-eyeP)>0.)N=-N;
      float n0=ign(gl_FragCoord.xy+5.588238*mod(frame,64.)),n1=ign(gl_FragCoord.yx+vec2(47.,17.)+3.1*mod(frame,61.));vec3 sum=vec3(0.);float occ=0.,rad=min(1.4*focal/D,.16);
      for(int i=0;i<${ray ? 6 : 12};i++){float k=(float(i)+n0)/${ray ? '6.' : '12.'},a=6.2832*(float(i)*.618+n1);vec2 q=u+vec2(cos(a),sin(a)*px.y/px.x)*rad*k*k*vec2(1.);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 v=world(q)-P;float w=length(v)+1e-4,c=max(dot(v,N)/w-.12,0.)*(1.-smoothstep(.5,1.6,w));occ+=c;sum+=min(textureLod(map,q,0.).rgb,2.)*c;}
      float vis=clamp(1.-occ*${ray ? '.42' : '.26'},0.,1.);sum*=${ray ? '.1' : '.12'};
      ${ray ? `vec3 T0=normalize(abs(N.y)<.99?cross(N,vec3(0.,1.,0.)):vec3(1.,0.,0.)),B0=cross(N,T0);float far=clamp(1.-(D-60.)/60.,0.,1.);if(far>0.){float a=6.2832*n0,q=sqrt(n1);vec3 dir=normalize((T0*cos(a)+B0*sin(a))*q+N*sqrt(max(0.,1.-n1))),hn,hc;float ht;vec3 S=P+N*(.03+D*.002);if(trace(S,dir,22.,false,ht,hn,hc)){vis*=mix(1.,.25+.75*smoothstep(0.,9.,ht),far);sum+=lit(S+dir*ht,hn,hc)*far;}}` : ''}
      vec4 now=vec4(min(sum,3.),vis);vec4 q=pvp*vec4(P,1.);vec2 h=q.xy/q.w*.5+.5;float n=1.;if(keep>.5&&h.x>0.&&h.y>0.&&h.x<1.&&h.y<1.){vec4 b=textureLod(h1,h,0.);float e=distance(P,peye);if(abs(b.x-e)<.02*e+.06){n=min(b.y+1.,${ray ? '28.' : '12.'});now=mix(textureLod(h0,h,0.),now,1./n);}}o0=now;o1=vec4(D,n,enc(N));}`, giU);
    this.giSS = gi(false); this.makeRay = () => (this.giRT ??= gi(true));
    this.spread = mk(`uniform highp sampler2D map,geo;uniform vec2 px;uniform float gap;${OCT}void main(){vec4 g=textureLod(geo,u,0.);vec3 N=dec(g.zw);vec4 s=textureLod(map,u,0.);float w=1.;if(g.x<9e3)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec2 q=u+vec2(x,y)*px*gap;vec4 e=textureLod(geo,q,0.);float k=exp(-abs(e.x-g.x)/(.02*g.x*sqrt(gap)+.05))*pow(max(dot(N,dec(e.zw)),.02),3.)*(x*y==0?.75:.5);s+=textureLod(map,q,0.)*k;w+=k;}o0=s/w;}`, { map: V(null), geo: V(null), px: V(new T.Vector2()), gap: V(1) });
    this.join = mk(`${SPACE}uniform sampler2D map;uniform highp sampler2D gi,geo;uniform vec2 px;uniform vec3 tint;uniform float on;void main(){vec3 c=textureLod(map,u,0.).rgb;if(on>.5&&textureLod(depth,u,0.).r<1.){float D=distance(world(u),eyeP);vec4 s=vec4(0.);float w=1e-4;vec2 f=u/px-.5,b=floor(f);f-=b;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),q=(b+o+.5)*px;float k=exp(-abs(textureLod(geo,q,0.).x-D)/(.01*D+.04))*mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)+1e-5;s+=textureLod(gi,q,0.)*k;w+=k;}s/=w;float fade=1.-smoothstep(70.,170.,D);vec3 a=c/max(max(c.r,max(c.g,c.b)),.06);c*=mix(vec3(1.),mix(tint,vec3(1.),s.a),fade);c+=a*s.rgb*fade*.36;}o0=vec4(c,1.);gl_FragDepth=textureLod(depth,u,0.).r;}`, { ...W, map: V(this.main.texture), gi: V(null), geo: V(null), px: V(new T.Vector2()), tint: V(new T.Color()), on: V(0) }, { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth });
    // 光柱：沿视线一步步问阴影图“这里晒得到太阳吗”
    this.beams = mk(`${SPACE}${RAND}uniform highp sampler2DShadow smap;uniform mat4 smat;uniform vec3 sunC,look;uniform float steps,haze;void main(){vec3 P=world(u),d=P-eyeP;float L=min(length(d),70.);d=normalize(d);if(d.y<-1e-3)L=min(L,eyeP.y/-d.y);float n=ign(gl_FragCoord.xy+5.588238*mod(frame,64.)),dt=L/steps,s=0.;
      for(float i=0.;i<steps;i++){vec3 p=eyeP+d*dt*(i+n);vec4 q=smat*vec4(p,1.);vec3 c=q.xyz/q.w;float v=1.;if(all(greaterThan(c,vec3(0.)))&&all(lessThan(c,vec3(1.))))v=texture(smap,vec3(c.xy,c.z-.0015));s+=v*exp(-max(p.y,0.)*.07);}
      float m=max(dot(d,look),0.),ph=.35+1.9*pow(m,6.);o0=vec4(sunC*s*dt*haze*ph,1.);}`, { ...W, smap: V(null), smat: V(new T.Matrix4()), sunC: light.sunL, look: V(new T.Vector3()), steps: V(20), haze: V(0.006) });
  }
  set(q) { this.q = q; if (q.ao || q.water || q.rays) { this.advanced(); if (q.ao === 2) this.makeRay(); } this.keep = 0; if (this.w) this.size(this.w, this.h); }
  get deep() { return this.q.ao || this.q.water || this.q.rays; }
  size(w, h) {
    this.w = w; this.h = h; const px = w * h, n = px < 2.6e6 ? (this.q.tier === 'low' ? 2 : 4) : 0; if (this.main.samples !== n) { this.main.dispose(); this.main.samples = n; } this.main.setSize(w, h); this.a.concat(this.b).forEach((t, i) => t.setSize(Math.max(2, w >> (2 + (i % 3))), Math.max(2, h >> (2 + (i % 3))))); this.mix.uniforms.aspect.value = w / h;
    if (!this.adv) { if (!n) this.ldr ??= new T.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.ldr?.setSize(w, h); return; }
    const on = this.deep, [x, y] = on ? [w, h] : [4, 4], hx = Math.max(2, x >> 1), hy = Math.max(2, y >> 1); this.full.setSize(x, y); this.ldr.setSize(w, h); for (const t of [...this.gi, ...this.soft]) t.setSize(this.q.ao ? hx : 4, this.q.ao ? hy : 4); for (const t of this.shaft) t.setSize(this.q.rays ? hx : 4, this.q.rays ? hy : 4); this.keep = 0;
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, camera, sun) {
    const r = this.r, q = this.q, deep = this.deep; let out = this.main; if (this.on !== Boolean(deep)) { this.on = Boolean(deep); this.keep = 0; }
    if (!deep) { camera.layers.enableAll(); r.setRenderTarget(this.main); r.render(scene, camera); this.mix.uniforms.shaftK.value = 0; }
    else {
      camera.layers.set(0); r.setRenderTarget(this.main); r.render(scene, camera); const W = this.view, auto = r.autoClear; this.frame++; W.frame.value = this.frame; W.vp.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); W.ivp.value.copy(W.vp.value).invert(); W.eyeP.value.setFromMatrixPosition(camera.matrixWorld);
      if (q.ao) { const m = q.ao === 2 && this.traced ? this.makeRay() : this.giSS, U = m.uniforms, now = this.gi[this.frame & 1], old = this.gi[1 - (this.frame & 1)]; U.px.value.set(1 / now.width, 1 / now.height); U.h0.value = old.textures[0]; U.h1.value = old.textures[1]; U.focal.value = camera.projectionMatrix.elements[0] / 2; U.keep.value = this.keep; this.pass(m, now); U.pvp.value.copy(W.vp.value); U.peye.value.copy(W.eyeP.value); this.keep = 1;
        const S = this.spread.uniforms; S.geo.value = now.textures[1]; S.px.value.set(1 / now.width, 1 / now.height); let from = now.textures[0]; for (let i = 0; i < 4; i++) { S.map.value = from; S.gap.value = [1, 2, 4, 1][i]; this.pass(this.spread, this.soft[i & 1]); from = this.soft[i & 1].texture; } const J = this.join.uniforms; J.gi.value = from; J.geo.value = now.textures[1]; J.px.value.copy(S.px.value); }
      this.join.uniforms.on.value = q.ao ? 1 : 0; this.pass(this.join, this.full); r.autoClear = false; const shadows = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; camera.layers.set(1); r.setRenderTarget(this.full); r.render(scene, camera); camera.layers.set(2); r.render(scene, camera); r.autoClear = auto; r.shadowMap.autoUpdate = shadows; camera.layers.enableAll(); out = this.full;
      const map = sun.shadow.map?.depthTexture; if (q.rays && map) { const B = this.beams.uniforms, [s, e] = this.shaft; B.smap.value = map; B.smat.value.copy(sun.shadow.matrix); B.steps.value = q.rays === 2 ? 36 : 18; this.pass(this.beams, s); for (const k of [1, 2]) { this.blur.uniforms.map.value = s.texture; this.blur.uniforms.px.value.set(k / s.width, 0); this.pass(this.blur, e); this.blur.uniforms.map.value = e.texture; this.blur.uniforms.px.value.set(0, k / s.height); this.pass(this.blur, s); } this.mix.uniforms.shafts.value = s.texture; this.mix.uniforms.shaftK.value = 1; } else this.mix.uniforms.shaftK.value = 0;
    }
    if (q.bloom) { let from = out; for (let i = 0; i < 3; i++) { const t = this.a[i], e = this.b[i], m = i ? this.blur : this.pick; m.uniforms.map.value = from.texture; m.uniforms.px.value.set(1 / from.width, 1 / from.height); this.pass(m, t); this.blur.uniforms.map.value = t.texture; this.blur.uniforms.px.value.set(1 / t.width, 0); this.pass(this.blur, e); this.blur.uniforms.map.value = e.texture; this.blur.uniforms.px.value.set(0, 1 / t.height); this.pass(this.blur, t); from = t; } }
    this.mix.uniforms.bloom.value = q.bloom ? 1 : 0; this.mix.uniforms.map.value = out.texture; if (this.main.samples && !deep) return this.pass(this.mix, null); this.pass(this.mix, this.ldr); this.fxaa.uniforms.map.value = this.ldr.texture; this.fxaa.uniforms.px.value.set(0.5 / this.w, 0.5 / this.h); this.pass(this.fxaa, null);
  }
}
