import * as T from 'three'
import {clamp,lerp,seg,ease,sst,hs,PI,curve,textW,glyD,wid,GAP} from './geo.js'
import {C,HAND,CLK,mat} from './mat.js'
import {shoe} from './shoe.js'
import * as P from './props.js'
import * as snd from './sound.js'

const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],root=document.documentElement,rad=PI/180
const out=t=>1-(1-t)**3,back=t=>{t=clamp(t)-1;return 1+2.9*t*t*t+1.9*t*t},arc=t=>4*t*(1-t)
const bounce=t=>{t=clamp(t);if(t<.36)return 7.6*t*t;if(t<.73)return 7.6*(t-=.545)*t+.74;if(t<.91)return 7.6*(t-=.82)*t+.94;return 7.6*(t-=.955)*t+.985}
const still=matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]still/.test(location.search)
let gl;if(!still)try{gl=new T.WebGLRenderer({canvas:$('#gl'),antialias:false,depth:false,powerPreference:'high-performance'})}catch(e){}
if(gl)root.classList.add('live'),start()
else import('./still.js').then(m=>m.default())

function start(){
const coarse=matchMedia('(pointer: coarse)').matches,small=coarse||innerWidth<700
let dpr=Math.min(devicePixelRatio,small?1.6:1.5),w=1,h=1,asp=1,W=16,tall=null
/* our own multisampled buffer, copied to the screen */
const buf=new T.WebGLRenderTarget(4,4,{samples:4,colorSpace:T.SRGBColorSpace,internalFormat:'RGBA8'});buf.isXRRenderTarget=true
const cpS=new T.Scene(),cp=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:buf.texture}},depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 q;void main(){gl_FragColor=vec4(texture2D(t,q).rgb,1.);}'}));cp.frustumCulled=false;cpS.add(cp)
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.NeutralToneMapping
const scene=new T.Scene(),FOV=30,TF=Math.tan(FOV/2*rad),cam=new T.PerspectiveCamera(FOV,1,.5,160)
{const s=new T.Scene(),q=(c,i,x,y,z,sx,sy)=>{const m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 s.background=new T.Color('#968fa0');q('#fff',10,-5,7,6,6,3.5);q('#fff',7,7,2,5,1.6,8);q('#ffe9f4',2.4,0,-8,4,14,4);q('#fff',2,0,2,12,12,2);q('#fff',4,3,9,-2,9,2)
 const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(s,.025).texture;scene.environmentIntensity=.8;pm.dispose()}
const sun=new T.DirectionalLight('#fffaf2',2.5);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);sun.shadow.bias=-.0006;sun.shadow.radius=2;scene.add(sun,sun.target)

/* the flat colour behind everything; the next one tears in as a jagged burst */
const col=k=>new T.Color(C[k]),U={a:{value:col('lilac')},b:{value:col('lilac')},w:{value:0},c:{value:new T.Vector2(.5,.5)},asp:{value:1}}
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`uniform vec3 a,b;uniform float w,asp;uniform vec2 c;varying vec2 q;void main(){vec2 p=(q-c)*vec2(asp,1.);float f=atan(p.y,p.x)*2.2282;float z=abs(fract(f)-.5)*2.;float r=w*1.75*max(asp,1.)*(.62+.38*z);gl_FragColor=linearToOutputTexel(vec4(mix(a,b,w>0.?step(length(p),r):0.),1.));}`}));bg.frustumCulled=false;bg.renderOrder=-10;scene.add(bg)
const shm=new T.ShadowMaterial({color:'#1a0430',opacity:.34}),wall=new T.Mesh(new T.PlaneGeometry(200,200),shm),floor=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-PI/2),shm);for(const q of[wall,floor]){q.receiveShadow=true;q.renderOrder=-5;scene.add(q)}

const A=shoe(),lace=P.rope(small?420:560,C.lime,1,1),bub=P.bubble(),ball=P.ball(),chap=P.chappal(),glass=P.pane(),crown=P.crown(),pud=P.puddle(),drop=P.drops(small?760:1500),paper=P.tissue(small?26:40),FL=P.foot(-1),FR=P.foot(1)
const mkPrint=P.printer(),prints=Array.from({length:8},()=>mkPrint(C.ink)),gumPad=new T.Group,gm=P.gumMat();const blob=new T.SphereGeometry(1,40,24)
for(let i=0;i<5;i++){const m=new T.Mesh(blob,gm);m.castShadow=m.receiveShadow=true;gumPad.add(m)}
A.rotation.order='ZXY';scene.add(A,lace,bub,ball,chap,glass,crown,pud,drop,paper,FL,FR,gumPad,...prints)
const things=[A,lace,bub,ball,chap,glass,crown,pud,drop,paper,FL,FR,gumPad,...prints]
/* words, windows and flaps depend on the shape of the screen */
let D={},dyn=[],box;
function build(){dyn.forEach(o=>scene.remove(o));dyn=[];const add=o=>{o.visible=false;scene.add(o);dyn.push(o);return o},w=(rows,c,o)=>rows.map(r=>add(P.word(r,c,o)))
  D.walk=w(tall?['WA','LK']:['WALK'],C.red);D.hey=w(tall?['HE','Y!']:['HEY!'],C.lemon);D.whoa=w(tall?['WH','OA!']:['WHOA!'],C.pink,{depth:.45});D.sq=w(tall?['SQU','EAK']:['SQUEAK'],C.pink,{depth:.5,round:.13});D.eww=w(['EWW'],'#ff62b0',{round:.16,depth:.4,rough:.16})
  D.uh=w(tall?['UH','OH.']:['UH OH.'],'#ff2f97',{round:.16,depth:.4,rough:.14});D.oye=w(['OYE!'],C.lemon,{depth:.4});D.fine=w(tall?["I'M",'FINE.']:["I'M FINE."],C.cream);D.fix=w(tall?['FIXED','IT.']:['FIXED IT.'],C.lemon);D.home=w(['FINE.','WALK','HOME.'],C.red)
  box=add(P.shoebox(tall));D.up=(tall?['THIS','SIDE','UP']:['THIS SIDE','UP']).map(q=>P.word(q,C.cream,{depth:.08,round:.05}));const ar=new T.Shape;[[0,.98],[.5,.5],[.24,.5],[.24,0],[-.24,0],[-.24,.5],[-.5,.5]].forEach((p,i)=>i?ar.lineTo(...p):ar.moveTo(...p));D.ar=new T.Mesh(new T.ExtrudeGeometry(ar,{depth:.06,bevelEnabled:false}),mat(C.cream,'rubber'));box.body.add(...D.up,D.ar)
  D.win=add(P.windowBox(tall?3.1:4.4,tall?3.5:4.3));D.rows=tall?[3.3,2,.7,-.6]:[3.7,2.3,.9,-.5];D.fl=[1,-1].map(s=>{const f=add(P.flap(W/2+1.5,13,s>0?C.pink:C.red,D.rows));f.s=s;return f})
  D.chalk=add(new T.Group);{const m=new T.MeshBasicMaterial({color:'#fff3df'}),b=(x,y,sx,sy,r)=>{const q=new T.Mesh(new T.PlaneGeometry(sx,sy),m);q.position.set(x,y,.02);q.rotation.z=r;D.chalk.add(q)};[-.55,0,.55].forEach((x,i)=>b(x,0,.13,3.2,.02*(i-1)));b(-.28,1.68,.62,.12,.05);b(.3,1.7,.62,.12,-.06)}
  letterPts();const n=lace.data.length/4;PATH.lol=sample(curve(LOL.map(p=>[p[0]*(tall?.72:2.5),p[1]*(tall?1.75:2.45)-(tall?1:1.35),p[2]*.5]),1200),n);mkKnot(n)}
/* where the water goes to spell itself */
let pts=[];function letterPts(){pts=[];const rows=tall?['SL','OW']:['SLOW'],s=tall?1.74:3.5,st=tall?.15:.185;rows.forEach((r,j)=>{let a=-textW(r)*s/2;const y0=tall?(j?4.1:6.1):6.0;for(const c of r){for(let y=.06;y<1;y+=st/s)for(let x=0;x<wid(c);x+=st/s){const ox=(Math.round(y*s/st)%2)*.5*st/s;if(glyD(c,x+ox,y)>.02)pts.push([a+(x+ox)*s,y0+y*s,(hs(pts.length)-.5)*.35])}a+=(wid(c)+GAP)*s}})
  pts.sort((a,b)=>hs(a[0]*7+a[1])-hs(b[0]*7+b[1]))}

/* ---------- the lace: one line, several ideas ---------- */
const ell=x=>[[x,-.9,0],[x+.65,-.72,.02],[x+1.3,.3,.06],[x+1.75,1.6,.1],[x+1.5,2.2,.12],[x+1.12,1.65,.14],[x+1.12,.2,.3],[x+1.4,-.75,.3],[x+1.95,-.92,.2]]
const LOL=[[-4.6,-1.15,0],...ell(-3.35),[-.75,-.55,.1],[-.15,.3,.1],[.12,.5,.1],[-.35,.42,.12],[-.62,-.2,.14],[-.35,-.85,.16],[.2,-.8,.18],[.45,-.1,.3],[.2,.52,.32],[.7,.25,.3],[1.05,-.05,.2],[1.45,.7,.1],[1.8,1.65,.1],[1.55,2.2,.12],[1.18,1.65,.14],[1.18,.2,.3],[1.46,-.75,.3],[2.05,-.95,.2],[2.9,-.55,.1],[4.6,-.3,0]]
function sample(P,n){const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));const o=[],tot=L[L.length-1];let k=0;for(let i=0;i<n;i++){const d=i/(n-1)*tot;while(k<L.length-2&&L[k+1]<d)k++;const t=(d-L[k])/((L[k+1]-L[k])||1);o.push([0,1,2].map(c=>lerp(P[k][c],P[k+1][c],t)))}return o}
const mix=(A,B,t)=>A.map((p,i)=>[lerp(p[0],B[i][0],t),lerp(p[1],B[i][1],t),lerp(p[2],B[i][2],t)])
const PATH={};function mkKnot(n){const k=tall?.62:1.25,X=W/2+1.6;PATH.knot=sample(curve([[-X,-1.1,0],[-X*.5,-1.05,0],[-1.1*k,-.95,0],[0,-.6,.3],[.75*k,.1,.5],[.45*k,.85,.35],[-.35*k,.8,0],[-.7*k,.1,-.1],[-.2*k,-.55,.55],[.55*k,-.62,.6],[.7*k,-.2,.1],[.1*k,.1,-.1],[-.1*k,-.4,.0],[.7*k,-1.0,.2],[X*.5,-1.05,0],[X,-1.1,0]],700),n)}
/* laced up through the holes, with a bow. gap: how open, q: how far pulled undone */
function laced(gap,q,sx){const e=gap+.95,R=D.rows,yb=R[3]-1.45,o=[],half=s=>{const p=[[0,R[0],.75]];for(let i=0;i<R.length;i++){const d=i%2?-s:s;p.push([d*e*.8,R[i]+.02,.95],[d*e,R[i],.42],[d*e*.72,R[i]-.3,.55]);if(i<R.length-1)p.push([0,(R[i]+R[i+1])/2-.05,s>0?.98:.72])}
    const d=R.length%2?s:-s,k=1-ease(clamp(q*1.5)),bx=tall?1.55:2.5,bw=Math.sin(tm*2+s)*.05*(1-q);p.push([d*.35,yb+.45,.8],[0,yb,.95+s*.08],[-d*bx*.6*k,yb+1.0*k+bw,1.15],[-d*bx*k,yb+.55*k+bw,1.1],[-d*bx*.72*k,yb-.35*k,1.0],[-d*.1*k,yb-.02,1.22],[d*lerp(.7,1.0,q),yb-lerp(.9,1.6,q),1.1],[d*lerp(.95,sx?1.4:1,q),yb-lerp(2.1,5.5,q),1.1]);return curve(p,220)}
  const a=half(1),b=half(-1);return[...b.reverse(),...a.slice(1)]}

/* ---------- shared state ---------- */
let tm=0,dt=.016,mouse={x:0,y:0,sx:0,sy:0,on:false},shake=0,shv=0,s=0,sT=0,trip=0,rewound=0
const SP={},spr=(k,t,K=190,c=11)=>{const o=SP[k]??={x:t,v:0};const n=dt>.02?2:1,d=dt/n;for(let i=0;i<n;i++){o.v+=((t-o.x)*K-o.v*c)*d;o.x+=o.v*d}return o.x}
const cs={},view=o=>Object.assign(cs,{x:0,y:0,z:0,az:0,el:0,vh:10,roll:0,mx:1},o),jig=(i,a)=>Math.sin(tm*37+i*2.4)*a
const kick=(a,k)=>{shv-=a*7;k&&snd.play(k)}
/* put the shoe down: x,y is where the sole touches */
function pose(o){A.visible=true;const{x=0,y=0,z=0,s=3,ry=0,rx=0,rz=0,bend=0,toe=0,sq=0,tongue=0}=o;A.scale.setScalar(s);A.rotation.set(rx*rad,ry*rad,rz*rad);A.position.set(x,y+.6*s*(1-sq*.75),z);A.u.uBend.value.set(bend,.55,toe,sq);wag(tongue)}
function wag(a){const p=A.parts.tongue,px=.1,py=.78,c=Math.cos(a),d=Math.sin(a);p.rotation.z=a;p.position.set(px-(px*c-py*d),py-(px*d+py*c),0)}
const lick=()=>Math.sin(tm*3.1)*.05+Math.max(0,Math.sin(tm*1.3))**6*Math.sin(tm*16)*.16
/* rows of rubber letters: fit to a width, sit on a line */
const fit=(ws,wd,mx)=>Math.min(mx,...ws.map(q=>wd/q.w))

/* ---------- 0. Walk ---------- */
function walk(t){
  const ws=D.walk,k=fit(ws,W*(tall?.93:.9),tall?1.85:3.35),fl=tall?-4.35:-4.9,S=tall?2.05:3.4;view({el:tall?7:6,az:-4,vh:10,y:0})
  // where the shoe is: tap, turn round, leave
  const X=tall?[.12,-1.2,-3.6,-9]:[.9,-3.4,-8.6,-19],T0=[.26,.39,.5,.61,.72],step=(a,b)=>seg(t,a,b)
  let x=X[0],air=0,hop=0,ry=tall?-50:-14,bend=0,toe=0,g=1;const u=step(T0[0],T0[1]);ry=lerp(ry,tall?-162:-194,ease(u))
  if(u>0&&u<1){air=arc(u);hop=air*(tall?1:1.1);g=0}
  for(let i=0;i<3;i++){const v=step(T0[i+1],T0[i+2]);if(v>0){x=lerp(X[i],X[i+1],ease(v));if(v<1){hop=arc(v)*(tall?.9:1);g=v<.14||v>.86?1:0;bend=arc(clamp(v*1.6))*.5}}}
  const tap=t<.3?Math.max(0,Math.sin(tm*7.5))**.7*(Math.sin(tm*.9)>-.5?.2:0):0;toe=tap;
  let load=0,n=0;ws.forEach((q,j)=>{const by=fl+(ws.length-1-j)*k*.8;q.at(0,by,0,k);q.L.forEach((l,i)=>{const lx=q.position.x+(l.x+l.w/2)*k,half=1.45*S*Math.abs(Math.cos(ry*rad))*.92+.3*S,on=g&&Math.abs(lx-x)<half+l.w*k*.25&&(j==0||tall)?1:0,toeSide=lx>x+S*.5&&t<.3?tap*2.2:0
      const q1=spr('w'+j+i,on*(j?.1:.3)-toeSide*.42+(on||t<.02?0:0),240,8.5);l.p.scale.set(1+q1*.12,1-q1,1+q1*.5);l.u.x=q1*.42;l.u.z=t>.4?spr('wl'+j+i,-.14*sst(.4,.65,t)*(1-sst(.68,.74,t)),60,7):0;l.p.position.x=l.x-q1*.06*l.w;const wk=seg(t,.7+i*.035+j*.05,1.04+i*.03);if(wk>0){const n0=tall?4:6,u=wk*n0,f=u-Math.floor(u),d=(tall?6.5:19)/k*wk;l.p.position.x-=d;l.p.position.y=arc(f)*.34;l.p.rotation.z=(Math.floor(u)%2?1:-1)*.2*Math.sin(f*PI)+.1;l.p.scale.y*=1-.2*Math.max(0,1-arc(f)*2.2)}if(on&&!j){load+=q1;n++}})})
  const topY=fl+(ws.length-1)*k*.8+k*(1-(n?load/n:0));pose({x,y:lerp(topY,fl+(ws.length-1)*k*.8+k*.8,g?0:1)+hop-.02,z:tall?.5:.35,s:S,ry,bend,toe,sq:g&&t>.3?Math.max(0,SP.sq?0:0):0,rz:air*8,tongue:lick()});floor.visible=true;floor.position.y=fl}

/* ---------- 1. Stomp: you are under the glass ---------- */
function stomp(t){
  const hit=.42,ws=D.hey,k=fit(ws,W*.86,tall?2.5:4.9),S=tall?3.25:6.7,rz=tall?90:0,up=seg(t,.56,.7),after=t>=hit
  const pull=ease(seg(t,.68,.98));view({vh:lerp(10,tall?30:40,pull),roll:tall?lerp(0,90,ease(seg(t,.62,.74))):lerp(0,-9,pull),x:lerp(0,tall?0:15,pull),y:lerp(0,tall?0:3.5,pull),mx:after?.2:1})
  const zS=after?(up>0?-(up*up)*90:0):-lerp(110,0,seg(t,.1,hit)**.62),vis=t>.1&&up<1
  if(vis){A.visible=true;A.scale.setScalar(S);A.rotation.set(-90*rad,0,rz*rad);A.position.set(after?0:Math.sin(t*26)*(1-t/hit)*3,after?0:Math.cos(t*19)*(1-t/hit)*1.6,zS-.5*S);A.u.uBend.value.set(0,.55,0,0);wag(0);if(tall)A.position.y+=0}
  if(up<=0)ws.forEach((q,j)=>{const by=((ws.length-1)/2-j)*k*1.08-k/2;q.at(0,by,after?.0:.4,k);const f=after?1:0,m=spr('sq'+j,f,420,17);if(after){q.position.z=.05}
     const fear=sst(.14,hit,t)*(after?0:1);q.L.forEach((l,i)=>{const jj=(1-seg(t,-.04+i*.02,.06+i*.02));l.p.scale.set(1+m*.34,1+m*.26,lerp(1,.05,clamp(m)));l.p.position.set(l.x-m*.17*l.w+m*(tall?(i?.42:-.42):[-.34,-.22,.24,.36][i])+jig(i,.02*fear),-m*.13+m*(tall?(j?-.72:.72):[.12,.78,-.8,-.1][i])+arc(clamp((tm*1.4+i*.17)%1.6))*.1*(1-fear)*(after?0:1)-jj*jj*4+jig(i+7,.02*fear),0);l.p.rotation.z=after?(hs(i+3)-.5)*.5*m:jig(i+3,.05*fear);l.p.scale.y*=1-fear*.18})})
  // what it leaves behind, walking off without saying sorry
  if(up>0)prints.forEach((p,i)=>{const a=i==0?1:seg(t,.68+i*.035,.7+i*.035);if(a<=0)return;p.visible=true;const d=i*(tall?4.4:4.9),side=i%2?1:-1;if(tall)p.position.set(i?side*Math.ceil(i/2)*5.3:0,i?side*1.5+(hs(i)-.5)*2:0,.03);else p.position.set(i?6+i*10.4:0,i?side*5.3+i*i*.2:0,.03);p.rotation.z=rz*rad+(i?(tall?0:.06*i):0);p.scale.setScalar(S*(i?.72:1)*lerp(1.5,1,a));p.material.uniforms.s.value=i})}

/* ---------- 2. The lace has the last laugh ---------- */
function laceUp(t){
  const lw=tall?.17:.33,fallen=bounce(seg(t,.47,.6)),shut=seg(t,.6,.665),open=ease(seg(t,.9,1)),re=ease(seg(t,.62,.66))
  trip=(fallen*(1-re))*(tall?1:1);view({roll:lerp(0,-82,trip)+(t>.44&&t<.48?jig(1,1.5):0),vh:lerp(10,12.5,arc(clamp(trip))*.5),y:0,mx:1})
  if(shut<=0||t<.66){const m=ease(seg(t,.35,.45)),rev=seg(t,-.02,.33);let P0=m<=0?PATH.lol:m>=1?PATH.knot:mix(PATH.lol,PATH.knot,m);if(m>0)P0=P0.map((p,i)=>[p[0],p[1]+Math.sin(i*.09+tm*40)*.12*(1-seg(t,.45,.5))*m*(1-Math.abs(i/P0.length-.5)*2),p[2]]);lace.visible=t>.004;lace.uS(lw,lw*.36);lace.set(P0,0,Math.max(.02,rev));wall.position.z=-.55}
  // somebody comes running through. There is a lace in the way.
  if(t>.345&&t<.665){const ws=D.whoa,k=fit(ws,W*(tall?.86:.72),tall?2.1:3.3),run=seg(t,.345,.47),fl=tall?-1.0:-1.0;ws.forEach((q,j)=>{q.at(0,fl+(ws.length-1-j)*k*1.05,.5,k);q.L.forEach((l,i)=>{const n=i+j*2,u=run*6+n*.3,f=u%1,go=seg(t,.47+n*.006,.665),far=(1-out(run))*(tall?7:22)/k;l.p.position.x=l.x-far+go*(1.1+hs(n)*.9);l.p.position.y=(run<1?arc(f)*.22:0)-go*go*(tall?4.5:3.4)*(.8+hs(n+4)*.5)+arc(clamp(go*1.7))*(.5+hs(n+2)*.7);l.p.position.z=go*2.2*hs(n+7);l.p.rotation.z=run<1?-.12+(f-.5)*.16:-go*(3.2+3*hs(n+1));l.p.rotation.x=go*2*(hs(n+3)-.5)})})}
  if(shut>0){const bang=shut<1?1-shut*shut:0,gap=lerp(.62,.14,ease(seg(t,.7,.79)))+open*0;D.fl.forEach(f=>{f.visible=true;const sx=f.s;f.position.set(sx*(gap+bang*(W/2+3)+open*(W/2+2.2)),0,2+open*3.5);f.rotation.y=(sx>0?0:PI);f.scale.set(1,1,1);if(sx<0){f.rotation.y=0;f.scale.x=-1}f.rotation.y+=-sx*open*1.0+sx*bang*.5});
    if(t>.66){const th=out(seg(t,.67,.8)),q=seg(t,.86,.95),fall=seg(t,.93,1),L=laced(gap+open*1.2,q,!tall);const a=lerp(.5,0,th)+fall*.42,b=1-a;L.forEach(p=>{p[2]+=2;p[1]-=fall*fall*9;p[0]*=1-fall*.55});lace.visible=fall<1;lace.uS(tall?.13:.2,tall?.05:.075);lace.set(L,a,b)}
    if(t>.8)pull(0,1);wall.position.z=-3}}

/* ---------- 3. Rubber. Be mean. ---------- */
const hand={on:false,tx:0,ty:0,max:0,used:false,auto:0,at:-9}
function pull(t,peek){
  const S=tall?2.5:4.25,ws=D.sq,k=tall?1.86:3.5;view(peek?{...cs}:{vh:lerp(10,9.4,t),az:lerp(-3,3,t)})
  ws.forEach((q,j)=>{q.at(0,tall?2.5-j*k*1.06-.2:1.35,-4,k*(tall?.98:1));q.L.forEach((l,i)=>{l.p.rotation.z=Math.sin(tm*2+i)*.025})})
  pose({x:tall?-.1:-.6,y:tall?-4.2:-5.35,z:0,s:S,ry:tall?-58:-52,rx:tall?6:5,rz:0,tongue:lick()+(tall?.0:1.05)})
  wall.position.z=-4.6
  // scrolling does the first pull for you
  if(!peek){const a=ease(seg(t,.18,.66)),go=t>.18&&t<.7;if(!hand.on){if(go){HAND.uG.value.set(tall?.9:2.6,tall?-2.9:-2.4,1,tall?1.8:3.2);hand.tx=a*(tall?1.3:5.6);hand.ty=a*(tall?4.4:3.6);hand.auto=1}else{if(hand.auto){hand.auto=0;if(a>.5)snd.play('thwack')}hand.tx=hand.ty=0}}}}
const uk=$('#size'),say=$('#say'),SAY=[coarse?'Grab me. Pull sideways. Let go.':'Grab me anywhere. Pull. Let go.','That’s not my size.','That’s nobody’s size.','I had a shape, you know.']
function rubber(){const on=s>2.99&&s<4,o=HAND.uGo.value,x=spr('hx',on?hand.tx:0,hand.on||hand.auto?320:260,hand.on||hand.auto?26:6.5),y=spr('hy',on?hand.ty:0,hand.on||hand.auto?320:260,hand.on||hand.auto?26:6.5);o.set(on?x:0,on?y:0,on?Math.hypot(x,y)*.12:0)
  const m=on?Math.hypot(x,y)/(tall?4:7):0;snd.stretch(on&&(hand.on||hand.auto)?m:0);if(on){const z=Math.round(9+m*26);if(z!=rubber.z){rubber.z=z;uk.textContent='UK '+z}const q=m<.12?(hand.used?3:0):m<.5?1:2;if(q!=rubber.q){rubber.q=q;say.textContent=SAY[q]}}}

/* ---------- 4. Gum ---------- */
function gum(t){
  const S=tall?2.7:4.9,fl=-4.6,dn=ease(seg(t,.02,.14)),up=seg(t,.24,.6),u=out(up),q=D.eww[0],k=(W*(tall?.9:.8))/q.w,sh=sst(.6,.66,t)*(1-sst(.78,.82,t)),gapTop=tall?6.4:5.5
  const g=lerp(.06,gapTop,u)+(up>0&&up<1?Math.sin(tm*14)*.06:0),sx=sh*Math.sin(tm*13)*(tall?.5:1.1)*Math.sin(tm*2.7),y=t<.14?lerp(9,.06,dn*dn):g
  view({el:lerp(7,-5,ease(seg(t,.2,.6))),vh:10,y:lerp(0,.25,u),mx:.7})
  pose({x:(tall?.1:-.4)+sx,y:fl+y,z:.0,s:S,ry:tall?-146:-189,rz:lerp(0,-4,u)+sx*2.5,bend:t>.14&&t<.24?0:.12*arc(clamp(up)),sq:t>.13&&t<.24?.06*(1-seg(t,.14,.24)):0,tongue:lick()+sx*.12})
  // three letters of somebody else's gum
  if(t>=.13){q.at(0,fl,tall?.7:1.35,k,Math.max(.05,g+.12+(tall?.3:.62)));const th=lerp(1.12,tall?.66:.66,u);q.L.forEach((l,i)=>{l.u.y=th;l.u.x=lerp(.25,0,clamp(up*4));l.p.scale.z=lerp(.6,.8,u);l.u.z=sx/k;l.u.w=sh*.03;l.p.position.x=l.x+ (i-1)*0})}
  gumPad.visible=true;gumPad.children.forEach((m,i)=>{const X=(i-2)*k*.8;m.position.set(X,fl-.02,tall?.6:1.1);const r=k*(.52+.12*hs(i));m.scale.set(r,t<.14?.28+.1*hs(i+2):.16,tall?.9:1.35)})
  floor.visible=true;floor.position.y=fl
  const b=seg(t,.72,.94);if(b>0){const r=lerp(.05,tall?8.6:12.5,b**1.7);bub.visible=true;bub.k.value=0;bub.s.value=1-b;bub.position.set((tall?.0:.3)*(1-b),lerp(-1.2,0,b),lerp(2.2,1.5,b)+0);bub.scale.setScalar(r);if(b>.86)uhoh(seg(b,.86,.97),r)}}

/* the bubble knows what is coming: the word pushes out of its skin */
let uhOn=null;const uhoh=(v,r)=>{uhOn={v,r}}
function drawUh(){if(!uhOn)return;const{v,r}=uhOn;uhOn=null;const F=V.set(0,0,-1).applyQuaternion(cam.quaternion),c=VS.copy(bub.position).sub(cam.position),b=c.dot(F),d=b-Math.sqrt(Math.max(0,r*r-c.lengthSq()+b*b));if(d<.5)return;const vh=2*d*TF,ws=D.uh,k=fit(ws,vh*asp*(tall?.8:.8),vh*.6),e=back(v)
  ws.forEach((o,j)=>{o.at(0,0,0,k);o.quaternion.copy(cam.quaternion);o.position.set(-o.w*k/2,((ws.length-1)/2-j)*k*1.08-k/2,-d-k*.1);cam.localToWorld(o.position);o.visible=v>.02;o.L.forEach((l,i)=>{l.p.scale.set(1+.05*Math.sin(tm*9+i*2),1+.07*Math.sin(tm*9+i*2+2),Math.max(.02,e));l.p.position.y=jig(i,.02*v)})})}
/* ---------- 5. Gully cricket ---------- */
const HIT=.17
function cricket(t){
  view({mx:.8,vh:lerp(10,9.5,t)});const Dz=5/TF,pz=4,wn=D.win,wx=tall?0:3.6,wy=tall?1.3:.65
  if(t<.012)uhoh(1,tall?8.6:12.5);if(t<.07){bub.visible=true;bub.k.value=seg(t,.012,.065);bub.s.value=seg(t,.012,.03);bub.position.set(0,0,1.5+Math.max(0,t-.012)*20);bub.scale.setScalar(tall?8.6:12.5)}
  const p=Math.max(0,t-HIT)*3.1;if(p<1.25){glass.visible=true;glass.position.set(0,0,pz);glass.u.p.value=p;glass.u.cr.value=t>=HIT?1:t>HIT-.012?.8:0}
  wn.visible=D.chalk.visible=t>=HIT-.02;wn.position.set(wx,wy,0);D.chalk.position.set(tall?-1.25:-5.4,tall?-3.15:-1.7,0);D.chalk.scale.setScalar(tall?.72:1.35)
  const b=seg(t,HIT,HIT+.17);if(b>0&&b<1){ball.visible=true;const z=lerp(3.4,Dz-1.4,b**.8);ball.position.set(glass.u.I.value.x+b*(tall?.12:-.5),glass.u.I.value.y+arc(b)*.5-b*.5,z);ball.scale.setScalar(tall?.62:.95);ball.rotation.set(b*7,b*4,0)}
  const o=back(seg(t,.42,.47));wn.S.forEach(q=>q.rotation.y=q.s*(o*2.35+Math.sin(tm*11)*.05*o*(1-seg(t,.47,.6))))
  const y=seg(t,.45,.56);if(y>0){const q=D.oye[0],k=(W*(tall?.93:.86))/q.w/1.32,e=back(y),z=lerp(.3,4.6,e);q.at(lerp(wx,0,e),lerp(wy-.4,tall?-1.35:-2.1,e),z,k*lerp(.12,1,e));q.rotation.z=.05+jig(1,.012);q.L.forEach((l,i)=>{l.p.position.y=jig(i*3,.018)+Math.max(0,Math.sin(tm*9-i))*.05;l.p.rotation.z=jig(i,.02)})}
  const c=seg(t,.63,.86);if(c>0)slap(c,0)}
/* the chappal: out of the window, end over end, onto your face */
let slapOn=null;function slap(c,slide){slapOn={c,slide}}
function drawSlap(){if(!slapOn)return;const{c,slide}=slapOn;slapOn=null;chap.visible=true;const e=c*c*.75+c*.25,hit=c>=1,zz=lerp(17,tall?6.2:7.2,e),S=tall?1.12:2.0,x0=tall?0:3.4,sp=(1-c)*PI*7,sq=hit?spr('slap',1,300,9):(SP.slap={x:0,v:0},0)
  chap.position.set(lerp(x0,0,e),lerp(.6,0,e)+arc(c)*1.6-slide*slide*(tall?5:4.6)-(slide?.0:0),-zz);chap.quaternion.setFromEuler(new T.Euler(-PI/2+ -sp*.5,0,(tall?1.25:.22)+sp*.31+slide*.25,'ZXY'));chap.position.applyMatrix4(cam.matrixWorld);chap.quaternion.premultiply(cam.quaternion);chap.scale.set(S*(1+.1*sq),S*(1-.3*sq),S*(1+.1*sq))}

/* ---------- 6. The puddle ---------- */
const shoeDrop=.27
function puddle(t){
  const pr=tall?2.75:8.2,ez=tall?1.05:.62,S=tall?1.8:3.05;const sl=ease(seg(t,.27,.45));view({el:lerp(17,9,sl),az:lerp(-9,7,t),vh:tall?lerp(11.6,11,sl):lerp(11,12.4,sl),y:tall?lerp(3.3,3.6,sl):lerp(3.1,4.2,sl),mx:1})
  if(t<.1)slap(1,seg(t,-.005,.1));floor.visible=true;floor.position.y=0
  pud.visible=true;pud.position.y=.02;pud.scale.set(pr,1,pr*ez*.62);const f=seg(t,.06,shoeDrop),slow=.34*out(seg(t,shoeDrop,.37))+.26*seg(t,.37,.84)+.4*seg(t,.84,1)**1.4;pud.u.k.value=t>shoeDrop?slow*1.2+.1:0;pud.u.uClk.value=tm*.6
  pose({x:tall?-.1:-.2,y:f<1?lerp(tall?9:9.5,-.12,f*f):-.12-.1*arc(clamp(slow)),z:-.2,s:S,ry:tall?-52:-24,rz:f<1?lerp(-26,0,f):0,bend:f<1?.0:0,toe:f<1?.25*(1-f):.1*(1-slow),tongue:f<1?-.3*f:.35*(1-slow)+Math.sin(tm)*.04})
  if(t>shoeDrop){const x=clamp(slow),R=(tall?1.75:5.1)*(.62+.55*Math.sqrt(x)),H=(tall?1.9:2.5)*Math.max(.001,arc(clamp(x*.92+.04)));crown.visible=x<.985;crown.set(R/1.5*(tall?1.05:1),H,1.25,tall?.95:.62);for(let i=0;i<15;i++){const q=crown.tip(i,R/1.5*(tall?1.05:1),H,1.25,tall?.95:.62);if(crown.visible)drop.put(q[0],q[1]+.05,q[2],(tall?.09:.17)*(.8+hs(i)*.7))}
    const m=ease(seg(t,.34,.5)),dr=seg(t,.84,1),N=pts.length,tot=Math.min(small?760:1500,N+110);for(let i=0;i<tot;i++){const a=hs(i)*2*PI,v=.4+.9*hs(i+500),r0=R*(.9+.35*hs(i+90)),bx=Math.cos(a)*r0*(1+x*v*.5),bz=Math.sin(a)*r0*(tall?.7:.5),by=H*1.1+(tall?7:6.5)*v*x*1.6-(tall?9:9)*x*x*1.5+.2;let X=bx,Y=by,Z=bz,q=tall?.05+.05*hs(i+8):.06+.09*hs(i+8);if(i<N){const p=pts[i],d=clamp(m*1.7-hs(i+40)*.7),e=ease(d),fl=dr*dr*(6+7*hs(i+9));X=lerp(bx,p[0],e);Y=lerp(by,p[1]+Math.sin(tm*1.4+i)*.03,e)-fl;Z=lerp(bz,(tall?.2:-.9)+p[2],e);q=lerp(q,tall?.092:.118,e)*(1+.15*Math.sin(tm*2+i*1.7)*e)}else if(slow<.02)continue;if(Y<.02)continue;drop.put(X,Y,Z,q,q*(1+dr*.6))}}}

/* ---------- 7. In pieces ---------- */
const EX={base:[.1,-1.25,0],tread:[.1,-1.25,0],out:[.1,-1.05,0],mid:[-.05,-.62,0],stripe:[-.05,-.42,0],insole:[-2.3,-.55,.4],shell:[0,.05,0],lining:[0,.05,0],toe:[1.5,-.1,.35],heel:[-1.6,.0,.2],arrow:[-.35,-.05,1.0],stay:[.95,.5,.2],collar:[-.95,.62,0],eyes:[1.6,.72,.2],tongue:[-.35,.62,0],lace:[2.3,.55,.2]}
const EXT={base:[0,-1.55,0],tread:[0,-1.55,0],out:[0,-1.28,0],mid:[0,-.72,0],stripe:[0,-.58,0],insole:[-.4,1.05,0],shell:[0,0,0],lining:[0,0,0],toe:[.42,-.1,.3],heel:[-.55,.05,0],arrow:[0,0,.75],stay:[.1,.55,0],collar:[-.1,.6,0],eyes:[.3,.95,0],tongue:[-.1,1.35,0],lace:[.35,1.75,0]}
const bad={base:[0,.86,0,0,0,PI+.09],tread:[0,.86,0,0,0,PI+.09],out:[0,.86,0,0,0,PI+.09],toe:[-.28,.12,0,0,PI,.0],heel:[.32,-.05,0,0,PI,0],tongue:[.98,1.02,0,0,0,-2.0],lace:[-.72,.42,0,0,.4,1.1],arrow:[.55,.35,0,0,0,-1.25],eyes:[-.12,-.02,0,0,PI,0],stay:[-.12,-.02,0,0,PI,0]}
function parts(e,wr){const X=tall?EXT:EX;for(const n in A.parts){const p=A.parts[n],a=X[n],b=bad[n]||[0,0,0,0,0,0],i=n.length*3+n.charCodeAt(0),bob=Math.sin(tm*1.3+i)*.035*e;p.position.set(a[0]*e+b[0]*wr,a[1]*e+b[1]*wr+bob,a[2]*e+b[2]*wr);p.rotation.set(b[3]*wr+Math.sin(tm*.7+i)*.05*e,b[4]*wr+Math.sin(tm*.9+i*2)*.08*e,b[5]*wr+Math.sin(tm*.8+i*3)*.04*e+e*arc(clamp(e))*(hs(i)-.5)*3)}}
function apart(t){
  const S0=tall?1.2:1.85,S1=tall?1.75:3.3,S2=tall?1.3:2.6,bang=seg(t,.2,.27),e=out(bang)*(1-ease(seg(t,.6,.655))**2),wr=ease(seg(t,.61,.655)),S=wr>0?lerp(S0,S2,wr):lerp(S1,S0,out(bang)),sh=sst(.12,.2,t)*(1-bang),fall=bounce(seg(t,-.1,.06)),dog=sst(.05,.08,t)*(1-sst(.14,.18,t))
  view({el:6,az:lerp(-14,12,seg(t,.25,.6))*(1-wr)-wr*6,vh:10,mx:2.2});const kf=tall?1.95:2.5,by=tall?-2.55:-4.25,ky=tall?by-kf*1.05:by
  const hold=(ws,a,b,wd,mx,sq)=>{const v=seg(t,a,a+.05),g=seg(t,b,b+.03);if(v<=0||g>=1)return;const k=fit(ws,W*wd,mx);ws.forEach((q,j)=>{q.at(0,by-j*k*1.05,tall?1.2:1.6,k);q.L.forEach((l,i)=>{const c=back(clamp(v*1.6-i*.06)),z=sq&&!j?spr('fx'+i,t>.66&&g<=0?.24:0,260,8):0;l.p.scale.set(Math.max(.001,c*(1-g))*(1+z*.1),Math.max(.001,c*(1-g))*(1-z),1);l.p.rotation.z=(1-c)*1.2+(sq?0:Math.sin(tm*2+i)*.02)})})}
  hold(D.fine,.23,.6,tall?.9:.84,kf);hold(D.fix,.635,1.2,tall?.9:.84,kf,1)
  const yS=by+fit(D.fix,W*(tall?.9:.84),kf)*(tall?.8:.76)-(tall?0:.4);pose({x:jig(1,.12*sh)+Math.sin(tm*31)*.12*dog,y:wr>0?lerp(tall?.4:-.45,yS,wr):lerp(tall?-3.6:-4.4,tall?.4:-.45,out(bang))+(1-fall)*13*(t<.07?1:0),z:0,s:S,ry:lerp(tall?-128:-142,tall?-30:-26,out(bang))+Math.sin(tm*31)*15*dog,rx:dog*Math.sin(tm*31+1)*6,rz:jig(2,4*sh)+lerp(0,tall?0:6,e)})
  // shakes itself off like a dog
  if(t<.22)for(let i=0;i<90;i++){const l=(tm*1.5+hs(i))%1,a=hs(i+4)*2*PI,v=(2.5+6*hs(i+8))*dog,r=(tall?1.1:2.6);if(v<.2)continue;drop.put(Math.cos(a)*(r+v*l*1.5),(tall?-1.6:-1)+Math.sin(a)*(r*.7+v*l)-l*l*5,1.5+hs(i+2)*2,(tall?.05:.1)*(1.2-l)*(.6+hs(i+3)))}
  parts(e,wr);wall.position.z=-4;if(wr>=1&&t<.72)A.rotation.z+=jig(4,.03)*(1-seg(t,.66,.72))}

/* ---------- 8. One box ---------- */
const M4=new T.Matrix4,Q=new T.Quaternion,EU=new T.Euler,V=new T.Vector3,VS=new T.Vector3
function oneBox(t){
  const land=bounce(seg(t,.0,.13)),fl=seg(t,.3,.42),pop=seg(t,.5,.6),k=tall?lerp(1.02,.8,ease(seg(t,.56,.7))):lerp(1.75,1.3,ease(seg(t,.56,.7))),[bw,bh,bd]=box.S,sd=ease(seg(t,.56,.7)),rum=sst(.42,.5,t)*(1-seg(t,.5,.51)),y0=-4.5
  view({el:lerp(9,20,ease(seg(t,.42,.58))),az:lerp(-10,-16,t),y:lerp(-.6,.2,sd),vh:lerp(tall?10:9.4,10.6,ease(seg(t,.4,.56)))});floor.visible=true;floor.position.y=y0
  const rot=PI*(1-ease(fl)),cy=bh*k/2;box.visible=true;box.scale.setScalar(k);box.rotation.set(0,0,rot+jig(1,.03*rum));const lift=arc(fl)*3.4+(1-land)*14,px=lerp(0,tall?.15:4.2,sd);const c=Math.cos(box.rotation.z),d=Math.sin(box.rotation.z);box.position.set(px+cy*d+jig(3,.07*rum),y0+cy+lift-cy*c+(fl>0&&fl<1?0:0)+Math.max(0,jig(5,.12*rum)),tall?0:0)
  // printed on the side, naturally the wrong way up
  const f=bd/2+.05;if(tall){const u=2.9/D.up[1].w;D.up.forEach((q,i)=>{q.visible=true;q.scale.setScalar(u);q.position.set(-1.6,bh-.85-u*(i+1)-i*.16,f)});D.ar.position.set(1.0,bh-1.17-u*3,f+.02);D.ar.scale.set(u,u,1)}
  else{const u=6.1/D.up[0].w;D.up.forEach((q,i)=>{q.visible=true;q.scale.setScalar(u);q.position.set(-3.05,bh-.84-u*(i+1)-i*.2,f)});D.ar.position.set(1.4,bh-1.04-u*2,f+.02);D.ar.scale.set(u,u,1)}
  const L=box.lid;L.position.set(0,bh+.08,0);L.rotation.set(0,0,0);if(pop>0){const e=out(pop);L.position.set(-e*(tall?1:3.2),bh+e*8.5-pop*pop*0,e*5.5);L.rotation.set(-e*2.6,e*.7,e*1.4)}else if(rum)L.position.y+=Math.abs(jig(2,.22*rum))
  if(pop>0){const n=paper.count=small?26:40;paper.visible=true;const e=out(seg(t,.5,.68)),g=seg(t,.6,1);for(let i=0;i<n;i++){const a=hs(i)*2*PI,stay=i<n*.32,v=.35+hs(i+20),x0=(hs(i+3)-.5)*bw*.8,z0=(hs(i+6)-.5)*bd*.75;let x,y,z,sc;if(stay){const u=clamp(e*1.3-hs(i+4)*.3);x=x0*(1+.25*u);y=bh-.7+u*(1.05+.7*hs(i+8));z=-Math.abs(z0)*(1+.5*u)+(i%4==0?bd*.62:0);sc=(i%4==0?.9:1.5)+.6*hs(i+5);if(i%4==0)y-=.35}else{const u=e;x=x0*.6+Math.cos(a)*v*u*(tall?3.4:6.5);y=bh+u*(5.2*v+1.6)-g*g*(9*v)-(g*1.2);z=z0+u*(2.5+4.2*hs(i+12));sc=.9+.9*hs(i+5);y=Math.max(y,-.05+hs(i)*.1)}
      V.set(x,y,z).multiplyScalar(k).add(VS.set(px,y0,0));EU.set(hs(i+1)*6+(stay?e:e*4+g*1.5)*(hs(i+2)-.5)*2+Math.sin(tm+i)*.05,hs(i+7)*6+e*2*(hs(i)-.5),hs(i+9)*6);paper.setMatrixAt(i,M4.compose(V,Q.setFromEuler(EU),VS.setScalar(sc*k)))}paper.instanceMatrix.needsUpdate=true
    const u=back(seg(t,.55,.68));pose({x:px+(tall?0:-.1),y:y0+lerp(.15,bh*.7,u)*k+Math.sin(tm*2)*.05,z:.1,s:k*(tall?1.15:1.6),ry:tall?-48:-34,rz:8+Math.sin(tm*1.7)*2,rx:4});parts(0,1)}}

/* ---------- 9. Feet ---------- */
function home(t){
  view({vh:10,mx:1.2,el:2});const up=back(seg(t,.03,.16)),fs=tall?1.3:2.35,cx=tall?0:4.75,by=tall?-3.2:-1.0
  ;[FL,FR].forEach((f,i)=>{const sd=i?1:-1;f.visible=true;f.position.set(cx+sd*fs*.8,by-(1-up)*11+Math.sin(tm*1.6+i)*.05,.4);f.rotation.set(-.1,0,-sd*(.1+Math.sin(tm*1.1+i*2)*.02)-mouse.sx*.04);f.scale.set(sd*fs,fs,fs);const cu=spr('curl',tm-hand.at<.5?1:0,200,10);f.toes.forEach((q,j)=>{const w=Math.max(0,Math.sin(tm*3.4-j*.75-i*.9))*(.5+.5*Math.sin(tm*.7+i));q.rotation.x=w*.42+cu*.9;q.rotation.z=-(j-.9)*.13+(j-1.5)*-.05*Math.sin(tm*1.9+i)})})
  const ws=D.home,k=tall?1.02:1.98,X=tall?0:-4.2,top=tall?1.75:.95,rowY=j=>top-j*k*(tall?1.05:1.12),S=tall?.95:1.2
  // it leaves over your words
  const go=seg(t,.36,.8),hops=5,u=go*hops,hi=Math.floor(u),fr=u-hi,x0=X-(tall?3.4:8.5),x1=tall?4.6:12,stp=(x1-x0)/hops,sx=x0+stp*(hi+ease(clamp((fr-.18)/.82))),gnd=fr<.18||fr>.94
  ws.forEach((q,j)=>{const a=seg(t,.12+j*.07,.2+j*.07);if(a<=0)return;q.at(X,rowY(j)+(1-bounce(a))*11,0,k);q.L.forEach((l,i)=>{const lx=q.position.x+(l.x+l.w/2)*k,on=j==0&&go>0&&go<1&&gnd&&Math.abs(lx-sx)<S*1.35?1:0,z=spr('h'+j+i,on*.45+(a<1?-.12:0),230,8);l.p.scale.set(1+z*.12,1-z,1+z*.5);l.u.x=z*.4;l.p.position.x=l.x-z*.06*l.w})})
  if(go>0&&go<1){pose({x:sx,y:rowY(0)+k*(gnd?.62:.75)+arc(clamp((fr-.18)/.82))*(tall?.9:1.3),z:.5,s:S,ry:-14,rz:Math.sin(u*PI)*5,bend:0});parts(0,1)}
  wall.position.z=-1.2}

const SC=[walk,stomp,laceUp,pull,gum,cricket,puddle,apart,oneBox,home],LAST=9
/* the running order: when the colour slams, when things land */
const BG=[[0,'lilac'],[1,'teal'],[1.42,'lime',.5,.5,1],[2,'blue'],[2.665,'sun',.5,.5,1],[4,'mint'],[4.94,'brick',.5,.5,1],[6.0,'violet',.5,.9],[7,'aqua'],[8,'green'],[9,'lilac']]
const HITS=[[.39,.35,'step'],[.5,.4,'step'],[.61,.4,'step'],[.72,.3,'squeak'],[.8,.15,'squeak'],[.87,.15,'squeak'],[.94,.15,'squeak'],[1.42,2.2,'stomp'],[1.56,.2,'gum'],[1.72,.25,'step'],[1.79,.25,'step'],[1.86,.25,'step'],[2.35,.1,'zip'],[2.47,.5,'trip'],[2.665,1.5,'stomp'],[2.68,0,'zip'],[2.93,0,'zip'],[4.14,.7,'squeak'],[4.26,0,'gum'],[4.62,0,'gum'],[4.76,0,'zip'],[5.014,.6,'pop'],[5.1,0,'bat'],[5.17,1.8,'smash'],[5.425,.8,'splat'],[5.455,.8,'oye'],[5.63,0,'whirl'],[5.86,2,'splat'],[6.27,1.1,'splash'],[6.45,0,'drip'],[6.55,0,'drip'],[6.65,0,'drip'],[6.86,.3,'splash'],[7.05,.7,'squeak'],[7.2,1.5,'burst'],[7.655,1.7,'stomp'],[8.05,.9,'stomp'],[8.42,.9,'stomp'],[8.5,1,'burst'],[8.53,0,'paper'],[9.05,0,'squeak'],[9.16,.5,'step'],[9.23,.5,'step'],[9.3,.5,'step'],...[1,2,3,4].map(i=>[9.36+i*.088,.25,'squeak'])]
const cur={k:'lilac'};let wt=0;const FEETBG=0
function colour(s,d){let e=BG[0];for(const b of BG)if(s>=b[0])e=b;const k=e[1];if(wt>0){wt+=d;U.w.value=wt<.34?(wt/.34)**1.4:1;if(wt>.4){U.a.value.copy(U.b.value);U.w.value=0;wt=0}}
  if(k!=cur.k){if(wt>0){U.a.value.copy(U.b.value);wt=0;U.w.value=0}cur.k=k;U.b.value.copy(col(k));U.c.value.set(e[2]??.5,e[3]??.5);if(e[4]||first)U.a.value.copy(U.b.value);else wt=.001}}

/* camera */
function aim(){const az=(cs.az+mouse.sx*2.4*cs.mx)*rad,el=(cs.el-mouse.sy*1.7*cs.mx)*rad,Dd=cs.vh/2/TF,jy=shake*cs.vh*.05;cam.position.set(cs.x+Math.sin(az)*Math.cos(el)*Dd,cs.y+Math.sin(el)*Dd-jy,cs.z+Math.cos(az)*Math.cos(el)*Dd);cam.up.set(0,1,0);cam.lookAt(cs.x,cs.y-jy,cs.z);cam.rotateZ(cs.roll*rad);cam.aspect=asp;cam.near=.4;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const k=cs.vh/10,X=Math.max(6,W/2+3)*k,Y=8.5*k,c=sun.shadow.camera;sun.target.position.set(cs.x,cs.y,0);sun.position.set(cs.x-6*k,cs.y+9*k,16*k);if(Math.abs(c.right-X)>.02*k){Object.assign(c,{left:-X,right:X,top:Y,bottom:-Y,near:1*k,far:60*k});c.updateProjectionMatrix();sun.shadow.normalBias=.022*k}}

/* page plumbing */
const secs=$$('main section'),tops=[],lens=[],timed=$$('[data-a]').map(e=>({e,a:+e.dataset.a,b:+e.dataset.b,o:-1}));secs.forEach(q=>q.style.setProperty('--h',q.dataset.h))
let last=0,dirty=90,lastIn=performance.now(),extra=0,first=true
function read(){const y=scrollY;let i=0;while(i<LAST&&y>=tops[i+1])i++;sT=i+clamp((y-tops[i])/lens[i],0,.99999);extra=Math.max(0,y-tops[LAST]-lens[LAST]);gl.domElement.style.transform=extra?`translateY(${-extra}px)`:'';lastIn=performance.now();dirty=60}
function size(){w=innerWidth;h=gl.domElement.clientHeight||innerHeight;asp=w/h;const oW=W;W=10*asp;const was=tall;tall=asp<.85;gl.setPixelRatio(dpr);gl.setSize(w,h,false);buf.setSize(gl.domElement.width,gl.domElement.height);U.asp.value=asp;secs.forEach((q,i)=>{tops[i]=q.offsetTop;lens[i]=q.offsetHeight});lens[LAST]-=innerHeight
  if(was!==tall||Math.abs(oW-W)>.02){build();paint()}read()}
function paint(){const k=(5/TF-4)/(5/TF);glass.vw=W*k;glass.fit(W*k+1.4,10*k+1.4,tall?.25:1.1,tall?.3:-.2,tall)}
const at=v=>{const i=Math.min(LAST,Math.floor(v));return tops[i]+lens[i]*(v-i)},goto=v=>scrollTo(0,at(v));window.__go=goto;window.__st=()=>({s,sT,dpr,size:uk.textContent,say:say.textContent,calls:gl.info.render.calls,tris:gl.info.render.triangles})
$$('[data-go]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();goto(+a.dataset.go);if(e.detail)a.blur()}))

/* hands */
const snB=$('#snd');const showSnd=()=>{const on=snd.live();snB.textContent=on?'Sound on':'Sound off';snB.setAttribute('aria-pressed',on)}
snB.onclick=()=>{const was=snd.live();snd.unlock();snd.mute(was);showSnd();snd.play('squeak')}
const nd=e=>[e.clientX/w*2-1,1-e.clientY/h*2],world=(x,y,z)=>{V.set(x,y,.5).unproject(cam).sub(cam.position);const k=(z-cam.position.z)/V.z;return V.multiplyScalar(k).add(cam.position)}
let grab=null;const toy=()=>s>2.985&&s<3.97,tied=()=>s>2.72&&s<2.985
addEventListener('pointerdown',e=>{if(e.target.closest?.('a,button,footer'))return;snd.unlock();showSnd();lastIn=performance.now();dirty=200;const[x,y]=nd(e)
  if(toy()){const p=world(x,y,1.2);HAND.uG.value.set(p.x,p.y,1,tall?1.7:3);hand.on=hand.used=true;hand.auto=0;hand.tx=hand.ty=0;SP.hx&&(SP.hx.x=SP.hx.v=SP.hy.x=SP.hy.v=0);grab={k:'toy',x:p.x,y:p.y,id:e.pointerId};document.body.style.userSelect='none'}
  else if(tied()){grab={k:'lace',x:e.clientX,y:e.clientY,s0:Math.max(2.86,s),id:e.pointerId}}
  else if(s>9){hand.at=tm;kick(.3,'squeak')}
  else kick(.5,'squeak')},{passive:true})
addEventListener('pointermove',e=>{[mouse.x,mouse.y]=nd(e);mouse.on=e.pointerType!='touch';lastIn=performance.now();dirty=Math.max(dirty,30);if(!grab||grab.id!=e.pointerId)return
  if(grab.k=='toy'){const p=world(mouse.x,mouse.y,1.2);hand.tx=p.x-grab.x;hand.ty=p.y-grab.y}else{const d=Math.hypot(e.clientX-grab.x,e.clientY-grab.y);if(d>8&&(e.pointerType!='touch'||Math.abs(e.clientX-grab.x)>8))goto(Math.min(3.04,grab.s0+d/(h*.42)*.18))}},{passive:true})
const drop1=()=>{if(grab?.k=='toy'){hand.on=false;const m=Math.hypot(hand.tx,hand.ty);hand.tx=hand.ty=0;if(m>.3){snd.play('thwack');shv-=Math.min(6,m)}}grab=null;document.body.style.userSelect=''}
for(const n of['pointerup','pointercancel'])addEventListener(n,drop1,{passive:true})
document.addEventListener('pointerleave',()=>mouse.on=false)
/* keys: arrows pull the shoe in its scene when shift is held, X yanks it */
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;lastIn=performance.now();dirty=200;if(toy()&&/^[a-z]$/i.test(e.key)){snd.unlock();showSnd();const n=e.key.toLowerCase().charCodeAt(0)-97,a=n*2.4,p=tall?1.4:4.6;HAND.uG.value.set(Math.cos(a*1.7)*p,-1+Math.sin(a*1.3)*2,1,tall?1.7:3);hand.used=true;hand.on=true;hand.auto=0;hand.tx=Math.cos(a)*(tall?1.6:5);hand.ty=Math.sin(a)*4.4;clearTimeout(hand.to);hand.to=setTimeout(drop1K,260)}})
const drop1K=()=>{hand.on=false;hand.tx=hand.ty=0;snd.play('thwack');shv-=4}

lace.uS=(a,b)=>{lace.wide(a,b)}
function frame(now){requestAnimationFrame(frame);if(document.hidden||extra>h*.98){last=now;return}
  const idle=now-lastIn;if(idle>60000&&dirty<=0){last=now;return}
  if(idle>9000&&dirty<=0&&(frame.n=!frame.n))return
  dt=Math.min(.05,(now-last)/1000||.016);last=now;dirty--;tm+=dt;CLK.value=tm
  const pr=s;if(Math.abs(sT-s)>1.3||first)s=sT;else{s+=(sT-s)*(1-Math.exp(-dt*10));if(Math.abs(sT-s)<.0003)s=sT}
  if(Math.abs(s-pr)<1.2)for(const[a,k,n]of HITS)if(pr<a&&s>=a||pr>=a&&s<a)kick(k,n)
  shv+=(-shake*260-shv*15)*dt;shake+=shv*dt
  mouse.sx+=((mouse.on?mouse.x:0)-mouse.sx)*(1-Math.exp(-dt*4));mouse.sy+=((mouse.on?mouse.y:0)-mouse.sy)*(1-Math.exp(-dt*4))
  colour(s,dt);first=false;things.forEach(o=>o.visible=false);dyn.forEach(o=>o.visible=false);A.reset();wall.visible=true;wall.position.z=0;floor.visible=false;drop.begin();trip=0
  const i=Math.min(LAST,Math.floor(s)),t=s-i;SC[i](t);if(floor.visible)wall.visible=false;rubber();aim();drawSlap();drawUh();drop.end();drop.visible=drop.count>0
  /* sideways drags belong to the shoe, up and down still scrolls, so nobody gets stuck here */
  const ht=toy()||tied();if(ht!==frame.ht){frame.ht=ht;document.body.style.touchAction=ht?'pan-y pinch-zoom':''}
  if(trip!=frame.tr){frame.tr=trip;root.style.setProperty('--trip',(trip*78).toFixed(1)+'deg')}
  for(const o of timed){const v=clamp(Math.min((s-o.a)*40,(o.b-s)*40));if(v!=o.o){o.o=v;o.e.style.opacity=v;o.e.style.visibility=v>.01?'visible':'hidden'}}
  gl.setRenderTarget(buf);gl.render(scene,cam);window.__tri=gl.info.render.triangles;gl.setRenderTarget(null);gl.render(cpS,cam);tune();window.__fr=(window.__fr||0)+1}
/* drop resolution before dropping frames */
let acc=0,cnt=0,slowN=0;function tune(){if(dt>=.05)return;acc+=dt;if(++cnt<50)return;const ms=acc/cnt*1000;acc=cnt=0;if(ms>20.5&&performance.now()-lastIn<6000){if(++slowN>1&&dpr>.8){dpr=Math.max(.8,dpr*.86);slowN=0;size()}}else slowN=0}
addEventListener('scroll',read,{passive:true});let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,coarse?180:60)});document.fonts?.load('20px Gasoek').then(()=>paint())
size();s=sT;requestAnimationFrame(frame)
}
