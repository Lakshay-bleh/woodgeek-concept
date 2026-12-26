/* smoke and sparks: each speck is born once and the GPU works out the rest from its age */
import * as T from 'three'
function pool(n,vert,frag,o){
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
  const a=new T.InstancedBufferAttribute(new Float32Array(n*4).fill(-99),4),b=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('a',a);g.setAttribute('b',b);g.instanceCount=n
  const u={t:{value:0},lamp:{value:new T.Vector4()},day:{value:1}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,...o}));m.frustumCulled=false;let i=0
  return{m,u,add(x,y,z,t,p,q,r,s){a.array.set([x,y,z,t],i*4);b.array.set([p,q,r,s],i*4);i=(i+1)%n;a.needsUpdate=b.needsUpdate=true}}}
const N=/*glsl*/`float hs(vec2 i){vec3 p=fract(vec3(i.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}`
export const smoke=n=>pool(n,/*glsl*/`attribute vec4 a,b;uniform float t;uniform vec4 lamp;varying vec2 q;varying float k,sd,lit;
void main(){float age=t-a.w,L=b.w;k=age/L;q=position.xy;sd=b.x*9.;if(k<0.||k>1.){gl_Position=vec4(2.);return;}
 vec3 p=a.xyz;p.y+=age*.62+age*age*.10;float c=age*1.5+b.x*6.;p.x+=sin(c+p.y*1.9)*.16*age+b.y*age;p.z+=cos(c*.8)*.09*age+b.z*age-.10*age;
 lit=lamp.w/(1.+7.*dot(p-lamp.xyz,p-lamp.xyz));
 float r=(.055+.36*sqrt(k)),w=b.x*6.+age*.5*(b.x-.5);vec2 o=mat2(cos(w),-sin(w),sin(w),cos(w))*position.xy*r;vec4 v=viewMatrix*vec4(p,1.);v.xy+=o;gl_Position=projectionMatrix*v;}`,
 N+/*glsl*/`varying vec2 q;varying float k,sd,lit;uniform float day;void main(){float d=dot(q,q);if(d>1.)discard;
 float n=vn(q*2.1+sd)*.6+vn(q*4.7+sd*2.)*.4;float a=smoothstep(1.,.05,d)*smoothstep(.18,.75,n+.16-d*.2)*smoothstep(0.,.08,k)*pow(1.-k,1.6)*.20;
 gl_FragColor=vec4(vec3(.62,.64,.62)*(.10+.75*day)+vec3(1.,.42,.13)*lit*1.5,a);}`)
export const sparks=n=>pool(n,/*glsl*/`attribute vec4 a,b;uniform float t;varying vec2 q;varying float k;
void main(){float age=t-a.w,L=b.w;k=age/L;q=position.xy;if(k<0.||k>1.){gl_Position=vec4(2.);return;}
 vec3 v0=b.xyz,g=vec3(0.,-5.2,0.);vec3 p=a.xyz+v0*age+.5*g*age*age,v=v0+g*age;float fl=a.y;if(p.y<fl){p.y=fl+(fl-p.y)*.35;v.y*=-.35;}
 vec4 c=viewMatrix*vec4(p,1.);vec2 d=(viewMatrix*vec4(v,0.)).xy;float l=length(d);d=l>.001?d/l:vec2(0,1);vec2 w=vec2(-d.y,d.x);
 c.xy+=d*position.x*(.012+l*.011)+w*position.y*.0075;gl_Position=projectionMatrix*c;}`,
 /*glsl*/`varying vec2 q;varying float k;void main(){float a=(1.-q.y*q.y)*(1.-abs(q.x));float h=1.-k;gl_FragColor=vec4(vec3(1.,.16+.62*h*h,.03+.35*h*h*h)*a*(3.+16.*h*h),1.);}`,{blending:T.AdditiveBlending})
