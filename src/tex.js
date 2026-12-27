/* Surfaces, drawn by the graphics card once at start: real-looking grain, nap, weave and wear, as tiling maps.
   red, green = slope, blue = height, alpha = how the colour varies */
import * as T from 'three'
const LIB=`
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec2 h22(vec2 p){return vec2(h1(p),h1(p+37.7));}
float N(vec2 u,float q){vec2 p=u*q,i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h1(mod(i,q)),h1(mod(i+vec2(1,0),q)),f.x),mix(h1(mod(i+vec2(0,1),q)),h1(mod(i+vec2(1,1),q)),f.x),f.y);}
float N2(vec2 u,vec2 q){vec2 p=u*q,i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(mod(i,q)),h1(mod(i+vec2(1,0),q)),f.x),mix(h1(mod(i+vec2(0,1),q)),h1(mod(i+vec2(1,1),q)),f.x),f.y);}
float F(vec2 u,float q){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*N(u,q);q*=2.;w*=.5;u+=.37;}return a/.97;}
vec2 V(vec2 u,float q,float j){vec2 p=u*q,i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=mix(vec2(.5),h22(mod(i+g,q)),j);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
float hair(vec2 u,float q,float s){vec2 w=u+vec2(N(u,q)-.5,N(u+.5,q)-.5)*s;return w.x;}
`
/* x = height, y = colour */
const K={
 /* full-grain leather: pebbles with fine valleys, pores, and the odd vein */
 leather:[1.05,`vec2 w=u+.006*vec2(N(u,9.)-.5,N(u+.3,9.)-.5)*3.;vec2 a=V(w,46.,1.),b=V(w+.13,93.,1.);float g=smoothstep(0.,.62,a.y-a.x),g2=smoothstep(0.,.6,b.y-b.x);float pore=smoothstep(.12,.02,V(u+.4,25.,1.).x);
  return vec2(g*.75+g2*.3+F(u,6.)*.5-pore*.5,.56+.17*(F(u+.2,5.)-.5)*2.-.13*(1.-g)-.10*pore);`],
 /* nap: short fibres lying in brushed patches */
 suede:[.8,`vec2 w=u+vec2(F(u,5.)-.5,F(u+.4,5.)-.5)*.05;float f=N2(w+vec2(0,.1),vec2(210.,120.))*.5+N2(w.yx,vec2(260.,150.))*.35+N(w,380.)*.3;return vec2(f,.5+(F(u,4.)-.5)*.9+(f-.55)*.75);`],
 /* moulded rubber: fine blast texture, a few scrapes */
 rubber:[.35,`float s=0.;for(int i=0;i<7;i++){float k=float(i);vec2 c=vec2(h1(vec2(k,1.)),h1(vec2(k,2.)));float a=h1(vec2(k,3.))*3.14;vec2 d=fract(u-c+.5)-.5;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;s+=smoothstep(.0022,.0,abs(d.y+.03*d.x*d.x))*smoothstep(.16,.05,abs(d.x))*N(u,40.);}
  float g=N(u,190.)*.6+N(u,90.)*.4;return vec2(g-s*.9,.5+(F(u,4.)-.5)*.5-s*.35+(g-.5)*.12);`],
 /* cotton jersey lining: little columns of loops */
 knit:[1.6,`vec2 q=u*vec2(38.,44.);float c=floor(q.x);q.y+=.0;vec2 f=fract(q)-.5;float s=abs(f.x);float v=fract(q.y+s*1.3);float l=smoothstep(.0,.35,v)*smoothstep(1.,.65,v)*(1.-smoothstep(.36,.5,s))*smoothstep(.0,.13,s+.02);return vec2(l+N(u,220.)*.25,.42+.35*l+(N(u,220.)-.5)*.3+(F(u,5.)-.5)*.25);`],
 /* plain weave cotton, slubs and all */
 weave:[1.5,`vec2 q=u*56.;vec2 i=floor(q),f=fract(q)-.5;float o=mod(i.x+i.y,2.);vec2 g=o>.5?f:f.yx;float k=sqrt(max(0.,1.-g.x*g.x*4.))*(.65+.35*cos(g.y*3.14));float y=N2(u,o>.5?vec2(56.,7.):vec2(7.,56.));float fb=N2(u,o>.5?vec2(420.,56.):vec2(56.,420.));return vec2(k*(.7+.4*y)+fb*.16,.3+.45*k+(y-.5)*.35+(fb-.5)*.2);`],
 /* brushed wool felt */
 felt:[1.2,`float a=0.;for(int i=0;i<4;i++){float k=float(i);vec2 w=u+k*.31+vec2(N(u+k*.17,7.)-.5,N(u+k*.27,7.)-.5)*.16;float t=N2(k<2.?w:w.yx,vec2(95.,13.));a=max(a,1.-abs(t-.5)*5.);}return vec2(a*.8+N(u,240.)*.3,.32+a*.5+(F(u,4.)-.5)*.5);`],
 /* brown board: long fibres, recycled flecks, the flutes showing through */
 card:[.5,`float f=N2(u,vec2(18.,230.))*.5+N2(u+.2,vec2(30.,420.))*.5;float fl=smoothstep(.77,.9,N2(u+.5,vec2(60.,190.)));float dk=smoothstep(.8,.93,N2(u+.7,vec2(150.,70.)));float r=.5+.5*cos(u.x*6.28318*20.);return vec2(f*.45+r*.5,.5+(f-.5)*.35+(F(u,3.)-.5)*.25+fl*.16-dk*.3+(r-.5)*.07);`],
 /* old limewash over plaster */
 plaster:[1.0,`float a=F(u,4.),b=F(u+.4,9.);float br=N2(u+vec2(0,.02*N(u,5.)),vec2(6.,120.))*.5+N2(u.yx,vec2(5.,90.))*.5;float pit=smoothstep(.16,.03,V(u,17.,1.).x)*step(.55,N(u,17.));return vec2(a*1.2+b*.5+br*.07-pit*.4+N(u,200.)*.1,.5+(a-.5)*.8+(br-.5)*.10-pit*.35);`],
 /* chewed, trodden, dried */
 gum:[1.4,`vec2 w=u+vec2(F(u,3.)-.5,F(u+.4,3.)-.5)*.12;float a=N2(w,vec2(9.,34.)),b=N(w,60.);float pit=smoothstep(.2,.02,V(u,13.,1.).x);float dirt=smoothstep(.17,.09,V(u,31.,1.).x+.05*N(u,200.))*smoothstep(.48,.62,F(u,4.));return vec2(a*.7+b*.2-pit*.5,.5+(a-.5)*.3-dirt*.5-pit*.12);`],
 /* outsole lugs, seen from the ground: flat tops, steep walls */
 tread:[2.2,`vec2 q=u*vec2(4.,5.);float z=fract(q.y+abs(fract(q.x)-.5)*1.3);float l=smoothstep(.10,.155,z)*smoothstep(.90,.845,z);float s=smoothstep(.0,.02,abs(fract(q.x*2.)-.5)-.0);float f=N(u,190.)*.05;return vec2(l*(.9)+f*l,.2+.42*l+(F(u,5.)-.5)*.22+N(u,190.)*.06);`],
 /* balled-up tissue: hard little folds */
 crumple:[2.6,`vec2 w=u+.02*vec2(F(u,4.)-.5,F(u+.4,4.)-.5);float a=0.,k=1.;for(int i=0;i<4;i++){float q=5.*pow(1.9,float(i));q=floor(q);vec2 v=V(w+float(i)*.21,q,1.);a+=k*(v.y-v.x);k*=.52;}return vec2(a*.62,.5+(a-.8)*.22);`],
 plain:[0.,`return vec2(.5);`]
}
const D={}
let G=null
export function init(gl,small){G={gl,small}}
export function tex(kind){return D[kind]??=(()=>{
  const n=G.small?768:1024,rt=new T.WebGLRenderTarget(n,n,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,depthBuffer:false,anisotropy:G.small?4:8})
  const m=new T.ShaderMaterial({depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;${LIB}vec2 H(vec2 u){${K[kind][1]}}void main(){const float e=1./1024.;vec2 c=H(u);float s=${K[kind][0].toFixed(3)}*.5;float dx=(H(u+vec2(e,0)).x-H(u-vec2(e,0)).x)*s,dy=(H(u+vec2(0,e)).x-H(u-vec2(0,e)).x)*s;gl_FragColor=vec4(.5-clamp(dx,-1.,1.)*.5,.5-clamp(dy,-1.,1.)*.5,clamp(c.x*.7,0.,1.),clamp(c.y,0.,1.));}`})
  const q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;const s=new T.Scene;s.add(q);const o=G.gl.getRenderTarget();G.gl.setRenderTarget(rt);G.gl.render(s,new T.Camera);G.gl.setRenderTarget(o);m.dispose();return rt.texture})()}
