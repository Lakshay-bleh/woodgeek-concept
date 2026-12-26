"""saves each wood as a flat picture for the plain version: python tools/stills.py URL (dev build of the page)"""
import sys,os,base64
from playwright.sync_api import sync_playwright
out=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'src/wood');os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=gl-egl','--ignore-gpu-blocklist'],env={**os.environ,'__EGL_VENDOR_LIBRARY_FILENAMES':'/usr/share/glvnd/egl_vendor.d/10_nvidia.json'})
    g=b.new_page();g.goto(sys.argv[1]+'?dev');g.wait_for_function("document.documentElement.classList.contains('go')")
    for k in('birch','cedar','teak','mahogany'):open(f'{out}/{k}.webp','wb').write(base64.b64decode(g.evaluate(f"__w.plank('{k}')").split(',')[1]))
    b.close()
