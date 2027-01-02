"""mirar.py <ropero|repisas> <ancho>: recorre Armar en la copia, saca cada paso separado y puesto, mide botones y desbordes, y hace el PDF de todos los pasos."""
import sys, io
from pathlib import Path
import fitz
from PIL import Image
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8"); A = Path(__file__).parent; F = A / "fotos"; F.mkdir(exist_ok=True)
t, w = sys.argv[1], int(sys.argv[2]); m = "2400x600x2100" if t == "ropero" else "1200x295x710"; err = []; im = []
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); p = b.new_page(viewport=dict(width=w, height=844 if w < 500 else 768)); p.on("pageerror", lambda e: err.append(str(e))); p.on("console", lambda c: err.append(c.text) if c.type == "error" else None)
    p.goto((A / "arbol" / "MI_PLANO.html").as_uri() + f"?t={t}&m={m}"); p.wait_for_timeout(500); p.evaluate("window.print=()=>{window.__imp=(window.__imp||0)+1}"); p.click("#nav-armar"); p.wait_for_timeout(300)
    n = int(p.inner_text(".paso-contador").split()[-1])
    for i in range(n):
        d = p.evaluate("()=>({h:document.querySelector('#vista-armar h2').textContent,ancho:document.documentElement.scrollWidth-innerWidth,chicos:[...document.querySelectorAll('#vista-armar button')].filter(x=>x.offsetWidth&&x.offsetHeight<44).map(x=>x.textContent),mov:!!document.querySelector('#btn-movimiento')&&!!document.querySelector('#btn-movimiento').offsetWidth})")
        if d["ancho"] > 0 or d["chicos"]: print("MAL", i + 1, d)
        if d["mov"] and (w > 500 or i in (4, 5, 6, 7)):
            p.click("#btn-movimiento"); p.wait_for_timeout(350); fr = p.inner_text("#frase-movimiento"); im.append(Image.open(io.BytesIO(p.screenshot()))); print(i + 1, "|", fr)
            if (t, i) in (('ropero', 2), ('ropero', 3), ('repisas', 6)) and w > 500:
                for _ in range(2):
                    p.wait_for_function('f=>document.querySelector("#frase-movimiento").textContent!==f', arg=fr); p.wait_for_timeout(200); fr = p.inner_text('#frase-movimiento'); im.append(Image.open(io.BytesIO(p.screenshot()))); print('   ', fr)
        if i < n - 1: p.click("text=Siguiente paso >> nth=0"); p.wait_for_timeout(120)
    if w > 500:
        p.click("text=Imprimir todos los pasos"); p.wait_for_timeout(2500); p.emulate_media(media="print"); print("print llamado", p.evaluate("window.__imp")); p.pdf(path=F / f"{t}.pdf", format="A4", print_background=True); p.emulate_media(media="screen"); p.evaluate("window.dispatchEvent(new Event('afterprint'))"); p.wait_for_timeout(300); im.append(Image.open(io.BytesIO(p.screenshot())))
    b.close()
c = 3 if w > 500 else 5; W = 700 if w > 500 else 390; r = [x.resize((W, x.height * W // x.width)) for x in im]; H = r[0].height; o = Image.new("RGB", (W * c, H * -(-len(r) // c)), "#888"); [o.paste(x, (i % c * W, i // c * H)) for i, x in enumerate(r)]; o.save(F / f"{t}_{w}.png")
if w > 500:
    d = fitz.open(F / f"{t}.pdf"); print("hojas", len(d)); z = [(round(q["size"] * abs(l["dir"][0] or l["dir"][1]), 1), q["text"][:40], i + 1) for i, x in enumerate(d) for bl in x.get_text("dict")["blocks"] for l in bl.get("lines", []) for q in l["spans"] if q["text"].strip()]; print("letra menor", sorted(set(z))[:6]); print("fuera de hoja", [q for i, x in enumerate(d) for q in x.get_text("words") if q[2] > x.rect.width or q[0] < 0][:4]); s = [Image.open(io.BytesIO(x.get_pixmap(dpi=55).tobytes("png"))) for x in d]; k = s[0].size; o = Image.new("RGB", (k[0] * 6, k[1] * -(-len(s) // 6)), "#888"); [o.paste(x, (i % 6 * k[0], i // 6 * k[1])) for i, x in enumerate(s)]; o.save(F / f"{t}_hojas.png")
print("errores", err)
