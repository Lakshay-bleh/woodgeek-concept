/* The engraving machine: bed, gantry, laser, and the piece of wood going through it. */
import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {THINGS,W,H,TAU,layout,map,runs,recess,heart} from './design.js'
import {U,sawmill,timber} from './wood.js'
import {smoke,sparks} from './fx.js'
import * as S from './sound.js'
const PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t);return t*t*(3-2*t)},out=t=>1-(1-cl(t))**3,back=t=>{t=cl(t)-1;return 1+2.2*t*t*t+1.2*t*t}
const TOP=.42                                                       // how high the face of the plank sits above the bed
const shape=(pts,holes=[])=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));holes.forEach(h=>s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p)))));return s}
function slab(s,t,b){const g=new T.ExtrudeGeometry(s,{depth:t-2*b,bevelSize:b,bevelOffset:-b,bevelThickness:b,bevelSegments:2,curveSegments:8});g.translate(0,0,-t+b);return toCreasedNormals(g,.34)}

export function start(cv,ui,first){
const gl=new T.WebGLRenderer({canvas:cv,antialias:false,depth:false,powerPreference:'high-performance'}),coarse=matchMedia('(pointer: coarse)').matches,dev=/[?&]dev/.test(location.search)
let dpr=Math.min(devicePixelRatio||1,coarse?2:1.6),w=1,h=1
/* own HDR, multisampled buffer; its small mip levels double as the glow */
const buf=new T.WebGLRenderTarget(4,4,{samples:4,type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const cp=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:buf.texture},g:{value:0}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D t;uniform float g;varying vec2 q;void main(){vec3 c=min(textureLod(t,q,0.).rgb,vec3(40.));vec3 b=vec3(0.);for(int i=2;i<7;i++){float l=float(i);vec2 e=exp2(l)*.5/vec2(textureSize(t,0));b+=max((textureLod(t,q+e,l).rgb+textureLod(t,q-e,l).rgb+textureLod(t,q+vec2(e.x,-e.y),l).rgb+textureLod(t,q+vec2(-e.x,e.y),l).rgb)*.25-.55,0.)*vec3(1.,.72,.5);}
 vec2 v=q-.5;gl_FragColor=vec4((c+b*g)*(1.-dot(v,v)*.42),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})),post=new T.Scene();cp.frustumCulled=false;post.add(cp)
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.12
const scene=new T.Scene(),FOV=26,TH=Math.tan(FOV/2*PI/180),cam=new T.PerspectiveCamera(FOV,1,.5,60);scene.background=new T.Color('#1c2a22')
const saw=sawmill(gl)

/* ---- light: a workshop window to the left, sky above, a warm wall to the right ---- */
{const s=new T.Scene(),q=(c,i,x,y,z,a,b)=>{const m=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 s.background=new T.Color('#4e5650');for(let i=0;i<3;i++)for(let j=0;j<2;j++)q('#f4f8ff',9,-7+i*.4,2.2+j*2.7,5.4-i*2.5,2.1,2.3);q('#ffe2ba',1.5,8,2,3,5,8);q('#dfe9ee',1.6,0,9,1,9,7);q('#33483c',.8,0,-7,0,16,16);q('#ffffff',2.2,2.5,4,11,5,1.4)
 const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(s,.07).texture;pm.dispose()}
const sun=new T.DirectionalLight('#ffeccd',3.1);sun.position.set(-5.2,8.4,5.2);sun.castShadow=true;sun.shadow.mapSize.setScalar(coarse?1024:2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=4;Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:2,far:22});scene.add(sun,sun.target);sun.target.position.y=.6
const torch=new T.PointLight('#ffb06a',0,9,1.6);scene.add(torch)

/* ---- the machine ---- */
const enamel=new T.MeshPhysicalMaterial({color:'#2f5544',roughness:.42,clearcoat:.5,clearcoatRoughness:.3}),alu=new T.MeshStandardMaterial({color:'#b9bdbb',metalness:.9,roughness:.38}),steel=new T.MeshStandardMaterial({color:'#dfe2e0',metalness:1,roughness:.18}),black=new T.MeshStandardMaterial({color:'#17191a',roughness:.45,metalness:.3}),brass=new T.MeshStandardMaterial({color:'#d8a548',metalness:1,roughness:.25})
{const hammer=s=>{s.vertexShader='varying vec3 wP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader='varying vec3 wP;float h3(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5);}float n3(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(i),h3(i+vec2(1,0)),f.x),mix(h3(i+vec2(0,1)),h3(i+1.),f.x),f.y);}\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','vec2 hp=(wP.xy+wP.zz*vec2(.7,1.))*24.;float hw=1.-smoothstep(.25,.8,length(fwidth(hp)));vec2 hd=vec2(n3(hp+.2)-n3(hp-vec2(.2,-.2)),n3(hp+vec2(9.,.2))-n3(hp+vec2(9.,-.2)));normal=normalize(normal+vec3(hd*.16*hw,0.));')};enamel.onBeforeCompile=hammer}
const M=(g,m,x=0,y=0,z=0,p=scene)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o},box=(a,b,c)=>new T.BoxGeometry(a,b,c),rod=(r,l,n=18)=>new T.CylinderGeometry(r,r,l,n)
const rbox=(a,b,c,r=.06)=>{const s=new T.Shape(),x=a/2-r,y=b/2-r;s.absarc(x,y,r,0,PI/2);s.absarc(-x,y,r,PI/2,PI);s.absarc(-x,-y,r,PI,PI*1.5);s.absarc(x,-y,r,PI*1.5,TAU);const g=new T.ExtrudeGeometry(s,{depth:c-.06,bevelSize:.03,bevelOffset:-.03,bevelThickness:.03,bevelSegments:2,curveSegments:5});g.translate(0,0,-c/2+.03);return g}
{ // honeycomb
 const m=new T.MeshStandardMaterial({color:'#fff',metalness:.55,roughness:.42});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 wP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=`varying vec3 wP;vec2 hx(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);vec2 a=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw;a=abs(a);return vec2(.5-max(dot(a,s*.5),a.x),0.);}\n`+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 hp=wP.xz*5.4;float aa=length(fwidth(hp));vec3 vw=normalize(wP-cameraPosition);vec2 dv=vw.xz/max(.2,-vw.y);
   float w0=1.-smoothstep(.045,.045+aa*.9+.01,hx(hp).x);float deep=0.;for(int i=1;i<6;i++){float f=float(i)/5.;deep=max(deep,(1.-smoothstep(.04,.06+aa,hx(hp+dv*f*1.5).x))*(1.-f*.82));}
   float far=smoothstep(.35,1.1,aa);vec3 cc=mix(vec3(.012)+vec3(.30,.31,.30)*deep*.55,vec3(.66,.68,.67),w0);cc=mix(cc,vec3(.105,.11,.105),far);
   float burn=.75+.25*fract(sin(dot(floor(hp*.5),vec2(12.9,78.2)))*437.);diffuseColor.rgb=cc*burn*.45;`)
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*w0;')}
 const p=M(new T.PlaneGeometry(9,7),m);p.rotation.x=-PI/2;p.castShadow=false}
for(const s of[-1,1]){M(rbox(.7,.62,8,.08),enamel,s*4.55,.0,0);const r=M(rod(.075,7.4),steel,s*4.32,.52,0);r.rotation.x=PI/2;for(const z of[-3.4,3.2])M(rbox(.28,.36,.24),alu,s*4.32,.45,z)}
M(rbox(10.4,.5,.6,.08),enamel,0,-.02,3.75);
{const wall=M(rbox(18,11,.5,.1),new T.MeshStandardMaterial({color:'#274a3b',roughness:.75}),0,3.6,-5.4);wall.castShadow=false;const rail=M(box(16,.09,.05),alu,0,1.42,-5.12);rail.castShadow=false;for(let i=-3;i<=3;i++){const c=M(rod(.075,.07,6),steel,i*2.1,1.05,-5.12);c.rotation.x=PI/2;const d=M(rod(.075,.07,6),steel,i*2.1,5.6,-5.12);d.rotation.x=PI/2}}
/* the window's light, thrown on the back wall */
const pane=(()=>{const c=document.createElement('canvas');c.width=512;c.height=384;const x=c.getContext('2d');x.filter='blur(7px)';x.fillStyle='#fff';for(let i=0;i<3;i++)for(let j=0;j<2;j++){x.beginPath();const a=70+i*118-j*34,b=50+j*140;x.moveTo(a+30,b);x.lineTo(a+134,b);x.lineTo(a+102,b+126);x.lineTo(a-2,b+126);x.fill()}
 const m=new T.Mesh(new T.PlaneGeometry(5.6,4.2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:'#8a7a4c',transparent:true,blending:T.AdditiveBlending,depthWrite:false}));m.position.set(1.0,3.5,-5.1);scene.add(m);return m})()
/* gantry and head */
const gan=new T.Group(),head=new T.Group();scene.add(gan);gan.add(head)
M(rbox(8.9,.36,.3,.04),alu,0,1.5,-.42,gan);M(box(8.9,.05,.04),black,0,1.5,-.255,gan);for(const s of[-1,1])M(rbox(.5,1.05,.62,.06),enamel,s*4.32,1.12,-.42,gan)
M(rbox(.66,.82,.4,.06),enamel,0,1.56,-.02,head);M(rbox(.4,.3,.05,.03),brass,0,1.68,.2,head);M(rod(.17,.4,28),black,0,1.03,-.02,head);M(rod(.2,.05,28),steel,0,1.06,-.02,head)
{const n=M(new T.CylinderGeometry(.13,.04,.22,28),brass,0,.75,-.02,head);n.castShadow=true}
{const c=new T.CatmullRomCurve3([V(.2,1.95,-.05),V(.5,2.5,-.2),V(1.3,2.6,-.5),V(1.9,1.72,-.45)]);M(new T.TubeGeometry(c,30,.05,10),black,0,0,0,head)}
const NOZ=.65,BACK=.95                                            // the head keeps behind the line it burns, so it never hides the name

/* ---- beam ---- */
const beamM=new T.MeshBasicMaterial({color:new T.Color(14,5.5,1.8),transparent:true,blending:T.AdditiveBlending,depthWrite:false}),beam=new T.Mesh(new T.CylinderGeometry(.007,.004,1,8,1,true),beamM),haze=new T.Mesh(new T.CylinderGeometry(.045,.02,1,12,1,true),new T.MeshBasicMaterial({color:new T.Color(.35,.10,.025),transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
const flareT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.07,'#ffd9a0');g.addColorStop(.22,'rgba(255,130,40,.34)');g.addColorStop(.5,'rgba(255,80,10,.09)');g.addColorStop(1,'rgba(255,60,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})()
const flare=new T.Sprite(new T.SpriteMaterial({map:flareT,color:new T.Color(5,3.4,2.4),blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
const pilotDot=new T.Sprite(new T.SpriteMaterial({map:flareT,color:new T.Color(5,.12,.10),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));pilotDot.scale.setScalar(.22)
scene.add(beam,haze,flare,pilotDot);const smk=smoke(coarse?70:120),spk=sparks(coarse?160:260);smk.m.renderOrder=4;scene.add(smk.m,spk.m)

/* ---- the wood ---- */
const mBlock=timber({bark:1,rough:.62}),mWaste=timber({bark:1,toast:.9,rough:.62}),mPiece=timber({toast:.42}),mPlain=timber({plain:1,toast:.3,shift:1}),mFloor=timber({plain:1})
const paper=new T.MeshStandardMaterial({color:'#efe6d2',roughness:.9}),gold=new T.MeshStandardMaterial({color:'#f0b955',metalness:1,roughness:.16})
const mapT=new T.CanvasTexture(document.createElement('canvas'));mapT.generateMipmaps=true;mapT.minFilter=T.LinearMipmapLinearFilter;mapT.anisotropy=8;U.map.value=mapT
const ripple=(x,s)=>Math.sin(x*2.1+s)*.045+Math.sin(x*5.3+s*2)*.022+Math.sin(x*11.7+s*3)*.012
function plankOutline(t){const a=Math.min(W/2-.02,t.w/2+.3),b=Math.min(H/2-.05,t.h/2+.24),p=[],n=60;for(let i=0;i<=n;i++){const x=-a+2*a*i/n;p.push([x,b+ripple(x,1)])}for(let i=0;i<=n;i++){const x=a-2*a*i/n;p.push([x,-b+ripple(x,4)])}return p.reverse()}
/* extras come in piece by piece: each remembers where it flies in from */
const ex=(g,o,from,delay=0)=>{o.userData={p:o.position.clone(),from,delay};g.add(o);return o}
const EXTRA={
 nameplate(g){const s=slab(shape([[1.5,.0],[1.45,.2],[-1.45,.2],[-1.5,.0]].reverse()),.5,.02),o=new T.Mesh(s,mPlain);o.position.set(0,-.79,.13);o.rotation.x=.1;ex(g,o,V(0,-1.2,.6))},
 notebook(g){const pg=new T.Mesh(box(2.02,2.86,.3),paper);pg.position.set(.02,0,-.25);ex(g,pg,V(0,0,-2.2),.05);const b=new T.Mesh(slab(shape(THINGS[1].pts),.08,.015),mPlain);b.position.set(0,0,-.42);ex(g,b,V(0,0,-3),.12)
  const r=new T.TorusGeometry(.29,.02,8,30);for(let i=0;i<15;i++){const y=(i-7)*.185;for(const d of[-.022,.022]){const o=new T.Mesh(r,black);o.rotation.x=PI/2;o.position.set(-1.06,y+d,-.24);o.scale.x=.82;ex(g,o,V(-2.4,0,0),.25+i*.028)}}},
 coasters(g){const c=slab(shape(THINGS[2].pts),.16,.02);for(let i=1;i<6;i++){const o=new T.Mesh(c,mPlain);o.position.z=-i*.18;o.rotation.z=i*2.1;ex(g,o,V(0,2.4,-.4),.1+i*.07)}
  const v=slab(shape([[1.42,-.02],[1.0,-.02],[.0,.46],[-1.0,-.02],[-1.42,-.02],[-.14,.8],[.14,.8]]),.17,.02);for(const z of[.2,-1.1]){const o=new T.Mesh(v,mPlain);o.position.set(0,-1.43,z);ex(g,o,V(0,-.8,z>0?1.6:-1.4),.0)}const f=new T.Mesh(slab(shape([[.55,.0],[.55,.2],[-.55,.2],[-.55,0]].reverse()),1.2,.02),mPlain);f.position.set(0,-1.38,.08);ex(g,f,V(0,-1,0))},
 sign(g){const l=new T.TorusGeometry(.07,.018,8,18),e=new T.TorusGeometry(.075,.02,8,20);for(const s of[-1,1]){const a=V(s*1.38,.99,-.09),b=V(s*.12,3.2,-.09),n=20,d=b.clone().sub(a);const eye=new T.Mesh(e,steel);eye.position.set(a.x,a.y-.05,a.z);ex(g,eye,V(0,1,0),.2)
   for(let i=0;i<n;i++){const o=new T.Mesh(l,steel);o.position.copy(a).addScaledVector(d,(i+.6)/n);o.scale.set(1,1.42,1);o.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize()).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),i%2*PI/2));ex(g,o,V(0,2.5,0),.2+i*.015)}}},
 rings(g){for(const s of[0,1]){const f=new T.Mesh(slab(shape(heart(.335,s?.56:-.56,-.16)),.05,.004),mFloor);f.position.z=-.115;f.userData.fix=1;g.add(f);const r=new T.Mesh(new T.TorusGeometry(.135,.022,14,44),gold);r.position.set((s?.56:-.56),-.12,-.05);r.rotation.set(-.35,s?.3:-.3,0);r.scale.setScalar(s?1:1.16);ex(g,r,V(0,1.2,1.4),.45+s*.14)}
  const p=new T.Mesh(slab(shape([[.5,0],[.5,.5],[-.5,.5],[-.5,0]].reverse()),.5,.03),mPlain);p.position.set(0,-.95,-.2);ex(g,p,V(0,-1,-1))},
 plaque(g){const p=new T.Mesh(slab(shape([[.16,0],[.16,1.3],[-.16,1.3],[-.16,0]].reverse()),.14,.02),mPlain);p.position.set(0,-1.28,-.78);p.rotation.x=.36;ex(g,p,V(0,0,-1.5))}}
/* how each finished thing stands: height of its centre, lean, resting turn */
const POSE={nameplate:[.86,-.10,-.24],notebook:[1.50,-.05,-.42],coasters:[1.45,0,-.42],sign:[1.95,0,-.2],rings:[1.5,-.2,-.2],plaque:[1.36,-.13,-.3]}
const kits={};function kit(t){return kits[t.id]??=(()=>{const cutout=slab(shape(t.pts,t.id=='rings'?recess:[]),t.t,.018),pl=plankOutline(t),g=new T.Group(),piece=new T.Mesh(cutout,mPiece),x=new T.Group();g.add(piece,x);EXTRA[t.id]?.(x)
  const block=new T.Mesh(slab(shape(pl),TOP-.01,.03),mBlock),waste=new T.Mesh(slab(shape(pl,[t.pts]),TOP-.01,.012),mWaste);for(const r of[g,block,waste])r.traverse(o=>{o.castShadow=o.receiveShadow=true});return{g,piece,x,block,waste}})()}
const work=new T.Group();scene.add(work)

/* ---- state ---- */
let T0=first.thing,text='',face=first.face,woodId=first.wood,thing=THINGS[T0],lay=null,ink=[],K=null,phase='',at=0,wants=null,quick=false,spin=0,yaw=0,pitch=0,yawT=0,pitchT=0,light=1,wob=0,wobV=0,lastFx=0,wipeAt=0,mouse=[0,0],shown=0,aimP=0
const now=()=>performance.now()/1000
const set=(p,t)=>{phase=p;at=t??now();ui.phase(p)}
U.A.value=U.B.value=saw(woodId)
function prepare(){ // new wood on the bed: letters, ornament and outline become one map
  thing=THINGS[T0];K&&work.remove(K.g,K.block,K.waste);K=kit(thing);work.add(K.g,K.block,K.waste);K.g.visible=K.waste.visible=false;K.block.visible=true
  write();U.a0.value=Math.atan2(thing.pts[0][0],thing.pts[0][1])}
function write(){
  lay=layout(text||first.blank,thing,face);map(thing,lay,mapT.image);mapT.dispose();mapT.needsUpdate=true;ink=text?runs(thing,lay):[]
  U.N.value=ink.length;let L=0;const len=ink.map(r=>r.x1-r.x0+.12),sum=len.reduce((a,b)=>a+b,0)||1;ink.forEach((r,i)=>{const m=i?(ink[i-1].bot+r.top)/2:9,b=i<ink.length-1?(r.bot+ink[i+1].top)/2:-9;r.s0=L/sum;r.s1=(L+=len[i])/sum;U.band.value[i].set(m,b,r.s0,r.s1);U.span.value[i].set(r.x0,r.x1)})
  U.D.value=cl(1.1+sum*.42+ink.length*.12,1.7,3.6);U.P.value=-1;U.Q.value=-1;U.pilot.value=0;U.QD.value=.95+thing.round*.028}
/* spots the beam has to visit */
const P3=(x,y,up=0)=>V(x,TOP+up,-y)
function spot(s){for(const r of ink)if(s<=r.s1||r==ink.at(-1)){const f=cl((s-r.s0)/(r.s1-r.s0)),c=r.cols[Math.min(r.cols.length-1,f*r.cols.length|0)];return{x:mix(r.x0,r.x1,f),mid:(r.top+r.bot)/2,y:c&&c.length?c[Math.random()*c.length|0]:null}}}
function edge(q){const L=thing.len,d=q*thing.round,n=L.length;let i=0,j=n-1;while(i<j){const k=(i+j+1)>>1;L[k]<=d?i=k:j=k-1}const a=thing.pts[i],b=thing.pts[(i+1)%n],e=(i+1<n?L[i+1]:thing.round)-L[i],f=e>1e-6?(d-L[i])/e:0;return[mix(a[0],b[0],f),mix(a[1],b[1],f)]}
const lead={x:0,y:0,vx:0};function drive(x,y,d,k=14){const f=1-Math.exp(-d*k),ox=lead.x;lead.x=mix(lead.x,x,f);lead.y=mix(lead.y,y,f);lead.vx=(lead.x-ox)/Math.max(d,.001)}
function fire(p,pw,t){ // p in the world, pw 0..1
  const n=V(lead.x,NOZ+.06,-lead.y-BACK);const d=p.clone().sub(n),l=d.length();for(const b of[beam,haze]){b.visible=true;b.position.copy(n).addScaledVector(d,.5);b.scale.set(1,l,1);b.quaternion.setFromUnitVectors(V(0,-1,0),d.divideScalar(b==beam?l:1).normalize())}
  flare.visible=true;flare.position.copy(p).y+=.02;flare.scale.setScalar(.5+Math.random()*.28);torch.position.copy(p).add(V(0,.32,.16));torch.intensity=(2.3+Math.random()*1.1)*pw}
function dust(p,t,d,rate){let n=rate*d+(dust.r||0);dust.r=n%1;for(n|=0;n>0;n--){const a=Math.random()*TAU,s=.35+Math.random()*1.35;spk.add(p.x,p.y+.005,p.z,t-Math.random()*d,Math.cos(a)*s,1+Math.random()*2.1,Math.sin(a)*s,.22+Math.random()*.5)}
  let m=rate*.26*d+(dust.m||0);dust.m=m%1;for(m|=0;m>0;m--)smk.add(p.x,p.y+.03,p.z,t-Math.random()*d,Math.random(),(Math.random()-.5)*.12,(Math.random()-.5)*.08,1.5+Math.random()*1.5)}

/* ---- the clock: every step is timed by real seconds, so a slow machine sees fewer frames, not a longer wait ---- */
const LEN={leave:.26,load:.5,flip:.46,rise:1.15,swap:.62};let vis=1
function step(t,d){
  let e=t-at,guard=0;const idle=()=>set(text?'aim':'idle',t)
  while(guard++<6){e=t-at;const L=phase=='burn'?U.D.value+.12:phase=='cut'?U.QD.value+.1:phase=='aim'?aimP:LEN[phase];if(L==null||e<L)break;const n=at+L
    if(phase=='leave'){prepare();set('load',n)}else if(phase=='load'){S.knock(.7,150);idle();at=n}else if(phase=='flip'){if(wants){prepare();wants=null}S.knock(.6,170);idle();at=n}
    else if(phase=='aim')set('burn',n);else if(phase=='burn')set('cut',n);else if(phase=='cut'){K.block.visible=false;K.g.visible=K.waste.visible=true;S.knock(.8,120);set('rise',n)}else if(phase=='rise'){set('show',n);shown=n}else if(phase=='swap'){set('show',n)}}
  e=t-at;let beamOn=0,fizz=0,want=1
  beam.visible=haze.visible=flare.visible=false;torch.intensity=0;pilotDot.visible=false;U.pilot.value=0
  const lie=(o,x=0,y=0,rx=0)=>{o.position.set(x,TOP+y,0);o.rotation.set(-PI/2+rx,0,0)}
  if(phase!='leave'&&phase!='swap'){K.block.visible&&lie(K.block)}
  if(phase=='load'){const f=out(e/LEN.load);lie(K.block,mix(8,0,f),(1-f)*.15);want=.62;drive(0,1.2,d,5)}
  if(phase=='flip'){const f=sm(e/LEN.flip);if(f>.5&&wants){prepare();wants=null}lie(K.block,0,Math.sin(f*PI)*1.5,f*TAU);want=.5;drive(0,1.6,d,8)}
  if(phase=='idle'||phase=='aim'){want=phase=='aim'?.42:.62;U.pilot.value=phase=='aim'?.9:.35+.3*Math.sin(t*2.4);const r=ink[0];const p=r?[r.x0,(r.top+r.bot)/2]:[Math.sin(t*.8)*thing.w*.32,Math.sin(t*1.7)*thing.h*.12+thing.cy];drive(...p,d,phase=='aim'?9:4);pilotDot.visible=true;pilotDot.position.copy(P3(lead.x,lead.y,.015))}
  if(phase=='burn'){want=.13;U.P.value=e/U.D.value;const s=cl(U.P.value);let q=spot(s);if(q){drive(q.x,q.mid,d,22);if(U.P.value<1){for(let i=0;i<4&&q.y==null;i++)q=spot(cl(s-Math.random()*.012));if(q.y!=null){const p=P3(q.x,q.y);fire(p,1,t);dust(p,t,d,95);beamOn=1;fizz=1}else beamOn=.6}}}
  if(phase=='cut'){want=.17;U.P.value=1+e/U.D.value;const q=cl(e/U.QD.value),p=edge(q),p1=P3(...p);drive(...p,d,60);const a=((Math.atan2(p[0],p[1])-U.a0.value)/TAU+2)%1;U.Q.value=q>=1?1.001+(e-U.QD.value)/U.QD.value:q>.5&&a<.25?1:q<.5&&a>.75?0:a;if(q<1){fire(p1,1.15,t);dust(p1,t,d,130);beamOn=1;fizz=1.25}}
  if(phase=='rise'||phase=='show'||phase=='swap'||phase=='leave'){
    if(U.P.value>-1)U.P.value+=d/U.D.value;if(U.Q.value>-1)U.Q.value+=d/U.QD.value
    const f=phase=='rise'?e/LEN.rise:1,g=sm(f*1.15),[cy,lean,rest]=POSE[thing.id],o=K.g,sway=phase=='show'?Math.sin((t-shown)*.55)*.17:0
    drive(2.9,3.1,d,3.2)
    yaw+=(yawT-yaw)*(1-Math.exp(-d*9));pitch+=(pitchT-pitch)*(1-Math.exp(-d*9))
    let y=mix(TOP,cy,g)+Math.sin(cl(f)*PI)*.45,rx=mix(-PI/2,lean,g),ry=(rest+sway+yaw)*g,sc=1,k=f<1?(f-.35)/.65:1
    if(thing.id=='sign'){const a=(phase=='rise'?0:Math.exp(-(t-shown)*.9)*Math.sin((t-shown)*3.4)*.07);rx+=a}
    if(phase=='swap'){const s=e/LEN.swap;if(s>.5&&wants){prepare();wants=null;K.block.visible=false;K.g.visible=true;U.P.value=1+.55/U.D.value;U.Q.value=1.3;U.ember.value=0}const z=sm(s);ry+=s<.5?z*PI:(z-1)*PI;sc=1-.2*Math.sin(cl(s)*PI);k=1;const n=POSE[thing.id];return pose(K.g,n[0],n[1]+pitch,(n[2]+yaw)+(s<.5?z*PI:(z-1)*PI),sc,1),tail()}
    if(phase=='leave'){const s=sm(e/LEN.leave);o.position.set(-9*s*s,cy+s*.6,.2);want=.6}else pose(o,y,rx+pitch*g,ry,sc,k,g)
    mPiece.own.glow.value=phase=='rise'?Math.max(0,1-f*1.5):0
    if(K.waste.visible){const s=cl((f-.12)/.6);lie(K.waste,-9*s*s*s);if(s>=1)K.waste.visible=false;}
    want=phase=='rise'?mix(.17,1,sm(f*1.2)):want}
  function pose(o,y,rx,ry,sc,k,g=1){o.position.set(0,y,mix(0,.25,g));o.rotation.set(rx,0,0);o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),ry));o.scale.setScalar(sc);for(const c of K.x.children){const u=c.userData;if(u.fix)continue;const q=back((k-u.delay*.75)/(1-.75*.6));c.position.copy(u.from).multiplyScalar(1-q).add(u.p);c.visible=k-u.delay*.75>.02}}
  tail();function tail(){light+=(want-light)*(1-Math.exp(-d*(want<light?7:4)));S.laser(beamOn*.5,Math.min(1,Math.abs(lead.vx)*.25),fizz)}
  const wp=(t-wipeAt)/.8;U.wipe.value=wp<1?sm(wp):1;if(wp>=1)U.A.value=U.B.value
  gan.position.z=-lead.y-BACK;head.position.x=lead.x
  return beamOn}

/* ---- camera ---- */
const eye={x:0,y:.4,z:0,d:9,el:.9,az:-.3};let snap=true
function shot(d){
  const show=phase=='show'||phase=='swap'||(phase=='rise'),t=thing,as=w/h,[cy]=POSE[t.id],ex=show?t.w/2+.42+(t.id=='notebook'?.1:0)+(t.id=='coasters'?.35:0):t.w/2+.62,ey=show?t.h/2+(t.id=='sign'?.52:t.id=='coasters'?.62:.42):t.h/2+.62
  const a=show?{x:0,y:cy+(t.id=='sign'?.12:-.02),z:.2,el:.23,az:.06}:{x:0,y:TOP,z:.0,el:.98,az:-.22},vy=show?ey:ey*Math.sin(a.el)+.45
  a.d=Math.max(ex/(TH*as),vy/TH)+(show?.35:.5);a.az+=mouse[0]*.07;a.el+=mouse[1]*.04
  const k=snap?1:1-Math.exp(-d*3.4);for(const q in a)eye[q]+=(a[q]-eye[q])*k;snap=false
  cam.position.set(eye.x+Math.sin(eye.az)*Math.cos(eye.el)*eye.d,eye.y+Math.sin(eye.el)*eye.d,eye.z+Math.cos(eye.az)*Math.cos(eye.el)*eye.d);cam.lookAt(eye.x,eye.y,eye.z)}

/* ---- frame ---- */
let last=0,seen=true,ft=[],raf=0
function size(){const r=cv.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);gl.setPixelRatio(dpr);gl.setSize(w,h,false);buf.setSize(cv.width,cv.height);cam.aspect=w/h;cam.updateProjectionMatrix();snap=phase=='show'||!phase}
function frame(){
  raf=requestAnimationFrame(frame);if(!seen){last=0;return}
  const t=now(),raw=last?t-last:.016;last=t;const d=Math.min(raw,.1)
  if(raw<.3){ft.push(raw);if(ft.length>50){ft.sort((a,b)=>a-b);if(ft[25]>.024&&dpr>.7){dpr=Math.max(.7,dpr*.82);size()}ft=[]}}
  step(t,d);shot(d);U.time.value=t%600;smk.u.t.value=spk.u.t.value=t;smk.u.day.value=light;smk.u.lamp.value.set(torch.position.x,torch.position.y-.2,torch.position.z,torch.intensity>0?1.2:0)
  sun.intensity=3.1*light*light;pane.material.opacity=light*light*.42;scene.environmentIntensity=.62*(.1+.9*light*light);cp.material.uniforms.g.value=.20*(1-light*.75);ui.light(light)
  gl.setRenderTarget(buf);gl.render(scene,cam);gl.setRenderTarget(null);gl.render(post,cam)}
new ResizeObserver(size).observe(cv);new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting}).observe(cv)
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);ui.dead()})

/* ---- hands ---- */
{let id=null,x0,y0,a0,b0;cv.addEventListener('pointerdown',e=>{id=e.pointerId;x0=e.clientX;y0=e.clientY;a0=yawT;b0=pitchT});addEventListener('pointermove',e=>{if(e.pointerType=='mouse')mouse=[e.clientX/innerWidth-.5,e.clientY/innerHeight-.5];if(e.pointerId!==id)return;if(phase!='show')return;yawT=a0+(e.clientX-x0)/w*3.4;if(e.pointerType=='mouse')pitchT=cl(b0+(e.clientY-y0)/h*1.6,-.45,.5)})
 const up=e=>{if(e.pointerId==id)id=null};addEventListener('pointerup',up);addEventListener('pointercancel',up)
 cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-.3,0],ArrowRight:[.3,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];if(k){e.preventDefault();yawT+=k[0];pitchT=cl(pitchT+k[1],-.45,.5)}})}

/* ---- what the page can ask for ---- */
const lying=()=>phase=='idle'||phase=='aim'
const reset=()=>{yawT=pitchT=0;yaw%=TAU}
const api={
  say(s,hurry){if(s===text&&!hurry)return;const same=s===text;text=s;aimP=hurry?.12:.8;if(same){return}
    if(lying()){write();set(text?'aim':'idle')}else if(phase=='burn'||phase=='cut'){wants=1;S.slide();set('flip')}else if(phase=='rise'||phase=='show'||phase=='swap'){wants=null;reset();S.slide();set('leave')}else if(phase=='load'){write()}else wants=1},
  make(i){if(i==T0)return;T0=i;change()},
  letter(f){if(f==face)return;face=f;change()},
  wood(id,cutTo){if(id==woodId)return;woodId=id;if(cutTo){U.A.value=U.B.value=saw(id);return}U.A.value=U.B.value;U.B.value=saw(id);U.wipe.value=0;wipeAt=now();S.slide()},
  mute:S.mute,wake:S.wake}
function change(){aimP=.5;if(lying()){prepare();set(text?'aim':'idle')}else if(phase=='burn'||phase=='cut'||phase=='flip'){wants=1;if(phase!='flip')set('flip')}else if(phase=='show'||phase=='rise'||phase=='swap'){reset();wants=1;K.waste.visible=false;S.slide();set('swap')}}
text=first.text;aimP=.35;prepare();size();gl.compile(scene,cam);set('load');frame()
if(dev)window.__w={api,U,get turn(){return yaw},plank(id){const t=saw(id),a=1100,b=802,r=new T.WebGLRenderTarget(a,b),m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:t}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 q;void main(){vec3 c=texture2D(t,(q-.5)/1.25+.5).rgb;gl_FragColor=vec4(pow(c*c*1.12,vec3(.4545)),1.);}'})),s=new T.Scene();m.frustumCulled=false;s.add(m)
  gl.setRenderTarget(r);gl.render(s,cam);const d=new Uint8Array(a*b*4);gl.readRenderTargetPixels(r,0,0,a,b,d);gl.setRenderTarget(null);const c=document.createElement('canvas');c.width=a;c.height=b;const x=c.getContext('2d'),I=x.createImageData(a,b);for(let y=0;y<b;y++)I.data.set(d.subarray((b-1-y)*a*4,(b-y)*a*4),y*a*4);x.putImageData(I,0,0);return c.toDataURL('image/webp',.72)},get s(){return{phase,text,light,dpr,thing:thing.id,P:U.P.value,lines:lay?.pos.map(p=>p.l),size:lay?.s,cv:[cv.width,cv.height]}},cam,scene,eye}
return api}
