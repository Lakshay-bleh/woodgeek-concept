/* Wood that is solid all the way through, and what a laser does to it. */
import * as T from 'three'
import {W,H} from './design.js'
const NOISE=/*glsl*/`
float hs(vec2 i){vec3 p=fract(vec3(i.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){return vn(p)*.53+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.13+vn(p*8.3+1.3)*.07;}`
/* ring count, pith offset, how far the log leans, colours (early wood, late wood, pore), pore strength, late-wood strength */
const KIND={
 birch:[5.2,1.9,.10,'#dcbb84','#c0935a','#9c7142',.4,.7],
 cedar:[7.5,6.4,.10,'#d99b6c','#a85f38','#8f4d2c',.2,.95],
 teak:[6.6,5.4,.16,'#a8743a','#653c1a','#3a200c',.85,.9],
 mahogany:[4.6,2.2,.13,'#96452a','#672614','#350f07',.95,.62]}
const FACE=NOISE+/*glsl*/`
varying vec2 q;uniform float n,y0,lean,pk,lk,seed;uniform vec3 c0,c1,c2;
void main(){
 vec2 p=(q-.5)*vec2(${W.toFixed(1)},${H.toFixed(1)})*1.25;float sd=seed*17.;
 float wob=(fb(vec2(p.x*.42+sd,p.y*.7))-.5)*1.15+(vn(vec2(p.x*1.7,p.y*2.3+sd))-.5)*.14;
 float z=.62+lean*p.x*2.2+(vn(vec2(p.x*.5+sd,3.))-.5)*.5;               // the board is sawn at a slight angle, which is what makes the arches
 float r=length(vec2(p.y+y0*.35+wob*.55,z*1.35));
 float g=r*n+(vn(vec2(p.x*.8,p.y*5.+sd))-.5)*.22,yr=floor(g),f=fract(g),k=hs(vec2(yr,sd));
 float late=smoothstep(.15,.9,f)*(1.-smoothstep(.9,1.,f))*mix(.55,1.,k);
 float fib=vn(vec2(p.x*5.,p.y*190.))*.55+vn(vec2(p.x*13.,p.y*420.))*.45;
 float cell=vn(vec2(p.x*3.2+sd,p.y*46.));
 vec2 pc=vec2(p.x*9.+hs(vec2(floor(p.y*95.),1.))*9.,p.y*95.);float pr=hs(floor(pc)+sd),pore=smoothstep(.80,.86,pr)*smoothstep(.0,.25,fract(pc.x))*smoothstep(1.,.55,fract(pc.x))*smoothstep(0.,.3,fract(pc.y))*smoothstep(1.,.7,fract(pc.y));
 pore*=mix(.35,1.,late)*pk;
 vec3 c=mix(c0,c1,clamp(late*lk+(fib-.5)*.42+(cell-.5)*.34,0.,1.));
 c*=1.+(fb(vec2(p.x*.9+sd,p.y*1.6))-.5)*.34;                             // slow drift of tone along the board
 c*=1.+(vn(vec2(p.x*16.+p.y*5.,p.y*3.+sd))-.5)*.09;                       // the ripple of light across figured grain
 c=mix(c,c2,pore*.8);
 float hgt=.62+(fib-.5)*.22+late*.2-pore*.55;
 gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),clamp(hgt,0.,1.));}`
export function sawmill(gl){
  const s=new T.Scene(),cam=new T.Camera(),m=new T.Mesh(new T.PlaneGeometry(2,2));m.frustumCulled=false;s.add(m);const shelf={}
  return id=>shelf[id]??=(()=>{const[n,y0,lean,a,b,c,pk,lk]=KIND[id],L=x=>new T.Color(x)
    const t=new T.WebGLRenderTarget(2048,1494,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.MirroredRepeatWrapping,wrapT:T.MirroredRepeatWrapping,anisotropy:8})
    m.material=new T.ShaderMaterial({toneMapped:false,uniforms:{n:{value:n},y0:{value:y0},lean:{value:lean},pk:{value:pk},lk:{value:lk},seed:{value:id.length},c0:{value:L(a)},c1:{value:L(b)},c2:{value:L(c)}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FACE})
    const o=gl.getRenderTarget();gl.setRenderTarget(t);gl.render(s,cam);gl.setRenderTarget(o);m.material.dispose();t.texture.rt=t;return t.texture})()}

/* everything the engraved pieces share: one laser, one set of clocks */
export const U={
  A:{value:null},B:{value:null},wipe:{value:1},map:{value:null},time:{value:0},
  P:{value:-1},D:{value:3},N:{value:0},band:{value:Array.from({length:4},()=>new T.Vector4())},span:{value:Array.from({length:4},()=>new T.Vector2())},
  Q:{value:-1},QD:{value:1},a0:{value:0},pilot:{value:0},ember:{value:0}}
const PARS=NOISE+/*glsl*/`
uniform sampler2D A,B,map2;uniform float wipe,time,P,D,Q,QD,a0,pilot,ember,plain,bark,shift,toast;uniform int N;uniform vec4 band[4];uniform vec2 span[4];
varying vec3 vP;varying vec3 vO;
vec4 plank(vec2 u){vec4 a=texture2D(A,u),b=texture2D(B,u);float w=smoothstep(-.04,.04,wipe*1.3-.15-u.x+(a.a-.5)*.1);return mix(a,b,w);}
vec3 fire(float h){return vec3(1.,.30*h+.10*h*h,.02+.10*h*h*h)*h*h;}`
const COLOUR=/*glsl*/`
 vec3 on=normalize(vO);float front=smoothstep(.55,.9,on.z);
 vec2 at=vP.xy+vec2(0.,(1.-front)*vP.z*sign(on.y+.001)*-1.)+shift*vec2(1.31,.83);
 vec2 u=at/vec2(${W.toFixed(1)},${H.toFixed(1)})/1.25+.5;
 float endg=smoothstep(.6,.85,abs(on.x));
 if(endg>0.){vec2 e=vP.yz*vec2(1.,1.);float rr=length(vec2(e.x+.9,e.y*1.3+1.1))*9.+vn(e*4.)*.6;u=mix(u,vec2(.5+.02*fract(rr),.5+rr*.013),endg);}
 vec4 wd=plank(u);vec3 wood=wd.rgb*wd.rgb;wood*=mix(1.,.72,endg);
 float ink=0.,line=0.,cutl=0.,near=0.,hot=0.,hotc=0.,tst=0.,dens=0.;vec2 slope=vec2(0.);
 if(plain<.5&&front>.01){
  vec2 m=vP.xy/vec2(${W.toFixed(1)},${H.toFixed(1)})+.5,px=vec2(1./${(W*300).toFixed(1)},1./${(H*300).toFixed(1)});
  vec3 k=texture2D(map2,m).rgb;vec3 soft3=textureLod(map2,m,3.6).rgb,soft5=textureLod(map2,m,5.2).rgb;
  float s=2.,s1;                                                              // when does the beam pass over this spot?
  for(int i=0;i<4;i++){if(i>=N)break;if((vP.y<=band[i].x||i==0)&&(vP.y>band[i].y||i==N-1)){s=mix(band[i].z,band[i].w,(vP.x-span[i].x)/max(.01,span[i].y-span[i].x));}}
  float age=(P-s)*D+(wd.a-.6)*.05,lit=smoothstep(0.,.03,age);
  float ang=fract((atan(vP.x,vP.y)-a0)/6.2831853),cage=(Q-ang)*QD,clit=smoothstep(0.,.02,cage);
  float rough1=(wd.a-.62)*.35+(vn(vP.xy*85.)-.5)*.16;
  ink=smoothstep(.36,.62,k.r+rough1*step(.02,k.r))*lit;line=smoothstep(.34,.62,k.g+rough1*step(.02,k.g))*clit;cutl=smoothstep(.25,.6,k.b)*clit*step(.001,Q);
  near=soft3.r*lit*.8+soft5.r*lit*.5+(soft3.g*.35+soft3.b*.8)*clit;
  float a2=max(age,0.),b2=max(cage,0.);
  hot=ink*exp(-a2*2.6)*1.15;hot=max(hot,soft3.r*lit*exp(-a2*5.)*.75);
  hotc=max(line,cutl)*exp(-b2*3.2)*1.1;hot=max(hot,ember*ink*(.35+.65*vn(vP.xy*9.+time)));
  float g1=1.5;vec4 nb=vec4(textureLod(map2,m+vec2(px.x*g1,0),.6).r,textureLod(map2,m-vec2(px.x*g1,0),.6).r,textureLod(map2,m+vec2(0,px.y*g1),.6).r,textureLod(map2,m-vec2(0,px.y*g1),.6).r);
  vec4 ng=vec4(textureLod(map2,m+vec2(px.x*g1,0),.6).g,textureLod(map2,m-vec2(px.x*g1,0),.6).g,textureLod(map2,m+vec2(0,px.y*g1),.6).g,textureLod(map2,m-vec2(0,px.y*g1),.6).g);
  slope=vec2(nb.x-nb.y,nb.z-nb.w)*lit+vec2(ng.x-ng.y,ng.z-ng.w)*clit*.7;
  float rs=vP.x*150.,ra=1.-smoothstep(.25,.6,fwidth(rs)/3.14);dens=(.5+.5*sin(rs))*ra;                    // the tracks the beam leaves
  float red=pilot*(1.-lit)*(clamp(soft3.r*1.0,0.,1.)*.28+4.*k.r*(1.-k.r)*.9+k.r*.16);tst=red;
 }
 float burnt=max(max(ink,line),cutl);
 vec3 scorch=mix(vec3(1.),vec3(.50,.29,.15),clamp(near*1.15,0.,.9)*(1.-burnt));
 vec3 charc=mix(vec3(.030,.016,.010),wood*vec3(.17,.12,.10),.30+.35*wd.a);charc*=.72+.5*dens*(.5+wd.a);
 wood*=scorch;wood=mix(wood,charc,burnt*.96);
 float side=(1.-front)*toast;wood*=mix(vec3(1.),vec3(.36,.24,.17)*(.75+.5*vn(vec2(vP.x*40.+vP.y*40.,vP.z*3.))),side*.85);
 float brk=bark*smoothstep(.45,.8,abs(on.y))*(1.-front);
 if(brk>0.){float b=fb(vec2(vP.x*7.,vP.z*16.+vP.y*3.));wood=mix(wood,mix(vec3(.028,.017,.011),vec3(.16,.095,.06),b*b*1.6),brk);}
 diffuseColor.rgb=wood;`
/* a wooden thing. plain: not engraved. bark: live edge. toast: how brown the sawn sides are. shift: another part of the plank */
export function timber({plain=0,bark=0,toast=0,shift=0,rough=.5}={}){
  const m=new T.MeshPhysicalMaterial({roughness:rough,clearcoat:.12,clearcoatRoughness:.4,specularIntensity:.6});m.own={plain:{value:plain},bark:{value:bark},toast:{value:toast},shift:{value:shift},glow:{value:0}}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{A:U.A,B:U.B,wipe:U.wipe,map2:U.map,time:U.time,P:U.P,D:U.D,N:U.N,band:U.band,span:U.span,Q:U.Q,QD:U.QD,a0:U.a0,pilot:U.pilot,ember:U.ember},m.own)
    s.vertexShader='varying vec3 vP;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vO=normal;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float glow;'+PARS).replace('#include <map_fragment>',COLOUR)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness+(.6-wd.a)*.35+burnt*.38+brk*.4+endg*.15,.05,1.);')
      .replace('#include <normal_fragment_maps>',`{vec3 X=normalize(dFdx(vViewPosition)),Yv=normalize(dFdy(vViewPosition));
        vec3 q0=dFdx(vP),q1=dFdy(vP),v0=dFdx(-vViewPosition),v1=dFdy(-vViewPosition);                                  // tangent frame from the piece's own x and y
        float dt=q0.x*q1.y-q1.x*q0.y;if(abs(dt)>1e-14&&front>.01){vec3 tx=normalize((v0*q1.y-v1*q0.y)*sign(dt)),ty=normalize((v1*q0.x-v0*q1.x)*sign(dt));
          vec2 e=vec2(1.3/2048.,1.3/1494.);vec2 gr=vec2(plank(u+vec2(e.x,0.)).a-plank(u-vec2(e.x,0.)).a,plank(u+vec2(0.,e.y)).a-plank(u-vec2(0.,e.y)).a);
          vec2 sl=(slope*1.05-gr*.16)*front;normal=normalize(normal+tx*sl.x+ty*sl.y);}}`)
      .replace('#include <clearcoat_normal_fragment_maps>','clearcoatNormal=normalize(mix(nonPerturbedNormal,normal,.35));')
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-burnt*.85-brk*.15;')
      .replace('#include <emissivemap_fragment>',`float fl=.8+.4*vn(vP.xy*30.+vec2(time*7.,-time*5.));
        totalEmissiveRadiance+=fire(hot*fl)*7.+fire(hotc*fl)*7.+vec3(1.,.03,.02)*tst*1.5;
        totalEmissiveRadiance+=vec3(1.,.22,.03)*glow*(1.-front)*(.6+.8*vn(vP.xy*14.+time*2.))*3.;`)}
  return m}
