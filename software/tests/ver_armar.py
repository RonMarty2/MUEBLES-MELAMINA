"""Recorre «Armar» como persona: cada paso tiene dibujo, nada se sale del ancho, sin errores. python ver_armar.py <carpeta> <fotos>"""
import sys, os, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
P = Path(sys.argv[1]); mal = 0
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for w, h, q, hay in [((390, 844, "?t=ropero&m=1800x600x2100", 1), (1366, 768, "?t=ropero&m=900x600x2100", 1), (390, 844, "?t=repisas&m=1200x295x710", 0))[int(k)] for k in (sys.argv[3] if len(sys.argv) > 3 else "012")]:
        g = b.new_page(viewport={"width": w, "height": h}); g.set_default_timeout(8000); g.set_default_navigation_timeout(40000)
        err = []; g.on("pageerror", lambda x: err.append(str(x)[:200])); g.goto((P / "MI_PLANO.html").as_uri() + q); time.sleep(1)
        g.click("#nav-armar"); total = int(g.locator(".paso-contador").inner_text().split()[-1]); flojos = []
        for i in range(total):
            d = g.evaluate("""() => { const s=[...document.querySelectorAll('.paso-dibujos svg')], v=document.querySelector('#vista-armar');
              const chica=Math.min(...s.flatMap(x=>[...x.querySelectorAll('text')].map(t=>parseFloat(getComputedStyle(t).fontSize)*x.getBoundingClientRect().width/x.viewBox.baseVal.width)));
              return [s.length, document.documentElement.scrollWidth>innerWidth+1, s.some(x=>x.getBoundingClientRect().height<60), s.length?chica:99] }""")
            if bool(d[0]) != bool(hay) or d[1] or d[2] or d[3] < 11.5: flojos.append((i + 1, d))
            if len(sys.argv) > 2 and w == 390 and hay and i in (2, 9): g.locator(".paso-dibujos").screenshot(path=f"{sys.argv[2]}/armar_{i+1}.png")
            if i < total - 1: g.locator("#vista-armar button", has_text="Siguiente").first.click()
        ok = not flojos and not err; mal += not ok
        print("OK " if ok else "MAL", w, q, total, "pasos", flojos, err, flush=True); g.close()
    b.close()
print("TODO BIEN" if not mal else f"{mal} MAL"); sys.exit(bool(mal))
