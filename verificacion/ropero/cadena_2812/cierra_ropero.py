import shutil, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
B = Path(__file__).parent; R = B / "r2"; S = B / "diseno/software"
def c(ruta, *pares):
    f = R / ruta; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, n in pares:
        assert t.count(v) == 1, (ruta, t.count(v), v[:70]); t = t.replace(v, n)
    f.write_bytes(t.encode("utf-8"))
if "TUBO_EN_TODAS" not in (R / "app/ropero_metal.js").read_text(encoding="utf-8"):
    c("app/ropero_metal.js",
      ("        if (M >= 800) {\n", "        {   // TUBO_EN_TODAS: también en 750, sola se hunde 4,45 mm con los años y el tope es 4,21\n"),
      ("(M >= 800 ? kgTuboRef : 0)", "kgTuboRef"),
      ("M >= 800 ? EI_mel + EI_tubo : EI_mel", "EI_mel + EI_tubo"),
      ("(para ${cm(H)} cm de alto necesitas al menos 218,4 cm de diagonal si es 210 cm)", "(para pararlo con ${cm(H)} cm de alto hace falta un techo de ${Math.ceil((Math.hypot(H, 600) + 30) / 10)} cm o más)"),
      ("En módulos de 80 cm o más, atornilla primero un tubo", "Atornilla primero un tubo"),
      ("En el módulo de 75 cm la repisa no lleva tubo de refuerzo, pero sí sus dos ángulos de acero.", "Ninguna repisa va sin su tubo: con los años se hundiría."))
    c("tests/test_ropero_metal.js",
      ('if (y.startsWith("perno_adelante_") && ["poste_1_2", "poste_2_1", "costado_1_2", "costado_2_1"].includes(x))', 'const [perno, otra] = x.startsWith("perno_") ? [x, y] : [y, x];   // el orden alfabético cambia según la pieza\n  if (perno.startsWith("perno_adelante_") && ["poste_1_2", "poste_2_1", "costado_1_2", "costado_2_1"].includes(otra))'),
      ('if (y.startsWith("perno_atrás_") && ["poste_1_4", "poste_2_3", "costado_1_2", "costado_2_1"].includes(x))', 'if (perno.startsWith("perno_atrás_") && ["poste_1_4", "poste_2_3", "costado_1_2", "costado_2_1"].includes(otra))'))
r = subprocess.run(["node", str(R / "tests/test_ropero_metal.js")], capture_output=True, text=True, encoding="utf-8")
print(r.stdout[-900:], r.stderr[-300:])
# prueba mía de que la prueba sirve: correr un perno 100 mm y quitar un ángulo tienen que hacerla fallar
fallo = 0
src = (R / "app/ropero_metal.js").read_text(encoding="utf-8")
for v, n in (("zR - ANGULO], [ANGULO, 460, ANGULO]", "zR - ANGULO + 9], [ANGULO, 460, ANGULO]"), ("[xUnion - 45, py - 4, zp - 4]", "[xUnion - 45, py + 96, zp - 4]")):
    assert v in src
    (R / "app/ropero_metal.js").write_text(src.replace(v, n), encoding="utf-8")
    fallo += subprocess.run(["node", str(R / "tests/test_ropero_metal.js")], capture_output=True).returncode != 0
(R / "app/ropero_metal.js").write_bytes(src.encode("utf-8"))
print("errores a propósito detectados:", fallo, "de 2")
if r.returncode or fallo < 2: sys.exit(1)
shutil.copy2(R / "app/ropero_metal.js", S / "app"); shutil.copy2(R / "tests/test_ropero_metal.js", S / "tests")
for n in ("app/ropero_metal.js", "tests/test_ropero_metal.js"): shutil.copy2(R / n, "C:/Users/lmigu/respaldos_muebles/pedidos/")
P4 = B / "p4"; shutil.rmtree(P4, ignore_errors=True)
for n in ("app/ropero_metal.js", "app/repisas_metal.js", "app/cuarto_pantalla.js", "app/cuarto.css", "app/cuarto_fuente.html", "app/construir_cuarto.py", "tests/test_cuarto_pantalla.js", "salidas/recursos/three.min.js"):
    (P4 / "software" / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(S / n, P4 / "software" / n)
shutil.copytree(S / "app/letra", P4 / "software/app/letra")
print("LISTO")
