/* the shoe: my own design. A low-top court shoe on a real last: leather vamp and quarters, suede mudguard and
   counter, padded collar and tongue, metal eyelets, flat cotton laces, a stitched cupsole on a gum outsole.
   Ten centimetres is one unit. Heel at x=-1.5, toe at x=1.55, the ground is y=0. The arrow on its side points backwards. */
import * as T from 'three'
import {skin,curve,join,sew,polyD,lineD,textD,textW,clamp,lerp,sst,seg,hs,PI} from './geo.js'
import {C,mat,depthOf,shoeU} from './mat.js'
const NU=480,V3=T.Vector3
/* twenty stations round the last. foot of the upper: x, z | top edge: x, y, z | how the side curves between */
const ST=[ // Ax, Az lateral, Az medial, Dx, Dy, Dz, y1, b1, y2, b2
 [-1.42,0,0,-1.375,1.03,0,.52,.075,.86,1.3],[-1.33,.205,-.2,-1.31,1.01,.12,.52,.065,.84,.95],[-1.06,.33,-.32,-1.1,.915,.215,.50,.05,.76,.8],[-.72,.36,-.33,-.82,.835,.252,.50,.045,.70,.8],
 [-.34,.365,-.3,-.53,.865,.238,.50,.04,.74,.85],[.05,.395,-.31,-.31,1.0,.172,.55,.035,.85,.72],[.47,.46,-.41,-.02,.905,.128,.57,.03,.83,.66],[.86,.505,-.475,.25,.80,.108,.56,.035,.775,.62],
 [1.2,.42,-.41,.44,.727,.08,.585,.045,.75,.66],[1.41,.225,-.25,.53,.695,.042,.585,.045,.722,.72],[1.485,-.015,-.015,.55,.688,0,.59,.04,.722,.76]]
const full=f=>[...ST.map(s=>f(s,1)),...ST.slice(1,10).reverse().map(s=>f(s,-1))]
export const LINE=curve(full((s,k)=>[s[0],k>0?s[1]:s[2]]),NU,true),LOOP=curve(full((s,k)=>[s[3],s[4],s[5]*k]),NU,true)
const HOW=curve(full(s=>[s[6],s[7],s[8],s[9]]),NU,true)
const OUT=LINE.map((p,i)=>{const a=LINE[(i+NU-1)%NU],b=LINE[(i+1)%NU],x=b[1]-a[1],z=-(b[0]-a[0]),l=Math.hypot(x,z);return[-x/l*-1,-z/l*-1].map(v=>-v)})
const LEN=[0];for(let i=1;i<=NU;i++){const a=LINE[i-1],b=LINE[i%NU];LEN.push(LEN[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1]))}
const at2=(A,u)=>{const f=((u%1)+1)%1*NU,i=Math.floor(f)%NU,t=f-Math.floor(f),a=A[i],b=A[(i+1)%NU];return a.map((v,k)=>lerp(v,b[k],t))}
const arcL=u=>{u=clamp(u);if(u>.5)u=1-u;const f=u*NU,i=Math.min(NU-1,Math.floor(f));return lerp(LEN[i],LEN[i+1],f-i)}
export const y0=x=>.13*sst(.62,1.9,x)*1.5,yt=x=>y0(x)+lerp(.315,.248,sst(-1.1,.5,x))+.02*sst(1,1.5,x)
/* a point of the upper: u round the shoe, v from the sole to the top edge */
export function S(u,v,off=0){const a=at2(LINE,u),b=at2(LOOP,u),o=at2(OUT,u),h=at2(HOW,u),y=yt(a[0])-.12
  const A=[a[0],y,a[1]],c1=[a[0]+o[0]*h[1],h[0]+y0(a[0])*.6,a[1]+o[1]*h[1]],c2=[lerp(b[0],a[0],h[3]),h[2],lerp(b[2],a[1],h[3])]
  const w=1-v,k=[w*w*w,3*w*w*v,3*w*v*v,v*v*v];return[A[0]*k[0]+c1[0]*k[1]+c2[0]*k[2]+b[0]*k[3]+o[0]*off,A[1]*k[0]+c1[1]*k[1]+c2[1]*k[2]+b[1]*k[3]+off*.35*v,A[2]*k[0]+c1[2]*k[1]+c2[2]*k[2]+b[2]*k[3]+o[1]*off]}
const rim=off=>LINE.flatMap((p,i)=>[p[0]+OUT[i][0]*off,p[1]+OUT[i][1]*off]),R1=rim(-.03),R2=rim(.082)
export const soleD=(x,z)=>polyD([R2],x,z)
/* the tread: lugs round the rim, a pivot circle under the ball, herringbone, and a word. Read it before it lands. */
const LT='OOPS.',LH=.47,LW=textW(LT)*LH,SK=.0
export function treadD(x,z){const o=soleD(x,z);if(o<=0)return o;const l=textD(LT,(x+LW/2+.03)/LH,(z+LH/2+.0)/LH)*LH
  const n=Math.sin(x*21+Math.sign(z)*1.2),rimL=Math.min(o-.018,.108-o,(n+.72)*.05)
  const inb=o-.135,zz=((x*8+Math.abs(((z*3.4)%1+1)%1-.5)*1.5)%1+1)%1,che=Math.min((.3-Math.abs(zz-.5))*.12,inb,-l-.035)
  return Math.max(rimL,che,l)}
/* flat woven tape along any path. up: which way its face looks at each point */
export function ribbon(P,w,t,ups,o={}){const n=P.length,seg=12,pos=[],ex=[],ix=[],a=new V3,s=new V3,k=new V3,U=new V3;let L=0
  P.forEach((p,i)=>{const q=P[Math.max(0,i-1)],r=P[Math.min(n-1,i+1)];if(i)L+=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);U.fromArray(typeof ups[0]=='number'?ups:ups[Math.min(ups.length-1,i)]);a.set(r[0]-q[0],r[1]-q[1],r[2]-q[2]).normalize();s.crossVectors(a,U);if(s.length()<.05)s.set(0,0,1);s.normalize();k.crossVectors(s,a)
    const e=o.w?o.w(i/(n-1)):1;for(let j=0;j<=seg;j++){const f=j/seg*2*PI,c=Math.cos(f),d=Math.sin(f),x=Math.sign(c)*Math.abs(c)**.55*w*e,y=Math.sign(d)*Math.abs(d)**.75*t;pos.push(p[0]+s.x*x+k.x*y,p[1]+s.y*x+k.y*y,p[2]+s.z*x+k.z*y);ex.push(0,0,L/(w*2),(x/(w*2)+.5)+(d<0?1:0))}})
  for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const p=i*(seg+1)+j,q=p+1;ix.push(p,p+seg+1,q,q,p+seg+1,q+seg+1)}
  for(const z of[0,(n-1)*(seg+1)])for(let j=1;j<seg-1;j++)z?ix.push(z,z+j+1,z+j):ix.push(z,z+j,z+j+1)
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('ex',new T.Float32BufferAttribute(ex,4));g.setIndex(ix);g.computeVertexNormals();return g}
/* plaited cotton, seen up close: two sets of flat strands crossing in a V */
export const COTTON=`{vec2 q=vec2(vEx.z*7.,fract(vEx.w));float a=abs(q.y-.5)*2.;float s=q.y<.5?1.:-1.;float r=q.y*8.;float id=floor(r);float f=fract(r);float d=fract(q.x+(mod(id,2.)<.5?f:1.-f)*.62+id*.5);
 float h=sqrt(max(0.,1.-pow(abs(f-.5)*2.,2.)))*smoothstep(0.,.22,d)*smoothstep(1.,.78,d);float y=vn(vec2(q.x*9.+f*5.,r*7.));float fz=clamp(1.6-fwidth(q.x+r)*1.6,0.,1.);h=mix(.75,h,fz);diffuseColor.rgb*=.56+.38*h+.12*y;diffuseColor.rgb*=1.-.16*smoothstep(.86,1.,a);bmp=(h*.0022+y*.0005)*BK*fz;fuzz=.35;rgh=.3;}`
export const cotton=()=>[['weave'],COTTON]
/* a metal eyelet: rolled rim, barrel going in */
export function eyelet(r){return new T.LatheGeometry([[.46,-.5],[.5,-.1],[.56,.16],[.72,.3],[.9,.24],[1,.02],[1,-.06]].map(p=>new T.Vector2(p[0]*r,p[1]*r)).reverse(),30).rotateX(PI/2)}
const place=(g,p,n)=>g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0,0,1),new V3(...n).normalize())).translate(...p)

let G=null
function build(){
  const g={},NV=96,grid=new Map,Sg=(u,v)=>{const k=Math.round(u*NU)%NU+NU*Math.round(v*NV);let r=grid.get(k);if(!r)grid.set(k,r=S(u,v));return r}
  const sheet=(f,o={})=>skin(NU,NV,Sg,f,{closed:true,thick:.019,round:.012,lift:.014,...o}),st=(inset=.028)=>({inset,step:.040,r:.0050})
  const h=p=>p[1]-yt(p[0])
  // panel outlines, all as "how far inside am I"
  const fToe=p=>Math.min(lerp(.0,.185,sst(.12,1.25,p[0]))-h(p),p[0]-.18),fHeel=p=>Math.min(-(p[0]+.70+.62*(p[1]-.36)+.35*Math.max(0,p[1]-.62)),9),fTab=p=>Math.min(.115-Math.abs(p[2])-.0*p[1],-p[0]-1,p[1]-.62)
  const TH=LOOP.filter((_,i)=>i/NU*20>=5&&i/NU*20<=15).filter((_,i)=>i%3==0),TE=TH.slice(1).map((b,i)=>{const a=TH[i],e=b.map((v,k)=>v-a[k]);return[a,e,e[0]**2+e[1]**2+e[2]**2]}),thD=p=>{let m=9;for(const[a,e,l]of TE){const t=clamp(((p[0]-a[0])*e[0]+(p[1]-a[1])*e[1]+(p[2]-a[2])*e[2])/l);m=Math.min(m,Math.hypot(p[0]-a[0]-e[0]*t,p[1]-a[1]-e[1]*t,p[2]-a[2]-e[2]*t))}return m},smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},fStay=(p,u,v)=>{const k=u*20,a=k>10?20-k:k;return v<.4||a<3.8?-1:.142-thD(p)},fQ=(p,u)=>.34+.22*(p[1]-.25)+1.1*Math.max(0,p[1]-.42)**2-p[0]
  const TIP=[[-.70,.47,-.43,.60,-.43,.34]],AR=curve([[-.12,.735],[.03,.735],[.14,.70],[.195,.605],[.14,.512],[.03,.475],[-.12,.47],[-.42,.47]],40,false),fArrow=p=>{if(Math.abs(p[2])<.12)return-1;const x=p[0],y=p[1],l=.043-lineD(AR,x,y),t=polyD(TIP,x,y);return Math.max(l,t)}
  const near=(d,w=.045)=>d>0?0:.42*(1-sst(0,w,-d)) // the soft dark line where one layer sits on another
  g.shell=skin(NU,NV,Sg,null,{closed:true,thick:0,lift:0,wall:0,occ:(p,u,v)=>Math.max(near(fToe(p)),near(fQ(p,u)),.55*(1-sst(-.01,.05,h(p))))})
  g.quarter=sheet((p,u,v)=>fQ(p,u),{lift:0,thick:.018,round:.01,stitch:{...st(.026)},occ:(p,u,v)=>Math.max(near(fToe(p)),near(fHeel(p)),near(fArrow(p),.03),near(fStay(p,u,v)),.55*(1-sst(-.01,.05,h(p))))})
  g.lining=skin(NU,40,(u,v)=>S(u,.04+v*.95,-.045-.02*v),null,{closed:true,thick:0,lift:0,wall:0,flip:true,occ:(p,u,v)=>.75*(1-v)})
  g.toe=sheet((p,u,v)=>v>.985?-1:fToe(p),{stitch:st(),occ:p=>.5*(1-sst(-.01,.045,h(p)))})
  g.heel=sheet(p=>fHeel(p),{stitch:st(),occ:p=>Math.max(near(fTab(p)),.5*(1-sst(-.01,.045,h(p))))})
  g.tab=sheet(p=>fTab(p),{lift:.03,stitch:st(.022)})
  g.stay=sheet(fStay,{stitch:st(.024),lift:.016,thick:.02})
  g.arrow=sheet(fArrow,{lift:.016,thick:.018,stitch:{inset:.0145,step:.034,r:.0045}})
  // padded collar, a soft roll of leather over foam, with the seam that holds it
  {const n=150,m=20,pos=[],ix=[],ex=[];const seam=[];for(let i=0;i<=n;i++){const u=lerp(-.252,.252,i/n),p=at2(LOOP,u),a=at2(LOOP,u-.004),b=at2(LOOP,u+.004),t=new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),o=new V3().crossVectors(new V3(0,1,0),t).normalize(),up=new V3().crossVectors(t,o),e=sst(0,.06,Math.min(i,n-i)/n)
     for(let j=0;j<=m;j++){const f=j/m*2*PI,cx=-Math.cos(f)*(.047)*lerp(.55,1,e),cy=Math.sin(f)*(Math.sin(f)>0?.036:.10)*lerp(.6,1,e),k=o.dot(new V3(p[0]+.7,0,p[2]))>0?1:-1;pos.push(p[0]+o.x*k*(cx-.028)+up.x*(cy-.022),p[1]+o.y*k*(cx-.028)+up.y*(cy-.022),p[2]+o.z*k*(cx-.028)+up.z*(cy-.022));ex.push(.5,Math.sin(f)<-.55?.3:0,0,0)}}
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+1;ix.push(a,b,a+m+1,b,b+m+1,a+m+1)}
   const c=new T.BufferGeometry;c.setAttribute('position',new T.Float32BufferAttribute(pos,3));c.setAttribute('ex',new T.Float32BufferAttribute(ex,4));c.setIndex(ix);c.computeVertexNormals();fixOut(c);g.collar=c}
  // cupsole: a rubber dish the upper is sewn into
  const PR=[[.058,.0],[.074,.03],[.082,.10],[.082,.55],[.080,.80],[.074,.92],[.062,.985],[.04,1.0],[.012,.995],[-.02,.97],[-.026,.9],[-.026,.35]],pr=curve(PR,61,false),yb=x=>y0(x)+.045
  const wall=(u,v)=>{const p=at2(LINE,u),o=at2(OUT,u),k=pr[Math.round(v*60)],gr=v>.2&&v<.72?.007*Math.exp(-(((k[1]-.80)/.035)**2)):0,off=k[0]-gr;return[p[0]+o[0]*off,lerp(yb(p[0]),yt(p[0]),k[1]),p[1]+o[1]*off]},suv=(p,u,v)=>[arcL(u),pr[Math.round(v*60)][1]]
  const plate=(y,off,flip)=>skin(120,50,(u,v)=>{const x=lerp(-1.65,1.7,u);return[x,y(x),lerp(.72,-.72,v)]},p=>polyD([R1],p[0],p[2])-off,{thick:0,lift:0,wall:0,flip,occ:()=>.35})
  g.mid=join([skin(NU,60,wall,null,{closed:true,thick:0,lift:0,wall:0,uv:suv}),plate(x=>y0(x)+.13,-.01,false)])
  {const L=[],kk=.80;for(let i=0;i<=NU;i++){const u=(i%NU)/NU,p=at2(LINE,u),o=at2(OUT,u);L.push([[p[0]+o[0]*.0745,lerp(yb(p[0]),yt(p[0]),kk),p[1]+o[1]*.0745],[o[0],0,o[1]]])}g.welt=join(sew(L,.056,.0066))}
  g.stripe=skin(NU,60,wall,(p,u,v)=>v>.6?-1:(.034-Math.abs(pr[Math.round(v*60)][1]-.60))*.3,{closed:true,thick:.006,round:.004,lift:.001,wall:.01})
  // gum outsole: a slab that shows as a line round the edge and climbs the toe
  const PO=curve([[.03,0],[.066,.0],[.090,.012],[.0965,.05],[.0965,.5],[.0965,.9],[.092,.98],[.076,1.]],25,false),top=x=>.066+.13*sst(1.2,1.54,x),bot=x=>y0(x)+.012
  const side=(u,v)=>{const p=at2(LINE,u),o=at2(OUT,u),k=PO[Math.round(v*24)];return[p[0]+o[0]*k[0],bot(p[0])+(y0(p[0])*0+top(p[0]))*k[1],p[1]+o[1]*k[0]]}
  g.out=skin(NU,24,side,null,{closed:true,thick:0,lift:0,wall:0,uv:(p,u,v)=>[arcL(u),v],occ:(p,u,v)=>.35*(1-sst(0,.2,v))})
  const flat=(u,v)=>{const x=lerp(-1.72,1.72,u),z=lerp(-.72,.72,v);return[x,y0(clamp(x,-1.6,1.62))+.024,z]}
  g.base=skin(130,56,flat,p=>soleD(p[0],p[2])-.004,{thick:0,lift:0,wall:.0,round:0,occ:p=>.45})
  g.tread=skin(430,180,flat,p=>treadD(p[0],p[2]),{thick:.006,lift:.034,round:.006,wall:.044})
  g.insole=skin(110,46,(u,v)=>{const x=lerp(-1.55,1.6,u),z=lerp(.62,-.62,v),d=polyD([R1],x,z);return[x,y0(x)+.21+.05*(1-sst(0,.12,d))*sst(.6,-.3,x),z]},p=>polyD([R1],p[0],p[2])-.03,{thick:.02,round:.02,lift:.02,wall:.055})
  g.board=skin(110,46,(u,v)=>{const x=lerp(-1.55,1.6,u);return[x,yt(x)-.115,lerp(-.62,.62,v)]},p=>polyD([R1],p[0],p[2])-.0,{thick:0,lift:0,wall:0,stitch:{inset:.05,step:.05,r:.008}})
  // padded tongue: leather face, knit back, bound edge
  const tc=curve([[.70,.60],[.50,.685],[.28,.79],[.02,.90],[-.22,1.005],[-.40,1.115],[-.50,1.24],[-.545,1.33]],61,false),tw=v=>lerp(.13,.262,sst(.15,.9,v)),TL=1.5
  const tg=(s,off)=>(u,v)=>{const i=Math.round(v*60),p=tc[i],a=tc[Math.max(0,i-1)],b=tc[Math.min(60,i+1)],q=(1-2*u)*s,l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l,dr=q*q*lerp(.05,.12,v)-off;return[p[0]-nx*dr*1.,p[1]-ny*dr,q*tw(v)]}
  const tf=(p,u,v)=>{const w=tw(v),x=Math.abs(1-2*u)*w,r=.12,dy=(1-v)*TL,qx=x-(w-r),qy=r-dy;return qx>0&&qy>0?r-Math.hypot(qx,qy):Math.min(w-x,dy)}
  g.tongue=skin(44,60,tg(1,0),tf,{thick:.038,round:.05,lift:.004,wall:.02,stitch:{inset:.045,step:.040,r:.0052,keep:p=>p[0]<-.1}})
  g.tback=skin(44,60,tg(-1,0),tf,{thick:.03,round:.05,lift:.0,wall:0})
  const lb=(p,u,v)=>{const x=Math.abs(1-2*u)*tw(v),y=Math.abs(v-.845)*TL;return Math.min(.135-x,.082-y)},ly=(p,u,v)=>textD('NO.',(-(1-2*u)*tw(v)+textW('NO.')*.082/2)/-.082*-1,((v-.845)*TL+.041)/.082)*.082
  g.label=skin(90,150,(u,v)=>{const i=v*60,k=Math.floor(Math.min(59,i)),f=i-k,A=tg(1,.044)(u,k/60),B=tg(1,.044)(u,(k+1)/60);return A.map((z,c)=>lerp(z,B[c],f))},lb,{thick:.006,round:.004,lift:0,wall:.02,stitch:{inset:.012,step:.024,r:.0042}})
  g.word=skin(180,300,(u,v)=>{const vv=lerp(.78,.91,v),uu=lerp(.2,.8,u),i=vv*60,k=Math.floor(i),f=i-k,A=tg(1,.051)(uu,k/60),B=tg(1,.051)(uu,(k+1)/60);return A.map((z,c)=>lerp(z,B[c],f))},(p,u,v)=>{const uu=lerp(.2,.8,u),vv=lerp(.78,.91,v),x=-(1-2*uu)*tw(vv),y=(vv-.845)*TL,L=.088;return textD('NO.',(x+textW('NO.')*L/2)/L,(y+L/2)/L)*L},{thick:.004,round:.004,lift:0,wall:.006})
  // eyelets, and the lace that goes through them
  const row=[5.28,5.95,6.68,7.38,8.05,8.7].map(k=>k/20),E=[],H=[],L=[],nrm=(u,v)=>{const p=S(u,v),a=S(u+.004,v),b=S(u,v-.02),n=new V3().crossVectors(new V3(a[0]-p[0],a[1]-p[1],a[2]-p[2]),new V3(p[0]-b[0],p[1]-b[1],p[2]-b[2])).normalize();if(n.y<0)n.negate();return n.toArray()}
  const vE=u=>{let v=1;const b=S(u,1);while(v>.5){const p=S(u,v);if(Math.hypot(p[0]-b[0],p[1]-b[1],p[2]-b[2])>.066)break;v-=.004}return v}
  const eye=u=>{const v=vE(u),n=nrm(u,v),p=S(u,v),q=p.map((c,k)=>c+n[k]*.036);E.push(place(eyelet(.031),q,n));H.push(place(new T.CircleGeometry(.0165,18),p.map((c,k)=>c+n[k]*.0365),n));const e=S(u,1);return{p:q,n,e}}
  const eL=row.map(u=>eye(u)),eR=row.map(u=>eye(1-u)),add=(a,n,k)=>a.map((c,i)=>c+n[i]*k),lw=.036,lt=.0085,ty=x=>{let b=tc[0];for(const p of tc)if(Math.abs(p[0]-x)<Math.abs(b[0]-x))b=p;return b[1]}
  // out of one hole, over the edge, across the tongue, and under the other side
  const cross=(a,b,hi)=>{const mx=(a.p[0]+b.p[0])/2,A0=add(a.p,a.n,-.02),A1=add(a.p,a.n,.022),A2=add(a.e,a.n,.045),B2=add(b.e,b.n,.0),P=[A0,A1,A2,[lerp(A2[0],B2[0],.5),Math.max(ty(mx)+.062+hi,(A2[1]+B2[1])/2+.012),0],[lerp(B2[0],A2[0],.16),B2[1]+.018,B2[2]*.84],[B2[0],B2[1]-.02,B2[2]*1.05]];return ribbon(curve(P,30,false),lw,lt,[.42,1,0])}
  {const a=eL[5],b=eR[5],o=[];const P=[add(a.p,a.n,-.02),add(a.p,a.n,.022),add(a.e,a.n,.04),[a.e[0],ty(a.e[0])+.072,0],add(b.e,b.n,.04),add(b.p,b.n,.022),add(b.p,b.n,-.02)];L.push(ribbon(curve(P,34,false),lw,lt,[.42,1,0]))}
  for(let i=5;i>0;i--){L.push(cross(eL[i],eR[i-1],i%2?.016:0));L.push(cross(eR[i],eL[i-1],i%2?0:.016))}
  // the bow: two loops, two ends, and the wrap that makes the knot
  const K=[eL[0].p[0]+.0,ty(eL[0].p[0])+.105,0]
  for(const s of[1,-1]){const e=s>0?eL[0]:eR[0];L.push(ribbon(curve([add(e.p,e.n,-.02),add(e.p,e.n,.022),[lerp(e.p[0],K[0],.5),lerp(e.p[1],K[1],.6)+.02,e.p[2]*.5],[K[0],K[1],0]],18,false),lw,lt,[.3,1,0]))
    const lp=curve([[K[0],K[1],0],[K[0]+.05,K[1]+.055,.10*s],[K[0]+.115,K[1]+.03,.24*s],[K[0]+.18,K[1]-.10,.36*s],[K[0]+.235,K[1]-.205,.385*s],[K[0]+.235,K[1]-.215,.335*s],[K[0]+.17,K[1]-.12,.235*s],[K[0]+.07,K[1]-.01,.10*s],[K[0],K[1]-.0,0]],56,false)
    L.push(ribbon(lp,lw,lt,lp.map((_,i)=>{const t=i/55;return[.45*(1-2*sst(.42,.6,t)),1-2*sst(.42,.6,t),s*.35*(1-2*sst(.42,.6,t))]}),{w:t=>lerp(.72,1,sst(0,.12,Math.min(t,1-t)))}))
    const en=curve([[K[0],K[1]-.005,0],[K[0]+.07,K[1]-.0,.07*s],[K[0]+.21,K[1]-.09,.165*s],[K[0]+.33,K[1]-.2,.29*s],[K[0]+.40,K[1]-.34,.40*s],[K[0]+.43,K[1]-.47,.455*s]],40,false);L.push(ribbon(en,lw,lt,[.5,.75,s*.55],{w:t=>t>.93?.72:lerp(.75,1,sst(0,.12,t))}))
    const z=en[39],y=en[35],d=new V3(z[0]-y[0],z[1]-y[1],z[2]-y[2]).normalize(),tp=new T.CapsuleGeometry(.0145,.10,4,12).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0,1,0),d)).translate(z[0]+d.x*.035,z[1]+d.y*.035,z[2]+d.z*.035);(g.tips??=[]).push(tp)}
  {const wr=[];for(let i=0;i<=20;i++){const f=i/20*2*PI;wr.push([K[0]+.012+Math.cos(f)*.040,K[1]+Math.sin(f)*.036,.012*Math.sin(f)])}L.push(ribbon(wr,.040,.010,wr.map(p=>[p[0]-K[0]-.012,p[1]-K[1],0])))}
  g.lace=join(L);g.eyes=join(E);g.holes=join(H);g.tips=join(g.tips)
  return g}
/* make a closed tube face outwards whichever way it was wound */
function fixOut(g){const p=g.attributes.position,ix=g.index.array;let v=0;for(let i=0;i<ix.length;i+=3){const[a,b,c]=[ix[i],ix[i+1],ix[i+2]];const A=[p.getX(a),p.getY(a),p.getZ(a)],B=[p.getX(b),p.getY(b),p.getZ(b)],D=[p.getX(c),p.getY(c),p.getZ(c)];v+=A[0]*(B[1]*D[2]-B[2]*D[1])+A[1]*(B[2]*D[0]-B[0]*D[2])+A[2]*(B[0]*D[1]-B[1]*D[0])}if(v<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.computeVertexNormals()}}

/* vamp details: punched holes over the toes and the creases a foot makes */
const VAMP=`{vec2 q=vLP.xz;float top=smoothstep(.5,.62,vLP.y)*step(.6,vLN.y);vec2 g=q/vec2(.058,.05);float od=.5*mod(floor(g.y),2.);g.x+=od;vec2 hc=(floor(g)+.5-vec2(od,0.))*vec2(.058,.05);float in1=step(.80,hc.x)*step(hc.x,1.17)*step(abs(hc.y+.01),mix(.262,.13,clamp((hc.x-.80)/.37,0.,1.)));float r=length((fract(g)-.5)*vec2(.058,.05));float hole=in1*top*(1.-smoothstep(.0085,.0105,r));diffuseColor.rgb*=1.-.88*hole;diffuseColor.rgb*=1.-.16*in1*top*(1.-smoothstep(.010,.017,r));rgh+=hole*.4;}
 {float z=vLP.z,x=vLP.x+.10*z*z+.018*vn(vec2(z*6.,2.));float m=smoothstep(.52,.62,vLP.x)*smoothstep(.86,.74,vLP.x)*step(.0,vLN.y);float c=0.;for(int i=0;i<4;i++){float k=float(i);float x0=.60+.058*k+.02*sin(k*7.+z*(3.+k));float w=.0065+.003*k*.5;c+=exp(-pow((x-x0)/w,2.))*(.5+.5*vn(vec2(z*5.+k*3.,k)))*smoothstep(.46,.2,abs(z+.04*sin(k*4.)));}bmp-=.0042*c*m;diffuseColor.rgb*=1.-.10*c*m;}`
/* cupsole wall: knurled toe and heel, scuffs low down where the street gets it */
const CUP=`{float u=vEx.z,k=vEx.w,x=vLP.x;float kn=(smoothstep(.98,1.06,x)+smoothstep(-1.12,-1.2,x))*step(.12,k)*step(k,.50);float r=.5+.5*cos(u*6.2832*34.);float r2=.5+.5*cos(k*6.2832*7.);bmp+=.0055*kn*sqrt(r*r2);diffuseColor.rgb*=1.-.20*kn*(1.-sqrt(r*r2));float gr=exp(-pow((k-.80)/.045,2.))*step(0.,k-.3);diffuseColor.rgb*=1.-.14*gr;
 float d=smoothstep(.55,.0,k)*smoothstep(.42,.75,fb(vec2(u*5.,k*3.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.30,.23),.22*d);}`
const GUM=`{diffuseColor.rgb*=.92+.16*vn(vLP.xz*3.);glow=.05;}`

export const PARTS=['base','tread','out','mid','stripe','insole','shell','lining','toe','heel','arrow','stay','collar','eyes','tongue','lace']
export function shoe(col={}){
  G??=build();const k={leather:C.bone,suede:C.green,gum:C.gum,cup:'#efe9dc',lace:'#f3ede0',thread:'#f5efe2',lining:'#c9b99c',...col}
  const u=shoeU(),g=new T.Group,D={SHOE:1},dm=depthOf(u,D),parts={},A=T.DoubleSide;g.u=u;g.parts=parts;for(const n of PARTS){const p=parts[n]=new T.Group;p.name=n;g.add(p)}
  const add=(to,geo,color,kd,rough,o={},cast=true)=>{const{extra='',ST,BK,...r}=o,m=new T.Mesh(geo,mat(color,kd,{u,defs:{...D,...(ST?{ST}:{}),...(BK?{BK}:{})},extra,roughness:rough,...r}));m.castShadow=cast;m.receiveShadow=true;m.customDepthMaterial=dm;m.frustumCulled=false;parts[to].add(m);return m}
  const seam=(to,geo,c=k.thread)=>geo.seam&&add(to,geo.seam,c,'thread',.6,{},false)
  add('shell',G.shell,k.leather,'leather',.44,{extra:VAMP});add('shell',G.quarter,k.leather,'leather',.44,{ST:'.026'});seam('shell',G.quarter);add('shell',G.board,'#d8c7a5','lining',.9,{side:A});G.board.seam&&add('shell',G.board.seam,k.thread,'thread',.7,{},false)
  add('lining',G.lining,k.lining,'lining',.9,{},false)
  add('toe',G.toe,k.suede,'suede',.86,{ST:'.028'});seam('toe',G.toe);add('heel',G.heel,k.suede,'suede',.86,{ST:'.028'});seam('heel',G.heel);add('heel',G.tab,k.leather,'leather',.44,{ST:'.022'});seam('heel',G.tab)
  add('stay',G.stay,k.leather,'leather',.42,{ST:'.024'});seam('stay',G.stay);add('arrow',G.arrow,k.suede,'suede',.86,{ST:'.0145'});seam('arrow',G.arrow)
  add('collar',G.collar,k.leather,'leather',.46);add('eyes',G.eyes,'#f2ece0','rubber',.24,{metalness:1});add('eyes',G.holes,'#14100c','plain',.9,{},false)
  add('mid',G.mid,k.cup,'rubber',.56,{extra:CUP});add('mid',G.welt,k.thread,'thread',.6,{},false);add('stripe',G.stripe,k.suede,'rubber',.5)
  add('out',G.out,k.gum,'rubber',.5,{extra:GUM});add('base',G.base,k.gum,'rubber',.55,{extra:GUM});add('tread',G.tread,k.gum,'rubber',.5,{extra:GUM});add('insole',G.insole,'#c9a878','lining',.9)
  add('tongue',G.tongue,k.leather,'leather',.46,{ST:'.045'});seam('tongue',G.tongue);add('tongue',G.tback,k.lining,'lining',.9);add('tongue',G.label,k.suede,'rubber',.75);seam('tongue',G.label);add('tongue',G.word,k.lace,'rubber',.7)
  add('lace',G.lace,k.lace,cotton(),.75,{BK:'1.'});add('lace',G.tips,'#e9e3d6','rubber',.2,{transparent:false})
  g.reset=()=>{for(const n in parts){const p=parts[n];p.position.set(0,0,0);p.rotation.set(0,0,0);p.scale.setScalar(1);p.visible=true}u.uBend.value.set(0,0,0,0)}
  return g}
