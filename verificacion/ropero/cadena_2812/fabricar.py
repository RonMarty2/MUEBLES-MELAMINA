"""Arma en v3 la página MI_MUEBLE.html y enciende «Fabricar». No toca el proyecto real."""
import shutil
from pathlib import Path
B = Path(__file__).parent; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA"); V = B / "v3"
shutil.copytree(P / "software", V / "software", dirs_exist_ok=True)

def cambia(ruta, pares):
    f = V / ruta; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, n in pares:
        assert t.count(v) == 1, (ruta, t.count(v), v[:70]); t = t.replace(v, n)
    f.write_bytes(t.encode("utf-8"))

(V / "software/app/construir_mueble.py").write_text('''"""Construye MI_MUEBLE.html: planos, compras y pasos del escritorio marcado «Me interesa» en MI_CUARTO.html.

Uso:  python software/app/construir_mueble.py
Parte de lo mismo que MI_ESCRITORIO.html (construir_guia.py), sin tocarlo. El tamaño llega en la
dirección (?m=1400x600) y tiene que estar en TALLAS. Guarda aparte: no mezcla marcas con «Tu escritorio».
Si un texto que se reemplaza no aparece exactamente una vez, termina con error.
"""
import construir_guia as guia

# Los tamaños que pasan software/tests/test_mueble.js. 120 y 100 cm no: la bandeja de cables choca con la malla.
TALLAS = ("1800x700", "1600x700", "1400x600")
SALIDA = guia.RAIZ / "MI_MUEBLE.html"

INICIO = """<script>
const MUEBLE = (() => {
  const m = new URLSearchParams(location.search).get("m");
  if (!__TALLAS__.includes(m)) { location.replace("MI_CUARTO.html"); return { talla: "", ancho: 1400, fondo: 600, cm: "" }; }
  const [ancho, fondo] = m.split("x").map(Number);
  return { talla: m, ancho, fondo, cm: ancho / 10 + " × " + fondo / 10 + " cm" };
})();
</script>
"""
CAMBIOS = [
    ('<title>Mi mueble — Tu escritorio</title>', '<title>Fabricar — Escritorio que me interesa</title>'),
    ('<div class="app">\\n  <nav aria-label="Pasos">', INICIO.replace("__TALLAS__", str(list(TALLAS)))
     + '<div class="app">\\n  <nav aria-label="Pasos">'),
    ('<h1>Así va a quedar tu escritorio</h1>',
     '<h1 id="titulo-mueble">El escritorio que te interesa</h1>\\n        <p class="intro"><a href="MI_CUARTO.html">Volver a mi cuarto</a>. Para otro tamaño, elige otra propuesta allá.</p>'),
    ('<section class="seccion" aria-label="Forma">', '<section class="seccion" aria-label="Forma" style="display:none">'),
    ('<section class="seccion" aria-labelledby="tit-tamano">', '<section class="seccion" aria-labelledby="tit-tamano" style="display:none">'),
    ('const CLAVE_STORAGE = "mi_escritorio";',
     'const CLAVE_STORAGE = "mi_mueble_" + MUEBLE.talla;\\n  document.getElementById("titulo-mueble").textContent = "El escritorio que te interesa: " + MUEBLE.cm;'),
    ('const CLAVE_MARCAS = "mi_escritorio_compras";', 'const CLAVE_MARCAS = "mi_mueble_" + MUEBLE.talla + "_compras";'),
    ('const CLAVE = "mi_escritorio_armado";', 'const CLAVE = "mi_mueble_" + MUEBLE.talla + "_armado";'),
    ('const TEXTO_PREVIA = "Antes de comprar o soldar: que un soldador revise la hoja.";',
     'const TEXTO_PREVIA = "Escritorio de " + MUEBLE.cm + ". Todavía no comprar: falta la prueba con un retazo y que un soldador revise la hoja.";'),
    ('    dimensiones: { ancho: 2000, profundidad: 800, alto: 750 },\\n    tapa: { tipo: "doble_18" },\\n    material: { color: "Roble" },\\n    pasacables: { cantidad: 2, diametro: 60 },\\n    bandeja: true,\\n    brazo: { lado: "der", largo: 1200, fondo: 600 },',
     '    dimensiones: { ancho: MUEBLE.ancho, profundidad: MUEBLE.fondo, alto: 750 },\\n    tapa: { tipo: "doble_18" },\\n    material: { color: "Roble" },\\n    pasacables: { cantidad: 2, diametro: 60 },\\n    bandeja: true,\\n    brazo: null,'),
    ('receta.brazo = { ...RECETA_BASE.brazo };', 'receta.brazo = null;'),
    ('      brazo: { ...RECETA_BASE.brazo },', '      brazo: null,'),
    ('["estante", "Estante de la CPU", true]', '["estante", "Estante de la CPU", false]'),
    ('["elevador", "Elevador de monitores", true]', '["elevador", "Elevador de monitores", false]'),
    ('["led", "Luz LED", true]', '["led", "Luz LED", false]'),
    ('    mostrarCosas: true,', '    mostrarCosas: false,'),
    ('id="btn-cosas" aria-pressed="true"', 'id="btn-cosas" aria-pressed="false"'),
    ('const FECHA_HOJA = { maderera: "27-12-2026, versión 2", ferreteria: "27-12-2026, versión 2", soldador: "27-12-2026, versión 2" };',
     'const HOJA_DE = "27-12-2026, versión 1, del escritorio de " + MUEBLE.cm;\\n  const FECHA_HOJA = { maderera: HOJA_DE, ferreteria: HOJA_DE, soldador: HOJA_DE };'),
]


def construir():
    real = guia.SALIDA
    guia.SALIDA = SALIDA
    try:
        guia.construir()
    finally:
        guia.SALIDA = real
    t = SALIDA.read_text(encoding="utf-8")
    for viejo, nuevo in CAMBIOS:
        if t.count(viejo) != 1:
            SALIDA.unlink()
            raise SystemExit(f"Error: debe aparecer 1 vez y aparece {t.count(viejo)}: {viejo[:80]}")
        t = t.replace(viejo, nuevo)
    SALIDA.write_text(t, encoding="utf-8")
    print(f"OK {SALIDA.name}: {', '.join(TALLAS)}")


if __name__ == "__main__":
    construir()
''', encoding="utf-8")

cambia("software/app/cuarto_pantalla.js", [
    ('''  function fraseFabricar(tipo) {
    if (tipo === "escritorio") {
      return "Todavía no se puede: falta preparar sus planos con estas medidas.";
    }
''', '''  // Tamaños con planos comprobados (los mismos de construir_mueble.py y test_mueble.js).
  const TALLAS_FABRICAR = ["1800x700", "1600x700", "1400x600"];
  function enlaceFabricar(p) {
    const talla = `${p.ancho}x${p.fondo}`;
    return p.tipo === "escritorio" && p.alto === 750 && !p.brazo && TALLAS_FABRICAR.includes(talla)
      ? `MI_MUEBLE.html?m=${talla}` : null;
  }

  function fraseFabricar(tipo) {
    if (tipo === "escritorio") {
      return "En este tamaño todavía no se puede: la bandeja de los cables choca con la malla de atrás. Desde 140 cm de ancho sí.";
    }
'''),
    ("    fraseFabricar,\n  };", "    fraseFabricar,\n    enlaceFabricar,\n  };"),
    ("      btnFab.disabled = true;\n", "      const enlace = ev.entra ? enlaceFabricar(p) : null;\n      btnFab.disabled = !enlace;\n      if (enlace) btnFab.addEventListener(\"click\", e => { e.stopPropagation(); location.href = enlace; });\n"),
    ("      nota.textContent = fraseFabricar(p.tipo);", "      nota.textContent = enlace ? \"Verás sus planos, materiales y pasos. Todavía no comprar.\"\n        : enlaceFabricar(p) ? \"Primero tiene que entrar en tu cuarto.\" : fraseFabricar(p.tipo);"),
])

# Prueba fija: la de fabricación, en los tamaños que se ofrecen
t = (V / "software/tests/test_fabricacion.js").read_text(encoding="utf-8").replace("\r\n", "\n")
v = "ancho: 2000, profundidad: 800, alto: 750"; assert t.count(v) == 1
(V / "software/tests/test_mueble.js").write_text('''/* Los tamaños de escritorio que ofrecen «Fabricar» pasan la prueba completa de fabricación.
   Uso: node software/tests/test_mueble.js */
"use strict";
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const lee = f => fs.readFileSync(path.join(__dirname, "..", "app", f), "utf8");
const tallas = t => t.match(/\\b\\d{4}x\\d{3}\\b/g);
const { puro } = require("../app/cuarto_pantalla.js");
const js = tallas(lee("cuarto_pantalla.js").match(/TALLAS_FABRICAR = \\[.*\\]/)[0]);
const py = tallas(lee("construir_mueble.py").match(/^TALLAS = .*$/m)[0]);
let mal = 0;
const ok = (c, m) => { if (!c) { mal++; console.log("  - " + m); } };
ok(js.join() === py.join(), "las dos listas de tamaños no son iguales");
const p = (ancho, fondo, x) => puro.enlaceFabricar({ tipo: "escritorio", ancho, fondo, alto: 750, brazo: null, ...x });
js.forEach(t => ok(p(...t.split("x").map(Number)) === "MI_MUEBLE.html?m=" + t, t + " no abre"));
ok(!p(1200, 600) && !p(1000, 600), "120 o 100 cm no deben abrir");
ok(!p(1400, 600, { tipo: "ropero" }) && !p(1400, 600, { tipo: "repisas" }) && !p(1400, 600, { alto: 800 }), "abre algo sin comprobar");
let faltan = js.length;
js.forEach(t => {
  const [A, F] = t.split("x");
  const h = spawn(process.execPath, [path.join(__dirname, "test_fabricacion.js")], { env: { ...process.env, MUEBLE_ANCHO: A, MUEBLE_FONDO: F } });
  let s = ""; h.stdout.on("data", d => s += d); h.stderr.on("data", d => s += d);
  h.on("close", c => {
    ok(c === 0 && s.includes(A + "×" + F), t + ": " + s.slice(0, 600));
    if (--faltan === 0) { console.log(mal ? "FALLA test_mueble.js: " + mal : "OK test_mueble.js: " + js.join(", ") + " pasan la prueba de fabricación"); process.exit(mal ? 1 : 0); }
  });
});
''', encoding="utf-8")
cambia("software/tests/test_fabricacion.js", [
    (v, "ancho: +process.env.MUEBLE_ANCHO || 2000, profundidad: +process.env.MUEBLE_FONDO || 800, alto: 750"),
    ("console.log(`OK test_fabricacion.js: ", "console.log(`OK test_fabricacion.js (${receta(null).dimensiones.ancho}×${receta(null).dimensiones.profundidad}): "),
])
