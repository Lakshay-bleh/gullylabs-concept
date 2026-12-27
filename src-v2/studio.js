/* the light everything stands in */
import * as T from 'three'
export function studio(gl,scene){const s=new T.Scene,q=(c,i,x,y,z,sx,sy)=>{const m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 s.background=new T.Color('#4a4643');q('#fff6ea',9,-6,7,5,6,4);q('#fff',5,8,3,4,1.8,8);q('#fff',2.4,0,9,-1,10,5);q('#e8eeff',2.2,2,4,-9,12,4);q('#5a4c40',1,0,-8,0,20,20)
 const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(s,.03).texture;scene.environmentIntensity=.6;pm.dispose()}
export const SUN=['#fff4e4',3.15]
