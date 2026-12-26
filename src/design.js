/* What gets cut and what gets burned: outlines, ornaments and lettering. No 3D in here, so the plain version uses it too. */
export const TAU=Math.PI*2,W=4.8,H=3.5,PX=300                      // the plank area the laser can reach, and texture pixels per unit
const S='https://www.woodgeekstore.com/products/'
export const WOODS={birch:'Birch',cedar:'White Cedar',teak:'Golden Teak',mahogany:'Mahogany'}

/* ---- outlines: closed lists of points, clockwise from the top ---- */
function soft(pts){ // [x,y,radius] corners
  const o=[],n=pts.length;for(let i=0;i<n;i++){const[x,y,r=.05]=pts[i],a=pts[(i+n-1)%n],b=pts[(i+1)%n],la=Math.hypot(a[0]-x,a[1]-y),lb=Math.hypot(b[0]-x,b[1]-y),q=Math.min(r,la*.5,lb*.5)
    const A=[x+(a[0]-x)*q/la,y+(a[1]-y)*q/la],B=[x+(b[0]-x)*q/lb,y+(b[1]-y)*q/lb],m=q<.02?1:Math.ceil(4+q*22)
    for(let k=0;k<=m;k++){const t=k/m,c=.5523,s=1-t,P=[0,1].map(d=>s*s*s*A[d]+3*s*s*t*(A[d]+([x,y][d]-A[d])*c)+3*s*t*t*(B[d]+([x,y][d]-B[d])*c)+t*t*t*B[d]);o.push(P)}}
  return o}
const rect=(w,h,r)=>soft([[w/2,h/2,r],[w/2,-h/2,r],[-w/2,-h/2,r],[-w/2,h/2,r]])
const circle=r=>Array.from({length:120},(_,i)=>[Math.sin(i/120*TAU)*r,Math.cos(i/120*TAU)*r])
export function heart(R,cx=0,cy=0){const o=[],B=(a,b,c,d,n=26)=>{for(let k=0;k<n;k++){const t=k/n,s=1-t;o.push([0,1].map(i=>s*s*s*a[i]+3*s*s*t*b[i]+3*s*t*t*c[i]+t*t*t*d[i]))}}
  B([0,.56],[.16,.9],[.5,1.02],[.74,.86]);B([.74,.86],[1.06,.64],[1.04,.2],[.8,-.12]);B([.8,-.12],[.58,-.42],[.24,-.68],[0,-1]);const n=o.length;for(let i=n-1;i>0;i--)o.push([-o[i][0],o[i][1]]);o.splice(n,0,[0,-1])
  return o.map(p=>[p[0]*R+cx,p[1]*R+cy])}
const sign=()=>{const q=[];for(let i=0;i<14;i++){const x=1.14*i/14;q.push([x,.88+.42*(1-(x/1.14)**2),.01])}
  q.push([1.14,.88,.02],[1.6,.88,.05],[1.6,.64,.03],[1.95,.64,.06]);const lower=q.slice().reverse().map(([x,y,r])=>[x,-y,r]),right=[...q,...lower]
  return soft([...right,...right.slice(1,-1).reverse().map(([x,y,r])=>[-x,y,r])])}

/* ---- ornaments, drawn from scratch in the plank's own units (y up) ---- */
const leaf=(c,x,y,a,l)=>{c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.45,l*.34,l,0);c.quadraticCurveTo(l*.45,-l*.34,0,0);c.fill();c.restore()}
function sprig(c,x,y,dir,len,bend=.35,n=6){ // a stem with leaves, curling away
  c.lineWidth=.016;c.beginPath();const P=t=>[x+dir*len*t,y+Math.sin(t*2.6)*bend*len*.4];for(let i=0;i<=20;i++){const p=P(i/20);i?c.lineTo(...p):c.moveTo(...p)}c.stroke()
  for(let i=1;i<=n;i++){const t=i/n,p=P(t),q=P(t-.03),a=Math.atan2(p[1]-q[1],p[0]-q[0]),l=len*.2*(1.15-t*.5);if(i<n){leaf(c,...p,a+.75,l);leaf(c,...p,a-.75,l)}else leaf(c,...p,a,l)}}
const dot=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
const gem=(c,x,y,r)=>{c.beginPath();c.moveTo(x,y+r);c.lineTo(x+r*.62,y);c.lineTo(x,y-r);c.lineTo(x-r*.62,y);c.fill()}
function rule(c,y,w){c.lineWidth=.014;for(const s of[-1,1]){c.beginPath();c.moveTo(s*.16,y);c.lineTo(s*w,y);c.stroke();dot(c,s*w,y,.024)}gem(c,0,y,.075);dot(c,.13,y,.02);dot(c,-.13,y,.02)}
function inset(c,pts,d,lw){ // a line that follows the edge, d inside it
  const t=document.createElement('canvas');t.width=c.canvas.width;t.height=c.canvas.height;const x=t.getContext('2d',{willReadFrequently:true});x.setTransform(c.getTransform());x.lineJoin='round';trace(x,pts);x.clip()
  x.strokeStyle=c.strokeStyle;x.lineWidth=2*(d+lw);trace(x,pts);x.stroke();x.globalCompositeOperation='destination-out';x.lineWidth=2*d;x.stroke();c.save();c.resetTransform();c.drawImage(t,0,0);c.restore()}
export const trace=(c,pts)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath()}

/* ---- the six things to make. woods are the ones each product page offers. half(y) is how wide the lettering may run at height y ---- */
export const THINGS=[
 {id:'nameplate',name:'Desk nameplate',href:S+'customize-your-own-wooden-nameplate',woods:['mahogany','cedar'],t:.22,pts:rect(4,1.42,.04),cy:.05,high:.86,half:()=>1.62,cap:.74,
  art(c,p){inset(c,p,.09,.016);for(const x of[-1,1])for(const y of[-1,1])gem(c,x*1.8,y*.51,.055)}},
 {id:'notebook',name:'Notebook',href:S+'a-customised-bamboo-notebook',woods:['teak','mahogany'],t:.08,pts:soft([[1.08,1.48,.16],[1.08,-1.48,.16],[-1.08,-1.48,.03],[-1.08,1.48,.03]]),cx:.1,cy:.1,high:1.5,half:()=>.8,cap:.62,
  art(c){c.save();c.translate(.1,0);sprig(c,0,-1.0,1,.6);sprig(c,0,-1.0,-1,.6);dot(c,0,-1.0,.035);sprig(c,0,1.2,1,.6,-.35);sprig(c,0,1.2,-1,.6,-.35);dot(c,0,1.2,.035);c.restore()}},
 {id:'coasters',name:'Round coasters',href:S+'customize-your-own-round-wooden-coaster-set',woods:['birch','mahogany'],t:.16,pts:circle(1.3),cy:0,high:1.1,half:y=>Math.sqrt(Math.max(0,1.0-y*y)),cap:.72,
  art(c,p){inset(c,p,.1,.02);for(let i=0;i<72;i++){const a=i/72*TAU,l=i%6?.05:.1;c.lineWidth=.012;c.beginPath();c.moveTo(Math.sin(a)*1.14,Math.cos(a)*1.14);c.lineTo(Math.sin(a)*(1.14-l),Math.cos(a)*(1.14-l));c.stroke()}}},
 {id:'sign',name:'Hanging sign',href:S+'customize-your-own-hanging-wooden-sign',woods:['mahogany','birch'],t:.18,pts:sign(),cy:0,high:1.08,half:y=>Math.abs(y)>.5?1.4:1.55,cap:.86,
  art(c,p){inset(c,p,.1,.05);rule(c,.9,.72);rule(c,-.9,.72)}},
 {id:'rings',name:'Ring holder',href:S+'personalised-heart-ring-holder-with-names',woods:['birch','mahogany'],t:.18,pts:heart(1.62,0,.06),cy:.56,high:.6,half:y=>y>.98?.98:1.22,cap:.5,
  art(c){sprig(c,0,-.98,1,.44,.9,6);sprig(c,0,-.98,-1,.44,.9,6);dot(c,0,-.98,.035);for(const s of[-1,1]){dot(c,s*.09,-.18,.02)}gem(c,0,-.18,.06)}},
 {id:'plaque',name:'Square plaque',href:S+'customize-your-own-square-wooden-award-plaque',woods:['birch','mahogany'],t:.24,pts:soft([[1.35,1.35,.62],[1.35,-1.35,.03],[-1.35,-1.35,.62],[-1.35,1.35,.03]]),cy:-.12,high:1.24,half:()=>1.08,cap:.66,
  art(c,p){inset(c,p,.1,.014);for(let i=0;i<16;i++){const a=i/16*TAU;leaf(c,Math.cos(a)*.07,.92+Math.sin(a)*.07,a,i%2?.13:.2)}rule(c,-1.0,.62)}}]
THINGS.forEach(t=>{t.cx??=0;const x=t.pts.map(p=>p[0]),y=t.pts.map(p=>p[1]);t.w=Math.max(...x)-Math.min(...x);t.h=Math.max(...y)-Math.min(...y)
  let L=0;t.len=t.pts.map((p,i)=>{const q=t.pts[(i+1)%t.pts.length],l=L;L+=Math.hypot(q[0]-p[0],q[1]-p[1]);return l});t.round=L})
export const recess=[heart(.31,-.56,-.16),heart(.31,.56,-.16)]

/* ---- lettering ---- */
export const FACES={rozha:'"Rozha One"',tillana:'Tillana',khand:'Khand'}
const REST=',"Noto Sans","Nirmala UI","Kohinoor Devanagari","Noto Sans Bengali","Noto Sans Tamil","Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
const cut=s=>window.Intl?.Segmenter?[...new Intl.Segmenter('hi',{granularity:'grapheme'}).segment(s)].map(x=>x.segment):[...s]
export const clean=s=>cut(s.replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufffc]/g,' ').replace(/\s+/g,' ').trim()).slice(0,60).join('')
const probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
function* ways(words,n){ // every way to put the words on n lines
  if(n==1){yield[words.join(' ')];return}for(let i=1;i<=words.length-n+1;i++)for(const r of ways(words.slice(i),n-1))yield[words.slice(0,i).join(' '),...r]}
function measure(l,font){probe.font=font;const m=probe.measureText(l);return{l,w:Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)/100,a:m.actualBoundingBoxAscent/100,d:m.actualBoundingBoxDescent/100}}
export function layout(text,T,face){
  const font=`100px ${FACES[face]}${REST}`,g=cut(text);let words=text.split(' ');if(words.length>8){const k=Math.ceil(words.length/8);words=Array.from({length:Math.ceil(words.length/k)},(_,i)=>words.slice(i*k,i*k+k).join(' '))}
  let best=null
  const attempt=lines=>{const M=lines.map(l=>measure(l,font));let lo=.02,hi=T.cap,ok=null
    for(let k=0;k<12;k++){const s=(lo+hi)/2,gap=s*.16,hh=M.reduce((v,m)=>v+(m.a+m.d)*s,0)+gap*(M.length-1);let y=hh/2,good=hh<=T.high;const pos=[];for(const m of M){const top=y,base=y-m.a*s,bot=base-m.d*s;if(m.w*s/2>Math.min(T.half(top+T.cy),T.half(bot+T.cy)))good=false;pos.push({l:m.l,w:m.w*s,base:base+T.cy,top:top+T.cy,bot:bot+T.cy});y=bot-gap}
      if(good){lo=s;ok={s,pos}}else hi=s}
    if(ok&&(!best||ok.s>best.s*1.22))best=ok}
  for(let n=1;n<=Math.min(4,words.length);n++)for(const w of ways(words,n))attempt(w)
  if(!best||best.s<.16){ // one very long word: break that word in two and leave the rest alone
    const i=words.reduce((m,x,k)=>cut(x).length>cut(words[m]).length?k:m,0),c=cut(words[i]),k=Math.ceil(c.length/2);if(c.length>14){const L=[...words.slice(0,i),c.slice(0,k).join('')],R=[c.slice(k).join(''),...words.slice(i+1)]
      for(let n=1;n<=Math.min(2,L.length);n++)for(let m=1;m<=Math.min(3,R.length);m++)for(const p of ways(L,n))for(const q of ways(R,m))attempt([...p,...q])
      if(c.length>34){const n=4,z=Math.ceil(c.length/n);attempt(Array.from({length:Math.ceil(c.length/z)},(_,j)=>c.slice(j*z,j*z+z).join('')))}}}
  best&&(best.font=`${best.s*PX}px ${FACES[face]}${REST}`);return best}

/* A laser has one colour. Letters burn solid; a colour emoji becomes an outline with fine hatching for its shades. */
const pictures=/\p{Extended_Pictographic}|\p{Regional_Indicator}/u
export function letters(lay,T,color){
  const c=document.createElement('canvas');c.width=W*PX;c.height=H*PX;if(!lay)return c;const x=c.getContext('2d',{willReadFrequently:true});x.font=lay.font;x.textAlign='center';x.fillStyle='#000'
  for(const p of lay.pos)x.fillText(p.l,(W/2+T.cx)*PX,(H/2-p.base)*PX)
  if(lay.pos.some(p=>pictures.test(p.l))){const w=c.width,h=c.height,I=x.getImageData(0,0,w,h),d=I.data,a=new Uint8Array(w*h),e=Math.max(3,Math.min(7,lay.s*9))|0;for(let i=0;i<a.length;i++)a[i]=d[i*4+3]
    for(let y=e;y<h-e;y++)for(let q=e;q<w-e;q++){const i=y*w+q;if(!a[i])continue;const j=i*4,l=(d[j]*.3+d[j+1]*.59+d[j+2]*.11)/255;if(l<.02)continue
      const rim=Math.min(a[i-e],a[i+e],a[i-e*w],a[i+e*w])<128,dark=Math.min(1,(1-l)*1.35),wave=Math.abs(((q+y)%9)-4.5)/4.5;d[j+3]=a[i]*(rim||dark>.86||wave<dark*.8?1:0)}
    x.putImageData(I,0,0)}
  x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,c.width,c.height);return c}
export function ornament(T,color){const c=document.createElement('canvas');c.width=W*PX;c.height=H*PX;const x=c.getContext('2d',{willReadFrequently:true});x.setTransform(PX,0,0,-PX,W/2*PX,H/2*PX);x.fillStyle=x.strokeStyle=color;x.lineCap=x.lineJoin='round';T.art(x,T.pts);return c}

/* the map the wood reads: red = lettering, green = ornament, blue = the cut */
export function map(T,lay,cv){
  cv.width=W*PX;cv.height=H*PX;const x=cv.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,cv.width,cv.height);x.globalCompositeOperation='lighter'
  x.drawImage(letters(lay,T,'#f00'),0,0);x.drawImage(ornament(T,'#0f0'),0,0)
  x.setTransform(PX,0,0,-PX,W/2*PX,H/2*PX);x.strokeStyle='#00f';x.lineWidth=.05;x.lineJoin='round';trace(x,T.pts);x.stroke();return cv}

/* for each line of lettering: where the ink sits, column by column, so the beam only fires on wood it should burn */
export function runs(T,lay){
  if(!lay)return[];const c=letters(lay,T,'#fff'),x=c.getContext('2d',{willReadFrequently:true}),all=[],Z=4
  for(const p of lay.pos){const x0=Math.max(0,(W/2+T.cx-p.w/2-.06)*PX|0),w=Math.min(c.width-x0,(p.w+.12)*PX|0),y0=Math.max(0,(H/2-p.top-.03)*PX|0),h=Math.min(c.height-y0,Math.ceil((p.top-p.bot+.06)*PX));if(w<1||h<1)continue
    const d=x.getImageData(x0,y0,w,h).data,cols=[];let a=1e9,b=-1;for(let i=0;i<w;i+=Z){const col=[];for(let j=0;j<h;j+=Z)if(d[(j*w+i)*4+3]>120)col.push(H/2-(y0+j)/PX);cols.push(col);if(col.length){a=Math.min(a,i);b=Math.max(b,i)}}
    if(b<0)continue;all.push({top:p.top,bot:p.bot,x0:(x0+a)/PX-W/2,x1:(x0+b+Z)/PX-W/2,cols:cols.slice(a/Z,b/Z+1)})}
  return all}
