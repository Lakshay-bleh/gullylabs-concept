/* reduced motion or no WebGL: the same jokes as pictures, standing still */
import a from './still/walk.webp'
import b from './still/oops.webp'
import c from './still/lace.webp'
import d from './still/squeak.webp'
import e from './still/gum.webp'
import f from './still/oye.webp'
import g from './still/slow.webp'
import h from './still/fine.webp'
import i from './still/box.webp'
import j from './still/home.webp'
const P={walk:[a,'A cream leather sneaker with green suede panels standing on the word WALK, cut from sole rubber'],stomp:[b,'Chalk shoe prints that say OOPS walking off across a blue floor'],lace:[c,'A cotton shoelace that has written the word lol'],pull:[d,'The sneaker in front of the word SQUEAK, left in black scuff marks'],gum:[e,'The sole lifting off used chewing gum, the strings spelling EWW'],cricket:[f,'A painted wall with an open green window and the word OYE!'],puddle:[g,'The sneaker in a puddle, the splash hanging in the air and spelling SLOW'],apart:[h,'The sneaker in pieces above the words I’M FINE'],box:[i,'A brown cardboard box printed THIS SIDE UP, the shoe climbing out of the tissue paper'],home:[j,'FINE. WALK HOME. Two odd socks, one with a hole in the toe']}
export default()=>{for(const k in P){const s=document.getElementById(k),i=new Image(1366,768);i.src=P[k][0];i.alt=P[k][1];if(k!='walk')i.loading='lazy';s.classList.add('pic');s.querySelector('h1,h2').after(i)}}
