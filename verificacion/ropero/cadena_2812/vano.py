import subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
S = Path(__file__).parent / "diseno/software"
def ap(n, ps):
    f = S / n; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, x in ps:
        if x in t: continue
        assert t.count(v) == 1, (n, t.count(v), v[:80]); t = t.replace(v, x)
    f.write_bytes(t.encode("utf-8"))
ap("app/repisas_metal.js", [
 ("900: [170, 730]", "900: [100, 450, 800]"),
 ("  // Viga de la tabla: carga pareja w", """  // Peso puesto solo entre dos postes, sin contar la ayuda del resto de la tabla (caso más duro).
  const TRAMO = { 1200: 10, 900: 20, 600: 20 };   // kg que se permiten entre dos postes vecinos
  const hundeTramo = (kg, luz) => 5 * (kg / luz + PROF_TABLA * ESPESOR * DENS_TABLA / 1e9) * G * luz ** 4 /
    (384 * E_TABLA * PROF_TABLA * ESPESOR ** 3 / 12) * ANOS;

  // Viga de la tabla: carga pareja w"""),
 ('      cu("Brazo: fuerza en la soldadura con el poste"', '      cu(`Tabla: cuánto se hunde con los años si pones ${TRAMO[ancho]} kg solo entre dos postes,`, hundeTramo(TRAMO[ancho], luz), luz / 150, "mm"),\n      cu("Brazo: fuerza en la soldadura con el poste"'),
 ("`Pon como máximo ${CARGA_TABLA} kg en cada tabla.`", "`Pon como máximo ${CARGA_TABLA} kg en cada tabla, repartidos: entre dos postes, no más de ${TRAMO[ancho]} kg.`"),
 ('(ancho === 600 ? "En libros: la fila entera." : "En libros son unos 80 cm de fila, no toda la tabla.")', '`Repártelos: entre dos postes, no más de ${TRAMO[ancho]} kg.`'),
])
ap("tests/test_repisas_metal.js", [
 ("900:  { postes: [170, 730],       brazos: 6, pared: 10, tornillosTabla: 6, taponesPoste: 4, taponesBrazo: 6, carga: 44,", "900:  { postes: [100, 450, 800], brazos: 9, pared: 15, tornillosTabla: 9, taponesPoste: 6, taponesBrazo: 9, carga: 34,"),
 ("const fallas = [];\nlet comprobaciones = 0;\nconst chequea = (cond, texto) => { comprobaciones++; if (!cond) fallas.push(texto); };\n", """const fallas = [];
let comprobaciones = 0;
const chequea = (cond, texto) => { comprobaciones++; if (!cond) fallas.push(texto); };

// ---------- peso solo entre dos postes (lo encontró PADRE el 27-12) ----------
{
  const hunde = (kg, L) => 5 * (kg / L + 0.00306) * 9.81 * L ** 4 / (384 * 1600 * 121500) * 3.25;
  chequea(hunde(25 / 900 * 560, 560) > 560 / 150, "la prueba no detecta los 2 postes a 56 cm de antes");
  for (const ancho of [1200, 900, 600]) {
    const d = require("../app/repisas_metal.js").despiece({ ancho, fondo: 295, alto: 710 });
    const c = CASOS[ancho].postes, L = Math.max(...c.slice(1).map((x, i) => x - c[i]));
    const kg = +/entre dos postes, no más de (\\d+) kg/.exec(d.cargaTexto)[1];
    chequea(hunde(kg, L) <= L / 150, `${ancho}: ${kg} kg entre postes se hunden ${hunde(kg, L).toFixed(2)} mm`);
    chequea(hunde(25 / ancho * L, L) <= L / 150, `${ancho}: la misma carga por metro, solo entre postes, no pasa`);
    chequea(d.pasos.some(p => p.hacer.join(" ").includes(`no más de ${kg} kg`)), `${ancho}: el paso no avisa del tramo`);
    chequea(d.cuentas.some(x => x.que.includes("solo entre dos postes") && Math.abs(x.valor - hunde(kg, L)) < 0.02), `${ancho}: falta la cuenta del tramo`);
  }
}
"""),
])
ap("app/ropero_metal.js", [
 ("      const flechaPiso = (5 * qPiso", """      // Tornillos 4×16 (13 mm dentro de la melamina). Corte: Eurocódigo 5, placa fina, carga larga.
      // Tirón: 500 N por tornillo es SUPUESTO y prudente; lo confirma la prueba con retazo.
      const CORTE = 153, TIRON = 115;   // N permitidos, ya con márgenes
      const uso4x16 = (kg, tornillos, sale, brazo, tiran) => { const n = kg * G; return 100 * Math.hypot(n / tornillos / CORTE, n * sale / brazo / tiran / TIRON); };
      cu(`Módulo ${mNum} (${M} mm): tornillos 4 × 16 del ángulo que lleva el piso de la ropa`, uso4x16((40 + kgPisoTabla + kgTuboRef) / 2, 3, ANGULO / 2, ANGULO / 2, 3), 100, "%");
      const flechaPiso = (5 * qPiso"""),
 ("        const qBar = ((25", """        cu(`Módulo ${mNum} (${M} mm): tornillos 4 × 16 de cada horquilla`, uso4x16((25 + KG_M["20×20×1,6"]) * L_bar / 1000 / 2, 2, 13, 40, 1), 100, "%");
        const qBar = ((25"""),
 ('    cu("Tornillo de 4 × 16 mm en ángulo', '    cu("Cada ángulo a la pared, si alguien tira de un módulo con 20 kg desde arriba", 10, 12.5, "kg");\n    cu("Tornillo de 4 × 16 mm en ángulo'),
 ('      "Visto bueno de un soldador', '      "Prueba con retazo: atornilla un ángulo con sus 3 tornillos de 4 × 16 mm y cuélgale 50 kg, el doble de lo que llevará.",\n      "Visto bueno de un soldador'),
])
ap("app/plano_pantalla.js", [("const VERSION_HOJA = 1;", "const VERSION_HOJA = { ropero: 1, repisas: 2 };   // repisas 2: la de 90 cm lleva 3 postes"), ("versión ${VERSION_HOJA},", "versión ${VERSION_HOJA[info.tipo] || 1},")])
for s in ("cuarto", "plano"): subprocess.run([sys.executable, str(S / f"app/construir_{s}.py")], check=True, capture_output=True)
for s in ("repisas_metal", "ropero_metal", "plano_pantalla", "cuarto_pantalla", "mueble"):
    x = subprocess.run(["node", str(S / f"tests/test_{s}.js")], capture_output=True, text=True, encoding="utf-8"); print(s, x.returncode, (x.stdout + x.stderr).strip()[-900:])
js = "const P=require('./app/plano_pantalla.js');const r=require('./app/repisas_metal.js'),w=require('./app/ropero_metal.js');for(const a of [1200,900,600]){const d=r.despiece({ancho:a,fondo:295,alto:710});console.log(a,d.cargaTexto,d.cuentas.slice(0,6).map(P.fraseCuenta))}console.log([1200,2400].flatMap(a=>w.despiece({ancho:a,fondo:600,alto:2100}).cuentas.filter(c=>/4 . 16 de|pared/.test(c.que)).map(P.fraseCuenta)))"
print(subprocess.run(["node", "-e", js], cwd=S, capture_output=True, text=True, encoding="utf-8"))
