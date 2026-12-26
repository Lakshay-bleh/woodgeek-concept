/* workshop noises made on the spot. Nothing plays until the visitor has touched the page. */
let ax,out,on=true,beam,nb
export const wake=()=>{if(!ax){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ax=new A;out=ax.createGain();out.gain.value=on?.5:0;const c=ax.createDynamicsCompressor();out.connect(c).connect(ax.destination)}if(ax.state=='suspended')ax.resume().catch(()=>{})}
export const mute=v=>{on=!v;if(out)out.gain.setTargetAtTime(on?.5:0,ax.currentTime,.02)}
const ok=()=>on&&ax&&ax.state=='running'
const noise=()=>{if(!nb){nb=ax.createBuffer(1,ax.sampleRate*2,ax.sampleRate);const c=nb.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}const s=ax.createBufferSource();s.buffer=nb;s.loop=true;return s}
const tone=(f,g,d,t=ax.currentTime,type='sine',f2=f)=>{const o=ax.createOscillator(),a=ax.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(1e-4,t+d);o.connect(a).connect(out);o.start(t);o.stop(t+d)}
const puff=(f,g,d,q=1.2,t=ax.currentTime)=>{const s=noise(),b=ax.createBiquadFilter(),a=ax.createGain();b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(1e-4,t+d);s.connect(b).connect(a).connect(out);s.start(t,Math.random());s.stop(t+d)}
/* the beam: tube hum, stepper whine and the fizz of wood, loud only while it is really burning */
export function laser(level,pitch=0,fizz=0){
  if(!ok()){if(beam&&ax)beam.g.gain.setTargetAtTime(0,ax.currentTime,.03);return}
  if(!beam){if(!level)return;const g=ax.createGain(),hum=ax.createOscillator(),hl=ax.createBiquadFilter(),step=ax.createOscillator(),sg=ax.createGain(),n=noise(),nf=ax.createBiquadFilter(),ng=ax.createGain(),hg=ax.createGain(),lf=ax.createOscillator(),lg=ax.createGain()
    g.gain.value=0;hum.type='sawtooth';hum.frequency.value=100;hl.type='lowpass';hl.frequency.value=260;hg.gain.value=.16;hum.connect(hl).connect(hg).connect(g);step.type='triangle';sg.gain.value=.035;step.connect(sg).connect(g);nf.type='bandpass';nf.frequency.value=4200;nf.Q.value=.7;ng.gain.value=0;n.connect(nf).connect(ng).connect(g);lf.type='square';lf.frequency.value=27;lg.gain.value=.05;lf.connect(lg).connect(ng.gain)
    g.connect(out);for(const o of[hum,step,n,lf])o.start();beam={g,step,ng}}
  const t=ax.currentTime;beam.g.gain.setTargetAtTime(level,t,.04);beam.step.frequency.setTargetAtTime(320+pitch*420,t,.03);beam.ng.gain.setTargetAtTime(fizz*.34,t,.015)}
export const knock=(v=.6,f=210)=>{if(!ok())return;tone(f,.5*v,.13,ax.currentTime,'sine',f*.82);tone(f*2.72,.16*v,.05);puff(f*7,.5*v,.035)}
export const slide=()=>{if(!ok())return;puff(900,.22,.35,.6)}
export const ting=()=>{if(!ok())return;const t=ax.currentTime;for(let i=0;i<4;i++){const f=2100+Math.random()*1800;tone(f,.05,.14,t+i*.05);puff(f*1.4,.10,.03,5,t+i*.05)}}
export const tick=()=>{if(!ok())return;puff(2600,.22,.02,2)}
