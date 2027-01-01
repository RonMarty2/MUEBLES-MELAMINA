from pathlib import Path
V = Path(__file__).parent / "v3/software"
def c(ruta, *pares):
    f = V / ruta; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, n in pares:
        assert t.count(v) == 1, (ruta, t.count(v), v[:80]); t = t.replace(v, n)
    f.write_bytes(t.encode("utf-8"))
c("app/motor_metal.js", ("lb = Math.min(1100, (A - 2 * v - 2 * e) - 100);", "lb = Math.min(1100, (A - 2 * v - 2 * e) - 180);   // 90 mm por lado: ahí van las pestañas de la malla y entra el taladro"))
c("nucleo/despiece_escritorio_metal.py", ("lb = min(1100, (A - 2 * v - 2 * e) - 100)", "lb = min(1100, (A - 2 * v - 2 * e) - 180)  # 90 mm por lado: pestañas de la malla y taladro"))
c("app/compras.js", ('"La pestaña se atornilla debajo del tubo largo de arriba de atrás, con 4 tornillos (los de la ferretería), a 100, 400, 700 y 1000 mm de una punta de la bandeja."',
  '`La pestaña se atornilla debajo del tubo largo de arriba de atrás, con 4 tornillos (los de la ferretería), a ${[0, 1, 2, 3].map(i => Math.round(100 + i * (bandeja.dim[0] - 200) / 3)).join(", ").replace(/, (\\d+)$/, " y $1")} mm de una punta de la bandeja.`'))
T3, T5 = '"1800x700", "1600x700", "1400x600"', '"1800x700", "1600x700", "1400x600", "1200x600", "1000x600"'
c("app/construir_mueble.py", (T3, T5),
  ("test_mueble.js. 120 y 100 cm no: la bandeja de cables choca con la malla.", "test_mueble.js. En 100 cm no se ofrece el estante de la CPU: no quedaría lugar para las rodillas."),
  ("    ('    mostrarCosas: true,'", "    ('\"Repisa de pared con plantas\", false],\\n  ];', '\"Repisa de pared con plantas\", false],\\n  ].filter(([k]) => k !== \"estante\" || MUEBLE.ancho >= 1200);'),\n    ('    mostrarCosas: true,'"))
FR = "En este tamaño todavía no se puede: la bandeja de los cables choca con la malla de atrás. Desde 140 cm de ancho sí."
FN = "En este tamaño todavía no se puede: sus planos no están comprobados."
c("app/cuarto_pantalla.js", (T3, T5), (FR, FN)); c("tests/test_cuarto_pantalla.js", (FR, FN))
c("tests/test_fabricacion.js", ("[k, Boolean(m & (1 << i))])) });\n}\n", "[k, Boolean(m & (1 << i))])) });\n}\n// En 100 cm la página no ofrece el estante de la CPU (no quedaría lugar para las rodillas)\nif (+process.env.MUEBLE_ANCHO < 1200) combos.splice(0, combos.length, ...combos.filter(x => !x.estante));\n"))
c("tests/test_mueble.js", ('ok(!p(1200, 600) && !p(1000, 600), "120 o 100 cm no deben abrir");', '''ok(!p(1300, 600) && !p(900, 600), "abre un tamaño sin comprobar");
ok(/k !== "estante" \\|\\| MUEBLE.ancho >= 1200/.test(lee("construir_mueble.py")), "en 100 cm se ofrece el estante de la CPU");
// Los 4 tornillos de la bandeja caen dentro de la bandeja
const F = require("../app/fabricacion.js"), C = require("../app/compras.js");
js.forEach(t => {
  const [ancho, profundidad] = t.split("x").map(Number);
  const r = { dimensiones: { ancho, profundidad, alto: 750 }, tapa: { tipo: "doble_18" }, material: { color: "Roble" }, pasacables: { cantidad: 2, diametro: 60 }, bandeja: true, brazo: null };
  const d = F.despiece(r, { estiloX: true }), b = d.piezas.find(x => x.nombre === "Bandeja de cables").dim[0];
  const n = JSON.stringify(C.hojas(r, "Negro", d)).match(/ferretería\\), a (\\d+), (\\d+), (\\d+) y (\\d+) mm/).slice(1).map(Number);
  ok(n[0] === 100 && n[3] === b - 100 && n[1] > n[0] && n[2] > n[1], t + ": tornillos de la bandeja en " + n + " y mide " + b);
});'''))
# Prueba de que lo de Ronald no cambia: mismas piezas y mismas hojas desde 140 cm
(V.parent.parent / "igual.js").write_text('''const q = v => ({ F: require(`./${v}/software/app/fabricacion.js`), C: require(`./${v}/software/app/compras.js`), A: require(`./${v}/software/app/armado.js`) });
const a = q("v0"), b = q("v3"); let n = 0, mal = 0;
for (let ancho = 1400; ancho <= 2000; ancho += 50) for (const lado of ancho < 1600 ? [null] : [null, "der", "izq"]) for (const estiloX of [true, false]) for (const t of [true, false]) {
  const r = { dimensiones: { ancho, profundidad: 800, alto: 750 }, tapa: { tipo: "doble_18" }, material: { color: "Roble oscuro" }, pasacables: { cantidad: lado ? 3 : 2, diametro: 60 }, bandeja: true, brazo: lado ? { lado, largo: 1200, fondo: 600 } : null };
  const s = m => { const d = m.F.despiece(r, { estiloX, estante: t, elevador: t, led: t, repisaPared: false }); return JSON.stringify([d, m.C.hojas(r, "Negro", d), m.A.pasos(r, d)]); };
  let x, y; try { x = s(a); y = s(b); } catch (e) { console.log("ERROR", e.message); process.exit(1); }
  n++; if (x !== y) mal++;
}
console.log(mal ? `CAMBIAN ${mal} de ${n}` : `IGUALES: ${n} escritorios de 140 a 200 cm, piezas, hojas y pasos`);
''', encoding="utf-8")
