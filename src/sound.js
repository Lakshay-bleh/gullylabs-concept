/* every sound is made here, from noise and simple waves. Nothing plays before a tap. */
let ac=null,out=null,noise=null,muted=false,last=0,sq=null
export const live=()=>!!ac&&!muted
export function unlock(){if(ac){ac.state=='suspended'&&ac.resume();return}try{ac=new(window.AudioContext||webkitAudioContext)()}catch(e){return}
  const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=6;out=ac.createGain();out.gain.value=.5;out.connect(c);c.connect(ac.destination)
  noise=ac.createBuffer(1,ac.sampleRate*.6,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
export function mute(v){muted=v;if(out)out.gain.setTargetAtTime(v?0:.5,ac.currentTime,.01)}
const env=(t,a,dur)=>{const g=ac.createGain();g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);g.connect(out);return g}
const hiss=(t,f,q,a,dur,type='bandpass',f1)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=noise;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);if(f1)b.frequency.exponentialRampToValueAtTime(f1,t+dur);b.Q.value=q;s.connect(b);b.connect(env(t,a,dur));s.start(t,Math.random()*.3);s.stop(t+dur+.02)}
const tone=(t,f0,f1,a,dur,type='sine')=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);o.connect(env(t,a,dur));o.start(t);o.stop(t+dur+.02)}
const S={
  step(t,r){tone(t,120*r,48,.7,.12);hiss(t,700*r,.8,.3,.05);tone(t+.03,620*r,980*r,.12,.07,'triangle')},
  stomp(t){tone(t,130,26,1.2,.6);tone(t,64,30,1,.5,'triangle');hiss(t,300,.6,1,.2);hiss(t,2400,.7,.3,.05)},
  squeak(t,r){for(let i=0;i<2;i++){tone(t+i*.09,(820+i*240)*r,(1350+i*200)*r,.22,.085,'triangle');tone(t+i*.09,1640*r,2650*r,.07,.08)}},
  thwack(t){hiss(t,1800,.8,.8,.04);tone(t,320,70,.8,.16);for(let i=0;i<5;i++)tone(t+.05+i*.05,170-i*12,120-i*8,.28*(1-i/6),.06,'triangle')},
  zip(t){hiss(t,900,3,.4,.34,'bandpass',4200)},
  trip(t){tone(t,520,70,.4,.5,'triangle');tone(t+.5,110,30,1,.3);hiss(t+.5,400,.8,.6,.12)},
  gum(t){for(let i=0;i<4;i++)hiss(t+i*.05,500+i*160,6,.5,.06);tone(t,180,420,.25,.24,'triangle')},
  pop(t){hiss(t,1400,.7,1,.06);tone(t,420,60,.7,.08)},
  bat(t){hiss(t,1100,3,.8,.03);tone(t,420,210,.6,.07,'triangle')},
  smash(t){hiss(t,3800,.5,1,.12);for(let i=0;i<15;i++){const d=i*.03+Math.random()*.03;tone(t+d,2300+Math.random()*4200,1900+Math.random()*3000,.13*(1-i/18),.1)}hiss(t+.05,6400,1.2,.4,.5)},
  oye(t){const o=ac.createOscillator(),g=ac.createGain(),a=ac.createBiquadFilter(),b=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(300,t);o.frequency.linearRampToValueAtTime(440,t+.16);o.frequency.linearRampToValueAtTime(330,t+.55);a.type=b.type='bandpass';a.Q.value=b.Q.value=7;a.frequency.setValueAtTime(480,t);a.frequency.linearRampToValueAtTime(330,t+.2);a.frequency.linearRampToValueAtTime(520,t+.36);b.frequency.setValueAtTime(900,t);b.frequency.linearRampToValueAtTime(2300,t+.2);b.frequency.linearRampToValueAtTime(1900,t+.4);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(1.3,t+.05);g.gain.setValueAtTime(1.3,t+.38);g.gain.linearRampToValueAtTime(.001,t+.58);o.connect(a);o.connect(b);a.connect(g);b.connect(g);g.connect(out);o.start(t);o.stop(t+.6)},
  whirl(t){for(let i=0;i<6;i++)hiss(t+i*.09,700+i*90,1.5,.3+i*.05,.07)},
  splat(t){hiss(t,900,.6,1,.09);tone(t,210,50,.9,.14)},
  splash(t){hiss(t,700,.5,.9,1.4,'lowpass',160);hiss(t,2600,.7,.5,.8,'bandpass',500);tone(t,240,40,.5,.7)},
  drip(t,r){tone(t,500*r,1300*r,.2,.05)},
  burst(t){for(let i=0;i<9;i++)hiss(t+i*.012,600+Math.random()*2800,1,.4,.07);tone(t,160,50,.8,.2)},
  paper(t){for(let i=0;i<16;i++)hiss(t+i*.028+Math.random()*.02,2200+Math.random()*3600,1.4,.28,.04)}
}
export function play(k){if(!live())return;const t=ac.currentTime;if(t-last<.03)return;last=t;S[k]&&S[k](t+.001,.92+Math.random()*.16)}
/* rubber under tension: the pitch follows how far it is pulled */
export function stretch(v){if(!live()){sq=null;return}const t=ac.currentTime;if(v>.02&&!sq){const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain();o.type='triangle';l.frequency.value=31;lg.gain.value=60;l.connect(lg);lg.connect(o.frequency);g.gain.value=0;o.connect(g);g.connect(out);o.start();l.start();sq={o,l,g}}
  if(!sq)return;if(v<=.02){const q=sq;sq=null;q.g.gain.setTargetAtTime(0,t,.02);q.o.stop(t+.2);q.l.stop(t+.2)}else{sq.o.frequency.setTargetAtTime(380+v*1500,t,.03);sq.g.gain.setTargetAtTime(.05+.09*Math.min(1,v),t,.05)}}
