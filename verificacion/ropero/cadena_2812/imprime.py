import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from pypdf import PdfReader
sys.stdout.reconfigure(encoding="utf-8"); D=Path(__file__).parent
with sync_playwright() as p:
    b=p.chromium.launch(channel="msedge"); g=b.new_page(viewport={"width":1366,"height":768})
    g.add_init_script("window.print=()=>{window.__imp=1}")
    g.goto((D/"diseno/MI_PLANO.html").as_uri()+"?t=ropero&m=1500x600x2100"); time.sleep(2)
    g.locator("nav button",has_text="Qué comprar").first.click()
    for n in ("Maderera","Ferretería","Soldador"):
        g.locator("button:visible",has_text=n).first.click(); g.locator("button:visible",has_text="Imprimir").first.click()
        f=D/f"f7/imp_{n[:3]}.pdf"; g.pdf(path=str(f),format="Letter"); r=PdfReader(str(f)); t=[x.extract_text() for x in r.pages]
        print("=====",n,"páginas",len(t),"aviso en cada una",["odavía no comprar" in x for x in t]); print("\n".join(t)[:1900 if n!="Soldador" else 5000])
    b.close()
