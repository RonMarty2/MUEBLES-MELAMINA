import filecmp, json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
N = Path(__file__).parent / "diseno"; S = N / "software"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA"); C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL")
def ap(n, ps):
    f = S / n; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, x in ps:
        if x in t: continue
        assert t.count(v) == 1, (n, t.count(v), v[:80]); t = t.replace(v, x)
    f.write_bytes(t.encode("utf-8"))
ap("app/ropero_metal.js", [
 ('        c("sol_trabajo", "Trabajo de soldador', '''        ...(totalPernos > 0 ? [
          c("sol_casquillo", "Casquillo: tubito redondo de acero de 12,7 mm por fuera, pared 1,5 mm y 40 mm de largo", totalPernos * 2, "u",
            "Uno por agujero de los postes del medio. Pasa de lado a lado y se suelda al ras en las dos caras, para que el poste no se aplaste al apretar. Si no hay, otro de 9 a 10 mm por dentro."),
        ] : []),
        c("sol_trabajo", "Trabajo de soldador'''),
 ("3 agujeros de 13 mm con tuerca M8 soldada a 250, 1000 y ${H - 250} mm.", "3 agujeros de 13 mm de lado a lado, a 250, 1000 y ${H - 250} mm, cada uno con su casquillo soldado. En uno solo de los dos módulos, suelda además una tuerca M8 sobre cada casquillo, en la cara que mira al costado, con el perno puesto para que quede derecha."),
 ('"sol_planchuela", "sol_trabajo"]', '"sol_planchuela", ...(totalPernos > 0 ? ["sol_casquillo"] : []), "sol_trabajo"]'),
 ("alinea los agujeros de 13 mm de los postes centrales a 250, 1000 y ", "alinea los casquillos de los postes del medio, a 250, 1000 y "),
 ("    const cargaTexto = ", '''    if (nMod === 2) {
      // Peor caso: un módulo lleno queda en el aire (piso disparejo) y cuelga entero de los 6 pernos.
      // M8 de clase 4.6: 0,6 × 400 × 36,6 / 1,25 = 7027 N de corte; se permite la mitad.
      const lleno = pesoKg / 2 + 40 + 2 * 15 + 3 * 20 * Math.max(...mods.map(m => m.M)) / 1000;
      cu("Cada perno entre módulos, si un módulo lleno quedara colgado del otro", lleno / totalPernos, 7027 / 2 / G, "kg");
      cu("Largo del perno: dos postes, arandela y tuerca", 80 + 1.6 + 6.5, 90, "mm");
      cu("Tuerca y punta del perno dentro del hueco del costado", 90 - 80 - 1.6, 10, "mm");
    }

    const cargaTexto = '''),
])
ap("tests/test_ropero_metal.js", [("    const refT = res.marcas", '''    const cas = res.compras.soldador.find(c => c.clave === "sol_casquillo"), nPer = res.piezas.filter(p => p.id.startsWith("perno_")).length;
    check(cas ? cas.cantidad === nPer * 2 : nPer === 0, `${etiq}: casquillos (${cas && cas.cantidad}) para ${nPer} pernos`);
    check(nPer === 0 || /casquillo/.test(JSON.stringify(res.marcas)), `${etiq}: las marcas no nombran el casquillo`);
    const refT = res.marcas''')])
ap("app/plano_pantalla.js", [("{ ropero: 1, repisas: 2 };   // repisas 2: la de 90 cm lleva 3 postes", "{ ropero: 2, repisas: 2 };   // ropero 2: casquillos de los pernos; repisas 2: la de 90 cm lleva 3 postes")])
for s in ("cuarto", "plano"): subprocess.run([sys.executable, str(S / f"app/construir_{s}.py")], check=True, capture_output=True)
def pruebas(base):
    def una(t):
        x = subprocess.run(["node", str(t)], capture_output=True, text=True, encoding="utf-8"); return t.name, x.returncode, (x.stdout + x.stderr).strip()[-400:]
    with ThreadPoolExecutor(3) as e: r = list(e.map(una, sorted((base / "software/tests").glob("*.js"))))
    for n, c, o in r: print(n, "OK" if c == 0 else "FALLA " + o)
    return all(c == 0 for _, c, _ in r)
if not pruebas(N): sys.exit("no instalo")
R = Path("C:/Users/lmigu/respaldos_muebles/2712_antes_casquillos")
for n in ["MI_CUARTO.html", "MI_PLANO.html", "software/app/ropero_metal.js", "software/app/plano_pantalla.js", "software/tests/test_ropero_metal.js"]:
    if not (R / n).exists(): (R / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / n, R / n)
    shutil.copy2(N / n, P / n); assert filecmp.cmp(N / n, P / n, False)
print("INSTALADO; en la carpeta real:", pruebas(P))
f = P / "verificacion/ropero/VERIFICACION.json"; j = json.loads(f.read_text(encoding="utf-8")); k = j["controles"]["resistencia"]; c = "Pernos entre módulos calculados; faltaban 12 casquillos en la hoja del soldador (puestos, con prueba fija)"
if c not in k["evidencia"]: k["evidencia"] += " | " + c
f.with_suffix(".tmp").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(f.with_suffix(".tmp"), f)
p = C / "relevos/punto_d05769b1.md"; t = p.read_text(encoding="utf-8")
if "casquillos" not in t: p.write_text(t + "HECHO tambien: pernos entre modulos calculados y 12 casquillos agregados a la hoja del soldador (hoja del ropero version 2). Respaldo 2712_antes_casquillos.\n", encoding="utf-8")
js = "const P=require('./app/plano_pantalla.js');const w=require('./app/ropero_metal.js');for(const a of [2400,1500,900]){const d=w.despiece({ancho:a,fondo:600,alto:2100});console.log(a,d.cuentas.filter(c=>/perno/i.test(c.que)).map(P.fraseCuenta),d.compras.soldador.filter(c=>/casq/.test(c.clave)).map(c=>c.cantidad))}"
print(subprocess.run(["node", "-e", js], cwd=S, capture_output=True, text=True, encoding="utf-8").stdout)
