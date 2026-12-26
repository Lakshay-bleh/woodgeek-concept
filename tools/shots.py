"""stills while it runs, on the real clock: python tools/shots.py URL OUTDIR WxH name 'step' 'step' ...
a step is a number of seconds to wait, js:CODE, type:TEXT (typed key by key) or shot:NAME"""
import sys,os
from playwright.sync_api import sync_playwright
url,out,wh,*steps=sys.argv[1:];w,h=map(int,wh.split('x'));m=min(w,h)<500;SOFT=os.environ.get('SOFT')
args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if SOFT else ['--use-angle=gl-egl','--ignore-gpu-blocklist']
env={**os.environ,**({} if SOFT else {'__EGL_VENDOR_LIBRARY_FILENAMES':'/usr/share/glvnd/egl_vendor.d/10_nvidia.json'})}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=args,env=env);c=b.new_context(viewport={'width':w,'height':h},has_touch=m,is_mobile=m,device_scale_factor=2 if m else 1);g=c.new_page();L=[]
    g.on('console',lambda x:x.type in('error','warning','info') and L.append(x.text[:900]));g.on('pageerror',lambda e:L.append(str(e.stack)[:900]))
    g.goto(url)
    if '?still' not in url:
        try:g.wait_for_function("document.documentElement.classList.contains('go')",timeout=15000)
        except Exception:print('never started',g.evaluate('document.documentElement.className'))
    for s in steps:
        k,_,v=s.partition(':')
        if k=='js':
            r=g.evaluate(v);r is not None and print(r)
        elif k=='type':g.fill('#name','');g.type('#name',v,delay=70)
        elif k=='shot':g.screenshot(path=f'{out}/{wh}-{v}.png')
        elif k=='full':g.screenshot(path=f'{out}/{wh}-{v}.png',full_page=True)
        else:g.wait_for_timeout(float(k)*1000)
    b.close();print('\n'.join(list(dict.fromkeys(L))[:4]) or 'no errors')
