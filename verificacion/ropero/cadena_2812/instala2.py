"""Instala de la copia a la carpeta real lo que cambió. Prueba antes y después; si algo falla, deja lo que había."""
import filecmp, json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
D = Path(__file__).parent; N = D / "diseno"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA")
R = Path("C:/Users/lmigu/respaldos_muebles/2812_antes_ines"); U = D / "ultimo_instalado"
F = ["MI_CUARTO.html", "MI_PLANO.html", "AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md"]
F += ["software/app/" + n for n in ("cuarto_pantalla.js", "plano.css", "plano_pantalla.js", "plano_fuente.html", "construir_plano.py", "repisas_metal.js", "ropero_metal.js", "ropero_dibujos.js", "armado.js")]
F += ["software/tests/" + n for n in ("test_plano_pantalla.js", "test_ropero_metal.js", "test_ropero_dibujos.js", "ver_campos_cuarto.py", "ver_armar.py")]
F = [n for n in F if (N / n).exists()]
F += ["MI_MUEBLE.html", "MI_ESCRITORIO.html", "DISENADOR_MUEBLES.html"] + ["software/" + n for n in ("app/app_fuente.html", "app/compras.js", "app/construir_mueble.py", "salidas/generador_cortes.py", "nucleo/despiece_escritorio.py", "nucleo/despiece_ropero.py", "tests/test_sistema.py", "tests/test_fabricacion.js", "tests/test_compras.js")]
V = "verificacion/ropero/VERIFICACION.json"


def pruebas(raiz):
    def corre(p):
        c = ["node", str(p)] if p.suffix == ".js" else [sys.executable, "-X", "utf8", str(p)]
        r = subprocess.run(c, capture_output=True, text=True, encoding="utf-8", cwd=raiz, timeout=200)
        return p.name, r.returncode, (r.stdout + r.stderr)[-300:]
    todas = sorted((raiz / "software/tests").glob("test_*.*"))
    rs = [corre(p) for p in todas if p.name == "test_cuarto.js"]   # mide tiempo: va sola
    with ThreadPoolExecutor(4) as e: rs += list(e.map(corre, [p for p in todas if p.name != "test_cuarto.js"]))
    solo_tiempo = lambda r: r[0] == "test_cuarto.js" and "proponer tardo" in r[2] and "FALLARON 1 de" in r[2] and filecmp.cmp(N / "software/app/cuarto.js", P / "software/app/cuarto.js", False)
    for r in rs:
        if r[1] and solo_tiempo(r): print("OJO, repetir con la PC libre (mismo archivo que ya estaba):", r[2].strip().splitlines()[0])
    return len(rs), [r for r in rs if r[1] and not solo_tiempo(r)]


n, mal = pruebas(N); print("copia:", n, "pruebas · mal:", mal)
if mal: sys.exit(1)
cambian = [x for x in F if not (P / x).exists() or not filecmp.cmp(N / x, P / x, False)]
for x in cambian:   # nadie más cambió lo instalado
    for base in (U / x, D / "base_p1" / x):
        if base.exists():
            assert filecmp.cmp(base, P / x, False), f"otro cambió {x}"; break
for x in cambian + [V]:
    if (P / x).exists() and not (R / x).exists():
        (R / x).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / x, R / x)
antes = {x: (P / x).read_bytes() if (P / x).exists() else None for x in cambian + [V]}
try:
    for x in cambian:
        shutil.copy2(N / x, P / x); assert filecmp.cmp(N / x, P / x, False), x
    v = P / V; j = json.loads(v.read_text(encoding="utf-8")); u = j["controles"]["uniones"]
    viejo = "definir agujeros de los ángulos de apoyo y de las horquillas, asiento en U, agujero de las tapas y lugar de los de 5 mm de los ángulos a la pared"
    nuevo = "que un soldador real confirme la U de la barra y los agujeros (calculados en AI_OPERATING_SYSTEM/15, no probados) con una muestra de cada pieza"
    if viejo in u["falta"]: u["falta"] = u["falta"].replace(viejo, nuevo)
    assert nuevo in u["falta"]
    v.with_suffix(".tmp").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(v.with_suffix(".tmp"), v)
    n, mal = pruebas(P); assert not mal, mal
except BaseException:
    for x, b in antes.items():
        if b is None: (P / x).unlink(missing_ok=True)
        else: (P / x).write_bytes(b)
    print("FALLÓ: dejé todo como estaba"); raise
for x in cambian:
    (U / x).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / x, U / x)
print("INSTALADO", len(cambian), cambian, "\ncarpeta real:", n, "pruebas, 0 mal · respaldo", R)
