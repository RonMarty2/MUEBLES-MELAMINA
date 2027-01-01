import filecmp, json, os, shutil, subprocess, sys, time
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
N = Path(__file__).parent / "diseno"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA"); R = Path("C:/Users/lmigu/respaldos_muebles/2712_antes_tres_postes")
for n in ["MI_CUARTO.html", "MI_PLANO.html", "software/app/repisas_metal.js", "software/app/ropero_metal.js", "software/app/plano_pantalla.js", "software/tests/test_repisas_metal.js"]:
    if not (R / n).exists(): (R / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / n, R / n)
    shutil.copy2(N / n, P / n); assert filecmp.cmp(N / n, P / n, False)
for t in sorted((P / "software/tests").glob("*.js")):
    x = subprocess.run(["node", str(t)], capture_output=True, text=True, encoding="utf-8"); print(t.name, x.returncode, x.stdout.strip()[-90:] if x.returncode else "")
for m, c in (("repisas", "La de 90 cm pasa a 3 postes; prueba fija del peso puesto solo entre dos postes en los 3 anchos (5161 comprobaciones)"), ("ropero", "Sumados tornillos 4×16 de ángulos (86 % del tope en 120 cm) y horquillas (59 %), y ángulos a la pared. El tirón que aguanta el tornillo es supuesto: se prueba con retazo")):
    f = P / "verificacion" / m / "VERIFICACION.json"; j = json.loads(f.read_text(encoding="utf-8")); k = j["controles"]["resistencia"]
    if c not in k["evidencia"]: k["evidencia"] += " | " + c
    f.with_suffix(".tmp").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(f.with_suffix(".tmp"), f)
C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL")
with open(C / "relevos/punto_d05769b1.md", "a", encoding="utf-8") as f: f.write("HECHO tambien: repisa de 90 con 3 postes y tope entre postes (hallazgo de PADRE); cuentas de tornillos 4x16 y angulos a la pared en el ropero. Respaldo 2712_antes_tres_postes.\n")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); g = b.new_page(viewport={"width": 1366, "height": 768}); e = []
    g.on("pageerror", lambda x: e.append(str(x)[:200])); g.goto((P / "MI_PLANO.html").as_uri() + "?t=repisas&m=900x295x710"); time.sleep(3)
    t = g.locator("body").inner_text(); print("90 cm:", "no más de 20 kg" in t, "errores", e, flush=True)
    g.locator("nav button", has_text="Qué comprar").first.click(); time.sleep(1); print("versión 2:", "versión 2" in g.locator("body").inner_text(), flush=True); b.close()
