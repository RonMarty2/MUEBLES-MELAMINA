"""python mirar4.py <ancho de pantalla> <Ropero|Repisas>"""
import os, re, sys, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
D = Path(__file__).parent; S = D / "f7"; S.mkdir(exist_ok=True); w = int(sys.argv[1]); tipo = sys.argv[2]
RARO = re.compile(r"undefined|NaN|\bnull\b|\w_\w|\[object", re.I)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport={"width": w, "height": 768 if w > 500 else 844}); err = []
    g.on("pageerror", lambda e: err.append(str(e)[:300]))
    def ver(n):
        t = g.locator("body").inner_text()
        baja = g.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&b.offsetHeight<43.5).map(b=>b.innerText.slice(0,20))")
        print(f"[{n}] sobra {g.evaluate('document.documentElement.scrollWidth-innerWidth')} raro {RARO.findall(t)[:5]} bajos {baja[:5]} aviso {'odavía no comprar' in t}", flush=True)
        g.screenshot(path=str(S / f"{tipo}_{w}_{n}.png")); return t
    try:
        g.goto((Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA/MI_CUARTO.html")).resolve().as_uri()); time.sleep(1.5)
        g.click("#nav-propuestas"); time.sleep(.5); g.locator("button:visible", has_text=tipo).first.click(); time.sleep(1.5); ver("0propuesta")
        g.locator("button.btn-marca.si:visible").first.click(); time.sleep(.4); g.click("#nav-interesa"); time.sleep(.8)
        g.locator("#vista-interesa .btn-principal:enabled").first.click(); time.sleep(3); print("abrió", g.url.split("/")[-1])
        t = ver("1mueble")
        if w == 1366: print(t[:900])
        for x in ("Abrir puertas", "Ver solo el acero"):
            l = g.locator("button:visible", has_text=x)
            if l.count(): l.first.click(); time.sleep(1.2); g.screenshot(path=str(S / f"{tipo}_{w}_1{x[:5]}.png")); l = g.locator("button:visible").filter(has_text=re.compile("Cerrar|" + x)); l.first.click()
        for n, x in (("2comprar", "Qué comprar"), ("3armar", "Armar"), ("4falta", "Lo que falta")):
            g.locator("nav button:visible", has_text=x).first.click(); time.sleep(1.2); t = ver(n)
            if w == 1366: print(t[:1100], "\n----")
    except Exception as e: print("FALLA", str(e)[:500])
    print("errores", err); b.close()
