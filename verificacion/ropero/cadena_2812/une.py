import re, shutil, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
B = Path(__file__).parent; S = B / "diseno/software"
D = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/_TRABAJO_AGY/20261227-195007_codigo")
O = next(p.parent.parent for p in (D / "copia").rglob("plano_pantalla.js") if p.parent.name == "app")
print(D.name)
for n in ("app/plano_fuente.html", "app/plano_pantalla.js", "app/plano.css", "app/construir_plano.py", "tests/test_plano_pantalla.js"):
    if not (S / n).exists() or "--otra" in sys.argv: shutil.copy2(O / n, S / n)
def c(ruta, *pares):
    f = S / ruta; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, n in pares:
        if n in t: continue
        assert t.count(v) == 1, (ruta, t.count(v), v[:70]); t = t.replace(v, n)
    f.write_bytes(t.encode("utf-8"))
c("app/cuarto_pantalla.js",
  ("    if (puesto.tipo === \"ropero\") return piezasRopero(ancho, fondo, alto);\n    if (puesto.tipo === \"repisas\") return piezasRepisas(ancho, fondo, alto);",
   "    // El mismo mueble que se fabrica: sale de sus motores.\n    const motor = puesto.tipo === \"ropero\" ? (typeof RoperoMetal !== \"undefined\" ? RoperoMetal : require(\"./ropero_metal.js\"))\n      : puesto.tipo === \"repisas\" ? (typeof RepisasMetal !== \"undefined\" ? RepisasMetal : require(\"./repisas_metal.js\")) : null;\n    if (motor) return motor.despiece({ ancho, fondo, alto }).piezas.filter(p => p.pos && p.dim);"),
  ("    const talla = `${p.ancho}x${p.fondo}`;\n",
   "    const talla = `${p.ancho}x${p.fondo}`;\n    if (p.tipo === \"ropero\" && [2400, 1800, 1500, 1200, 900, 800].includes(p.ancho) && p.fondo === 600 && p.alto >= 1800 && p.alto <= 2100 && p.alto % 10 === 0) return `MI_PLANO.html?t=ropero&m=${talla}x${p.alto}`;\n    if (p.tipo === \"repisas\" && [1200, 900, 600].includes(p.ancho) && p.fondo === 295 && p.alto === 710) return `MI_PLANO.html?t=repisas&m=${talla}x${p.alto}`;\n"),
  ("Todavía no se puede: falta diseñar y comprobar su marco de acero.", "Esta propuesta es de antes y ya no vale. Quítala y elige otra en Propuestas."))
# fuera el dibujo viejo sin comprobar
f = S / "app/cuarto_pantalla.js"; t = f.read_text(encoding="utf-8")
a, b = t.find("  function piezasRopero("), t.find("  function piezasDe(")
if a > 0: f.write_bytes((t[:a] + t[b:]).encode("utf-8"))
c("app/cuarto_fuente.html", ("__CUARTO_JS__\n", "__ROPERO_METAL__\n__REPISAS_METAL__\n__CUARTO_JS__\n"))
c("app/construir_cuarto.py", ('CUARTO_JS = APP / "cuarto.js"\n', 'ROPERO = APP / "ropero_metal.js"\nREPISAS = APP / "repisas_metal.js"\nCUARTO_JS = APP / "cuarto.js"\n'),
  ('        "__CUARTO_JS__":', '        "__ROPERO_METAL__": ROPERO.read_text(encoding="utf-8"),\n        "__REPISAS_METAL__": REPISAS.read_text(encoding="utf-8"),\n        "__CUARTO_JS__":'))
g = S / "tests/test_cuarto_pantalla.js"; g.write_bytes(g.read_bytes().replace("Todavía no se puede: falta diseñar y comprobar su marco de acero.".encode(), "Esta propuesta es de antes y ya no vale. Quítala y elige otra en Propuestas.".encode()))
g = S / "tests/test_mueble.js"; t = g.read_text(encoding="utf-8")
v = 'ok(!p(1400, 600, { tipo: "ropero" }) && !p(1400, 600, { tipo: "repisas" }) && !p(1400, 600, { alto: 800 }), "abre algo sin comprobar");'
if v in t:
    t = t.replace(v, v + '\nok(p(2400, 600, { tipo: "ropero", alto: 2100 }) === "MI_PLANO.html?t=ropero&m=2400x600x2100" && p(900, 295, { tipo: "repisas", alto: 710 }) === "MI_PLANO.html?t=repisas&m=900x295x710", "ropero o repisas no abren");\nok(!p(1200, 250, { tipo: "repisas", alto: 700 }) && !p(2400, 600, { tipo: "ropero", alto: 1700 }), "abre un ropero o repisas sin comprobar");')
    g.write_text(t, encoding="utf-8")
for s in ("cuarto", "plano", "mueble"): print(subprocess.run([sys.executable, str(S / f"app/construir_{s}.py")], capture_output=True, text=True, encoding="utf-8", errors="replace"))
