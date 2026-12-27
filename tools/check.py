"""plays the page like a visitor: check.py URL OUTDIR toy|fps1|fps2|fps3|still"""
import sys
from playwright.sync_api import sync_playwright
U,O,PART=sys.argv[1],sys.argv[2],sys.argv[3]
ARGS=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']
fps=lambda pg:pg.evaluate("new Promise(r=>{const a=__fr,t=performance.now();setTimeout(()=>r(Math.round((__fr-a)/(performance.now()-t)*1000)),1400)})")
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=ARGS);E=[]
    def new(w,h,m=0,**k):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=bool(m),is_mobile=bool(m),device_scale_factor=3 if m else 1,**k);pg=c.new_page();pg.on('console',lambda q:q.type in('error','warning') and E.append(q.text[:300]));pg.on('pageerror',lambda e:E.append(str(e)[:300]));return pg
    if PART=='toy':
        pg=new(1366,768);R=[];pg.on('request',lambda r:R.append(r.url));pg.goto(U);pg.wait_for_timeout(2500)
        print('sound at load:',pg.inner_text('#snd'));pg.mouse.click(683,300);pg.wait_for_timeout(200);print('after a click:',pg.inner_text('#snd'));pg.click('#snd');print('muted:',pg.inner_text('#snd'))
        pg.click('nav [data-go]');pg.wait_for_timeout(1500);print('toy',pg.evaluate('__st()'))
        pg.mouse.move(900,560);pg.mouse.down();pg.mouse.move(1000,420,steps=6);pg.mouse.move(1290,200,steps=12);pg.wait_for_timeout(500);print('pulled',pg.inner_text('#pull .cap'));pg.screenshot(path=O+'/pulled.png');pg.mouse.up();pg.wait_for_timeout(60);pg.screenshot(path=O+'/letgo.png');pg.wait_for_timeout(2500);print('let go',pg.inner_text('#pull .cap'))
        pg.keyboard.press('g');pg.wait_for_timeout(180);print('key g',pg.inner_text('#size'))
        pg.evaluate('__go(2.82)');pg.wait_for_timeout(1500);y=pg.evaluate('scrollY');pg.mouse.move(690,640);pg.mouse.down();pg.mouse.move(700,760,steps=10);pg.mouse.move(980,765,steps=10);pg.wait_for_timeout(900);pg.mouse.up();print('lace pulled: s',y,'->',pg.evaluate('[scrollY,__st().s]'))
        y=pg.evaluate('scrollY');pg.keyboard.press('PageDown');pg.wait_for_timeout(600);print('PageDown moves',pg.evaluate('scrollY')-y)
        f=[]
        for i in range(8):pg.keyboard.press('Tab');f.append(pg.evaluate("document.activeElement.textContent.trim().slice(0,18)"))
        print('tab order',f,'| s',pg.evaluate('__st().s'))
        pg.set_viewport_size({'width':820,'height':1100});pg.wait_for_timeout(1500);pg.evaluate('__go(4.5)');pg.wait_for_timeout(1500);pg.screenshot(path=O+'/tablet.png')
        print('overflow',pg.evaluate('document.documentElement.scrollWidth-innerWidth'),'| other hosts',[r for r in R if not r.startswith('/'.join(U.split('/')[:3])) and not r.startswith(('data:','blob:'))])
        pg=new(390,844,1);pg.goto(U);pg.wait_for_timeout(2500);pg.evaluate('__go(3.15)');pg.wait_for_timeout(1500);cd=pg.context.new_cdp_session(pg)
        def touch(P):
            cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':P[0][0],'y':P[0][1]}]})
            for x,y in P[1:]:cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y}]});pg.wait_for_timeout(16)
        y0=pg.evaluate('scrollY');touch([(200+i*9,560-i*2) for i in range(18)]);pg.wait_for_timeout(400);print('phone sideways: size',pg.inner_text('#size'),'scrolled',pg.evaluate('scrollY')-y0);pg.screenshot(path=O+'/phone-pull.png');cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});pg.wait_for_timeout(900)
        y0=pg.evaluate('scrollY');touch([(200,600-i*14) for i in range(20)]);cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});pg.wait_for_timeout(700);print('phone up-swipe scrolled',pg.evaluate('scrollY')-y0,'overflow',pg.evaluate('document.documentElement.scrollWidth-innerWidth'))
    if PART.startswith('fps'):
        w,h,m=[(1366,768,0),(1920,1080,0),(390,844,1)][int(PART[3])-1];pg=new(w,h,m);pg.goto(U);pg.wait_for_timeout(3000);r=[]
        for v in[.1,.6,1.4,1.8,2.3,2.5,2.8,3.5,4.6,5.22,5.75,6.5,7.1,7.45,8.6,8.9,9.5]:pg.evaluate(f'__go({v})');pg.wait_for_timeout(500);r.append(fps(pg))
        print(w,h,'fps',r,'pixel ratio',pg.evaluate('__st().dpr'))
    if PART=='still':
        pg=new(1366,768,reduced_motion='reduce');pg.goto(U);pg.wait_for_timeout(1200);print('reduced motion, live?',pg.evaluate("document.documentElement.classList.contains('live')"))
        pg.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')");pg.wait_for_timeout(900);pg.screenshot(path=O+'/still.png',full_page=True)
        pg=new(390,844,1);pg.goto(U+('&' if '?' in U else '?')+'still');pg.wait_for_timeout(1200);print('?still on phone, live?',pg.evaluate("document.documentElement.classList.contains('live')"),'overflow',pg.evaluate('document.documentElement.scrollWidth-innerWidth'));pg.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')");pg.wait_for_timeout(900);pg.screenshot(path=O+'/still-phone.png',full_page=True)
    print('errors',E[:6]);b.close()
