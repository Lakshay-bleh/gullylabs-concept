/* reduced motion or no WebGL: the same jokes as pictures, standing still */
import a from './still/walk.webp'
import b from './still/oops.webp'
import c from './still/lace.webp'
import d from './still/gum.webp'
import e from './still/slow.webp'
import f from './still/fine.webp'
import g from './still/home.webp'
const P={walk:[a,'A giant sneaker standing on the squashed rubber letters of the word WALK'],stomp:[b,'Shoe prints that say OOPS walking off across a lime page'],lace:[c,'A lime shoelace that has written the word lol'],gum:[d,'A sole stuck to chewing gum, stretched into the word EWW'],puddle:[e,'The sneaker in a puddle, the splash hanging in the air and spelling SLOW'],apart:[f,'The sneaker in fourteen pieces above the words I’M FINE'],home:[g,'FINE. WALK HOME. Two very dirty bare feet']}
export default()=>{for(const k in P){const s=document.getElementById(k),i=new Image(1366,768);i.src=P[k][0];i.alt=P[k][1];if(k!='walk')i.loading='lazy';s.classList.add('pic');s.querySelector('h1,h2').after(i)}}
