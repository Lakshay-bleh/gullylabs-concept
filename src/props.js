/* everything the shoe meets on its way out. All drawn from scratch. */
import * as T from 'three'
import {skin,curve,join,letterGeo,wid,GAP,textW,polyD,clamp,lerp,sst,seg,hs,PI} from './geo.js'
import {C,mat,depthOf,letterU,patch} from './mat.js'
import {LINE,strap,treadD,soleD} from './shoe.js'
const V3=T.Vector3
const box=(w,h,d,x=0,y=0,z=0)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const mesh=(g,m,cast=true)=>{const q=new T.Mesh(g,m);q.castShadow=cast;q.receiveShadow=true;q.frustumCulled=false;return q}

/* a rubber word. Every letter can be squashed, bulged, necked or shoved on its own */
export function word(txt,color,o={}){
  const g=new T.Group,{depth=.34,round=.1,rough=.34,kind='rubber'}=o;g.L=[];let a=0
  for(const c of txt){if(c!=' '){const u=letterU(wid(c)),m=mesh(letterGeo(c,depth,round,o.res||1),mat(color,kind,{u,defs:{LETTER:1},roughness:rough}));m.customDepthMaterial=depthOf(u,{LETTER:1});const p=new T.Group;p.add(m);p.position.x=a;m.position.x=0;g.add(p);g.L.push({p,m,u:u.uN.value,x:a,w:wid(c),c})}a+=wid(c)+GAP}
  g.w=a-GAP
  g.reset=()=>g.L.forEach(l=>{l.p.position.set(l.x,0,0);l.p.rotation.set(0,0,0);l.p.scale.set(1,1,1);l.p.visible=true;l.u.set(0,1,0,0)})
  g.at=(x,y,z,s,sy=s)=>{g.reset();g.visible=true;g.rotation.set(0,0,0);g.position.set(x-g.w*s/2,y,z);g.scale.set(s,sy,s);return g}
  return g}

/* ---------- one lace: a line of points, dressed as a flat woven lace in the shader ---------- */
export function rope(n,color,w,t){
  const data=new Float32Array(n*4),tx=new T.DataTexture(data,n,1,T.RGBAFormat,T.FloatType),seg=10,pos=[],ix=[]
  for(let i=0;i<n;i++)for(let j=0;j<seg;j++)pos.push(i,j/seg,0);for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const p=i*seg+j,q=i*seg+(j+1)%seg;ix.push(p,p+seg,q,q,p+seg,q+seg)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix)
  const u={uP:{value:tx},uS:{value:new T.Vector2(w,t)}},fn=`uniform sampler2D uP;uniform vec2 uS;vec3 rp(float i){return texelFetch(uP,ivec2(int(clamp(i,0.,${n-1}.)),0),0).xyz;}
   void rope(out vec3 P,out vec3 N){float i=position.x,f=position.y*6.28318;vec3 a=rp(i-1.),b=rp(i+1.),p=rp(i);vec3 t=b-a;t=length(t)<1e-5?vec3(1,0,0):normalize(t);vec3 s=cross(t,vec3(0,0,1));s=length(s)<.05?vec3(0,1,0):normalize(s);vec3 k=cross(s,t);float c=cos(f),d=sin(f);vec2 q=vec2(sign(c)*pow(abs(c),.6),sign(d)*pow(abs(d),.8));P=p+s*q.x*uS.x+k*q.y*uS.y;N=normalize(s*c*uS.y+k*d*uS.x);}`
  const fix=(m,dep)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(dep?'':'varying vec2 vR;')+fn).replace('#include <beginnormal_vertex>',dep?'#include <beginnormal_vertex>':'vec3 rP,rN;rope(rP,rN);vec3 objectNormal=rN;vR=position.xy;').replace('#include <begin_vertex>',dep?'vec3 rP,rN;rope(rP,rN);vec3 transformed=rP;':'vec3 transformed=rP;')
     if(!dep)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vR;').replace('#include <color_fragment>','#include <color_fragment>\n{float a=abs(fract(vR.y*2.)-.5)*2.;float h=fract(vR.x*.5+a*1.6);diffuseColor.rgb*=.78+.26*smoothstep(0.,.3,h)*smoothstep(1.,.7,h);diffuseColor.rgb*=mix(1.,.82,smoothstep(.86,1.,a));}')};m.customProgramCacheKey=()=>'rope'+n+dep;return m}
  const m=mesh(g,fix(new T.MeshStandardMaterial({color,roughness:.75}),0));m.customDepthMaterial=fix(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),1);m.data=data
  const tg=join([new T.CylinderGeometry(.5,.5,1,14).toNonIndexed(),new T.TorusGeometry(.5,.06,6,16).rotateX(PI/2).translate(0,.3,0).toNonIndexed(),new T.ConeGeometry(.5,.18,14).translate(0,.59,0).toNonIndexed()]),tm=new T.MeshStandardMaterial({color:'#ff3d1f',roughness:.2});m.tips=[mesh(tg,tm),mesh(tg,tm)];m.tips.forEach(q=>m.add(q));m.wide=(a,b)=>{u.uS.value.set(a,b);w=a}
  const A=new V3,B=new V3,Y=new V3(0,1,0)
  /* fill from a sampled path; keep only the part between a and b */
  m.set=(P,a=0,b=1,tip=1)=>{const L=P.length-1;for(let i=0;i<n;i++){const f=lerp(a,b,i/(n-1))*L,k=Math.min(L-1,Math.floor(f)),t=f-k,p=P[k],q=P[k+1];data[i*4]=lerp(p[0],q[0],t);data[i*4+1]=lerp(p[1],q[1],t);data[i*4+2]=lerp(p[2],q[2],t)}tx.needsUpdate=true
    m.tips.forEach((q,e)=>{const i=e?n-1:0,j=e?n-6:5;A.fromArray(data,i*4);B.fromArray(data,j*4);const d=A.clone().sub(B);if(d.length()<1e-4)d.set(1,0,0);d.normalize();q.position.copy(A).addScaledVector(d,w*tip*1.1);q.quaternion.setFromUnitVectors(Y,d);q.scale.set(w*1.5*tip,w*3.4*tip,w*1.5*tip)})}
  return m}

/* ---------- the big tongue-side flaps that shut the page ---------- */
export function flap(w,h,color,rows){
  const g=new T.Group,sh=skin(Math.round(w*7),Math.round(h*7),(u,v)=>[u*w,(v-.5)*h,.0],p=>{const r=.5,x=p[0],y=h;return Math.min(x+.0+0*y,99)-.001+.0},{thick:.28,round:.3,lift:.1,wall:.5,stitch:{inset:.34,step:.3,r:.04,keep:p=>p[0]<.6}})
  g.add(mesh(sh,mat(color,'leather',{roughness:.55})));if(sh.seam)g.add(mesh(sh.seam,new T.MeshStandardMaterial({color:C.lime,roughness:.7})))
  const e=join(rows.map(y=>new T.TorusGeometry(.27,.1,10,26).translate(.95,y,.4))),d=join(rows.map(y=>new T.CircleGeometry(.24,20).translate(.95,y,.4)));g.add(mesh(e,new T.MeshStandardMaterial({color:'#ffe9c9',metalness:1,roughness:.22,envMapIntensity:1.3})),mesh(d,new T.MeshBasicMaterial({color:C.ink}),false));return g}

/* ---------- the print the sole leaves ---------- */
export function printer(){
  const W=420,H=180,d=new Uint8Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=lerp(-1.75,1.75,(x+.5)/W),Z=lerp(-.75,.75,(y+.5)/H),i=(y*W+x)*4;d[i]=clamp(128+treadD(X,Z)*1100,0,255);d[i+1]=clamp(128+soleD(X,Z)*500,0,255);d[i+3]=255}
  const t=new T.DataTexture(d,W,H);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
  return(color)=>{const m=new T.Mesh(new T.PlaneGeometry(3.5,1.5),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:t},c:{value:new T.Color(color)},a:{value:1},s:{value:hs(3)}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D t;uniform vec3 c;uniform float a,s;varying vec2 q;float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 e=vec2(q.x*3.5,q.y*1.5);float g=vn(e*38.+s*9.)*.6+vn(e*110.)*.4;float d=texture2D(t,q).r-.5-(g-.42)*.05;float w=fwidth(d);float k=smoothstep(-w,w,d)*smoothstep(.1,.24,g);float o=texture2D(t,q).g-.5;k=max(k,smoothstep(.0,.02,o)*step(.79,vn(e*60.+4.))*.5);if(k<.02)discard;gl_FragColor=linearToOutputTexel(vec4(c,k*a));}`}));m.frustumCulled=false;return m}}

/* ---------- gum ---------- */
export const gumMat=(u,defs)=>patch(new T.MeshStandardMaterial({color:'#ff62b0',roughness:.16,envMapIntensity:1.1}),u||letterU(1),defs||{},'float g0=vn(vLP.xy*5.);diffuseColor.rgb*=.94+.1*g0;')
export function bubble(){
  const u={k:{value:0},s:{value:0}},m=new T.MeshStandardMaterial({color:'#ff62b0',roughness:.1,envMapIntensity:1.25,side:T.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;uniform float s;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;transformed*=1.+.03*s*sin(position.y*4.+position.x*3.+s*20.);')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;uniform float k;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{vec3 o=normalize(vO);float a=acos(clamp(o.z,-1.,1.)),p=atan(o.y,o.x);float e=k*3.4*(1.+.28*sin(p*7.)+.16*sin(p*13.+2.));if(k>0.&&a<e)discard;}')}
  const g=mesh(new T.SphereGeometry(1,64,48),m);g.k=u.k;g.s=u.s;return g}

/* ---------- gully cricket: a tennis ball in red tape ---------- */
export function ball(){
  const m=patch(new T.MeshStandardMaterial({color:'#d8f03a',roughness:.8}),letterU(1),{},`vec3 n=normalize(vLP);float b=1.;b=min(b,abs(dot(n,normalize(vec3(.2,1.,.1))))-.2);b=min(b,abs(dot(n,normalize(vec3(1.,.25,.4))))-.2);b=min(b,abs(dot(n,normalize(vec3(-.5,.3,1.))))-.19);b=min(b,abs(dot(n,normalize(vec3(.7,-.8,.5))))-.18);float tp=1.-smoothstep(-.004,.004,b);float ed=smoothstep(.03,.0,abs(b));diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.35*vn(vLP.xy*60.+vLP.z*40.)),vec3(.86,.04,.03)*(1.-.35*ed),tp);bmp=tp*.012+(1.-tp)*.02*vn(vLP.xy*70.+vLP.zx*50.);rgh=-.55*tp;`)
  return mesh(new T.SphereGeometry(1,56,40),m)}
/* one hawai chappal, thrown from upstairs */
export function chappal(){
  const g=new T.Group,O=LINE.flatMap(p=>[p[0]*1.02,p[1]*1.18]),f=p=>polyD([O],p[0],p[2]),bend=x=>.1*sst(.6,1.6,x)
  const topS=skin(110,50,(u,v)=>{const x=lerp(-1.65,1.65,u);return[x,bend(x),lerp(.75,-.75,v)]},f,{thick:.05,round:.06,lift:.05,wall:.1}),bot=skin(110,50,(u,v)=>{const x=lerp(-1.65,1.65,u);return[x,bend(x),lerp(-.75,.75,v)]},f,{thick:.05,round:.05,lift:.12,wall:.18})
  const foot=patch(new T.MeshStandardMaterial({color:'#fffdf4',roughness:.8}),letterU(1),{},'vec2 a=vLP.xz*11.;float d=sin(a.x*3.14)*sin(a.y*3.14);bmp=d*.012;diffuseColor.rgb*=.95+.05*d;'),rub=patch(new T.MeshStandardMaterial({color:'#1f6bff',roughness:.6}),letterU(1),{},'float zg=abs(fract(vLP.x*5.+abs(fract(vLP.z*3.)-.5)*1.4)-.5);float r=smoothstep(.12,.17,zg);bmp=r*.03;diffuseColor.rgb*=.72+.32*r;')
  g.add(mesh(topS,foot),mesh(bot,rub));const st=new T.MeshStandardMaterial({color:'#1f6bff',roughness:.35})
  const c=[.86,.2,.02];for(const s of[1,-1])g.add(mesh(strap(curve([c,[.72,.42,.14*s],[.35,.56,.36*s],[-.1,.42,.5*s],[-.42,.08,.5*s]],30,false),.09,.035,[0,1,s*.5]),st));g.add(mesh(new T.CylinderGeometry(.05,.05,.3,10).translate(.87,.16,.02),st));return g}
/* the pane: painted, then in ninety pieces */
export function pane(){
  const cv=document.createElement('canvas'),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
  const u={t:{value:tx},p:{value:0},cr:{value:0},W:{value:new T.Vector2(1,1)},I:{value:new T.Vector2}},m=new T.ShaderMaterial({uniforms:u,vertexShader:`attribute vec2 cen;attribute vec3 rnd;uniform float p,cr;uniform vec2 W,I;varying vec2 q;varying vec3 n;varying float fr;
    mat3 rot(vec3 a,float t){a=normalize(a);float c=cos(t),s=sin(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
    void main(){q=position.xy/W+.5;fr=normal.z;vec2 d=cen-I;float l=length(d);float t=max(0.,p-l*.018);mat3 R=rot(rnd-.5+vec3(.001),t*(3.+rnd.x*9.)+cr*(rnd.y-.5)*.09);vec3 o=vec3(position.xy-cen,position.z);o=R*o;n=R*normal;
     vec3 v=vec3(d/(l+.6)*(7.+rnd.y*8.),9.+rnd.z*24.);vec3 c=vec3(cen,0.)+v*t+vec3(0.,-14.*t*t,0.);c.xy+=normalize(d+.001)*cr*.05*rnd.x;c.z+=cr*.25*exp(-l*.5)*rnd.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(c+o,1.);}`,
    fragmentShader:'uniform sampler2D t;varying vec2 q;varying vec3 n;varying float fr;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float l=.62+.42*max(0.,dot(N,normalize(vec3(-.45,.5,.75))));float s=pow(max(0.,dot(N,normalize(vec3(-.2,.35,1.)))),60.);vec3 c=fr>.5?texture2D(t,q).rgb:vec3(.95,1.,1.);c=pow(c,vec3(1.));gl_FragColor=linearToOutputTexel(vec4(c*mix(1.,l,step(.0001,abs(N.x)+abs(N.y)))+s*.12*step(.01,abs(N.x)+abs(N.y)),1.));}',side:T.DoubleSide})
  const g=new T.Mesh(new T.BufferGeometry,m);g.frustumCulled=false;g.u=u
  g.fit=(W,H,ix,iy,tall)=>{u.W.value.set(W,H);u.I.value.set(ix,iy);const S=[];for(let i=0;i<120;i++){const a=hs(i)*2*PI,r=(hs(i+50)**1.25)*Math.hypot(W,H)*.62+.25;const x=ix+Math.cos(a)*r,y=iy+Math.sin(a)*r;if(Math.abs(x)<W/2+.4&&Math.abs(y)<H/2+.4)S.push([x,y])}
    const P=[],N=[],E=[],R=[];S.forEach((s,k)=>{let c=[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2]];for(const q of S){if(q==s)continue;const mx=(s[0]+q[0])/2,my=(s[1]+q[1])/2,nx=q[0]-s[0],ny=q[1]-s[1],o=[];for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],da=(a[0]-mx)*nx+(a[1]-my)*ny,db=(b[0]-mx)*nx+(b[1]-my)*ny;if(da<=0)o.push(a);if(da*db<0){const t=da/(da-db);o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}}c=o;if(!c.length)break}
      if(c.length<3)return;let x=0,y=0;c.forEach(p=>{x+=p[0]/c.length;y+=p[1]/c.length});const r=[hs(k),hs(k+31),hs(k+77)],add=(p,n)=>{P.push(...p);N.push(...n);E.push(x,y);R.push(...r)},th=.13;for(let i=1;i<c.length-1;i++)for(const q of[c[0],c[i],c[i+1]])add([q[0],q[1],0],[0,0,1])
      for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[(b[1]-a[1])/l,-(b[0]-a[0])/l,0];for(const[q,z]of[[a,0],[a,-th],[b,0],[b,0],[a,-th],[b,-th]])add([q[0],q[1],z],n)}})
    const B=new T.BufferGeometry,A=(n,a,k)=>B.setAttribute(n,new T.Float32BufferAttribute(a,k));A('position',P,3);A('normal',N,3);A('cen',E,2);A('rnd',R,3);g.geometry.dispose();g.geometry=B
    const K=Math.min(170,1900/Math.max(W,H));cv.width=W*K;cv.height=H*K;const x=cv.getContext('2d');x.scale(K,K);x.fillStyle='#ffd21f';x.fillRect(0,0,W,H);x.fillStyle='#ff3d1f'
    const L=tall?['NO','CRICK','ET.']:['NO','CRICKET.'],vis=tall?.8:.8,vw=(tall?4.62:H*0+g.vw)*vis;let y=H/2+(tall?2.9:3.35);const fs=L.map(l=>{x.font='1px Gasoek';return Math.min((vw*(tall?.93:.9))/x.measureText(l).width,tall?2.6:4.1)});x.textAlign='center';x.textBaseline='alphabetic';const tot=fs.reduce((a,b)=>a+b*.74+.28,-.28);y=H/2-tot/2-(tall?.1:.1);L.forEach((l,i)=>{y+=fs[i]*.74;x.font=fs[i]+'px Gasoek';x.fillText(l,W/2,y);y+=.28})
    tx.dispose();tx.needsUpdate=true}
  return g}
/* somebody's window */
export function windowBox(w,h){
  const g=new T.Group,fr=new T.MeshStandardMaterial({color:'#fff3df',roughness:.6}),sh=new T.MeshStandardMaterial({color:'#0a9d63',roughness:.45}),dk=new T.MeshBasicMaterial({color:'#2a0d2e'})
  g.add(mesh(new T.PlaneGeometry(w,h).translate(0,0,.04),dk,false));const t=.26;g.add(mesh(join([box(w+2*t,t,.5,0,h/2+t/2,.1),box(t,h,.5,-w/2-t/2,0,.1),box(t,h,.5,w/2+t/2,0,.1),box(w+4*t,t*1.2,1.1,0,-h/2-t*.6,.35),box(w+3*t,t*.7,.9,0,h/2+t*1.3,.3)]),fr))
  g.S=[-1,1].map(s=>{const p=new T.Group,W=w/2,b=[box(.2,h,.16,-s*.1,0,0),box(.2,h,.16,-s*(W-.1),0,0),box(W,.22,.16,-s*W/2,h/2-.11,0),box(W,.22,.16,-s*W/2,-h/2+.11,0),box(W,.2,.16,-s*W/2,0,0)];const n=16;for(let i=0;i<n;i++)b.push(new T.BoxGeometry(W-.3,.17,.05).rotateX(-.6).translate(-s*W/2,lerp(-h/2+.32,h/2-.32,i/(n-1)),0));p.add(mesh(join(b),sh));p.position.set(s*W,0,.22);p.s=s;g.add(p);return p})
  return g}

/* ---------- water ---------- */
export function crown(){
  const nu=255,nv=14,g=new T.PlaneGeometry(1,1,nu,nv),m=mesh(g,new T.MeshStandardMaterial({color:C.aqua,roughness:.06,envMapIntensity:1.5,side:T.DoubleSide}))
  m.set=(r,h,sp,ez)=>{const a=g.attributes.position;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const k=j*(nu+1)+i,v=1-j/nv,f=(i%nu)/nu*2*PI,q=f*15/(2*PI),lo=(.5+.5*Math.cos(f*15))**2.4*(.55+.9*hs(Math.round(q)%15)),H=h*(v*.62+sp*lo*v**2.2),R=r*(1+.42*v*v*(.6+.4*lo))+.05*Math.sin(f*7);a.setXYZ(k,Math.cos(f)*R*1.5,H,Math.sin(f)*R*ez)}a.needsUpdate=true;g.computeVertexNormals()}
  m.tip=(i,r,h,sp,ez)=>{const f=i/15*2*PI,lo=.55+.9*hs(i),R=r*(1+.42*(.6+.4*lo));return[Math.cos(f)*R*1.5,h*(.62+sp*lo),Math.sin(f)*R*ez]};return m}
export function puddle(){
  const u={k:{value:0},uClk:{value:0},a:{value:new T.Color('#12b9ee')},b:{value:new T.Color('#7df0ff')},d:{value:new T.Color('#0c86d8')}},m=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float k,uClk;uniform vec3 a,b,d;varying vec2 q;void main(){float f=atan(q.y,q.x),r=length(q);float e=.86+.05*sin(f*3.+1.)+.04*sin(f*5.)+.02*sin(f*9.+2.);float w=fwidth(r);float al=1.-smoothstep(e-w,e+w,r);if(al<.01)discard;float rg=0.;for(int i=0;i<4;i++){float R=k*1.5-float(i)*.13;rg=max(rg,step(0.,R)*(1.-smoothstep(.012,.02,abs(r-R)))*step(.12,k));}float hl=1.-smoothstep(.0,.012,abs(r-e+.07+.02*sin(f*4.+uClk))-.011);hl*=step(.2,sin(f*2.+.8));vec3 c=mix(a,d,smoothstep(.2,.9,r+.15*q.y));c=mix(c,b,max(rg*.8,hl));gl_FragColor=linearToOutputTexel(vec4(c,al));}'}));m.u=u;m.frustumCulled=false;return m}
export function drops(n){const m=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:C.aqua,roughness:.05,envMapIntensity:1.5}),n);m.castShadow=true;m.frustumCulled=false;const M=new T.Matrix4;let k=0;m.begin=()=>k=0;m.put=(x,y,z,s,sy=s)=>{if(k>=n)return;M.makeScale(s,sy,s).setPosition(x,y,z);m.setMatrixAt(k++,M)};m.end=()=>{m.count=k;m.instanceMatrix.needsUpdate=true};return m}

/* ---------- one box ---------- */
export function shoebox(tall){
  const g=new T.Group,W=tall?3.9:6.8,H=tall?4.9:3.5,D=tall?3.3:4.2,cm=mat(C.pink,'card',{roughness:.7}),im=new T.MeshStandardMaterial({color:'#ffd9ec',roughness:.8}),b=new T.Group,t=.08
  b.add(mesh(join([box(W,H,t,0,H/2,D/2),box(W,H,t,0,H/2,-D/2),box(t,H,D,W/2,H/2,0),box(t,H,D,-W/2,H/2,0),box(W,t,D,0,t/2,0)]),cm))
  const l=new T.Group,lw=W+.22,ld=D+.22,lh=.62;l.add(mesh(join([box(lw,t,ld,0,0,0),box(lw,lh,t,0,-lh/2,ld/2),box(lw,lh,t,0,-lh/2,-ld/2),box(t,lh,ld,lw/2,-lh/2,0),box(t,lh,ld,-lw/2,-lh/2,0)]),mat(C.blue,'card',{roughness:.6})))
  g.add(b,l);g.body=b;g.lid=l;g.S=[W,H,D];return g}
export function tissue(n){const g=new T.PlaneGeometry(1,1,12,12),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),e=(hs(i)-.5);a.setXYZ(i,x+(hs(i+9)-.5)*.05,y+(hs(i+19)-.5)*.05,.16*Math.sin(x*7+y*3)*Math.cos(y*6-x*2)+e*.09+.5*(x*x-y*y*.4))}const f=g.toNonIndexed();f.computeVertexNormals()
  const m=new T.InstancedMesh(f,new T.MeshStandardMaterial({color:'#fffaf2',roughness:.85,side:T.DoubleSide}),n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;return m}

/* ---------- bare feet ---------- */
function nets(sd,lo,hi,h){ // smooth skin over any solid: naive surface nets
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),id=(x,y,z)=>x+n[0]*(y+n[1]*z),F=new Float32Array(n[0]*n[1]*n[2]);for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++)F[id(x,y,z)]=sd(lo[0]+x*h,lo[1]+y*h,lo[2]+z*h)
  const V=new Int32Array(F.length).fill(-1),pos=[],ix=[],c=[];for(let i=0;i<8;i++)c.push([i&1,i>>1&1,i>>2])
  for(let z=0;z<n[2]-1;z++)for(let y=0;y<n[1]-1;y++)for(let x=0;x<n[0]-1;x++){let k=0,sx=0,sy=0,sz=0;for(let i=0;i<8;i++)for(const b of[1,2,4]){const j=i|b;if(j==i)continue;const p=c[i],q=c[j],a=F[id(x+p[0],y+p[1],z+p[2])],d=F[id(x+q[0],y+q[1],z+q[2])];if(a<0!=d<0){const t=a/(a-d);k++;sx+=lerp(p[0],q[0],t);sy+=lerp(p[1],q[1],t);sz+=lerp(p[2],q[2],t)}}if(k){V[id(x,y,z)]=pos.length/3;pos.push(lo[0]+(x+sx/k)*h,lo[1]+(y+sy/k)*h,lo[2]+(z+sz/k)*h)}}
  const quad=(a,b,c,d,f)=>f?ix.push(a,b,c,a,c,d):ix.push(a,c,b,a,d,c)
  for(let z=1;z<n[2]-1;z++)for(let y=1;y<n[1]-1;y++)for(let x=1;x<n[0]-1;x++){const a=F[id(x,y,z)]<0;if(a!=F[id(x+1,y,z)]<0)quad(V[id(x,y-1,z-1)],V[id(x,y,z-1)],V[id(x,y,z)],V[id(x,y-1,z)],a);if(a!=F[id(x,y+1,z)]<0)quad(V[id(x-1,y,z-1)],V[id(x-1,y,z)],V[id(x,y,z)],V[id(x,y,z-1)],a);if(a!=F[id(x,y,z+1)]<0)quad(V[id(x-1,y-1,z)],V[id(x,y-1,z)],V[id(x,y,z)],V[id(x-1,y,z)],a)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g}
export function foot(side){
  const ell=(x,y,z,a,r)=>{const p=[(x-a[0])/r[0],(y-a[1])/r[1],(z-a[2])/r[2]],k=Math.hypot(...p);return(k-1)*Math.min(...r)},sm=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
  const B=[[[0,-1.55,0],[.62,.72,.6]],[[.16,-.6,-.12],[.52,1.0,.46]],[[-.22,.62,.05],[.62,.55,.5]],[[.42,.5,.0],[.5,.52,.44]],[[.05,-1.9,-.9],[.5,.55,1.1]]],sd=(x,y,z)=>B.reduce((d,b)=>sm(d,ell(x,y,z,...b),.42),9)
  const g=new T.Group,u=letterU(1),m=patch(new T.MeshStandardMaterial({color:C.skin,roughness:.62}),u,{},'float pad=smoothstep(.05,.45,vLP.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.48,.3),pad*.75);vec2 dq=mat2(.8,.6,-.6,.8)*vLP.xy;float dt=vn(dq*2.3+3.)*.45+vn(mat2(.6,.8,-.8,.6)*dq*5.1)*.33+vn(dq*13.)*.22;float dz=smoothstep(.2,.5,vLP.z)*smoothstep(.47,.7,dt);diffuseColor.rgb*=1.-.45*dz;float ln=sin(vLP.y*9.+sin(vLP.x*3.)*1.6);bmp=.008*ln*smoothstep(-.4,-.2,vLP.y)*smoothstep(.2,0.,vLP.y)+.003*vn(vLP.xy*60.);')
  g.add(mesh(nets(sd,[-1.1,-2.7,-2.1],[1.15,1.4,.8],.075),m));const tm=patch(new T.MeshStandardMaterial({color:C.skin,roughness:.6}),u,{},'float pad=smoothstep(.0,.8,vLN.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.5,.33),pad*.8);diffuseColor.rgb*=1.-.3*smoothstep(.5,.7,vn(vLP.xy*7.+vLP.z*3.))*pad;')
  g.toes=[[-.55,1.22,.36,.5],[-.1,1.36,.235,.36],[.2,1.29,.215,.33],[.47,1.16,.2,.3],[.71,.96,.19,.27]].map(([x,y,r,l],i)=>{const p=new T.Group,q=mesh(new T.CapsuleGeometry(r,l,8,18).scale(1,1,.92).translate(0,l*.55,.06),tm);p.add(q);p.position.set(x,y-r*.8,.04);p.rotation.z=-(x)*.22;g.add(p);return p})
  g.scale.x=side;return g}
