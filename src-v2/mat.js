/* materials: real surfaces (tex.js) on things that can be bent, squashed, stretched and pulled */
import * as T from 'three'
import {tex} from './tex.js'
export const C={bone:'#e6dccb',chalk:'#f7f1e6',green:'#12543d',gum:'#9d6632',ink:'#15120f',tape:'#e6352a',
  fire:'#f2502a',cobalt:'#1f46d8',forest:'#0c5740',sun:'#f6b414',mint:'#9fd3c4',wall:'#cd7a50',night:'#1c4d7c',rose:'#f2a3b5',sky:'#79bfe6'}
export const HAND={uG:{value:new T.Vector4(0,0,0,2)},uGo:{value:new T.Vector3}},CLK={value:0}
const HEAD=`uniform vec4 uG,uBend,uN;uniform vec3 uGo;uniform float uClk,uWid;`
const BODY=`
#ifdef SHOE
 {float bk=smoothstep(.9,.1,transformed.x),a=uBend.x*bk;vec2 pv=vec2(.6,.05),d=transformed.xy-pv;transformed.xy=pv+vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a));
 float tk=smoothstep(.4,1.1,position.x);a=uBend.z*tk;pv=vec2(.65,.05);d=transformed.xy-pv;transformed.xy=pv+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a));
 transformed.y*=1.-uBend.w;transformed.xz*=1.+uBend.w*.3;}
#endif
#ifdef LETTER
 {float y=clamp(transformed.y,0.,1.),q=4.*y*(1.-y);float cx=uWid*.5;float k=(1.+uN.x*q)*mix(1.,uN.y,pow(q,.55));transformed.x=cx+(transformed.x-cx)*k;transformed.z*=mix(1.,uN.y,pow(q,.55));transformed.x+=uN.z*y*y+uN.w*sin(y*7.+uClk*22.)*q;}
#endif
#ifdef GUMMY
 {float y=clamp(transformed.y,0.,1.),q=4.*y*(1.-y);transformed-=normal*uN.y*(.25+.75*q);transformed.x+=uN.z*y*y+uN.w*sin(y*7.+uClk*22.)*q;}
#endif
 if(dot(uGo,uGo)>1e-6){
 #ifdef USE_INSTANCING
  mat4 mm=modelMatrix*instanceMatrix;
 #else
  mat4 mm=modelMatrix;
 #endif
  vec3 wp=(mm*vec4(transformed,1.)).xyz;float gd=length(wp.xy-uG.xy)/uG.w;float gk=exp(-gd*gd*1.6);transformed+=inverse(mat3(mm))*(uGo*gk);}`
const LIB=`varying vec3 vLP,vLN;varying vec4 vEx;uniform float uClk;uniform sampler2D tA,tB;uniform vec3 uC2,uC3;uniform mat3 normalMatrix;
vec3 dN=vec3(0.);float bmp=0.,rgh=0.,mtl=0.,fuzz=0.,glow=0.;
float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){const mat2 r=mat2(.8,.6,-.6,.8);float a=vn(p)*.5;p=r*p*2.1+3.;a+=vn(p)*.25;p=r*p*2.05+7.;a+=vn(p)*.15;p=r*p*2.02+1.;return a+vn(p)*.1;}
/* look a surface up from three sides, so nothing needs unwrapping */
vec2 tri(sampler2D t,float s,float k){vec3 w=pow(abs(vLN),vec3(5.));w/=w.x+w.y+w.z;vec3 p=vLP*s;vec4 X=texture2D(t,p.zy),Y=texture2D(t,p.xz+.3),Z=texture2D(t,p.xy+.6);
 dN+=2.*k*(w.x*vec3(0.,X.g-.502,X.r-.502)+w.y*vec3(Y.r-.502,0.,Y.g-.502)+w.z*vec3(Z.r-.502,Z.g-.502,0.));return X.ba*w.x+Y.ba*w.y+Z.ba*w.z;}
/* or along its own length and width */
vec2 along(sampler2D t,vec2 q,float k){vec4 X=texture2D(t,q);vec2 g=2.*k*(X.rg-.502);vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 da=dFdx(q),db=dFdy(q);float det=da.x*db.y-db.x*da.y;vec3 U=(a*db.y-b*da.y)*sign(det),W=(b*da.x-a*db.x)*sign(det);dN+=transpose(normalMatrix)*(normalize(U+1e-9)*g.x+normalize(W+1e-9)*g.y);return X.ba;}
`
/* every surface. vEx = distance from the cut edge (-1 on the cut itself), shade, and a length/width pair */
export const F={
 leather:[['leather'],`vec2 c=tri(tA,1.9,1.1);float raw=step(vEx.x,-.5);diffuseColor.rgb*=.72+.56*c.y;rgh=.02-.20*c.x+.18*c.y;
   float st=smoothstep(.013,.0,abs(vEx.x-ST));diffuseColor.rgb*=1.-.22*st;diffuseColor.rgb*=mix(.80,1.,smoothstep(.0,.014,vEx.x+raw));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.29,.18)*(.7+.6*c.y),raw*.75);rgh+=raw*.35;diffuseColor.rgb*=1.-vEx.y;`],
 suede:[['suede'],`vec2 c=tri(tA,1.5,.9);float raw=step(vEx.x,-.5);diffuseColor.rgb*=.42+1.15*c.y;rgh=.2;fuzz=.55;
   float st=smoothstep(.014,.0,abs(vEx.x-ST));diffuseColor.rgb*=1.-.3*st;diffuseColor.rgb*=mix(.72,1.,smoothstep(.0,.016,vEx.x+raw));diffuseColor.rgb*=1.-.25*raw;diffuseColor.rgb*=1.-vEx.y;`],
 lining:[['knit'],`vec2 c=tri(tA,2.6,.8);diffuseColor.rgb*=.5+1.*c.y;diffuseColor.rgb*=1.-vEx.y;fuzz=.2;rgh=.3;`],
 rubber:[['rubber'],`vec2 c=tri(tA,1.1,.8);diffuseColor.rgb*=.84+.32*c.y;rgh=.16*(c.y-.5)+.1*c.x;diffuseColor.rgb*=1.-vEx.y;`],
 thread:[['weave'],`float tw=sin((vEx.z*9.+vEx.w*2.)*6.2832);diffuseColor.rgb*=.82+.2*tw;bmp=tw*.0012;rgh=.2;`],
 plain:[['rubber'],``],
 felt:[['felt'],`vec2 c=tri(tA,1.7,1.);diffuseColor.rgb*=.55+.95*c.y;fuzz=.8;rgh=.3;`],
 card:[['card'],`vec2 c=tri(tA,.5,.55);diffuseColor.rgb*=.72+.56*c.y;rgh=.1;diffuseColor.rgb*=1.-vEx.y;`],
 /* letters cut from sole stock: gum tread on the face, foam behind it */
 sole:[['tread','rubber'],`{float fr=smoothstep(.6,.9,vLN.z);float ly=step(FACE,vLP.z);vec2 e=tri(tB,.7,.9);vec3 foam=diffuseColor.rgb*(.86+.24*e.y);foam*=1.-.10*smoothstep(.006,.0,abs(vLP.z-FACE+.07));vec3 gm=uC2*(.9+.2*e.y);if(fr>.5){float bd=smoothstep(.040,.052,vEx.x);vec2 c=along(tA,vLP.xy*vec2(1.2,1.25)+.08,.6*bd);gm*=mix(1.,.30+1.15*c.y,bd);rgh=-.02;}diffuseColor.rgb=mix(foam,gm,ly);rgh+=ly>.5?-.08:.2;}`],
 plaster:[['plaster'],`vec2 c=tri(tA,.16,.9);diffuseColor.rgb*=.74+.5*c.y;rgh=.1;`]
}
export function patch(m,u,defs={},kind,extra=''){
  const f=Array.isArray(kind)?kind:kind?F[kind]:null
  m.defines={...m.defines,ST:'9.',...defs}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,HAND,{uClk:CLK,uC2:{value:new T.Color('#000')},uC3:{value:new T.Color('#000')}},u);if(f)f[0].forEach((t,i)=>s.uniforms[i?'tB':'tA']={value:typeof t=='string'?tex(t):t})
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 ex;varying vec4 vEx;varying vec3 vLP,vLN;'+HEAD).replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;vEx=ex;\n#ifndef DEPTHY\nvLN=normal;\n#endif\n'+BODY)
    if(f)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+LIB)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+f[1]+extra)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+rgh,.04,1.);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(metalnessFactor+mtl,0.,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 normal=normalize(normal+normalMatrix*dN);
 {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float bx=dFdx(bmp),by=dFdy(bmp);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(bx*r1+by*r2);normal=normalize(abs(dt)*normal-gr);}`)
      .replace('#include <opaque_fragment>','{float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.5);outgoingLight+=(diffuseColor.rgb*.7+.05)*fuzz*fr+diffuseColor.rgb*glow;}\n#include <opaque_fragment>')}
  const key=JSON.stringify(defs)+(f?f[0].map(t=>typeof t=='string'?t:'T').join()+f[1]:'')+extra;m.customProgramCacheKey=()=>key;return m}
export function mat(color,kind,o={}){const{u={},defs={},extra='',...r}=o;return patch(new T.MeshStandardMaterial({color,roughness:.55,metalness:0,...r}),u,defs,kind,extra)}
export function depthOf(u,defs){return patch(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),u,{...defs,DEPTHY:1})}
export const letterU=w=>({uN:{value:new T.Vector4(0,1,0,0)},uWid:{value:w},uBend:{value:new T.Vector4(0,0,0,0)}})
export const shoeU=()=>({uBend:{value:new T.Vector4(0,0,0,0)},uN:{value:new T.Vector4(0,1,0,0)},uWid:{value:1}})
