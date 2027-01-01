"""python mirar.py <MI_CUARTO.html> <carpeta> <compu|celu|anchos>"""
import os, sys, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
U = Path(sys.argv[1]).resolve().as_uri(); S = Path(sys.argv[2]); S.mkdir(exist_ok=True); parte = sys.argv[3]
AUDITA = """() => { const W = innerWidth, r = [];
 if (document.documentElement.scrollWidth > W) r.push('barra horizontal ' + document.documentElement.scrollWidth);
 for (const e of document.querySelectorAll('button,input,select,p,h1,h2,h3,li,label')) { const b = e.getBoundingClientRect(); if (!b.width || getComputedStyle(e).visibility === 'hidden') continue;
  if (b.right > W + 1 || b.left < -1) r.push('sale: ' + e.tagName + ' ' + (e.innerText || e.id).slice(0, 30));
  if (e.tagName === 'BUTTON' && b.height < 43.5) r.push('bajo ' + Math.round(b.height) + ': ' + e.innerText.slice(0, 25)); }
 return [...new Set(r)].slice(0, 12); }"""
def boton(g, txt):
    l = g.locator("button:visible", has_text=txt).first; l.click(timeout=5000); time.sleep(1.2)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for w, h in {"compu": [(1366, 768)], "celu": [(390, 844)], "anchos": [(360, 740), (1024, 768), (1280, 720), (1536, 864)]}[parte]:
        g = b.new_page(viewport={"width": w, "height": h}); err = []
        g.on("pageerror", lambda e: err.append(str(e)[:300])); g.on("console", lambda m: m.type == "error" and err.append(m.text[:200]))
        g.goto(U); time.sleep(2.5)
        def foto(n):
            print(w, n, g.evaluate(AUDITA), flush=True)
            if parte != "anchos": g.screenshot(path=str(S / f"{w}_{n}.png"), timeout=60000)
        try:
            foto("1cuarto"); boton(g, "¿Qué necesito?"); foto("2escritorio"); boton(g, "Ropero"); foto("3ropero")
            if parte != "anchos":
                boton(g, "Repisas"); foto("4repisas"); boton(g, "Desde arriba"); foto("4arriba"); boton(g, "Ropero")
            g.locator("button.btn-marca.si:visible").first.click(); time.sleep(.5)
            print("interés:", g.evaluate("localStorage.getItem('mi_cuarto_v1')")[-250:])
            g.reload(); time.sleep(2)
            for x in g.locator("nav button:visible, header button:visible").all():
                if "Me interesa" in x.inner_text(): x.click(); time.sleep(1); break
            foto("5interesa"); print(g.locator("body").inner_text()[-500:] if parte == "compu" else "")
        except Exception as e: print("FALLA", str(e)[:400])
        print("errores", err); g.close()
    b.close()
