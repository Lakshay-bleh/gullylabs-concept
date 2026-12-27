/* everything the shoe meets on its way out. Studied from the real thing, then drawn from scratch. */
import * as T from 'three'
import {skin,curve,join,sew,letterGeo,wid,GAP,textW,textD,glyD,polyD,lineD,segD,clamp,lerp,sst,seg,hs,PI} from './geo.js'
import {C,mat,depthOf,letterU,patch,CLK} from './mat.js'
import {LINE,ribbon,treadD,soleD,cotton,COTTON,eyelet} from './shoe.js'
const V3=T.Vector3
const box=(w,h,d,x=0,y=0,z=0)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
export const mesh=(g,m,cast=true)=>{const q=new T.Mesh(g,m);q.castShadow=cast;q.receiveShadow=true;q.frustumCulled=false;return q}
const NZ=`float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){const mat2 r=mat2(.8,.6,-.6,.8);float a=vn(p)*.5;p=r*p*2.1+3.;a+=vn(p)*.25;p=r*p*2.05+7.;a+=vn(p)*.15;p=r*p*2.02+1.;return a+vn(p)*.1;}`

/* a distance picture of any shape: how far inside, in shape units */
const PIC={}
export function sdf(key,x0,x1,y0,y1,res,f){return PIC[key]??=(()=>{const w=Math.round((x1-x0)*res),h=Math.round((y1-y0)*res),d=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v=f(lerp(x0,x1,(i+.5)/w),lerp(y0,y1,(j+.5)/h)),k=(j*w+i)*4;d[k]=d[k+1]=d[k+2]=clamp(128+v*640,0,255);d[k+3]=255}const t=new T.DataTexture(d,w,h);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t})()}
/* chalk powder lying on a floor. Loose at the edges, thick in the middle, never quite even */
const DUST=`float d=(texture2D(t,q).r-.502)*.4;vec2 e=vP*ps;float n=fb(e*9.+sd*9.);d+=(n-.5)*.07*rough+(fb(e*2.6+sd)-.5)*.02;float body=smoothstep(-.03,.035,d);float halo=smoothstep(-.17,.0,d)*.20;float thin=.42+.72*fb(e*2.3+sd*5.);float g=vn(e*72.)*.62+vn(e*150.)*.38;float den=max(body*thin,halo);float al=smoothstep(g-.10,g+.16,den*1.12);
 float hx=fb(e*9.+vec2(.09,-.09)+sd*9.)-n;float sh=.94+hx*.55+(vn(e*150.)-.5)*.16;`
/* a black scuff, the kind a new sole leaves on a court */
const SCUFF=`float d=(texture2D(t,q).r-.502)*.4;vec2 e=vec2(vP.x+vP.y*.32,vP.y-vP.x*.10);float s=vn(vec2(e.x*1.6+sd*7.,e.y*46.))*.55+vn(vec2(e.x*3.+sd,e.y*118.))*.45;float edge=smoothstep(-.012,.012,d+(vn(vec2(e.x*5.,e.y*70.)+sd)-.5)*.055);float run=.60+.6*vn(vec2(e.x*2.2+sd*3.,e.y*3.));float al=edge*clamp(smoothstep(.20,.62,s*run+.13)*1.0+.42*run,0.,1.)*(.82+.18*vn(vP*150.));float sh=.9+.25*s;`
export function decalMat(tex,color,kind,seed=0){return new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:tex},c:{value:new T.Color(color)},a:{value:1},sd:{value:seed},ps:{value:1},rough:{value:1}},vertexShader:'varying vec2 q,vP;void main(){q=uv;vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D t;uniform vec3 c;uniform float a,sd,ps,rough;varying vec2 q,vP;${NZ}void main(){${kind=='dust'?DUST:SCUFF}if(al*a<.01)discard;gl_FragColor=linearToOutputTexel(vec4(c*sh,al*a));}`})}

/* a word. Every letter can be squashed, bulged or shoved on its own.
   sole: cut from sole stock. hide: leather, stitched round. flat: painted board. dust, scuff: lying on the ground */
export function word(txt,o={}){
  const{kind='flat',color=C.bone,depth=.3,face=C.gum}=o,g=new T.Group;g.L=[];let a=0
  for(const c of txt){const w=wid(c);if(c!=' '){const u=letterU(w),p=new T.Group;let m
      if(kind=='dust'||kind=='scuff'){const M=.22;m=new T.Mesh(new T.PlaneGeometry(w+2*M,1+2*M,12,12).translate(w/2,.5,0),decalMat(sdf(c,-M,w+M,-M,1+M,96,(x,y)=>glyD(c,x,y)),color,kind,hs(g.L.length+txt.length)*9));m.frustumCulled=false;m.renderOrder=-3}
      else{const FL=v=>v.toFixed(4),defs={LETTER:1,FACE:FL(depth/2-.075),ST:kind=='hide'?'.045':'9.'},ge=letterGeo(c,depth,kind=='hide'?{round:.022,res:52,stitch:{inset:.045,step:.062,r:.0085}}:kind=='sole'?{round:.012,res:60}:{round:.004,res:52})
        m=mesh(ge,kind=='sole'?mat(color,'sole',{u:{...u,uC2:{value:new T.Color(face)}},defs,roughness:.6}):kind=='hide'?mat(color,'leather',{u,defs,roughness:.44,extra:'diffuseColor.rgb*=1.;'}):mat(color,'plain',{u,defs,roughness:.82}));const dm=depthOf(u,{LETTER:1});m.customDepthMaterial=dm
        if(ge.seam){const s=mesh(ge.seam,mat(o.thread||C.bone,'thread',{u,defs:{LETTER:1},roughness:.6}),false);m.add(s)}}
      p.add(m);p.position.x=a;g.add(p);g.L.push({p,m,u:u.uN.value,x:a,w,c})}a+=w+GAP}
  g.w=a-GAP
  g.reset=()=>g.L.forEach(l=>{l.p.position.set(l.x,0,0);l.p.rotation.set(0,0,0);l.p.scale.set(1,1,1);l.p.visible=true;l.u.set(0,1,0,0)})
  g.at=(x,y,z,s,sy=s)=>{g.reset();g.visible=true;g.rotation.set(0,0,0);g.position.set(x-g.w*s/2,y,z);g.scale.set(s,sy,s);return g}
  return g}

/* ---------- one lace: a line of points, dressed as a flat plaited cotton lace in the shader ---------- */
export function rope(n,color,w,t,tipc='#efe9dc'){
  const data=new Float32Array(n*4),tx=new T.DataTexture(data,n,1,T.RGBAFormat,T.FloatType),sg=14,pos=[],ix=[]
  for(let i=0;i<n;i++)for(let j=0;j<=sg;j++)pos.push(i,j/sg,0);for(let i=0;i<n-1;i++)for(let j=0;j<sg;j++){const p=i*(sg+1)+j,q=p+1;ix.push(p,p+sg+1,q,q,p+sg+1,q+sg+1)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(pos,3));g.setIndex(ix)
  const u={uP:{value:tx},uS:{value:new T.Vector2(w,t)}},fn=`uniform sampler2D uP;uniform vec2 uS;vec4 rp(float i){return texelFetch(uP,ivec2(int(clamp(i,0.,${n-1}.)),0),0);}
   void rope(out vec3 P,out vec3 N,out vec4 E){float i=position.x,f=position.y*6.28318;vec3 a=rp(i-1.).xyz,b=rp(i+1.).xyz;vec4 p4=rp(i);vec3 p=p4.xyz,t=b-a;t=length(t)<1e-5?vec3(1,0,0):normalize(t);vec3 s=cross(t,vec3(0,0,1));s=length(s)<.05?vec3(0,1,0):normalize(s);vec3 k=cross(s,t);float c=cos(f),d=sin(f);vec2 q=vec2(sign(c)*pow(abs(c),.5),sign(d)*pow(abs(d),.75));P=p+s*q.x*uS.x+k*q.y*uS.y;N=normalize(s*pow(abs(c),3.)*sign(c)*uS.y+k*d*uS.x);E=vec4(0.,0.,p4.w/(uS.x*2.),q.x*.5+.5);}`
  const fix=(m,dep)=>{const pre=m.onBeforeCompile;m.onBeforeCompile=s=>{pre&&pre(s);Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+fn).replace('#include <beginnormal_vertex>',dep?'#include <beginnormal_vertex>':'vec3 rP,rN;vec4 rE;rope(rP,rN,rE);vec3 objectNormal=rN;').replace('#include <begin_vertex>',dep?'vec3 rP,rN;vec4 rE;rope(rP,rN,rE);vec3 transformed=rP;':'vec3 transformed=rP;').replace('vEx=ex;','vEx=rE;').replace('vLP=position;','vLP=rP;')};const k=m.customProgramCacheKey();m.customProgramCacheKey=()=>'rope'+n+dep+k;return m}
  const m=mesh(g,fix(mat(color,cotton(),{roughness:.78,defs:{BK:'6.'}}),0));m.customDepthMaterial=fix(patch(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),{},{DEPTHY:1}),1);m.data=data
  // the aglet: film rolled tight round the end, with the cotton pinched inside
  const tg=new T.LatheGeometry([[0,.5],[.30,.5],[.36,.47],[.385,.40],[.40,.0],[.42,-.40],[.46,-.46],[.44,-.5],[.36,-.5]].reverse().map(p=>new T.Vector2(...p)),24),tm=new T.MeshPhysicalMaterial({color:tipc,roughness:.18,clearcoat:1,clearcoatRoughness:.08});m.tips=[mesh(tg,tm),mesh(tg,tm)];m.tips.forEach(q=>m.add(q));m.wide=(a,b)=>{u.uS.value.set(a,b);w=a}
  const A=new V3,B=new V3,Y=new V3(0,1,0)
  m.set=(P,a=0,b=1,tip=1)=>{const L=P.length-1;let len=0;for(let i=0;i<n;i++){const f=lerp(a,b,i/(n-1))*L,k=Math.min(L-1,Math.floor(f)),t=f-k,p=P[k],q=P[k+1],x=lerp(p[0],q[0],t),y=lerp(p[1],q[1],t),z=lerp(p[2],q[2],t);if(i)len+=Math.hypot(x-data[i*4-4],y-data[i*4-3],z-data[i*4-2]);data[i*4]=x;data[i*4+1]=y;data[i*4+2]=z;data[i*4+3]=len}tx.needsUpdate=true
    m.tips.forEach((q,e)=>{const i=e?n-1:0,j=e?n-6:5;A.fromArray(data,i*4);B.fromArray(data,j*4);const d=A.clone().sub(B);if(d.length()<1e-4)d.set(1,0,0);d.normalize();q.position.copy(A).addScaledVector(d,w*tip*1.7);q.quaternion.setFromUnitVectors(Y,d);q.scale.set(w*1.75*tip,w*4.4*tip,w*1.75*tip)})}
  return m}

/* ---------- a quarter of the shoe, big enough to shut the page ---------- */
export function flap(w,h,color,rows,thread){
  const g=new T.Group,K=4;w/=K;h/=K;const n=(a,b)=>Math.round(a*b),sh=skin(n(w,44),n(h,44),(u,v)=>[u*w,(v-.5)*h,.012*Math.sin(v*9+u*2)*u],p=>p[0],{thick:.03,round:.03,lift:.02,wall:.09,stitch:{inset:.052,step:.062,r:.0075}})
  const b=new T.Group;b.scale.setScalar(K);g.add(b);b.add(mesh(sh,mat(color,'leather',{roughness:.42,defs:{ST:'.052'}})));if(sh.seam)b.add(mesh(sh.seam,mat(thread||C.bone,'thread',{roughness:.6}),false))
  const L=[];for(let i=0;i<=240;i++)L.push([[.44,(i/240-.5)*h,.05],[0,0,1]]);b.add(mesh(join(sew(L,.062,.0075)),mat(thread||C.bone,'thread',{roughness:.6}),false))
  b.add(mesh(join(rows.map(y=>eyelet(.085).translate(.24,y/K,.052))),mat('#f2ece0','rubber',{metalness:1,roughness:.24})),mesh(join(rows.map(y=>new T.CircleGeometry(.05,24).translate(.24,y/K,.054))),mat('#0d0a07','plain',{roughness:1}),false));return g}

/* ---------- the print the sole leaves, in chalk ---------- */
export function printer(){
  const t=sdf('tread',-1.75,1.75,-.75,.75,150,(X,Z)=>{const o=soleD(X,Z),d=treadD(X,Z);return Math.max(Math.min(d,.05),o>0?-.045:Math.max(-.2,o))})
  return(color,i=0)=>{const m=new T.Mesh(new T.PlaneGeometry(3.5,1.5),decalMat(t,color,'dust',i*1.7));m.material.uniforms.rough.value=.22;m.material.uniforms.ps.value=2.2;m.frustumCulled=false;m.renderOrder=-3;return m}}
/* powder thrown up by a stamp. p: 0..1 */
export function puff(n,color){const p=[],r=[];for(let i=0;i<n;i++){p.push(0,0,0);r.push(hs(i),hs(i+.37),hs(i+.71),hs(i+.13))}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('r',new T.Float32BufferAttribute(r,4))
  const u={p:{value:0},R:{value:new T.Vector2(8,4)},s:{value:1},c:{value:new T.Color(color)}},m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'attribute vec4 r;uniform float p,s;uniform vec2 R;varying float k;varying float z;void main(){float a=r.x*6.2832;float v=.86+r.y*r.y*.9*(1.-pow(1.-p,3.));vec3 q=vec3(cos(a)*R.x*v,sin(a)*R.y*v,.1+r.z*2.6*p*(1.-p*.7));k=(1.-p)*step(.001,p);z=r.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);gl_PointSize=s*(r.w<.965?.9+r.w*r.w*2.2:30.+80.*p*r.y)*28./gl_Position.w;}',fragmentShader:'uniform vec3 c;varying float k,z;void main(){float d=length(gl_PointCoord-.5);float a=z<.965?smoothstep(.5,.3,d):smoothstep(.5,.0,d)*.16;if(a*k<.01)discard;gl_FragColor=linearToOutputTexel(vec4(c,a*k));}'}));m.frustumCulled=false;m.u=u;return m}

/* ---------- gully cricket: an old tennis ball in red electrical tape ---------- */
export function ball(){
  const g=new T.Group,N=16,shell=mat('#d3d64a',[[],`vec3 fp=normalize(vLP);float hh=vLN.x*0.+vSh;float cl=n3(fp*7.);vec3 wv=vec3(n3(fp*5.),n3(fp*5.+9.),n3(fp*5.+17.))-.5;float b=n3(fp*150.+wv*hh*9.);float b2=n3(fp*46.+wv*hh*4.);if(hh>.02&&b*.62+b2*.28+cl*.22<.26+hh*.52)discard;diffuseColor.rgb*=.46+.52*hh+.28*cl;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.34,.2),.35*smoothstep(.5,.8,n3(fp*3.+4.)));fuzz=.35;rgh=.4;`],{roughness:.95})
  const pre=shell.onBeforeCompile;shell.onBeforeCompile=s=>{pre(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vSh;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSh=float(gl_InstanceID)/'+(N-1)+'.;');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vSh;float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)};shell.customProgramCacheKey=()=>'felt'
  const im=new T.InstancedMesh(new T.SphereGeometry(1,72,48),shell,N),M=new T.Matrix4;for(let i=0;i<N;i++){const s=.968+.036*i/(N-1);im.setMatrixAt(i,M.makeScale(s,s,s))}im.castShadow=im.receiveShadow=true;im.frustumCulled=false;g.add(im)
  // tape: pulled tight, each turn riding over the last, one end lifting
  const tm=mat(C.tape,[['rubber'],`{vec2 c=tri(tA,.8,.5);float ln=vn(vec2(vEx.z*3.,vEx.w*19.));float wr=vn(vec2(vEx.z*26.,vEx.w*3.));diffuseColor.rgb*=.80+.18*ln+.14*c.y;bmp=.0035*wr*smoothstep(.62,.9,vn(vec2(vEx.z*4.,vEx.w*2.)))+.0006*ln;rgh=.08*ln;float ed=min(vEx.w,1.-vEx.w);diffuseColor.rgb*=.72+.28*smoothstep(0.,.05,ed);}`],{roughness:.2,side:T.DoubleSide})
  const band=(ax,w,r,a0,a1,wob)=>{const A=new V3(...ax).normalize(),U=new V3().crossVectors(A,Math.abs(A.y)<.9?new V3(0,1,0):new V3(1,0,0)).normalize(),V=new V3().crossVectors(A,U),n=150,k=10,pos=[],ex=[],ix=[]
    for(let i=0;i<=n;i++){const f=lerp(a0,a1,i/n),off=wob*Math.sin(f*2+r*40);for(let j=0;j<=k;j++){const q=j/k*2-1,z=q*w+off+(i==0||i==n?.012*Math.sin(j*9.1):0),l=Math.sqrt(Math.max(.05,1-z*z)),e=Math.abs(q)>.99?-.022:0,lf=i>n-7?(i-n+7)**2*.0016:0,R=r+e+lf+.0025*Math.sin(f*31+q*3),c=Math.cos(f)*l,s=Math.sin(f)*l;pos.push((U.x*c+V.x*s+A.x*z)*R,(U.y*c+V.y*s+A.y*z)*R,(U.z*c+V.z*s+A.z*z)*R);ex.push(0,0,f*1.6,j/k)}}
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j,b=a+1;ix.push(a,b,a+k+1,b,b+k+1,a+k+1)}const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('ex',new T.Float32BufferAttribute(ex,4));G.setIndex(ix);G.computeVertexNormals();return G}
  ;[[[.15,1,.12],.185,1.012,.3,6.75,.02],[[1,.22,.35],.18,1.020,1.2,7.6,-.03],[[-.55,.25,1],.175,1.028,2.2,8.6,.025],[[.75,-.75,.5],.17,1.036,.2,6.4,.0]].forEach(b=>g.add(mesh(band(...b),tm)));return g}

/* ---------- one hawai chappal, years old ---------- */
export function chappal(){
  const g=new T.Group,O=curve([[-1.42,0],[-1.33,.27],[-1.0,.40],[-.45,.39],[.1,.42],[.62,.53],[1.08,.52],[1.38,.33],[1.45,.02],[1.36,-.28],[1.08,-.45],[.62,-.45],[.1,-.36],[-.45,-.35],[-1.0,-.38],[-1.33,-.26]],160,true).flatMap(p=>p)
  const f=p=>polyD([O],p[0],p[2]),Y=(x,z)=>.10*sst(.7,1.7,x)-.035*Math.exp(-((x+1.0)**2*7+z*z*9))-.02*Math.exp(-((x-.72)**2*9+(z-.05)**2*9)),X=u=>lerp(-1.6,1.6,u),Z=v=>lerp(.7,-.7,v)
  // white layer: smooth where the foot has been
  const top=skin(190,84,(u,v)=>[X(u),Y(X(u),Z(v)),Z(v)],f,{thick:.012,round:.014,lift:.045,wall:.055}),bot=skin(190,84,(u,v)=>[X(u),Y(X(u),Z(v))*.55-.002,-Z(v)],f,{thick:.014,round:.016,lift:.105,wall:.12})
  const HOL=[[.80,.045],[-.32,.30],[-.32,-.27]]
  g.add(mesh(top,mat('#ece8db',[['rubber'],`{vec2 c=tri(tA,1.2,.6);vec2 q=vLP.xz;float up=step(.6,vLN.y);vec2 g=fract(q*17.)-.5;float dm=smoothstep(.22,.14,length(g));
    float ft=max(max(1.-length((q-vec2(-.98,0.))/vec2(.40,.27)),1.-length((q-vec2(.60,.05))/vec2(.40,.40))),(1.-length((q-vec2(-.2,.19))/vec2(.75,.16)))*.8);float toe=0.;toe=max(toe,1.-length((q-vec2(1.16,-.17))/vec2(.17,.13)));toe=max(toe,1.-length((q-vec2(1.17,.07))/vec2(.105,.085)));toe=max(toe,1.-length((q-vec2(1.12,.22))/vec2(.09,.075)));toe=max(toe,1.-length((q-vec2(1.04,.345))/vec2(.085,.065)));float w=smoothstep(.0,.42,max(ft,toe)+(fb(q*6.)-.5)*.22)*up;
    bmp=dm*.006*(1.-w)*up;diffuseColor.rgb*=.86+.24*c.y;diffuseColor.rgb*=mix(1.,.93+.07*dm,up);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.25,.19)*(.8+.5*fb(q*11.)),w*.62);rgh=.12-.34*w;}`],{roughness:.62})))
  g.add(mesh(bot,mat('#1f56b8',[['rubber'],`{vec2 c=tri(tA,1.,.8);vec2 q=vLP.xz;float dn=step(.6,-vLN.y);vec2 r=vec2(q.x*9.,q.y*9.+.5*mod(floor(q.x*9.),2.));vec2 k=abs(fract(r)-.5);float lug=smoothstep(.40,.34,max(k.x,k.y));float rim=smoothstep(.05,.06,vEx.x);float wear=smoothstep(.15,.65,max(1.-length((q-vec2(-1.02,.05))/vec2(.46,.36)),1.-length((q-vec2(.62,-.03))/vec2(.5,.42)))+(fb(q*5.)-.5)*.35);
    float l=mix(1.,mix(lug,1.,wear*.92),rim);bmp=.016*l*dn;diffuseColor.rgb*=.80+.34*c.y;diffuseColor.rgb*=mix(1.,.62+.38*l,dn);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.27,.22),dn*(.16+.34*smoothstep(.4,.75,fb(q*4.+2.))));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.5,.72),dn*wear*.35);
    ${HOL.map(h=>`{float d=length(q-vec2(${h[0]},${h[1]}));diffuseColor.rgb*=mix(1.,mix(.30,1.,smoothstep(.085,.098,d)),dn);}`).join('')}}`],{roughness:.6})))
  // the strap: one moulded Y, thick in the middle, ribbed at the edges, its three feet pushed through the sole
  const sm=mat('#1f56b8',[['rubber'],`{vec2 c=tri(tA,1.4,.6);float w=vEx.w>1.?vEx.w-1.:vEx.w;float e=min(w,1.-w);float rb=smoothstep(.07,.10,e)*smoothstep(.20,.16,e);bmp=-.010*rb;diffuseColor.rgb*=.86+.22*c.y;diffuseColor.rgb*=1.-.28*rb;rgh=-.05;}`],{roughness:.42})
  const py=.085,P=[.80,py,.045];for(const s of[1,-1]){const c=curve([[P[0]+.01,py+.10,P[2]+.005*s],[.70,py+.20,P[2]+.09*s],[.48,py+.33,.225*s+.03],[.16,py+.36,.36*s+.02],[-.14,py+.23,.385*s+.01],[-.31,py-.11,.31*s+.01]],60,false);g.add(mesh(ribbon(c,.105,.026,c.map((_,i)=>{const t=i/59;return[.35*(1-t)-.1,1-.55*sst(.45,1,t),s*lerp(.15,1.5,sst(.15,.9,t))]}),{w:t=>lerp(.42,1,sst(0,.35,t))*lerp(1,.72,sst(.75,1,t))}),sm))}
  const post=new T.LatheGeometry([[.058,-.02],[.042,.04],[.036,.10],[.045,.16],[.062,.19],[.055,.215],[.0,.22]].map(p=>new T.Vector2(...p)),20).translate(P[0],py-.03,P[2]);g.add(mesh(post,sm))
  for(const h of HOL)g.add(mesh(new T.LatheGeometry([[.0,-.118],[.066,-.118],[.076,-.112],[.076,-.08]].reverse().map(p=>new T.Vector2(p[0],p[1])),26).translate(h[0],-.0+.03*sst(.7,1.7,h[0]),h[1]),mat('#1a4ba6','rubber',{roughness:.5,side:T.DoubleSide})))
  return g}

/* ---------- vinyl tape, pulled off a roll and slapped on: a word made of strips ---------- */
const TW=.235,TL={F:[.80,[.1,1,.1,-.03],[-.03,.9,.80,.92],[.0,.5,.66,.485]],I:[.22,[.11,1.02,.105,-.02]],X:[.98,[.10,1.02,.88,-.03],[.87,1.01,.11,-.02]],E:[.80,[.1,1.02,.1,-.02],[-.02,.905,.78,.90],[0,.5,.66,.51],[-.03,.085,.80,.10]],D:[.96,[.1,1.02,.1,-.02],[-.02,.91,.66,.90],[.60,.99,.88,.62],[.86,.76,.86,.24],[.88,.38,.60,.01],[-.03,.10,.68,.09]],T:[.88,[-.03,.9,.90,.91],[.435,1.0,.44,-.03]],'.':[.26,[.0,.10,.27,.10]]}
export function tapeWord(txt,color='#29282b'){const g=new T.Group,m=mat(color,[['rubber'],`{vec2 c=tri(tA,1.1,.35);float ln=vn(vec2(vEx.z*3.,vEx.w*40.)+vLP.xy);float w=vn(vec2(vEx.z*17.+vEx.w*5.,vEx.w*4.)+vLP.xy*3.);bmp=.0040*smoothstep(.52,.85,w)+.0008*ln;rgh=.14*ln;diffuseColor.rgb*=.75+.5*c.y;}`],{roughness:.27,side:T.DoubleSide});g.L=[];let a=0,no=0
  for(const c of txt){if(c==' '){a+=.34;continue}const[w,...S]=TL[c],p=new T.Group;for(const[x0,y0,x1,y1]of S){const L=Math.hypot(x1-x0,y1-y0),dx=(x1-x0)/L,dy=(y1-y0)/L,n=44,k=6,P=[],E=[],I=[],s=no++;for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){const u=i/n,v=j/k*2-1,cut=(i==0||i==n)?.012*Math.sin(j*2.7+s)+.018*(hs(s*9+j+i)-.5):0,t=u*L+(i?cut:-cut),h=v*TW/2+.006*Math.sin(u*5+s),z=.006+.006*(s%4)+.05*Math.exp(-(1-u)*L*14)*(hs(s)>.45?1:.2)+.012*Math.exp(-u*L*16);P.push(x0+dx*t-dy*h,y0+dy*t+dx*h,z);E.push(0,0,t*2+s,j/k);if(i&&j){const q=i*(k+1)+j,r=q-k-1;I.push(r-1,q-1,q,r-1,q,r)}}
      const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('ex',new T.Float32BufferAttribute(E,4));G.setIndex(I);G.computeVertexNormals();const q=mesh(G,m);q.position.z=.004*(s%5);p.add(q)}
    p.position.x=a;g.add(p);g.L.push({p,x:a,w,c,S:p.children,u:new T.Vector4});a+=w+.13}
  g.w=a-.13;g.reset=()=>g.L.forEach(l=>{l.p.position.set(l.x,0,0);l.p.rotation.set(0,0,0);l.p.scale.set(1,1,1)});g.at=(x,y,z,s,sy=s)=>{g.reset();g.visible=true;g.position.set(x-g.w*s/2,y,z);g.scale.set(s,sy,s);return g};return g}

/* ---------- gum ---------- */
export function nets(sd,lo,hi,h){ // a smooth skin over any solid: naive surface nets
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),id=(x,y,z)=>x+n[0]*(y+n[1]*z),F=new Float32Array(n[0]*n[1]*n[2]);for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++)F[id(x,y,z)]=sd(lo[0]+x*h,lo[1]+y*h,lo[2]+z*h)
  const V=new Int32Array(F.length).fill(-1),pos=[],ix=[],c=[];for(let i=0;i<8;i++)c.push([i&1,i>>1&1,i>>2])
  for(let z=0;z<n[2]-1;z++)for(let y=0;y<n[1]-1;y++)for(let x=0;x<n[0]-1;x++){let k=0,sx=0,sy=0,sz=0;for(let i=0;i<8;i++)for(const b of[1,2,4]){const j=i|b;if(j==i)continue;const p=c[i],q=c[j],a=F[id(x+p[0],y+p[1],z+p[2])],d=F[id(x+q[0],y+q[1],z+q[2])];if(a<0!=d<0){const t=a/(a-d);k++;sx+=lerp(p[0],q[0],t);sy+=lerp(p[1],q[1],t);sz+=lerp(p[2],q[2],t)}}if(k){V[id(x,y,z)]=pos.length/3;pos.push(lo[0]+(x+sx/k)*h,lo[1]+(y+sy/k)*h,lo[2]+(z+sz/k)*h)}}
  const quad=(a,b,c,d,f)=>f?ix.push(a,b,c,a,c,d):ix.push(a,c,b,a,d,c)
  for(let z=1;z<n[2]-1;z++)for(let y=1;y<n[1]-1;y++)for(let x=1;x<n[0]-1;x++){const a=F[id(x,y,z)]<0;if(a!=F[id(x+1,y,z)]<0)quad(V[id(x,y-1,z-1)],V[id(x,y,z-1)],V[id(x,y,z)],V[id(x,y-1,z)],a);if(a!=F[id(x,y+1,z)]<0)quad(V[id(x-1,y,z-1)],V[id(x-1,y,z)],V[id(x,y,z)],V[id(x,y,z-1)],a);if(a!=F[id(x,y,z+1)]<0)quad(V[id(x-1,y-1,z)],V[id(x,y-1,z)],V[id(x,y,z)],V[id(x-1,y,z)],a)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g}
export const GUMC='#dfb3b2'
export const gumMat=(u,defs)=>mat(GUMC,[['gum'],`{vec2 c=tri(tA,.55,.75);diffuseColor.rgb*=.66+.62*c.y;float th=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.60,.56),.35*th);glow=.15+.20*th;rgh=.26*(1.-c.x)-.04;}`],{u:u||letterU(1),defs,roughness:.30})
/* strings of it, caught in the act of being letters. unit tall, meant to be pulled */
export function gumWord(txt){const g=new T.Group;g.L=[];let a=0
  const ST={E:[.82,[[.10,-.12],[.12,.25],[.09,.55],[.11,1.12],.062],[[.10,.95],[.40,.88],[.80,.93],.055],[[.10,.55],[.36,.485],[.66,.53],.046],[[.10,.15],[.42,.10],[.84,.17],.060]],W:[1.24,[[.02,1.12],[.16,.52],[.33,-.10],.062],[[.33,-.10],[.46,.50],[.60,1.12],.040],[[.64,1.12],[.76,.52],[.90,-.10],.043],[[.90,-.10],[1.07,.52],[1.22,1.12],.064]]}
  for(const c of txt){const[w,...S]=ST[c],L=S.map(s=>{const r=s[s.length-1];return[curve(s.slice(0,-1),12,false),r]}),u=letterU(w),sm=(p,q,k)=>{const h=Math.max(k-Math.abs(p-q),0)/k;return Math.min(p,q)-h*h*k*.25}
    const sd=(x,y,z)=>{let d=9;for(const[P,r]of L){let m=9,t=0;for(let i=0;i<P.length-1;i++){const[ax,ay]=P[i],[bx,by]=P[i+1],ex=bx-ax,ey=by-ay,q=clamp(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey)),e=Math.hypot(x-ax-ex*q,y-ay-ey*q);if(e<m){m=e;t=(i+q)/(P.length-1)}}const e=Math.abs(t-.5)*2,R=r*(.40+.95*e**2.4)+.05*sst(.9,1.12,y)+.06*sst(.08,-.1,y);d=sm(d,Math.hypot(m,z*1.25)-R,.17)}return d+.006*Math.sin(x*31+y*17)*Math.sin(y*23)}
    const h=.0165,ge=nets(sd,[-.14,-.16,-.2],[w+.14,1.14,.2],h),m=mesh(ge,gumMat(u,{GUMMY:1}));m.customDepthMaterial=depthOf(u,{GUMMY:1});const p=new T.Group;p.add(m);p.position.x=a;g.add(p);g.L.push({p,m,u:u.uN.value,x:a,w,c});a+=w+.13}
  g.w=a-.13;g.reset=()=>g.L.forEach(l=>{l.p.position.set(l.x,0,0);l.p.rotation.set(0,0,0);l.p.scale.set(1,1,1);l.u.set(0,0,0,0)});g.at=(x,y,z,s,sy=s)=>{g.reset();g.visible=true;g.rotation.set(0,0,0);g.position.set(x-g.w*s/2,y,z);g.scale.set(s,sy,s);return g};return g}
/* what is left on the ground: flat, uneven, trodden on */
export function gumPad(w,d,seed=1,tread=1){const N=(x,z)=>.055*Math.sin(x*3.1+seed)*Math.cos(z*4.7+seed*2)+.04*Math.sin(x*7.3+z*5+seed)+.02*Math.sin(x*17+seed*3)*Math.sin(z*13),f=p=>{let k=-9;for(let i=0;i<7;i++){const cx=lerp(-w*.42,w*.42,i/6),r=d*(.34+.18*hs(i+seed));k=Math.max(k,r-Math.hypot((p[0]-cx)*.8,p[2]-(hs(i+seed*7)-.5)*d*.22))}return k+N(p[0],p[2])}
  return mesh(skin(Math.round(w*34),Math.round(d*46),(u,v)=>{const x=lerp(-w/2-.3,w/2+.3,u),z=lerp(d*.8,-d*.8,v);const zz=((x*2.2+Math.abs(((z*1.5)%1+1)%1-.5)*1.4)%1+1)%1;return[x,tread*.022*sst(.25,.32,zz)*sst(.85,.78,zz),z]},f,{thick:.085,round:.17,lift:0,wall:.05}),gumMat())}
/* a bubble: thin, uneven, and the word pushes out of it from the inside */
export function bubble(){
  const u={k:{value:0},s:{value:0},tW:{value:null},wS:{value:new T.Vector4(1,1,1,1)},wK:{value:0},uC2:{value:new T.Color(C.mint)}},m=mat(GUMC,[['gum'],`{vec2 c=tri(tA,2.2,.12);float v=n3(vLP*vec3(17.,11.,9.)),v2=n3(vLP*41.+3.);diffuseColor.rgb*=.90+.20*v;float thk=clamp(.64+.28*v+.18*v2+1.1*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.6),0.,1.);diffuseColor.rgb=mix(uC2*.95,diffuseColor.rgb,thk);float th=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));glow=.20-.12*th;rgh=.05*v2;
    if(k>0.){vec3 o=normalize(vLP);float a=acos(clamp(o.z,-1.,1.)),p=atan(o.y,o.x);float e=k*3.4*(1.+.28*sin(p*7.)+.16*sin(p*13.+2.)+.05*sin(p*41.));if(a<e)discard;diffuseColor.rgb*=1.-.3*smoothstep(.10,.0,a-e);bmp+=.05*smoothstep(.10,.0,a-e);}
    if(wK>.01&&vLP.z>0.){vec2 q=vLP.xy/wS.xy+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec2 e=vec2(.004,.004*wS.x/wS.y);float d=(texture2D(tW,q).r-.502)*.4;vec2 gr=vec2(texture2D(tW,q+vec2(e.x,0)).r-texture2D(tW,q-vec2(e.x,0)).r,texture2D(tW,q+vec2(0,e.y)).r-texture2D(tW,q-vec2(0,e.y)).r)*.4/(2.*.004);float W=.11;float t=clamp((d+W*.7)/(2.*W),0.,1.);float sl=6.*t*(1.-t);float in1=t*t*(3.-2.*t);gr/=max(length(gr),.6);dN-=vec3(gr,0.)*sl*wK*wS.z;diffuseColor.rgb*=1.+.22*in1*wK;glow+=.05*in1*wK;}}}`],{u,roughness:.24,side:T.DoubleSide})
  const pre=m.onBeforeCompile;m.onBeforeCompile=s=>{pre(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float s;').replace('vLP=position;','vLP=position;transformed*=1.+.03*s*sin(position.y*4.+position.x*3.+s*20.);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float k,wK;uniform sampler2D tW;uniform vec4 wS;float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}')}
  const g=mesh(new T.SphereGeometry(1,96,64),m);g.k=u.k;g.s=u.s;g.u=u
  g.say=rows=>{const M=.25,H=rows.length*1.12+M*2,Wd=Math.max(...rows.map(textW))+M*2;u.tW.value=sdf('uh'+rows.join(),0,Wd,0,H,84,(x,y)=>Math.max(...rows.map((r,j)=>textD(r,x-(Wd-textW(r))/2,y-M-(rows.length-1-j)*1.12))));g.asp=Wd/H;g.wd=Wd;g.hh=H};return g}

/* ---------- a painted glass sign, then ninety pieces of it ---------- */
export function pane(){
  const cv=document.createElement('canvas'),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
  const u={t:{value:tx},p:{value:0},cr:{value:0},W:{value:new T.Vector2(1,1)},I:{value:new T.Vector2}},m=new T.ShaderMaterial({uniforms:u,vertexShader:`attribute vec2 cen;attribute vec3 rnd;uniform float p,cr;uniform vec2 W,I;varying vec2 q;varying vec3 n,vw;varying float fr;
    mat3 rot(vec3 a,float t){a=normalize(a);float c=cos(t),s=sin(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
    void main(){q=position.xy/W+.5;fr=normal.z;vec2 d=cen-I;float l=length(d);float t=max(0.,p-l*.018);mat3 R=rot(rnd-.5+vec3(.001),t*(3.+rnd.x*9.)+cr*(rnd.y-.5)*.09);vec3 o=vec3(position.xy-cen,position.z);o=R*o;n=R*normal;
     vec3 v=vec3(d/(l+.6)*(7.+rnd.y*8.),9.+rnd.z*24.);vec3 c=vec3(cen,0.)+v*t+vec3(0.,-14.*t*t,0.);c.xy+=normalize(d+.001)*cr*.05*rnd.x;c.z+=cr*.25*exp(-l*.5)*rnd.z;vw=c+o;gl_Position=projectionMatrix*modelViewMatrix*vec4(c+o,1.);}`,
    fragmentShader:`uniform sampler2D t;varying vec2 q;varying vec3 n,vw;varying float fr;void main(){vec3 N=normalize(n);float back=gl_FrontFacing?0.:1.;if(back>.5)N=-N;vec3 E=normalize(vec3(0.,0.,19.)-vw),R=reflect(-E,N);float tilt=step(.0002,abs(N.x)+abs(N.y));float l=mix(1.,.55+.5*max(0.,dot(N,normalize(vec3(-.45,.6,.7)))),tilt);
     vec3 c;if(abs(fr)>.5){c=texture2D(t,q).rgb;if(back>.5)c=mix(c,vec3(.30,.42,.38),.45);}else{float s=.5+.5*sin(q.x*900.+q.y*700.);c=mix(vec3(.10,.30,.24),vec3(.55,.80,.70),.25+.5*s*max(0.,N.y+.3));l=1.;}
     float win=smoothstep(.86,.90,dot(R,normalize(vec3(-.35,.5,.8))));float f=.05+.5*pow(1.-max(0.,dot(N,E)),4.);gl_FragColor=linearToOutputTexel(vec4(c*l+vec3(1.,.97,.92)*win*.28*tilt+f*tilt*.35,1.));}`,side:T.DoubleSide})
  const g=new T.Mesh(new T.BufferGeometry,m);g.frustumCulled=false;g.u=u
  g.fit=(W,H,ix,iy,tall)=>{u.W.value.set(W,H);u.I.value.set(ix,iy);const S=[];for(let i=0;i<130;i++){const a=hs(i)*2*PI,r=(hs(i+50)**1.25)*Math.hypot(W,H)*.62+.25;const x=ix+Math.cos(a)*r,y=iy+Math.sin(a)*r;if(Math.abs(x)<W/2+.4&&Math.abs(y)<H/2+.4)S.push([x,y])}
    const P=[],N=[],E=[],R=[];S.forEach((s,k)=>{let c=[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2]];for(const q of S){if(q==s)continue;const mx=(s[0]+q[0])/2,my=(s[1]+q[1])/2,nx=q[0]-s[0],ny=q[1]-s[1],o=[];for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],da=(a[0]-mx)*nx+(a[1]-my)*ny,db=(b[0]-mx)*nx+(b[1]-my)*ny;if(da<=0)o.push(a);if(da*db<0){const t=da/(da-db);o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}}c=o;if(!c.length)break}
      if(c.length<3)return;let x=0,y=0;c.forEach(p=>{x+=p[0]/c.length;y+=p[1]/c.length});const r=[hs(k),hs(k+31),hs(k+77)],add=(p,n)=>{P.push(...p);N.push(...n);E.push(x,y);R.push(...r)},th=.10;for(let i=1;i<c.length-1;i++){for(const q of[c[0],c[i],c[i+1]])add([q[0],q[1],0],[0,0,1]);for(const q of[c[0],c[i+1],c[i]])add([q[0],q[1],-th],[0,0,-1])}
      for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[(b[1]-a[1])/l,-(b[0]-a[0])/l,0];for(const[q,z]of[[a,0],[a,-th],[b,0],[b,0],[a,-th],[b,-th]])add([q[0],q[1],z],n)}})
    const B=new T.BufferGeometry,A=(n,a,k)=>B.setAttribute(n,new T.Float32BufferAttribute(a,k));A('position',P,3);A('normal',N,3);A('cen',E,2);A('rnd',R,3);g.geometry.dispose();g.geometry=B
    const K=Math.min(170,1900/Math.max(W,H));cv.width=W*K;cv.height=H*K;const x=cv.getContext('2d');x.scale(K,K);x.fillStyle='#efe4cf';x.fillRect(0,0,W,H)
    // sign painter: flat red, a thin line round it, brush marks you only see up close
    const L=tall?['NO','CRICK','ET.']:['NO','CRICKET.'],vw=g.vw,vh=g.vh;let y;x.fillStyle='#c8231a';const fs=L.map(l=>{x.font='100px Archivo Black';return Math.min(vw*(tall?.82:.86)/x.measureText(l).width*100,tall?3.1:4.6)});x.textAlign='center';const tot=fs.reduce((a,b)=>a+b*.70+.42,-.42);y=H/2-tot/2-(tall?0:.0);L.forEach((l,i)=>{y+=fs[i]*.70;x.font=fs[i]+'px Archivo Black';x.fillText(l,W/2,y);y+=.42})
    x.strokeStyle='#c8231a';x.lineWidth=.09;const bx=vw*.955,by=vh*.80,oy=H/2+(tall?0:.12);x.strokeRect(W/2-bx/2,oy-by/2,bx,by)
    for(let i=0;i<900;i++){const a=hs(i+3);x.fillStyle=a>.5?'rgba(255,250,238,.05)':'rgba(70,30,10,.045)';x.fillRect(hs(i)*W-1,hs(i+400)*H,.6+hs(i+7)*2.6,.012+.03*hs(i+11))}
    for(let i=0;i<70;i++){x.fillStyle='rgba(60,40,25,'+(.08+.2*hs(i+91))+')';x.beginPath();x.arc(hs(i+20)*W,hs(i+120)*H,.012+.03*hs(i+60)**3,0,7);x.fill()}
    tx.dispose();tx.needsUpdate=true}
  return g}

/* ---------- somebody's wall, somebody's window ---------- */
export function gullyWall(color){const m=mat(color,'plaster',{roughness:.95,extra:`{float dr=smoothstep(.55,.8,fb(vec2(vLP.x*.8,vLP.y*.12+3.)))*.22;diffuseColor.rgb*=1.-dr;float pl=smoothstep(.655,.668,fb(vLP.xy*.42+5.));float ed=smoothstep(.640,.656,fb(vLP.xy*.42+5.))-pl;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.42,.34)*(.8+.4*c.y),pl);diffuseColor.rgb*=1.+.25*ed;}`});const q=mesh(new T.PlaneGeometry(70,44),m,false);return q}
export function stumps(){const S=[[-.55,-1.6,-.50,1.55],[0,-1.62,.02,1.6],[.56,-1.58,.55,1.56],[-.58,1.72,-.03,1.70],[.04,1.74,.60,1.68]],w=(x,y,i)=>.052+.012*Math.sin(x*9+y*5+i);const t=sdf('stumps',-1.1,1.1,-2,2.1,90,(x,y)=>Math.max(...S.map((s,i)=>w(x,y,i)-segD(x,y,...s))));const m=new T.Mesh(new T.PlaneGeometry(2.2,4.1).translate(0,.05,0),decalMat(t,C.chalk,'dust',3));m.material.uniforms.rough.value=.35;m.frustumCulled=false;return m}
export function windowBox(w,h){
  const PAINT=`{float g=vn(vec2(vLP.x*(LV>.5?1.5:40.),vLP.y*(LV>.5?40.:1.5)));vec2 c=tri(tA,.5,.7);diffuseColor.rgb*=.80+.20*g+.2*(c.y-.5);float ch=smoothstep(.70,.73,fb(vLP.xy*vec2(3.4,2.2)+vLP.z*7.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.25,.17)*(.7+.6*g),ch);rgh+=.35*ch;bmp=-.012*ch+.004*g;}`
  const g=new T.Group,fr=mat('#e9dcc2',[['plaster'],PAINT],{roughness:.6,defs:{LV:'0.'}}),sh=mat(C.green,[['plaster'],PAINT],{roughness:.42,defs:{LV:'0.'}}),lv=mat(C.green,[['plaster'],PAINT],{roughness:.42,defs:{LV:'1.'}}),dk=new T.MeshBasicMaterial({color:'#160d08'})
  g.add(mesh(new T.PlaneGeometry(w,h).translate(0,0,.04),dk,false));const t=.2;g.add(mesh(join([box(w+2*t,t,.42,0,h/2+t/2,.12),box(t,h,.42,-w/2-t/2,0,.12),box(t,h,.42,w/2+t/2,0,.12),box(w+3.4*t,.16,.95,0,-h/2-.08,.36),box(w+3*t,.10,.8,0,-h/2-.21,.30),box(w+3.2*t,.13,.75,0,h/2+t+.06,.3)]),fr))
  const iron=new T.MeshStandardMaterial({color:'#2a2724',roughness:.5,metalness:.6})
  g.S=[-1,1].map(s=>{const p=new T.Group,W=w/2,b=[box(.2,h,.13,-s*.1,0,0),box(.2,h,.13,-s*(W-.1),0,0)],r=[box(W-.4,.22,.13,-s*W/2,h/2-.11,0),box(W-.4,.26,.13,-s*W/2,-h/2+.13,0),box(W-.4,.18,.13,-s*W/2,0,0)];const n=20;for(let i=0;i<n;i++){const y=lerp(-h/2+.38,h/2-.33,i/(n-1));if(Math.abs(y)<.14)continue;r.push(new T.BoxGeometry(W-.38,.17,.022).rotateX(-.62).translate(-s*W/2,y,0))}
    p.add(mesh(join(b),sh),mesh(join(r),lv),mesh(join([[h*.34],[-h*.34]].map(y=>box(.34,.07,.02,-s*.12,y[0],.075)).concat([[h*.34],[-h*.34]].map(y=>new T.CylinderGeometry(.045,.045,.26,12).translate(0,y[0],.07)))),iron));p.position.set(s*W,0,.24);p.s=s;g.add(p);return p})
  return g}

/* ---------- water: takes the colour behind it, dark at the top, bright where the light collects ---------- */
export function waterMat(bg,o={}){const u={wb:{value:new T.Color(bg)}},m=new T.MeshStandardMaterial({color:'#0a0f14',roughness:.03,metalness:0,envMapIntensity:1.5,side:o.side||T.FrontSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 wb;').replace('#include <opaque_fragment>',`{vec3 V0=normalize(vViewPosition);float f=1.-saturate(abs(dot(normal,V0)));float up=normal.y*.8-normal.x*.35;vec3 body=wb*mix(2.6,.62,smoothstep(-.8,.7,up));body=mix(body,wb*1.02,smoothstep(.75,.0,f)*.55);body*=1.-.45*smoothstep(.55,.95,f);vec3 Rr=reflect(-V0,normal);float wn=smoothstep(.80,.90,dot(Rr,normalize(vec3(-.45,.62,.62))))+.55*smoothstep(.93,.96,dot(Rr,normalize(vec3(.8,.25,.5))));float sk=smoothstep(.1,.9,Rr.y);outgoingLight=outgoingLight*1.1+body+vec3(.95,1.,1.)*wn*.85+vec3(.35,.55,.7)*sk*(.10+.55*pow(f,3.));}\n#include <opaque_fragment>`)};m.wb=u.wb;m.customProgramCacheKey=()=>'water'+(o.side||0);return m}
export function crown(bg){
  const nu=359,nv=22,g=new T.PlaneGeometry(1,1,nu,nv),m=mesh(g,waterMat(bg,{side:T.DoubleSide})),NT=18
  const lo=f=>{const q=f*NT/(2*PI),i=Math.floor(q),t=q-i,c=.35+.3*hs(i%NT+5);return Math.exp(-(((t-c)/(.12+.05*hs(i%NT)))**2))*(.35+1.05*hs(i%NT+40))}
  m.set=(r,h,sp,ez)=>{const a=g.attributes.position;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const k=j*(nu+1)+i,v=1-j/nv,f=(i%nu)/nu*2*PI,l=lo(f),rip=.05*Math.sin(f*23+v*5)+.035*Math.sin(f*41-v*9),H=h*(v*.55+sp*l*v**3),R=r*(1+.10*v+.42*v*v*(.55+.45*l)+rip*v*.6)+.05*Math.sin(f*7);a.setXYZ(k,Math.cos(f)*R*1.5,H,Math.sin(f)*R*ez)}a.needsUpdate=true;g.computeVertexNormals()}
  m.tips=NT;m.tip=(i,r,h,sp,ez)=>{const c=.35+.3*hs(i+5),f=(i+c)/NT*2*PI,l=.35+1.05*hs(i+40),R=r*(1+.10+.42*(.55+.45*l));return[Math.cos(f)*R*1.5,h*(.55+sp*l),Math.sin(f)*R*ez,l]};return m}
export function puddle(bg){
  const u={k:{value:0},uClk:{value:0},a:{value:new T.Color(bg)}},m=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float k,uClk;uniform vec3 a;varying vec2 q;${NZ}float H(vec2 p){float r=length(p),h=0.;for(int i=0;i<4;i++){float R=k*1.5-float(i)*.14;h+=step(0.,R)*exp(-pow((r-R)/.022,2.))*(1.-.18*float(i))*step(.12,k);}return h*.035+.010*fb(p*5.+uClk*.4);}
    void main(){float f=atan(q.y,q.x),r=length(q);float e=.84+.10*(fb(vec2(cos(f),sin(f))*1.6+4.)-.5)*2.+.02*sin(f*9.+2.);float w=fwidth(r);float al=1.-smoothstep(e-w,e+w,r);if(al<.01)discard;vec2 d=vec2(.004,0);float h=H(q);vec3 n=normalize(vec3(h-H(q+d.xy),.004,h-H(q+d.yx)));n.xz+=q/r*smoothstep(e-.035,e,r)*.8;n=normalize(n);
    vec3 R=reflect(normalize(vec3(0.,-.42,-1.)),n);float sky=smoothstep(.0,.9,R.y);float win=smoothstep(.93,.965,dot(normalize(R),normalize(vec3(-.42,.62,-.62))));vec3 c=a*(.42+.55*smoothstep(1.,.2,r))+mix(vec3(.02,.05,.08),vec3(.42,.55,.66),sky)*(.25+.75*pow(1.-max(0.,n.y*.42),3.))*.7+win*.9;c*=1.-.4*smoothstep(e-.012,e,r);gl_FragColor=linearToOutputTexel(vec4(c,al*.96));}`}));m.u=u;m.frustumCulled=false;return m}
export function drops(n,bg){const m=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),waterMat(bg),n);m.castShadow=true;m.frustumCulled=false;const M=new T.Matrix4,p=new V3,q=new T.Quaternion,s=new V3,Y=new V3(0,1,0),D=new V3;let k=0;m.bg=c=>m.material.wb.value.set(c);m.begin=()=>k=0;m.put=(x,y,z,r,ry=r,d)=>{if(k>=n)return;p.set(x,y,z);s.set(r,ry,r);if(d){D.set(...d).normalize();q.setFromUnitVectors(Y,D)}else q.identity();m.setMatrixAt(k++,M.compose(p,q,s))};m.end=()=>{m.count=k;m.instanceMatrix.needsUpdate=true};return m}

/* ---------- one box: corrugated board, printed one colour, flutes showing on every cut edge ---------- */
const KRAFT='#c39a6a'
export function shoebox(tall){
  const g=new T.Group,W=tall?3.9:6.8,H=tall?4.9:3.5,D=tall?3.3:4.2,t=.11,V=(x,y,z)=>({value:new V3(x,y,z)})
  const board=(S,lid)=>mat(KRAFT,[['card'],`{vec2 c=tri(tA,.36,.5);diffuseColor.rgb*=.66+.66*c.y;vec3 a=abs(vLP-vec3(0.,uS.y*.5*(LID>.5?-1.:1.),0.));vec3 e=uS*.5-a;float cut=LID>.5?step(vLN.y,-.8)*step(vLP.y,-uS.y+.02):step(.8,vLN.y)*step(uS.y-.02,vLP.y);
     if(cut>.5){float alongX=step(e.z,e.x);float ac=(alongX>.5?e.z:e.x)/${t.toFixed(3)};float l=(alongX>.5?vLP.x:vLP.z);float wv=.5+.33*sin(l*46.);float on=max(smoothstep(.16,.08,ac),max(smoothstep(.84,.92,ac),smoothstep(.16,.07,abs(ac-wv))));diffuseColor.rgb*=mix(.20,.95,on);}
     else{vec3 f=vec3(1.)-step(.8,abs(vLN));float ed=min(min(f.x>.5?e.x:9.,f.y>.5&&LID<.5?min(e.y,9.):9.),f.z>.5?e.z:9.);float wn=smoothstep(.09,.0,ed+(fb(vLP.xy*6.+vLP.z*5.)-.5)*.10);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.32+.03,wn*.75);float cr=smoothstep(.62,.80,fb(vLP.xz*1.1+vLP.y*.9));diffuseColor.rgb*=1.-.13*cr;}
     rgh=.12;}`],{u:{uS:V(...S)},defs:{LID:lid?'1.':'0.'},roughness:.82})
  const pre=(m)=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uS;')};return m}
  const b=new T.Group;b.add(mesh(join([box(W,H,t,0,H/2,D/2-t/2),box(W,H,t,0,H/2,-D/2+t/2),box(t,H,D-2*t,W/2-t/2,H/2,0),box(t,H,D-2*t,-W/2+t/2,H/2,0),box(W-2*t,t,D-2*t,0,t/2,0)]),pre(board([W,H,D],0))))
  const l=new T.Group,lw=W+.26,ld=D+.26,lh=.72;l.add(mesh(join([box(lw,t,ld,0,-t/2,0),box(lw,lh-t,t,0,-(lh+t)/2,ld/2-t/2),box(lw,lh-t,t,0,-(lh+t)/2,-ld/2+t/2),box(t,lh-t,ld-2*t,lw/2-t/2,-(lh+t)/2,0),box(t,lh-t,ld-2*t,-lw/2+t/2,-(lh+t)/2,0)]),pre(board([lw,lh,ld],1))))
  g.add(b,l);g.body=b;g.lid=l;g.S=[W,H,D]
  // the print: one pass of black, a dry stamp on rough board
  const px=170,cv=document.createElement('canvas');cv.width=W*px;cv.height=H*px;const tx=new T.CanvasTexture(cv);tx.anisotropy=8;const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:tx},c:{value:new T.Color('#1a120b')}},vertexShader:'varying vec2 q,p;void main(){q=uv;p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D t;uniform vec3 c;varying vec2 q,p;${NZ}void main(){float a=texture2D(t,q).r;float dry=smoothstep(.30,.55,vn(p*vec2(30.,44.))*.6+vn(p*vec2(8.,95.))*.4+.18*fb(p*1.6));a*=mix(.55,1.,dry)*(.82+.18*fb(p*2.));if(a<.01)discard;gl_FragColor=linearToOutputTexel(vec4(c,a*.92));}`})
  const pl=new T.Mesh(new T.PlaneGeometry(W,H).translate(0,H/2,D/2+.006),pm);b.add(pl)
  g.print=()=>{const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,cv.width,cv.height);x.scale(px,px);x.fillStyle=x.strokeStyle='#fff';x.textBaseline='alphabetic'
    const fit=(s,w,mx)=>{x.font='100px Archivo Black';const f=Math.min(mx,w/x.measureText(s).width*100);x.font=f+'px Archivo Black';return f},arrow=(X,Y,s)=>{x.beginPath();[[0,0],[.5,.46],[.2,.46],[.2,1],[-.2,1],[-.2,.46],[-.5,.46]].forEach((p,i)=>x[i?'lineTo':'moveTo'](X+p[0]*s,Y+p[1]*s));x.fill();x.fillRect(X-.5*s,Y+1.1*s,s,.12*s)}
    const small=(X,Y,w)=>{x.lineWidth=.022;x.strokeRect(X,Y,w,.56);fit('CONTENTS: 1 SHOE',w-.24,.2);x.fillText('CONTENTS: 1 SHOE',X+.12,Y+.25);fit('NOT A PAIR',w-.24,.2);x.fillText('NOT A PAIR',X+.12,Y+.46)}
    if(tall){let y=.86;for(const s of['THIS','SIDE','UP']){const f=fit(s,s=='UP'?1.75:W-.5,1.5);y+=f*.72;x.fillText(s,.25,y);y+=.16}arrow(W-.72,y-.98,.72);small(.25,H-.80,1.9)}
    else{let y=.90;let f=fit('THIS SIDE',W-.6,1.6);y+=f*.72;x.fillText('THIS SIDE',.3,y);y+=.17;f=fit('UP',2.0,1.5);y+=f*.72;x.fillText('UP',.3,y);arrow(3.3,y-f*.70,.90);small(W-2.35,y-.56,2.05)}
    tx.needsUpdate=true};g.print();document.fonts?.load('20px "Archivo Black"').then(g.print)
  return g}
/* tissue: a flat sheet that has been in a fist. Every line on it is a fold */
export function tissue(n,res=46){const g=new T.PlaneGeometry(1,1,res,res),a=g.attributes.position,F=[];for(let i=0;i<30;i++){const f=hs(i+.5)*PI*2;F.push([Math.cos(f),Math.sin(f),(hs(i+60)-.5)*1.1,(.05+.20*hs(i+90)**2)*(i%2?1:-1)])}
  for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);let z=0,X=x,Y=y;for(const[c,s,o,k]of F){const d=x*c+y*s-o;const v=Math.abs(d);z+=v*k;X-=c*Math.sign(d)*v*.02;Y-=s*Math.sign(d)*v*.02}a.setXYZ(i,X,Y,z*.8+.22*(x*x-.6*y*y)+.07*Math.sin(x*5+y*3))}g.computeVertexNormals()
  const m=new T.InstancedMesh(g,mat('#f3efe6',[['crumple'],`{vec2 c=tri(tA,.8,1.1);diffuseColor.rgb*=.80+.36*c.y;float th=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));glow=.16;rgh=.2;}`],{roughness:.7,side:T.DoubleSide}),n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;return m}

/* ---------- socks. Odd ones, one with a hole. Nobody in them ---------- */
export function sock(main,trim,hole){
  const sp=curve([[-.98,2.55,0,.40,.40],[-.985,2.15,0,.385,.40],[-.98,1.75,0,.375,.40],[-.96,1.35,0,.355,.385],[-.93,1.02,0,.345,.38],[-.90,.76,0,.355,.44],[-.80,.52,0,.365,.535],[-.56,.385,0,.375,.47],[-.22,.36,0,.385,.375],[.20,.325,.005,.41,.325],[.62,.285,.01,.44,.285],[.98,.25,0,.42,.245],[1.24,.225,-.02,.345,.20],[1.38,.21,-.03,.21,.13],[1.43,.205,-.035,.02,.015]],150,false),n=149,m=72,P=[],E=[],I=[]
  let L=0;for(let i=0;i<=n;i++){const p=sp[i],q=sp[Math.max(0,i-1)],r=sp[Math.min(n,i+1)],tx=r[0]-q[0],ty=r[1]-q[1],l=Math.hypot(tx,ty),nx=-ty/l,ny=tx/l;if(i)L+=Math.hypot(p[0]-q[0],p[1]-q[1]);const v=i/n
    const an=sst(.30,.40,v)*sst(.56,.47,v),lg=sst(.02,.1,v)*sst(.42,.25,v);for(let j=0;j<=m;j++){const f=j/m*2*PI,c=Math.cos(f),s=Math.sin(f),k=1+an*(.055*Math.sin(v*150+Math.sin(f*2)*2.5)*Math.max(.15,c*.5+.5))+lg*.018*Math.sin(v*62+c*2.2+s)+(v<.11?.012:0);const rr=p[4]*k,rz=p[3]*k;let X=p[0]+nx*c*rr,Y=p[1]+ny*c*rr,Z=p[2]+s*rz;if(Y<.0)Y=0;if(p[1]<.6&&Y<.06)Y=Math.max(.0,Y*.5);P.push(X,Y,Z);E.push(0,0,j/m,L);if(i&&j){const a=i*(m+1)+j,b=a-m-1;I.push(b-1,b,a,b-1,a,a-1)}}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('ex',new T.Float32BufferAttribute(E,4));g.setIndex(I);g.computeVertexNormals();let vol=0;for(let i=0;i<I.length;i+=3){const[A,B,D]=[I[i],I[i+1],I[i+2]].map(k=>[P[k*3],P[k*3+1],P[k*3+2]]);vol+=A[0]*(B[1]*D[2]-B[2]*D[1])+A[1]*(B[2]*D[0]-B[0]*D[2])+A[2]*(B[0]*D[1]-B[1]*D[0])}if(vol<0){I.reverse();g.setIndex(I);g.computeVertexNormals()}
  const u=letterU(1);u.uC2={value:new T.Color(trim)};const D={SHOE:1,HOLE:hole?'1.':'0.',LL:L.toFixed(3)},mt=mat(main,[['knit'],`{float len=vEx.w;float rib=step(len,.42);float toe=step(LL-.52,len);float heel=step(length((vLP.xy-vec2(-1.14,.20))*vec2(1.,.92)),.50);float st=step(abs(len-.62),.055)+step(abs(len-.80),.055);vec3 yarn=mix(diffuseColor.rgb,uC2,clamp(toe+heel+st,0.,1.));
    vec2 q=vec2(vEx.z*92.,len*40.);float col=floor(q.x);float f=fract(q.x);float s=abs(f-.5)*2.;float fy=fract(q.y+s*.62);float h=sqrt(max(0.,1.-pow((s-.48)*1.9,2.)))*smoothstep(0.,.25,fy)*smoothstep(1.,.72,fy);float fz=clamp(1.5-fwidth(q.x)*1.7,0.,1.);h=mix(.62,h,fz);float rb=.5+.5*cos(vEx.z*23.*6.2832);
    diffuseColor.rgb=yarn*(.34+.74*h)*(.90+.2*vn(q*vec2(1.,.3)))*mix(1.,.55+.5*rb,rib);bmp=h*.006*fz+rib*rb*.022;fuzz=.5;rgh=.3;float dirt=smoothstep(.16,.0,vLP.y)*smoothstep(.2,.6,fb(vLP.xz*4.)+.15);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.12,.09),.6*dirt);
    if(HOLE>.5){vec2 o=vec2(vLP.x-1.20,(vLP.z-.15)*1.0);float r=length(o*vec2(1.,1.05))+.007*sin(atan(o.y,o.x)*9.)+.006*sin(atan(o.y,o.x)*23.);if(vLP.y>.2&&r<.105)discard;diffuseColor.rgb*=mix(1.,.62,smoothstep(.15,.105,r)*step(.2,vLP.y));}
    if(!gl_FrontFacing)diffuseColor.rgb*=.16;}`],{u,defs:D,roughness:.9,side:T.DoubleSide}),o=mesh(g,mt);o.customDepthMaterial=depthOf(u,{SHOE:1});o.bend=u.uBend.value;const G=new T.Group;G.add(o);G.bend=o.bend;return G}
