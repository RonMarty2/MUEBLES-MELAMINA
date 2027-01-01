import filecmp, hashlib, json, os, shutil, subprocess, sys, time
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
B = Path(__file__).parent; V = B / "v2"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA")
f = V / "software/app/cuarto_pantalla.js"; t = f.read_text(encoding="utf-8")
if "function acomodarEnParedes" not in t:
    for v, n in [
        ("  function renderVistaCuarto() {", """  // Si el cuarto se achica, lo que quedó fuera de su pared se corre hasta donde entra.
  function acomodarEnParedes() {
    const c = estado.cuarto;
    const correr = (x, ancho) => {
      const largo = x.pared === "norte" || x.pared === "sur" ? c.ancho : c.largo;
      x.desde = Math.max(0, Math.min(x.desde, largo - ancho));
    };
    if (c.ancho < 1500 || c.largo < 1500) return;
    if (c.puerta) correr(c.puerta, c.puerta.ancho);
    (c.ventanas || []).forEach(v => correr(v, v.ancho));
    (c.enchufes || []).forEach(e => correr(e, 50));
    correr(estado.escritorio, RECETA_BASE.dimensiones.ancho);
  }

  function renderVistaCuarto() {"""),
        ("estado.cuarto.ancho = v; alEditar();", "estado.cuarto.ancho = v; acomodarEnParedes(); alEditar();"),
        ("estado.cuarto.largo = v; alEditar();", "estado.cuarto.largo = v; acomodarEnParedes(); alEditar();"),
    ]:
        assert t.count(v) == 1, v; t = t.replace(v, n)
    f.write_bytes(t.encode("utf-8"))
subprocess.run([sys.executable, str(V / "software/app/construir_cuarto.py")], check=True)
if "--si" not in sys.argv: sys.exit()

md = lambda p: hashlib.md5(p.read_bytes()).hexdigest()
antes = md(P / "MI_ESCRITORIO.html")
R = Path("C:/Users/lmigu/respaldos_muebles/2712_antes_cuarto"); R.mkdir(parents=True, exist_ok=True)
for n in ("METAS.json", "MI_ESCRITORIO.html"): shutil.copy2(P / n, R / n)
fs = ["MI_CUARTO.html"] + ["software/app/" + x for x in ("cuarto.js", "cuarto_pantalla.js", "cuarto.css", "cuarto_fuente.html", "construir_cuarto.py")] + ["software/tests/test_cuarto.js", "software/tests/test_cuarto_pantalla.js"]
for n in fs:
    shutil.copy2(V / n, P / n); assert filecmp.cmp(V / n, P / n, False), n
m = json.loads((P / "METAS.json").read_text(encoding="utf-8"))
if not any("MI_CUARTO" in c for c in m["cambios"]):
    q = next(x for x in m["metas"] if x["id"] == "M6")["listo_cuando"]
    q[0].update(valor=75, prueba="MI_CUARTO.html instalado; usado en navegador en 6 tamaños de pantalla; falta que Ronald ponga su cuarto")
    q[1].update(valor=75, prueba="116 comprobaciones de test_cuarto.js y 61 casos aparte (pasillos, puerta, ventana, techo bajo); falta que Ronald lo vea")
    q[2].update(valor=100, prueba="marcado en navegador, página recargada y sigue marcado; aviso «Todavía no comprar» en Propuestas")
    m["ahora"]["paso"] = "Encender «Fabricar» para el escritorio marcado con lo que ya existe; después diseñar y comprobar el marco de acero del ropero y las repisas"
    m["cambios"].append("27-12-2026: instalado MI_CUARTO.html: cuarto, 3 propuestas y «Me interesa»; «Fabricar» sigue apagado")
    tmp = P / "METAS.json.tmp"; tmp.write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(tmp, P / "METAS.json")
assert md(P / "MI_ESCRITORIO.html") == antes
print("INSTALADO; MI_ESCRITORIO sin cambios", antes)
