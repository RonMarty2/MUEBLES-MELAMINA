"""Láminas PNG con los dibujos por paso (360 px de ancho cada uno, como en el celular). python ver_dibujos.py 1800 2100"""
import json, subprocess, sys, os, threading
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
D = Path(__file__).parent; a, h = sys.argv[1], sys.argv[2]
js = f"const R=require('./diseno/software/app/ropero_metal.js'),B=require('./diseno/software/app/ropero_dibujos.js');const d=R.despiece({{ancho:{a},fondo:600,alto:{h}}});console.log(JSON.stringify(d.pasos.map((p,i)=>[p.titulo,B.paso(d,i)])))"
r = subprocess.run(["node", "-e", js], capture_output=True, text=True, encoding="utf-8", cwd=D, stdin=subprocess.DEVNULL)
if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
pasos = json.loads(r.stdout); S = D / "laminas"; S.mkdir(exist_ok=True)
for f in S.glob(f"{a}_*.png"): f.unlink()
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); g = b.new_page(viewport={"width": 1500, "height": 800})
    for k in range(0, len(pasos), 4):
        t = "".join(f"<h3>{k+i+1}. {n}</h3><div style='display:flex;gap:14px;align-items:flex-start'>" + "".join(f"<div style='width:360px;border:1px solid #ccc'><b>{x['titulo']}</b>{x['svg']}</div>" for x in ds) + "</div>" for i, (n, ds) in enumerate(pasos[k:k + 4]))
        g.set_content(f"<body style='font-family:Segoe UI;font-size:13px;margin:8px'>{t}"); g.screenshot(path=str(S / f"{a}_{k//4+1}.png"), full_page=True)
    b.close()
print(len(pasos), "pasos", sorted(f.name for f in S.glob("*.png")))
