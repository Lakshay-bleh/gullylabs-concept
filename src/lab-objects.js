import * as T from 'three'
import {shoe} from './shoe.js'
import {curve} from './geo.js'
import {C} from './mat.js'
import * as P from './props.js'
const floor=(o,y=0,c=.34)=>{const g=new T.Group,f=new T.Mesh(new T.PlaneGeometry(60,60).rotateX(-Math.PI/2),new T.ShadowMaterial({color:'#1a0d06',opacity:c}));f.position.y=y;f.receiveShadow=true;g.add(o,f);return g}
const wall=(o,z=-.3,c=.34)=>{const g=new T.Group,f=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({color:'#1a0d06',opacity:c}));f.position.z=z;f.receiveShadow=true;g.add(o,f);return g}
export const objects={
  shoe:o=>{const t=performance.now(),s=shoe();s.reset();window.ms=performance.now()-t;return floor(s)},
  sole:()=>{const s=shoe();s.reset();s.rotation.set(-Math.PI/2,0,0);s.position.z=0;const g=new T.Group;g.add(s);return wall(g,-1.4)},
  part:o=>{const s=shoe();s.reset();for(const n in s.parts)s.parts[n].visible=o.p.includes(n);return s},
  word:o=>{const w=P.word(o.t,{...o,color:C[o.color]||o.color});w.at(0,-.5,0,1);return o.floor?floor(w,-.5):wall(w,o.z??-.2)},
  lace:()=>{const r=P.rope(420,'#f3ede0',.12,.04);const c=curve([[-2,-.6,0],[-1.2,-.5,0],[-.6,.4,.1],[-.9,.9,.15],[-1.2,.3,.2],[-.6,-.5,.25],[.3,-.4,.1],[.9,.3,0],[1.5,.2,0]],500);r.set(c);return wall(r,-.12)},
  flap:()=>{const g=new T.Group,a=P.flap(6,8,C.bone,[2.5,1,-.5,-2]);g.add(a);return wall(g,-1)},
  ball:()=>{const b=P.ball();b.rotation.set(.3,.5,0);return floor(b,-1.02)},
  chappal:()=>floor(P.chappal(),-.12),
  chappalUp:()=>{const c=P.chappal();c.rotation.x=Math.PI/2*-1;return wall(c,-.5)},
  tape:o=>{const w=P.tapeWord(o.t);w.at(0,-.5,0,1);return wall(w,0)},
  gum:o=>{const g=new T.Group,w=P.gumWord('EWW');w.at(0,0,0,1.5,2.2);w.L.forEach(l=>l.u.y=o.thin||0);const a=P.gumPad(5.4,.9,1),bx=(y,h,c)=>{const m=new T.Mesh(new T.BoxGeometry(40,h,40),new T.MeshStandardMaterial({color:c,roughness:.6}));m.position.y=y;m.receiveShadow=true;return m};a.scale.y=.45;const up=new T.Mesh(new T.BoxGeometry(6,.5,2),new T.MeshStandardMaterial({color:C.gum,roughness:.55}));up.position.y=2.5;up.castShadow=true;g.add(w,a,up,new T.Mesh(new T.PlaneGeometry(90,90).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:C.mint})));return floor(g)},
  bubble:()=>{const b=P.bubble();b.say(['UH OH.']);b.u.wK.value=1;b.u.wS.value.set(1.5,1.5/b.asp,1.2,0);return b},
  pane:()=>{const g=P.pane();g.vw=16;g.vh=9;g.fit(16,9,1,-.2,false);g.u.p.value=.12;g.u.cr.value=1;return g},
  window:o=>{const g=new T.Group,w=P.windowBox(4.4,4.3),b=P.gullyWall(C.wall),s=P.stumps();w.S.forEach(q=>q.rotation.y=q.s*(o.open||0));s.position.set(-4.5,-.5,.02);g.add(w,b,s);return g},
  water:()=>{const g=new T.Group,c=P.crown(C.night),p=P.puddle(C.night),d=P.drops(200,C.night);c.set(1.6,1.6,1.25,.62);p.scale.set(4.5,1,2.6);p.position.y=.01;p.u.k.value=.5;d.begin();for(let i=0;i<18;i++){const q=c.tip(i,1.6,1.6,1.25,.62);d.put(q[0],q[1]+.03,q[2],.07+.04*q[3])}for(let i=0;i<60;i++)d.put(Math.sin(i*7)*3,1+(i*37%50)/20,Math.cos(i*3)*1.5,.03+.05*(i*13%10)/10);d.end();g.add(p,c,d);return floor(g)},
  box:()=>{const b=P.shoebox(false);b.lid.position.set(0,3.62,0);return floor(b)},
  boxOpen:()=>{const b=P.shoebox(false);b.lid.position.set(-5,.72,3);b.lid.rotation.y=.4;const t=P.tissue(6),M=new T.Matrix4;for(let i=0;i<6;i++)t.setMatrixAt(i,M.makeRotationFromEuler(new T.Euler(i*2-1.2,i*3,i)).scale(new T.Vector3(3,3,3)).setPosition((i-2.5)*1.1,3.5+(i%2)*.4,(i%3-1)*.9));b.add(t);return floor(b)},
  tissue:()=>{const t=P.tissue(1);t.setMatrixAt(0,new T.Matrix4().makeRotationX(-.9));return floor(t,-.5)},
  socks:()=>{const g=new T.Group,a=P.sock('#e6dccb',C.green,1),b=P.sock(C.green,'#e6dccb',0);a.position.z=.6;b.position.set(-.5,0,-.6);g.add(a,b);return floor(g)},
  print:()=>{const g=new T.Group;g.add(P.printer()(C.chalk,1));return g}
}
window.C=C
