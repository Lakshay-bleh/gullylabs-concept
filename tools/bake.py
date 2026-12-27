"""Letter outlines from Gasoek One (SIL OFL 1.1) as plain polygons, plus small page fonts. Needs fonttools, brotli.
Every letter is one unit tall and starts at x=0. Writes src/glyphs.json and src/fonts/"""
import json,os
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools import subset
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');N=R+'/node_modules/@fontsource/'
D=N+'gasoek-one/files/gasoek-one-latin-400-normal.woff2'
f=TTFont(D);cm=f.getBestCmap();gs=f.getGlyphSet()
def contours(ch):
    pen=DecomposingRecordingPen(gs);gs[cm[ord(ch)]].draw(pen);cs=[];c=None
    for op,a in pen.value:
        if op=='moveTo':c=[a[0]]
        elif op=='lineTo':c.append(a[0])
        elif op=='curveTo':
            p0=c[-1];p1,p2,p3=a
            for i in range(1,8):
                t=i/7;u=1-t;c.append(tuple(u**3*p0[k]+3*u*u*t*p1[k]+3*u*t*t*p2[k]+t**3*p3[k] for k in(0,1)))
        elif op=='qCurveTo':
            p0=c[-1];off=a[:-1];end=a[-1]
            for i,q in enumerate(off):
                e=end if i==len(off)-1 else tuple((q[k]+off[i+1][k])/2 for k in(0,1))
                for j in range(1,6):
                    t=j/5;c.append(tuple((1-t)**2*p0[k]+2*t*(1-t)*q[k]+t*t*e[k] for k in(0,1)))
                p0=e
        elif op in('closePath','endPath'):
            if len(c)>1 and c[0]==c[-1]:c.pop()
            cs.append(c)
    return cs
cap=max(p[1] for p in contours('H')[0]);G={}
for ch in "ABCDEFGHIKLMNOPQRSTUVWXY!.,'?":
    cs=contours(ch);x0=min(p[0] for c in cs for p in c);x1=max(p[0] for c in cs for p in c)
    G[ch]=[round((x1-x0)/cap,3),*[[round(v,3) for x,y in c for v in((x-x0)/cap,y/cap)] for c in cs]]
json.dump(G,open(R+'/src/glyphs.json','w'),separators=(',',':'))
os.makedirs(R+'/src/fonts',exist_ok=True)
A=''.join(map(chr,range(32,127)))+'–‘’“”·→←₹'
def sub(src,out):
    t=TTFont(src);o=subset.Options();o.flavor='woff2';o.layout_features=['kern','liga'];s=subset.Subsetter(o);s.populate(text=A);s.subset(t);t.flavor='woff2';t.save(R+'/src/fonts/'+out)
sub(D,'gasoek.woff2');sub(N+'hind/files/hind-latin-700-normal.woff2','hind-700.woff2')
print({k:os.path.getsize(R+'/src/'+k) for k in('glyphs.json','fonts/gasoek.woff2','fonts/hind-700.woff2')},{k:v[0] for k,v in G.items()})
