"""load size, frame times and the plain version: python tools/check.py URL OUTDIR"""
import sys,os
from playwright.sync_api import sync_playwright
url,out=sys.argv[1:3];N={**os.environ,'__EGL_VENDOR_LIBRARY_FILENAMES':'/usr/share/glvnd/egl_vendor.d/10_nvidia.json'}
FPS="""()=>new Promise(d=>{const f=[];let l=performance.now(),t0=l;__w.api.say('Frame test '+(Math.random()*99|0),true);requestAnimationFrame(function k(n){f.push(n-l);l=n;if(n-t0<5500)requestAnimationFrame(k);else{f.shift();f.sort((a,b)=>a-b);d({median:+f[f.length>>1].toFixed(1),p95:+f[f.length*.95|0].toFixed(1),max:+f.at(-1).toFixed(0),dpr:__w.s.dpr})}})})"""
with sync_playwright() as p:
    for name,args in(('gpu',['--use-angle=gl-egl','--ignore-gpu-blocklist']),('soft',['--use-angle=swiftshader','--enable-unsafe-swiftshader']),('nowebgl',['--disable-gpu','--disable-3d-apis'])):
        b=p.chromium.launch(channel='chrome',headless=True,args=args,env=N if name=='gpu' else None);E=[]
        def page(**k):
            g=b.new_context(**k).new_page();g.on('console',lambda x:x.type in('error','warning') and E.append(x.text[:200]));g.on('pageerror',lambda e:E.append(str(e)[:300]));return g
        if name=='gpu':
            for n,kw,thr in(('1366',dict(viewport={'width':1366,'height':768}),1),('1920',dict(viewport={'width':1920,'height':1080}),1),('phone, cpu/4',dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True),4)):
                g=page(**kw);s=[];cd=g.context.new_cdp_session(g);cd.send('Network.enable');cd.on('Network.loadingFinished',lambda e:s.append(e['encodedDataLength']))
                if thr>1:cd.send('Emulation.setCPUThrottlingRate',{'rate':thr})
                g.goto(url+'?dev');g.wait_for_function('window.__w');t=g.evaluate('performance.now()|0');g.wait_for_timeout(3000);print(n,'KB',round(sum(s)/1024),'files',len(s),'ready ms',t,g.evaluate(FPS),flush=True);g.context.close()
            for w,h in((390,844),(1366,768)):
                g=page(viewport={'width':w,'height':h},reduced_motion='reduce');g.goto(url+'#n=Asha+%26+Rohan&on=rings&in=birch&as=tillana');g.wait_for_timeout(900);print('reduced motion',w,'3D' if g.evaluate("document.documentElement.classList.contains('live')") else 'plain');g.screenshot(path=f'{out}/plain-{w}.png')
        else:
            g=page(viewport={'width':1366,'height':768});g.goto(url+'?dev');g.wait_for_timeout(1500)
            if name=='soft':
                try:g.wait_for_function("__w.s.phase=='show'",timeout=12000);print('no graphics card: opening finished at ms',g.evaluate('performance.now()|0'),g.evaluate('__w.s.dpr'))
                except Exception as e:print('soft: not finished',g.evaluate('__w.s'))
            else:print('no WebGL:','3D' if g.evaluate("document.documentElement.classList.contains('live')") else 'plain')
            g.screenshot(path=f'{out}/{name}.png')
        print(name,'errors',list(dict.fromkeys(E))[:3],flush=True);b.close()
