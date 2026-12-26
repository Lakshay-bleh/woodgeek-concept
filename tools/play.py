"""uses the page like a shopper, on the real clock: python tools/play.py URL OUTDIR WxH   (SOFT=1 for a machine with no graphics card)"""
import sys,os,time
from playwright.sync_api import sync_playwright
url,out,wh=sys.argv[1:];SOFT=os.environ.get('SOFT');w,h=map(int,wh.split('x'));m=min(w,h)<500
args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if SOFT else ['--use-angle=gl-egl','--ignore-gpu-blocklist']
env={**os.environ,**({} if SOFT else {'__EGL_VENDOR_LIBRARY_FILENAMES':'/usr/share/glvnd/egl_vendor.d/10_nvidia.json'})}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=args,env=env);c=b.new_context(viewport={'width':w,'height':h},has_touch=m,is_mobile=m,device_scale_factor=2 if m else 1,permissions=['clipboard-read','clipboard-write']);c.set_default_timeout(6000);g=c.new_page();E=[];res=[]
    g.on('console',lambda x:E.append(x.text[:300]) if x.type in('error','warning','info') else None);g.on('pageerror',lambda e:E.append(str(e.stack)[:500]))
    J=g.evaluate;ph=lambda:J('__w.s.phase')
    def say(n,ok):
        res.append((n,bool(ok)));ok or print('  FAILED',n,flush=True)
    def until(f,s):
        t=time.time()
        while time.time()-t<s:
            if f():return time.time()-t+.01
            g.wait_for_timeout(50)
    shown=lambda s=12:until(lambda:ph()=='show',s)
    tap=lambda q:g.locator(q).tap() if m else g.locator(q).click()
    g.goto(url+'?dev');g.wait_for_function("window.__w",timeout=15000);t=shown(15);say(f'opening ends by itself {t and round(t,1)}s',t)
    tap('#name');t0=time.time();g.keyboard.type('Meera',delay=60);g.keyboard.press('Enter');t=until(lambda:ph()=='burn',4);say(f'burning {round(time.time()-t0,1)}s after the first key',t)
    t=shown();say(f'finished {round(time.time()-t0,1)}s after the first key',t);say('name is on it',J('__w.s.lines.join()')=='Meera')
    for i,k in enumerate(['nameplate','notebook','coasters','sign','rings','plaque']):
        tap(f'#things label:nth-child({i+1})');g.wait_for_timeout(150);ok=shown(3);say(f'{k} keeps the name, has its own link',ok and J('__w.s.thing')==k and J('__w.s.lines.join()')=='Meera' and 'woodgeekstore.com/products/' in g.get_attribute('#see','href'));tap('#woods label:nth-child(2)')
    say('tap targets 44px',J("[...document.querySelectorAll('.bench fieldset label,#see,#snd')].every(e=>e.getBoundingClientRect().height>=43.5)"))
    g.fill('#name','Meera and');until(lambda:ph()=='burn',5);g.wait_for_timeout(300);g.fill('#name','Meera and Kabir');say('new words mid-burn turn the plank over',until(lambda:ph()=='flip',1));tap('#things label:nth-child(4)');tap('#faces label:nth-child(2)');say('and it still finishes',shown() and J('__w.s.text+__w.s.thing')=='Meera and Kabirsign')
    g.fill('#name','');g.wait_for_timeout(1300);say('empty box waits',ph()=='idle');g.screenshot(path=f'{out}/p-{wh}-empty.png');g.fill('#name','   ');g.wait_for_timeout(1100);say('spaces only waits too',ph()=='idle')
    for n,s in(('hindi','श्री गणेश निवास'),('wall','W'*90),('long','Dr. Venkatanarasimharajuvaripeta Subramaniam Iyer, Kolkata 700001'),('html','<b>"Tom"</b> 🎂')):
        g.fill('#name',s);g.keyboard.press('Enter');ok=shown();r=J('__w.s');say(f'{n}: {len(r["lines"])} lines, size {r["size"]:.2f}',ok and r['size']>.09);g.wait_for_timeout(500);g.screenshot(path=f'{out}/p-{wh}-{n}.png')
    bx=g.locator('#gl').bounding_box();q=[bx['x']+bx['width']/2,bx['y']+bx['height']/2];turn=lambda:J("__w.turn");a=turn()
    if m:
        cd=c.new_cdp_session(g);T=lambda t,x:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':q[1]}] if t!='touchEnd' else []});T('touchStart',q[0]);[(T('touchMove',q[0]+i*8),g.wait_for_timeout(12)) for i in range(1,14)];T('touchEnd',0)
    else:g.mouse.move(*q);g.mouse.down();[g.mouse.move(q[0]+i*14,q[1]) for i in range(14)];g.mouse.up()
    g.wait_for_timeout(400);say('drag turns it',abs(turn()-a)>.1);g.focus('#gl');a=turn();g.keyboard.press('ArrowLeft');g.wait_for_timeout(400);say('arrow keys turn it',abs(turn()-a)>.1)
    g.focus('#things input:checked');g.keyboard.press('ArrowRight');g.wait_for_timeout(1000);say('arrow keys pick a piece',J('__w.s.thing')=='rings')
    tap('#snd');say('mute',g.inner_text('#snd')=='Sound off');tap('#share');g.wait_for_timeout(200);L=J('navigator.clipboard.readText()');say('share link holds the words','#n=' in L)
    c.route('**/*woodgeekstore.com/**',lambda r:r.fulfill(body='shop'))
    with c.expect_page() as pg:tap('#see')
    say('shop opens in a new tab',pg.value);say('words copied',J('navigator.clipboard.readText()')=='<b>"Tom"</b> 🎂');say('no side scroll',J('document.documentElement.scrollWidth<=innerWidth'))
    print(wh,f'{sum(o for _,o in res)}/{len(res)}',' | '.join(n for n,_ in res if any(k in n for k in('s after','opening','lines'))),list(dict.fromkeys(E))[:3]);b.close()
