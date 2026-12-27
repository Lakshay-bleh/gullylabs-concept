"""pictures for the still version and the share card, taken from the page itself: stills-v2.py URL (dev server)"""
import sys,io,os
sys.path.append("/usr/lib/python3/dist-packages")
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':1366,'height':768});pg.goto(sys.argv[1]);pg.wait_for_timeout(3500)
    S={};pg.add_style_tag(content='.top,.banner,.cap,.real{display:none!important}')
    for n,v in{'walk':.1,'oops':1.86,'lace':2.335,'squeak':3.02,'gum':4.5,'oye':5.56,'slow':6.62,'fine':7.42,'box':8.6,'home':9.93}.items():
        pg.evaluate(f'__go({v-.03})');pg.wait_for_timeout(500);pg.evaluate(f'__go({v})');pg.wait_for_timeout(1500);im=Image.open(io.BytesIO(pg.screenshot())).convert('RGB');S[n]=im
        if n=='walk':w=im.resize((1200,675));w.crop((0,22,1200,652)).save(R+'/src-v2/public/share.jpg',quality=86)
    b.close()
for n,im in S.items():im.save(f'{R}/src-v2/still/{n}.webp',quality=80,method=6);print(n,os.path.getsize(f'{R}/src-v2/still/{n}.webp'))
