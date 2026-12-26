import {THINGS,WOODS,FACES,clean,trace,layout,letters,ornament,recess,W,H,PX} from './design.js'
const root=document.documentElement,$=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const box=$('#name'),pick=n=>$(`input[name=${n}]:checked`).value,BLANK='Your name'
let live=null,thing=0,wood='mahogany',face='rozha',text=''
/* a link can carry the wording: #n=Asha&on=notebook&in=teak&as=tillana. It stays after the #, so it is never sent to a server */
const h=new URLSearchParams(location.hash.slice(1));text=clean(h.get('n')||'');const hi=THINGS.findIndex(t=>t.id==h.get('on'));if(hi>=0)thing=hi;if(FACES[h.get('as')])face=h.get('as');wood=THINGS[thing].woods.includes(h.get('in'))?h.get('in'):THINGS[thing].woods[0]

/* choices */
const icon=t=>{const f=n=>(+n).toFixed(2),d=p=>'M'+p.filter((_,i)=>i%2==0||p.length<60).map(q=>f(q[0])+' '+f(-q[1])).join('L')+'Z';return`<svg viewBox="-2.2 -1.7 4.4 3.4" aria-hidden="true"><path d="${d(t.pts)}${t.id=='rings'?recess.map(d).join(''):''}"/>${{notebook:'<path d="M-1.3-1.2h.5M-1.3-.72h.5M-1.3-.24h.5M-1.3.24h.5M-1.3.72h.5M-1.3 1.2h.5"/>',sign:'<path d="M-1.35-.9L-.5-1.7M1.35-.9L.5-1.7"/>',nameplate:'<path d="M-1.3.95h2.600"/>',coasters:'<path d="M-1.5 1.5L0 .75 1.500 1.500"/>',plaque:''}[t.id]||''}</svg>`}
$('#things').innerHTML=THINGS.map((t,i)=>`<label><input type="radio" name="thing" value="${i}"${i==thing?' checked':''}>${icon(t)}<span>${t.name}</span></label>`).join('')
$('#faces').innerHTML=Object.keys(FACES).map(f=>`<label class="${f}"><input type="radio" name="face" value="${f}" aria-label="${f[0].toUpperCase()+f.slice(1)}"${f==face?' checked':''}><span aria-hidden="true">Aa अ</span></label>`).join('')
const woods=()=>{$('#woods').innerHTML=THINGS[thing].woods.map(w=>`<label class="w-${w}"><input type="radio" name="wood" value="${w}"${w==wood?' checked':''}><i></i><span>${WOODS[w]}</span></label>`).join('')}
function sync(){const t=THINGS[thing],a=$('#see');a.href=t.href;a.querySelector('b').textContent=t.name;$('#still').setAttribute('aria-label',`${t.name} in ${WOODS[wood]}, engraved: ${text||BLANK}`);$('#gl').setAttribute('aria-label',$('#still').getAttribute('aria-label')+'. Arrow keys turn it.')
  $('#note').hidden=!text;const q=new URLSearchParams();if(text){q.set('n',text);q.set('on',t.id);q.set('in',wood);q.set('as',face)}history.replaceState(null,'',text?'#'+q:location.pathname+location.search);flat()}
$('#things').addEventListener('change',()=>{thing=+pick('thing');const t=THINGS[thing],ok=t.woods.includes(wood);if(!ok){wood=t.woods.find(w=>w!='mahogany')}woods();live?.make(thing);if(!ok)setTimeout(()=>live?.wood(wood,true),310);sync()})
$('#faces').addEventListener('change',()=>{face=pick('face');live?.letter(face);sync()})
$('#woods').addEventListener('change',()=>{wood=pick('wood');live?.wood(wood);sync()})
const type=hurry=>{const n=clean(box.value);live?.say(n,hurry);if(n!==text){text=n;sync()}}
box.addEventListener('input',()=>type(false));$('#bench').addEventListener('submit',e=>{e.preventDefault();type(true);if(matchMedia('(pointer: coarse)').matches)box.blur()})
$('#see').addEventListener('click',()=>{if(text)navigator.clipboard?.writeText(text).catch(()=>{})})
$('#share').addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(location.href.replace(/[?&](dev|still)\b/g,''));b.textContent='Link copied'}catch{b.textContent='Copy it from the address bar'}setTimeout(()=>b.textContent='Copy a link to this one',2200)})
$('#snd').addEventListener('click',e=>{const off=e.currentTarget.toggleAttribute('data-off');e.currentTarget.textContent=off?'Sound off':'Sound on';e.currentTarget.setAttribute('aria-pressed',!off);live?.mute(off)})
for(const e of['pointerup','keydown'])addEventListener(e,()=>live?.wake(),{passive:true})

/* the plain version: one flat drawing, same wood, same lettering */
const PIC=import.meta.glob('./wood/*.webp',{eager:true,query:'?url',import:'default'}),pics={}
async function flat(){
  if(root.classList.contains('live'))return;const t=THINGS[thing],w0=wood,key=[thing,wood,face,text].join('|');flat.k=key
  const im=await(pics[w0]??=new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=j;i.src=PIC[`./wood/${w0}.webp`]}));await document.fonts.load('40px '+FACES[face],'Aअ');if(flat.k!=key)return
  const c=$('#still'),x=c.getContext('2d',{willReadFrequently:true});c.width=W*PX;c.height=H*PX;const go=()=>x.setTransform(PX,0,0,-PX,W/2*PX,H/2*PX)
  go();if(t.id=='sign'){x.strokeStyle='#c9cdc8';x.lineWidth=.045;x.setLineDash([.09,.05]);x.beginPath();x.moveTo(-1.38,.98);x.lineTo(-.55,1.75);x.moveTo(1.38,.98);x.lineTo(.55,1.75);x.stroke();x.setLineDash([])}
  x.save();x.shadowColor='rgba(8,16,11,.6)';x.shadowBlur=40;x.shadowOffsetY=22;x.shadowOffsetX=14;x.fillStyle='#5a3a20';trace(x,t.pts);x.fill();x.restore()
  x.save();trace(x,t.pts);x.clip();x.resetTransform();x.drawImage(im,0,0,c.width,c.height);x.globalCompositeOperation='multiply';x.globalAlpha=.93;x.drawImage(ornament(t,'#4a2a18'),0,0);x.globalAlpha=text?1:.45;x.filter='blur(5px)';const l=layout(text||BLANK,t,face);x.drawImage(letters(l,t,'#a8764e'),0,0);x.filter='none';x.drawImage(letters(l,t,'#3a1f12'),0,0);x.restore()
  go();x.strokeStyle='rgba(255,240,210,.35)';x.lineWidth=.02;trace(x,t.pts);x.stroke()
  if(t.id=='rings')for(const r of recess){x.save();trace(x,r);x.fillStyle='rgba(40,20,8,.34)';x.fill();x.clip();x.strokeStyle='rgba(30,12,4,.55)';x.lineWidth=.09;x.stroke();x.restore()}
  if(t.id=='notebook'){x.strokeStyle='#17191a';x.lineWidth=.035;for(let i=0;i<15;i++){const y=(i-7)*.185;x.beginPath();x.moveTo(-1.26,y-.02);x.lineTo(-.9,y+.02);x.stroke()}}}

box.value=text;woods();sync()
const dead=()=>{live=null;root.classList.remove('live','dim');flat()}
if(root.classList.contains('live'))(async()=>{try{
  const[m]=await Promise.all([import('./scene.js'),...Object.values(FACES).map(f=>document.fonts.load('40px '+f,'Aअ'))])
  live=m.start($('#gl'),{phase(p){root.dataset.phase=p},light(v){root.style.setProperty('--lit',v.toFixed(2))},dead},{text:text||BLANK,blank:BLANK,thing,wood,face});root.classList.add('go')
  const n=clean(box.value);if(n&&n!==text)live.say(n)}catch(e){console.info('Showing the plain version:',e.message);dead()}})()
