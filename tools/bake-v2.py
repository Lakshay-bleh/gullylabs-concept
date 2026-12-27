"""v2: letter outlines from Archivo (SIL OFL 1.1), widest and heaviest cut, plus the page fonts. Needs fonttools, brotli."""
import json,os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools import subset
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');N=R+'/node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2'
S=R+'/src-v2/'
def cut(wd,wg):return instancer.instantiateVariableFont(TTFont(N),{'wdth':wd,'wght':wg},overlap=instancer.OverlapMode.REMOVE)
def contours(f,ch):
    cm=f.getBestCmap();gs=f.getGlyphSet();pen=DecomposingRecordingPen(gs);gs[cm[ord(ch)]].draw(pen);cs=[];c=None
    for op,a in pen.value:
        if op=='moveTo':c=[a[0]]
        elif op=='lineTo':c.append(a[0])
        elif op=='qCurveTo':
            p0=c[-1];off=a[:-1];end=a[-1]
            for i,q in enumerate(off):
                e=end if i==len(off)-1 else tuple((q[k]+off[i+1][k])/2 for k in(0,1))
                for j in range(1,7):
                    t=j/6;c.append(tuple((1-t)**2*p0[k]+2*t*(1-t)*q[k]+t*t*e[k] for k in(0,1)))
                p0=e
        elif op in('closePath','endPath'):
            if len(c)>1 and c[0]==c[-1]:c.pop()
            cs.append(c)
    return cs
f=cut(116,900);cap=max(p[1] for p in contours(f,'H')[0]);G={}
for ch in "ABCDEFGHIKLMNOPQRSTUVWXY!.,'?":
    cs=contours(f,ch);x0=min(p[0] for c in cs for p in c);x1=max(p[0] for c in cs for p in c)
    G[ch]=[round((x1-x0)/cap,3),*[[round(v,3) for x,y in c for v in((x-x0)/cap,y/cap)] for c in cs]]
json.dump(G,open(S+'glyphs.json','w'),separators=(',',':'))
A=''.join(map(chr,range(32,127)))+'–‘’“”·→←₹'
def sub(t,out):
    o=subset.Options();o.flavor='woff2';o.layout_features=['kern','liga'];s=subset.Subsetter(o);s.populate(text=A);s.subset(t);t.flavor='woff2';t.save(S+'fonts/'+out);print(out,os.path.getsize(S+'fonts/'+out))
sub(f,'archivo-black.woff2');sub(cut(100,650),'archivo-text.woff2')
print({k:v[0] for k,v in G.items()})
