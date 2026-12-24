// 光线追踪：把静止的布景、地形和树冠打包给显卡，着色器自己沿包围盒树找交点（浏览器还碰不到显卡的 RT 核心，所以是用普通着色器算的）
import { T } from './build.js';
import { WIDE } from './bvh.js';
const blank = () => { const t = new T.DataTexture(new Float32Array(4), 1, 1, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };
export const light = { bvhN: { value: blank() }, bvhT: { value: blank() }, sunL: { value: new T.Color() }, airL: { value: new T.Color() }, gndL: { value: new T.Color() }, sunD: { value: new T.Vector3(0, 1, 0) } };
export const TRACE = `uniform highp sampler2D bvhN,bvhT;uniform vec3 sunL,airL,gndL,sunD;
vec4 bt(sampler2D s,int i){return texelFetch(s,ivec2(i&${WIDE - 1},i>>${Math.log2(WIDE)}),0);}
bool trace(vec3 o,vec3 d,float far,bool any,out float ht,out vec3 hn,out vec3 hc){
  d+=vec3(equal(d,vec3(0.)))*1e-6;vec3 inv=1./d;int st[30];int sp=0,n=0,best=-1;ht=far;hn=vec3(0.,1.,0.);hc=vec3(0.);
  for(int it=0;it<260;it++){vec4 a=bt(bvhN,n*2),b=bt(bvhN,n*2+1);vec3 p=(a.xyz-o)*inv,q=(b.xyz-o)*inv,mn=min(p,q),mx=max(p,q);
    if(max(max(mn.x,mn.y),max(mn.z,0.))<=min(min(mx.x,mx.y),min(mx.z,ht))){
      if(a.w>=0.){bool flip=d[int(b.w)]<0.;int r=int(a.w);if(sp<30)st[sp++]=flip?n+1:r;n=flip?r:n+1;continue;}
      int f=int(-a.w)-1,e=f+int(b.w);for(int i=f;i<e;i++){vec3 v=bt(bvhT,i*3).xyz,e1=bt(bvhT,i*3+1).xyz,e2=bt(bvhT,i*3+2).xyz,h=cross(d,e2);float det=dot(e1,h);if(abs(det)<1e-9)continue;vec3 s=(o-v)/det;float u=dot(s,h);if(u<0.||u>1.)continue;vec3 c=cross(s,e1);float w=dot(d,c);if(w<0.||u+w>1.)continue;float t=dot(e2,c);if(t>1e-3&&t<ht){ht=t;best=i;if(any)return true;}}
    }
    if(sp==0)break;n=st[--sp];}
  if(best<0)return false;hn=normalize(cross(bt(bvhT,best*3+1).xyz,bt(bvhT,best*3+2).xyz));if(dot(hn,d)>0.)hn=-hn;float k=bt(bvhT,best*3).w;hc=vec3(mod(k,256.),mod(floor(k/256.),256.),floor(k/65536.))/255.;hc*=hc;return true;}
vec3 lit(vec3 p,vec3 n,vec3 c){float d=dot(n,sunD),t;vec3 a,b;float s=d>0.&&!trace(p+n*.04,sunD,90.,true,t,a,b)?smoothstep(-.04,.22,d)*.84+smoothstep(.5,.92,d)*.2:0.;return c*(sunL*s+mix(gndL,airL,n.y*.5+.5));}`;

const pack = (r, g, b) => { const q = (v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255); return q(r) + q(g) * 256 + q(b) * 65536; };
let ready = null;
export function prepare(scene, land) { // 第一次开光追时才搭，之后一直留着
  return (ready ??= new Promise((ok, no) => {
    const list = []; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh && o.userData.trace) list.push(o); }); let n = 0; for (const o of list) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    const P = new Float32Array(n * 9), K = new Float32Array(n), v = new T.Vector3(), c = new T.Color(); let k = 0;
    for (const o of list) { const g = o.geometry, p = g.attributes.position, q = g.attributes.color, ix = g.index, cnt = ix?.count ?? p.count, own = o.userData.trace; for (let i = 0; i < cnt; i += 3, k++) { let r = 0, a = 0, b = 0; for (let j = 0; j < 3; j++) { const id = ix ? ix.getX(i + j) : i + j; v.fromBufferAttribute(p, id); if (typeof own === 'number') v.multiplyScalar(0.7); v.applyMatrix4(o.matrixWorld).toArray(P, k * 9 + j * 3); if (q && own === true) { r += q.getX(id) / 3; a += q.getY(id) / 3; b += q.getZ(id) / 3; } } if (own === 'land') { (o.userData.land ?? land)((P[k * 9] + P[k * 9 + 3] + P[k * 9 + 6]) / 3, (P[k * 9 + 2] + P[k * 9 + 5] + P[k * 9 + 8]) / 3, c); K[k] = pack(c.r, c.g, c.b); } else if (own !== true) { c.set(own); K[k] = pack(c.r, c.g, c.b); } else K[k] = pack(r, a, b); } }
    const w = new Worker(new URL('./bvh-worker.js', import.meta.url), { type: 'module' }); w.onerror = (e) => { ready = null; no(new Error(e.message || '搭不起来')); };
    w.onmessage = ({ data }) => { w.terminate(); const tex = (a) => { const t = new T.DataTexture(a, WIDE, a.length / 4 / WIDE, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; }; light.bvhN.value.dispose(); light.bvhT.value.dispose(); light.bvhN.value = tex(data.nodes); light.bvhT.value = tex(data.tris); ok({ count: data.count, deep: data.deep }); }; w.postMessage({ P, K }, [P.buffer, K.buffer]);
  }));
}
