/* one cutter for everything: take any curved sheet, cut any outline out of it, give the piece a thickness.
   Shoe panels, tread lugs and rubber letters are all made this way. */
import * as T from 'three'
import G from './glyphs.json'
export const PI=Math.PI,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,seg=(x,a,b)=>clamp((x-a)/(b-a)),ease=t=>t*t*(3-2*t),sst=(a,b,x)=>ease(seg(x,a,b))
export const hs=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)}

/* distances: positive inside */
// outlines are measured in runs of eight edges: a run whose box is further off than the best so far is skipped whole.
// the run that was nearest last time goes first, since the next point is nearly always beside it
const RUN=8
function runs(c){const n=c.length/2,m=Math.ceil(n/RUN),B=new Float64Array(m*4),P=new Float64Array(n*2+2);P[0]=c[n*2-2];P[1]=c[n*2-1];P.set(c,2)
  for(let r=0;r<m;r++){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=r*RUN;i<=Math.min(n,(r+1)*RUN);i++){const x=P[i*2],y=P[i*2+1];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}B.set([x0,x1,y0,y1],r*4)}
  return{n,m,B,P,near:0}}
function near2(E,r,x,y,d){const P=E.P,z=Math.min(E.n,(r+1)*RUN)*2;for(let k=r*RUN*2;k<z;k+=2){const ax=P[k],ay=P[k+1],ex=P[k+2]-ax,ey=P[k+3]-ay,wx=x-ax,wy=y-ay;let t=(wx*ex+wy*ey)/(ex*ex+ey*ey||1e-9);t=t<0?0:t>1?1:t;const qx=wx-ex*t,qy=wy-ey*t,q=qx*qx+qy*qy;if(q<d)d=q}return d}
export function polyD(cs,x,y){let d=1e9,ins=false;for(const c of cs){const E=c.runs||=runs(c),{B,P,m,n}=E,was=E.near;d=near2(E,was,x,y,d)
  for(let r=0;r<m;r++){const k=r*4,x0=B[k],x1=B[k+1],y0=B[k+2],y1=B[k+3],gx=x<x0?x0-x:x>x1?x-x1:0,gy=y<y0?y0-y:y>y1?y-y1:0
    if(r!=was&&gx*gx+gy*gy<d){const q=near2(E,r,x,y,d);if(q<d){d=q;E.near=r}}
    if(x>x1||y<y0||y>y1)continue
    const z=Math.min(n,(r+1)*RUN)*2;if(x<x0){if((P[r*RUN*2+1]>y)!=(P[z+1]>y))ins=!ins;continue}
    for(let i=r*RUN*2;i<z;i+=2){const ay=P[i+1],by=P[i+3];if((ay>y)!=(by>y)&&x<(P[i+2]-P[i])*(y-ay)/(by-ay)+P[i])ins=!ins}}}
  d=Math.sqrt(d);return ins?d:-d}
export const segD=(x,y,ax,ay,bx,by)=>{const ex=bx-ax,ey=by-ay,t=clamp(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey));return Math.hypot(x-ax-ex*t,y-ay-ey*t)}
export const lineD=(p,x,y)=>{let d=1e9;for(let i=0;i<p.length-1;i++)d=Math.min(d,segD(x,y,...p[i],...p[i+1]));return d}
/* closed or open smooth curve through points of any dimension */
export function curve(P,n,closed){const m=P.length,k=P[0].length,o=[];for(let i=0;i<n;i++){const u=closed?i/n*m:i/(n-1)*(m-1),a=Math.min(Math.floor(u),closed?m-1:m-2),t=u-a,g=j=>closed?P[(j+m)%m]:P[clamp(j,0,m-1)],p0=g(a-1),p1=g(a),p2=g(a+1),p3=g(a+2),r=[]
  for(let c=0;c<k;c++)r.push(.5*(2*p1[c]+(p2[c]-p0[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t+(3*p1[c]-p0[c]-3*p2[c]+p3[c])*t*t*t));o.push(r)}return o}

/* at(u,v) gives the sheet, f(p,u,v) says how far inside the piece we are.
   o: closed (u wraps), lift, thick, round (soft edge), wall (how deep the side goes), flip, stitch (inset for a seam) */
export function skin(nu,nv,at,f,o={}){
  const{closed=false,lift=0,thick=.03,round=.03,wall=thick+lift,flip=false}=o,W=closed?nu:nu+1,N=W*(nv+1),P=new Float32Array(N*3),Q=new Float32Array(N*3),F=new Float32Array(N),UV=new Float32Array(N*2),OC=new Float32Array(N)
  const id=(i,j)=>j*W+(closed?(i+nu)%nu:i)
  for(let j=0;j<=nv;j++)for(let i=0;i<W;i++){const p=at(i/nu,j/nv),k=id(i,j);P[k*3]=p[0];P[k*3+1]=p[1];P[k*3+2]=p[2];F[k]=f?f(p,i/nu,j/nv):1;if(o.uv){const q=o.uv(p,i/nu,j/nv);UV[k*2]=q[0];UV[k*2+1]=q[1]}if(o.occ)OC[k]=o.occ(p,i/nu,j/nv)}
  const a=new T.Vector3,b=new T.Vector3,gt=(v,k)=>v.fromArray(P,k*3)
  for(let j=0;j<=nv;j++)for(let i=0;i<W;i++){const k=id(i,j),i0=closed?i-1:Math.max(0,i-1),i1=closed?i+1:Math.min(nu,i+1),c=new T.Vector3
    gt(a,id(i1,j)).sub(gt(c,id(i0,j)));gt(b,id(i,Math.min(nv,j+1))).sub(gt(c,id(i,Math.max(0,j-1))));a.cross(b).normalize();if(flip)a.negate();a.toArray(Q,k*3)}
  const pos=[],fd=[],idx=[],map=new Map,hgt=d=>lift+thick*(round>0?Math.sqrt(Math.max(0,1-(1-clamp(d/round))**2)):1),wp=[],wn=[],wi=[]
  const put=(p,n,d,x)=>{const h=hgt(d);pos.push(p[0]+n[0]*h,p[1]+n[1]*h,p[2]+n[2]*h);fd.push(d,x[2],x[0],x[1]);return pos.length/3-1},xt=k=>[UV[k*2],UV[k*2+1],OC[k]]
  const vert=k=>{let v=map.get(k);if(v===undefined){v=put([P[k*3],P[k*3+1],P[k*3+2]],[Q[k*3],Q[k*3+1],Q[k*3+2]],F[k],xt(k));map.set(k,v)}return v}
  const cuts={},cut=(p,q)=>{if(p>q)[p,q]=[q,p];const key=p*N+q;let v=map.get('c'+key);if(v===undefined){const t=clamp(F[p]/(F[p]-F[q]),.02,.98),l=(A,s)=>[lerp(A[p*3],A[q*3],t),lerp(A[p*3+1],A[q*3+1],t),lerp(A[p*3+2],A[q*3+2],t)],pp=l(P),n=l(Q);{const a=xt(p),b=xt(q);v=put(pp,n,0,a.map((z,c)=>lerp(z,b[c],t)))}cuts[v]=[pp,n];map.set('c'+key,v)}return v}
  const side=(u,v)=>{const s=wp.length/3;for(const w of[u,v]){const[p,n]=cuts[w];wp.push(p[0]+n[0]*lift,p[1]+n[1]*lift,p[2]+n[2]*lift);wp.push(p[0]+n[0]*(lift-wall),p[1]+n[1]*(lift-wall),p[2]+n[2]*(lift-wall))}wi.push(s,s+2,s+1,s+1,s+2,s+3)}
  const tri=(x,y,z)=>{const s=[x,y,z],inn=s.map(k=>F[k]>0),c=inn[0]+inn[1]+inn[2];if(!c)return;const e=(...v)=>flip?idx.push(v[0],v[2],v[1]):idx.push(...v),sd=(u,v)=>flip?side(v,u):side(u,v);if(c==3)return e(vert(x),vert(y),vert(z))
    const r=c==1?inn.indexOf(true):inn.indexOf(false),A=s[r],B=s[(r+1)%3],C=s[(r+2)%3],ab=cut(A,B),ac=cut(A,C)
    if(c==1){e(vert(A),ab,ac);sd(ac,ab)}else{const b=vert(B),c=vert(C);e(ab,b,c);e(ab,c,ac);sd(ab,ac)}}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const p=id(i,j),q=id(i+1,j),r=id(i+1,j+1),s=id(i,j+1);if((i+j)&1){tri(p,q,r);tri(p,r,s)}else{tri(p,q,s);tri(q,r,s)}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  let out=g;if(wi.length&&wall>0){const w=new T.BufferGeometry;w.setAttribute('position',new T.Float32BufferAttribute(wp,3));w.setIndex(wi);w.computeVertexNormals();const e=[];for(let i=0;i<wp.length/3;i++)e.push(-1,i&1?.35:0,0,0);w.setAttribute('ex',new T.Float32BufferAttribute(e,4));g.setAttribute('ex',new T.Float32BufferAttribute(fd,4));out=join([g,w])}else g.setAttribute('ex',new T.Float32BufferAttribute(fd,4))
  if(o.stitch){out.seam=seams(o.stitch,nu,nv,id,P,Q,F,(o.lift||0)+thick)}
  return out}
/* follow the line a fixed distance in from the edge and drop a stitch every so often */
function seams({inset,step=.055,r=.0085,keep},nu,nv,id,P,Q,F,h){
  const E=new Map,S=[],pt=(p,q)=>{if(p>q)[p,q]=[q,p];const k=p+'_'+q;if(!E.has(k)){const a=F[p]-inset,b=F[q]-inset,t=a/(a-b),l=A=>[0,1,2].map(c=>lerp(A[p*3+c],A[q*3+c],t));E.set(k,{p:l(P),n:l(Q),e:[]})}return E.get(k)}
  const tri=s=>{const c=s.map(k=>F[k]>inset),n=c[0]+c[1]+c[2];if(!n||n==3)return;const r=n==1?c.indexOf(true):c.indexOf(false),a=pt(s[r],s[(r+1)%3]),b=pt(s[r],s[(r+2)%3]);a.e.push(b);b.e.push(a)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const p=id(i,j),q=id(i+1,j),r=id(i+1,j+1),s=id(i,j+1);tri([p,q,s]);tri([q,r,s])}
  const run=st=>{const c=[st];st.u=1;let cur=st;for(;;){const n=cur.e.find(x=>!x.u);if(!n)break;n.u=1;c.push(n);cur=n}return c}
  const gs=[],go=c=>{if(c.length<6)return;const L=c.map(q=>[q.p.map((v,k)=>v+q.n[k]*h),q.n]);gs.push(...sew(L,step,r,keep))}
  for(const v of E.values())if(!v.u&&v.e.length==1)go(run(v));for(const v of E.values())if(!v.u)go(run(v))
  return gs.length?join(gs):null}
export function join(gs){let n=0,k=0;for(const g of gs){n+=g.attributes.position.count;k+=g.index?g.index.count:g.attributes.position.count}
  const p=new Float32Array(n*3),q=new Float32Array(n*3),e=new Float32Array(n*4),ix=new Uint32Array(k);let a=0,b=0
  for(const g of gs){const c=g.attributes.position.count;p.set(g.attributes.position.array,a*3);q.set(g.attributes.normal.array,a*3);if(g.attributes.ex)e.set(g.attributes.ex.array,a*4);else if(g.attributes.uv){const v=g.attributes.uv.array;for(let i=0;i<c;i++){e[(a+i)*4+2]=v[i*2];e[(a+i)*4+3]=v[i*2+1]}}
    if(g.index)for(let i=0;i<g.index.count;i++)ix[b++]=g.index.array[i]+a;else for(let i=0;i<c;i++)ix[b++]=i+a;a+=c}
  const o=new T.BufferGeometry;o.setAttribute('position',new T.BufferAttribute(p,3));o.setAttribute('normal',new T.BufferAttribute(q,3));o.setAttribute('ex',new T.BufferAttribute(e,4));o.setIndex(new T.BufferAttribute(ix,1));return o}
/* one stitch: thread that comes up through the leather, lies flat, goes back down */
export function stitchGeo(r,l){const n=8,m=7,p=[],e=[],ix=[];for(let i=0;i<=n;i++){const y=(i/n*2-1),h=r*.95*(1-Math.abs(y)**5*2.1),k=r*(1-.25*y**4);for(let j=0;j<m;j++){const f=j/m*2*PI;p.push(Math.cos(f)*k*1.12,y*l,h+Math.sin(f)*k*.85);e.push(0,0,i/n*.22,j/m)}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;ix.push(a,a+m,b,b,a+m,b+m)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('ex',new T.Float32BufferAttribute(e,4));g.setIndex(ix);g.computeVertexNormals();return g}
/* sew along a line of [point, normal] */
export function sew(L,step,r,keep,loop){const S=[];let acc=step*.5;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(...a[0].map((v,k)=>v-b[0][k]));acc+=l;if(acc>=step){acc-=step;if(keep&&!keep(b[0]))continue;const w=L[Math.max(0,i-2)],e=L[Math.min(L.length-1,i+2)];S.push([b[0],b[1],e[0].map((v,k)=>v-w[0][k])])}}
  const c=stitchGeo(r,step*.39),gs=[],m=new T.Matrix4,x=new T.Vector3,y=new T.Vector3,z=new T.Vector3
  for(const[p,n,t]of S){y.fromArray(t).normalize();z.fromArray(n).normalize();x.crossVectors(y,z).normalize();z.crossVectors(x,y);gs.push(c.clone().applyMatrix4(m.makeBasis(x,y,z).setPosition(...p)))}return gs}

/* ---------- letters: fat, soft-edged rubber, one unit tall ---------- */
export const wid=c=>c==' '?.36:G[c][0],GAP=.055
export const textW=s=>[...s].reduce((a,c)=>a+wid(c)+GAP,-GAP)
const OUT={};export const glyD=(c,x,y)=>polyD(OUT[c]??=G[c].slice(1),x,y)
export function textD(s,x,y){let d=-9,a=0;for(const c of s){if(c!=' ')if(x>a-.4&&x<a+wid(c)+.4)d=Math.max(d,glyD(c,x-a,y));a+=wid(c)+GAP}return d}
const LG={}
/* a letter cut out of sheet stock: flat face, square walls. kind of sheet decided by who colours it */
export function letterGeo(c,depth=.3,o={}){const key=c+depth+JSON.stringify(o);return LG[key]??=(()=>{const w=wid(c),y0=c==','||c=='Q'?-.3:-.05,m=.05,R=o.res||44,nx=Math.round((w+2*m)*R),ny=Math.round((1.05-y0+m)*R)
  return skin(nx,ny,(u,v)=>[-m+u*(w+2*m),lerp(y0,1.05,v),0],p=>glyD(c,p[0],p[1]),{lift:depth*.5-(o.round||.008),thick:o.round||.008,round:o.round||.008,wall:depth-(o.round||.008),stitch:o.stitch})})()}
