/* materials that can be bent, squashed, stretched and pulled */
import * as T from 'three'
export const C={cream:'#fff3df',blue:'#1f35ff',red:'#ff3d1f',pink:'#ff5cab',lime:'#cdf522',ink:'#1b1030',lilac:'#b7a0ff',teal:'#00b3a4',sun:'#ffb400',lemon:'#ffdc00',mint:'#74e6c0',violet:'#5a1fe0',green:'#06a850',brick:'#e2512b',aqua:'#19d3ff',skin:'#a9633a'}
/* one hand for the whole world: where it grabbed, how far it pulled */
export const HAND={uG:{value:new T.Vector4(0,0,0,2)},uGo:{value:new T.Vector3}},CLK={value:0}
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float cell(vec2 p){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h2(i+g),h2(i+g+7.7));d=min(d,length(g+o-f));}return d;}`
const HEAD=`uniform vec4 uG,uBend,uN;uniform vec3 uGo;uniform float uClk,uWid;`
const BODY=`
#ifdef SHOE
 {float bk=smoothstep(uBend.y+.3,uBend.y-.3,transformed.x),a=uBend.x*bk;vec2 pv=vec2(uBend.y,-.32),d=transformed.xy-pv;transformed.xy=pv+vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a));
 float tk=smoothstep(.5,1.05,position.x);a=uBend.z*tk;pv=vec2(.72,-.3);d=transformed.xy-pv;transformed.xy=pv+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a));
 transformed.y=(transformed.y+.45)*(1.-uBend.w)-.45;transformed.xz*=1.+uBend.w*.35;}
#endif
#ifdef LETTER
 {float y=clamp(transformed.y,0.,1.),q=4.*y*(1.-y);float cx=uWid*.5;float k=(1.+uN.x*q)*mix(1.,uN.y,pow(q,.55));transformed.x=cx+(transformed.x-cx)*k;transformed.z*=mix(1.,uN.y,pow(q,.55));transformed.x+=uN.z*y*y+uN.w*sin(y*7.+uClk*22.)*q;}
#endif
 if(dot(uGo,uGo)>1e-6){
 #ifdef USE_INSTANCING
  mat4 mm=modelMatrix*instanceMatrix;
 #else
  mat4 mm=modelMatrix;
 #endif
  vec3 wp=(mm*vec4(transformed,1.)).xyz;float gd=length(wp.xy-uG.xy)/uG.w;float gk=exp(-gd*gd*1.6);transformed+=inverse(mat3(mm))*(uGo*gk);}`
export function patch(m,u,defs={},frag){
  m.defines={...m.defines,...defs}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,HAND,{uClk:CLK},u)
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLP,vLN;'+HEAD).replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;\n#ifndef DEPTHY\nvLN=normal;\n#endif\n'+BODY)
    if(frag)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLP,vLN;uniform float uClk;'+NOISE)
      .replace('#include <color_fragment>','#include <color_fragment>\nvec2 sp=abs(vLN.y)>.7?vLP.xz:abs(vLN.x)>.75?vLP.zy:vLP.xy;float bmp=0.,rgh=0.;'+frag)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+rgh,.05,1.);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float bx=dFdx(bmp),by=dFdy(bmp);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(bx*r1+by*r2);normal=normalize(abs(dt)*normal-gr);}')}
  const key=JSON.stringify(defs)+(frag||'');m.customProgramCacheKey=()=>key;return m}
/* surfaces */
export const F={
  leather:'float g0=cell(sp*42.);bmp=(1.-g0)*.0035;diffuseColor.rgb*=.96+.07*g0;rgh=.06*g0;',
  perf:'vec2 pq=sp*15.;pq.x+=.5*mod(floor(pq.y),2.);float pz=length(fract(pq)-.5);float hole=1.-smoothstep(.2,.26,pz);float on=smoothstep(.02,.05,vLP.x-.35)*step(.25,vLP.y);hole*=on;diffuseColor.rgb*=1.-.72*hole;float g0=cell(sp*42.);bmp=(1.-g0)*.003-hole*.01;',
  suede:'float g0=vn(sp*90.)*.6+vn(sp*31.)*.4;bmp=g0*.004;diffuseColor.rgb*=.86+.24*g0;rgh=.2;',
  mesh:'vec2 wq=sp*34.;float ww=max(sin(wq.x*3.14),0.)*step(1.,mod(floor(wq.x)+floor(wq.y),2.))+max(sin(wq.y*3.14),0.)*(1.-step(1.,mod(floor(wq.x)+floor(wq.y),2.)));bmp=abs(ww)*.006;diffuseColor.rgb*=.8+.22*abs(ww);',
  foam:'float g0=vn(sp*70.);bmp=g0*.0012;diffuseColor.rgb*=.97+.05*g0;',
  rubber:'float g0=vn(sp*55.);bmp=g0*.0009;rgh=.08*g0;',
  card:'float g0=vn(vec2(sp.x*3.,sp.y*160.));diffuseColor.rgb*=.95+.07*g0;'}
export function mat(color,kind,o={}){const{u={},defs={},...r}=o;return patch(new T.MeshStandardMaterial({color,roughness:.5,metalness:0,envMapIntensity:.8,...r}),u,defs,kind?F[kind]:null)}
export function depthOf(u,defs){return patch(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),u,{...defs,DEPTHY:1})}
export const letterU=w=>({uN:{value:new T.Vector4(0,1,0,0)},uWid:{value:w},uBend:{value:new T.Vector4}})
export const shoeU=()=>({uBend:{value:new T.Vector4(0,.55,0,0)},uN:{value:new T.Vector4(0,1,0,0)},uWid:{value:1}})
