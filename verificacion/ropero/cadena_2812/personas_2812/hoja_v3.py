import sys,os,threading,time
sys.path.insert(0,r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular,args=([os.getpid()],),daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
D=Path(__file__).parent; P=Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA")
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    g=b.new_page(viewport={"width":1366,"height":768}); g.set_default_timeout(6000); g.set_default_navigation_timeout(40000)
    u="?t=ropero&m=1800x600x2100"
    g.goto((P/"MI_PLANO.html").as_uri()+u[u.index("?"):]); time.sleep(2)
    print("3D oculto?",g.locator("#sin-webgl").is_visible())
    g.click("#nav-comprar"); time.sleep(.7)
    g.evaluate("window.print=()=>{window.__c=document.body.className}")
    g.locator("#vista-comprar button:visible",has_text="oldador").first.click(); time.sleep(.4)
    n=g.locator("#vista-comprar button.btn-imprimir").count(); print("botones",n)
    g.locator("#vista-comprar button.btn-imprimir").nth(n-1).evaluate("b=>b.click()"); c=g.evaluate("window.__c"); print("clase",c)
    g.evaluate("c=>document.body.className=c",c); g.pdf(path=str(D/"v3/hoja.pdf"),format="Letter",print_background=True)
    b.close()
