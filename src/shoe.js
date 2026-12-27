/* the shoe: my own drawing. Heel at x=-1.5, toe at x=1.5, the foot goes in from the top.
   The arrow on its side points backwards, because of course it does. */
import * as T from 'three'
import {skin,curve,join,polyD,lineD,textD,textW,clamp,lerp,sst,PI} from './geo.js'
import {C,mat,depthOf,shoeU} from './mat.js'
const NU=300
const B0=[[-1.5,0],[-1.42,.28],[-1.08,.43],[-.5,.42],[.1,.45],[.65,.56],[1.12,.52],[1.43,.34],[1.56,.0],[1.44,-.3],[1.12,-.47],[.65,-.55],[.1,-.42],[-.5,-.37],[-1.08,-.41],[-1.42,-.27]]
const top=[[-1.4,1.02,0],[-1.33,.99,.17],[-1.1,.89,.28],[-.72,.82,.31],[-.28,.98,.255],[.14,.83,.19],[.42,.72,.155],[.57,.665,.105],[.61,.65,0]]
const B1=[...top,...top.slice(1,8).reverse().map(p=>[p[0],p[1],-p[2]])]
export const LINE=curve(B0,NU,true),LOOP=curve(B1,NU,true)
const OUT=LINE.map((p,i)=>{const a=LINE[(i+NU-1)%NU],b=LINE[(i+1)%NU],x=b[1]-a[1],z=-(b[0]-a[0]),l=Math.hypot(x,z);return[-x/l,-z/l]})
export const y0=x=>.2*sst(.55,1.7,x),TH=x=>lerp(.5,.33,sst(-.9,.7,x)),yb=x=>y0(x)-TH(x)+.1*sst(-1.1,-1.65,x)
const at2=(A,u)=>{const f=((u%1)+1)%1*NU,i=Math.floor(f)%NU,t=f-Math.floor(f),a=A[i],b=A[(i+1)%NU];return a.map((v,k)=>lerp(v,b[k],t))}
/* one point of the upper: u round the shoe, v from the sole to the opening */
export function S(u,v,off=0){const a=at2(LINE,u),b=at2(LOOP,u),o=at2(OUT,u),ya=y0(a[0])-.02,dx=a[0]-b[0],dz=a[1]-b[2],H=b[1]-ya
  const A=[a[0]+o[0]*(off-.01),ya,a[1]+o[1]*(off-.01)],D=[b[0]+o[0]*off*.6,b[1]+off*.6,b[2]+o[1]*off*.6],c1=[A[0]+o[0]*.05,ya+H*(.52+.2*sst(.8,1.4,a[0]))+off*.5,A[2]+o[1]*.05],c2=[D[0]+dx*.62,D[1]+.02,D[2]+dz*.62]
  const w=1-v,k=[w*w*w,3*w*w*v,3*w*v*v,v*v*v];return[0,1,2].map(i=>A[i]*k[0]+c1[i]*k[1]+c2[i]*k[2]+D[i]*k[3])}
const rim=(off)=>LINE.flatMap((p,i)=>[p[0]+OUT[i][0]*off,p[1]+OUT[i][1]*off]),R1=rim(.1),R2=rim(.12)
export const soleD=(x,z)=>polyD([R2],x,z)
/* the tread. Read it before it lands. */
const LT='OOPS.',LH=.56,LW=textW(LT)*LH
export function treadD(x,z){const o=soleD(x,z);if(o<=0)return o;const l=textD(LT,(x+LW/2+.02)/LH,(z+LH/2+.0)/LH)*LH
  const n=Math.sin(x*15+Math.sign(z)*1.2),edge=Math.min(o-.02,.15-o,(n+.62)*.09),zg=(x*4.6+Math.abs(z*3.2))%1,z1=(zg+1)%1,che=Math.min((.31-Math.abs(z1-.5))*.2,o-.2,-l-.05)
  return Math.max(edge,che,l)}
/* a flat strap or lace along any path */
export function strap(P,w,t,up=[0,1,0],seg=8){const n=P.length,pos=[],ix=[],U=new T.Vector3(...up),a=new T.Vector3,s=new T.Vector3,k=new T.Vector3
  P.forEach((p,i)=>{const q=P[Math.max(0,i-1)],r=P[Math.min(n-1,i+1)];a.set(r[0]-q[0],r[1]-q[1],r[2]-q[2]).normalize();s.crossVectors(a,U);if(s.length()<.05)s.set(0,0,1);s.normalize();k.crossVectors(s,a)
    const e=i==0||i==n-1?.6:1;for(let j=0;j<seg;j++){const f=j/seg*2*PI,c=Math.cos(f),d=Math.sin(f),x=Math.sign(c)*Math.abs(c)**.6*w*e,y=Math.sign(d)*Math.abs(d)**.8*t*e;pos.push(p[0]+s.x*x+k.x*y,p[1]+s.y*x+k.y*y,p[2]+s.z*x+k.z*y)}})
  for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const p=i*seg+j,q=i*seg+(j+1)%seg;ix.push(p,q,p+seg,q,q+seg,p+seg)}
  for(const o of[0,(n-1)*seg])for(let j=1;j<seg-1;j++)o?ix.push(o,o+j,o+j+1):ix.push(o,o+j+1,o+j)
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g}

let G=null
function build(){
  const st=(inset=.035)=>({inset,step:.05,r:.0085}),sheet=(f,o={})=>skin(NU,52,(u,v)=>S(u,v),f,{closed:true,thick:.022,round:.03,lift:.004,...o})
  const arrow=(x,y)=>{const l=.066-lineD([[.02,.64],[.3,.6],[.42,.47],[.33,.34],[.1,.3],[-.55,.3]],x,y),t=polyD([[-.93,.31,-.52,.52,-.52,.1]],x,y);return Math.max(l,t)}
  const topD=(p,u)=>{const b=at2(LOOP,u);return Math.hypot(p[0]-b[0],p[1]-b[1],p[2]-b[2])}
  const g={}
  g.shell=sheet(null,{thick:0,lift:0,wall:0})
  g.lining=skin(NU,30,(u,v)=>S(u,.12+v*.88,-.05),null,{closed:true,thick:0,lift:0,wall:0,flip:true})
  g.toe=sheet((p,u,v)=>v>.985?-1:Math.max(p[0]-(1.02-1.0*p[2]*p[2]),Math.min(.27-.12*sst(.9,0,p[0])-(p[1]-y0(p[0])),p[0]-.02)),{stitch:st()})
  g.heel=sheet((p,u,v)=>Math.min(-(p[0]+1.0+.22*(p[1]-.45)),1.2-p[1]),{stitch:st()})
  g.stay=sheet((p,u,v)=>Math.min(.2-topD(p,u),p[0]+.4-.35*(p[1]-.9),.0+v*9),{stitch:st(.03),thick:.026})
  g.arrow=sheet((p,u,v)=>Math.abs(p[2])<.1?-1:arrow(p[0],p[1]-.02),{thick:.034,round:.03,lift:.012,stitch:{inset:.022,step:.045,r:.007}})
  // the opening: a padded roll
  const rl=[];for(let i=-.265;i<=.2651;i+=.0106)rl.push(at2(LOOP,i));g.collar=new T.TubeGeometry(new T.CatmullRomCurve3(rl.map(p=>new T.Vector3(p[0],p[1]-.02,p[2]))),70,.078,10)
  // midsole: chunky, grooved, thick at the heel
  const PR=[[.055,0],[.1,.05],[.115,.2],[.1,.38],[.135,.5],[.15,.68],[.13,.84],[.07,.95],[.01,1]],pr=curve(PR,41,false)
  const mid=(u,v)=>{const p=at2(LINE,u),o=at2(OUT,u),k=pr[Math.round(v*40)],hl=sst(-.2,-1.2,p[0]),gr=(.5+.5*Math.sin(p[0]*24+v*3))**2*sst(.12,.25,k[1])*sst(.62,.5,k[1])*sst(-.35,-.6,p[0]),off=k[0]+hl*.06*Math.sin(PI*k[1])-gr*.04,x=p[0]+o[0]*off,yt=y0(p[0])+.13+.05*sst(1.1,1.5,p[0]);return[x,lerp(yb(p[0])+.02,yt,k[1]),p[1]+o[1]*off]}
  g.mid=skin(NU,40,mid,null,{closed:true,thick:0,lift:0,wall:0})
  g.stripe=skin(NU,40,mid,(p,u,v)=>(.055-Math.abs(v-.76))*.5,{closed:true,thick:.014,round:.012,lift:.004,wall:.02})
  // outsole and its tread
  const tooth=(u,v)=>{const p=at2(LINE,u),o=at2(OUT,u),t=Math.sin(u*2*PI*44)>-.2?1:0,x=p[0],off=.1+.028*t*(1-v)+.02*Math.sin(v*PI);return[x+o[0]*off,yb(x)-.085+v*(.17+.3*sst(1.05,1.5,x)),p[1]+o[1]*off]}
  g.out=skin(NU,6,tooth,null,{closed:true,thick:0,lift:0,wall:0})
  const flat=(u,v)=>{const x=lerp(-1.75,1.75,u),z=lerp(-.75,.75,v);return[x,yb(clamp(x,-1.6,1.62))-.055,z]}
  g.base=skin(110,46,flat,p=>soleD(p[0],p[2]),{thick:0,lift:0,wall:.05,round:0})
  g.tread=skin(250,108,flat,p=>treadD(p[0],p[2]),{thick:.05,lift:.0,round:.02,wall:.0,round:.022})
  g.insole=skin(60,26,(u,v)=>[lerp(-1.6,1.6,u),.05+y0(lerp(-1.6,1.6,u)),lerp(.7,-.7,v)],p=>soleD(p[0],p[2])-.14,{thick:.05,round:.05,lift:.01,wall:.06})
  // the tongue. It sticks it out.
  const tc=curve([[.6,.56],[.33,.7],[.06,.84],[-.2,1.02],[-.4,1.28],[-.4,1.56],[-.22,1.74]],41,false),tw=v=>lerp(.13,.37,sst(.1,.85,v)),tg=s=>(u,v)=>{const p=tc[Math.round(v*40)],q=(1-2*u)*s,z=q*tw(v);return[p[0]-q*q*.02,p[1]-q*q*.07*(1-v*.5),z]},tf=(p,u,v)=>{const w=tw(v),x=Math.abs(1-2*u)*w,L=1.75;const r=.13,dy=(1-v)*L,qx=x-(w-r),qy=r-dy;return qx>0&&qy>0?r-Math.hypot(qx,qy):Math.min(w-x,dy)}
  g.tongue=join([skin(26,40,tg(1),tf,{thick:.085,round:.1,lift:0,wall:0}),skin(26,40,tg(-1),tf,{thick:.06,round:.1,lift:0,wall:0})])
  g.label=skin(20,40,tg(1),(p,u,v)=>{const x=Math.abs(1-2*u)*tw(v),y=Math.abs(v-.8)*1.75;return Math.min(.2-x,.13-y)},{thick:.02,round:.02,lift:.085,wall:.03,stitch:{inset:.025,step:.04,r:.007}})
  // laces and eyelets
  const L=[],E=[],row=[.262,.297,.332,.367,.402],pt=(u,v,o)=>S(u,v,o)
  const eye=u=>{const p=pt(u,.93,.03),a=pt(u+.004,.93,.03),b=pt(u,.9,.03),n=new T.Vector3().crossVectors(new T.Vector3(a[0]-p[0],a[1]-p[1],a[2]-p[2]),new T.Vector3(p[0]-b[0],p[1]-b[1],p[2]-b[2])).normalize();const q=new T.TorusGeometry(.037,.014,7,14);q.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n)).translate(p[0]+n.x*.004,p[1]+n.y*.004,p[2]+n.z*.004);E.push(q);return p}
  const eL=row.map(u=>eye(u)),eR=row.map(u=>eye(1-u)),over=(a,b,h)=>{const o=[];for(let i=0;i<=14;i++){const t=i/14,s=Math.sin(t*PI)**.7;o.push([lerp(a[0],b[0],t)+.02*s,lerp(a[1],b[1],t)+h*s,lerp(a[2],b[2],t)])}return o}
  for(let i=0;i<5;i++){L.push(strap(over(eL[i],eR[i],.085),.05,.017,[.45,1,0]));if(i<4)L.push(strap(over(i%2?eL[i]:eR[i],i%2?eR[i+1]:eL[i+1],.055),.045,.015,[.45,1,0]))}
  const K=[eL[0][0]+.02,eL[0][1]+.13,0]
  for(const s of[1,-1]){L.push(strap(curve([K,[K[0]+.02,K[1]+.13,.16*s],[K[0]+.05,K[1]+.12,.42*s],[K[0]+.12,K[1]-.06,.52*s],[K[0]+.1,K[1]-.04,.28*s],K],34,false),.045,.016,[.4,1,0]))
    L.push(strap(curve([K,[K[0]+.13,K[1]+.05,.1*s],[K[0]+.27,K[1]-.1,.26*s],[K[0]+.33,K[1]-.36,.4*s],[K[0]+.4,K[1]-.56,.5*s]],26,false),.04,.015,[.6,.6,s*.6]))}
  L.push(new T.SphereGeometry(.075,12,10).scale(1.1,.8,1).translate(...K));g.lace=join(L.map(q=>{q.index||0;return q}));g.eyes=join(E)
  return g}

export const PARTS=['base','tread','out','mid','stripe','insole','shell','lining','toe','heel','arrow','stay','collar','eyes','tongue','lace']
export function shoe(col={}){
  G??=build();const k={shell:C.cream,lining:'#c22a72',toe:C.blue,heel:C.red,stay:C.blue,arrow:C.red,collar:C.pink,mid:'#fffaf0',stripe:C.sun,out:C.red,base:'#e8310f',tread:C.red,insole:C.lime,tongue:C.pink,label:C.lime,lace:C.lime,eyes:C.ink,...col}
  const kind={shell:'perf',lining:'mesh',toe:'suede',heel:'suede',stay:'leather',arrow:'leather',collar:'mesh',mid:'foam',stripe:'rubber',out:'rubber',base:'rubber',tread:'rubber',insole:'foam',tongue:'mesh',label:'rubber',lace:'mesh',eyes:0},rough={toe:.85,heel:.85,tongue:.8,collar:.8,lace:.75,out:.45,tread:.45,eyes:.25,label:.4}
  const u=shoeU(),g=new T.Group,dm=depthOf(u,{SHOE:1}),parts={};g.u=u;g.parts=parts
  const add=(geo,color,kd,r,to)=>{const m=new T.Mesh(geo,mat(color,kd,{u,defs:{SHOE:1},roughness:r}));m.castShadow=m.receiveShadow=true;m.customDepthMaterial=dm;m.frustumCulled=false;to.add(m);return m}
  for(const n of PARTS){const p=new T.Group;p.name=n;parts[n]=p;g.add(p);const m=add(G[n],k[n],kind[n],rough[n]??.5,p);if(n=='lining')m.castShadow=false
    if(G[n].seam)add(G[n].seam,n=='arrow'?C.cream:n=='toe'||n=='stay'?C.lime:C.cream,0,.7,p).castShadow=false}
  const lb=add(G.label,k.label,'rubber',.4,parts.tongue);if(G.label.seam)add(G.label.seam,C.ink,0,.7,parts.tongue)
  g.reset=()=>{for(const n in parts){const p=parts[n];p.position.set(0,0,0);p.rotation.set(0,0,0);p.scale.setScalar(1);p.visible=true}u.uBend.value.set(0,.55,0,0)}
  return g}
export {G as geos}
