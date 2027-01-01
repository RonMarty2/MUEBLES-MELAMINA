"""Construye MI_MUEBLE.html: planos, compras y pasos del escritorio marcado «Me interesa» en MI_CUARTO.html.

Uso:  python software/app/construir_mueble.py
Parte de lo mismo que MI_ESCRITORIO.html (construir_guia.py), sin tocarlo. El tamaño llega en la
dirección (?m=1400x600) y tiene que estar en TALLAS. Guarda aparte: no mezcla marcas con «Tu escritorio».
Si un texto que se reemplaza no aparece exactamente una vez, termina con error.
"""
import construir_guia as guia

# Los tamaños que pasan software/tests/test_mueble.js. En 100 cm no se ofrece el estante de la CPU: no quedaría lugar para las rodillas.
TALLAS = ("1800x700", "1600x700", "1400x600", "1200x600", "1000x600")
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
    ("vuelve a «Mi mueble» y achícalo ANTES de comprar o soldar.", "vuelve a «Mi cuarto» y elige una propuesta más chica ANTES de comprar o soldar."),
    ('<title>Mi mueble — Tu escritorio</title>', '<title>Fabricar — Escritorio que me interesa</title>'),
    ('<div class="app">\n  <nav aria-label="Pasos">', INICIO.replace("__TALLAS__", str(list(TALLAS)))
     + '<div class="app">\n  <nav aria-label="Pasos">'),
    ('<h1>Así va a quedar tu escritorio</h1>',
     '<h1 id="titulo-mueble">El escritorio que te interesa</h1>\n        <p class="intro"><a href="MI_CUARTO.html">Volver a mi cuarto</a>. Para otro tamaño, elige otra propuesta allá.</p>'),
    ('<section class="seccion" aria-label="Forma">', '<section class="seccion" aria-label="Forma" style="display:none">'),
    ('<section class="seccion" aria-labelledby="tit-tamano">', '<section class="seccion" aria-labelledby="tit-tamano" style="display:none">'),
    ('const CLAVE_STORAGE = "mi_escritorio";',
     'const CLAVE_STORAGE = "mi_mueble_" + MUEBLE.talla;\n  document.getElementById("titulo-mueble").textContent = "El escritorio que te interesa: " + MUEBLE.cm;'),
    ('const CLAVE_MARCAS = "mi_escritorio_compras";', 'const CLAVE_MARCAS = "mi_mueble_" + MUEBLE.talla + "_compras";'),
    ('const CLAVE = "mi_escritorio_armado";', 'const CLAVE = "mi_mueble_" + MUEBLE.talla + "_armado";'),
    ('const TEXTO_PREVIA = "Antes de comprar o soldar: que un soldador revise la hoja.";',
     'const TEXTO_PREVIA = "Escritorio de " + MUEBLE.cm + ". Todavía no comprar: falta probar una unión con un retazo (pedazo sobrante) y que un soldador revise su hoja: él hace el marco de acero.";'),
    ('    dimensiones: { ancho: 2000, profundidad: 800, alto: 750 },\n    tapa: { tipo: "doble_18" },\n    material: { color: "Roble" },\n    pasacables: { cantidad: 2, diametro: 60 },\n    bandeja: true,\n    brazo: { lado: "der", largo: 1200, fondo: 600 },',
     '    dimensiones: { ancho: MUEBLE.ancho, profundidad: MUEBLE.fondo, alto: 750 },\n    tapa: { tipo: "doble_18" },\n    material: { color: "Roble" },\n    pasacables: { cantidad: 2, diametro: 60 },\n    bandeja: true,\n    brazo: null,'),
    ('receta.brazo = { ...RECETA_BASE.brazo };', 'receta.brazo = null;'),
    ('      brazo: { ...RECETA_BASE.brazo },', '      brazo: null,'),
    ('["estante", "Estante de la CPU", true]', '["estante", "Estante de la CPU", false]'),
    ('["elevador", "Elevador de monitores", true]', '["elevador", "Elevador de monitores", false]'),
    ('["led", "Luz LED", true]', '["led", "Luz LED", false]'),
    ('"Repisa de pared con plantas", false],\n  ];', '"Repisa de pared con plantas", false],\n  ].filter(([k]) => k !== "estante" || MUEBLE.ancho >= 1200);'),
    ('    mostrarCosas: true,', '    mostrarCosas: false,'),
    ('id="btn-cosas" aria-pressed="true"', 'id="btn-cosas" aria-pressed="false"'),
    ('la tapa y la parte corta, con el color', 'la tapa, con el color'),
    ('const FECHA_HOJA = { maderera: "27-12-2026, versión 2", ferreteria: "27-12-2026, versión 2", soldador: "27-12-2026, versión 2" };',
     'const HOJA_DE = "27-12-2026, versión 1, del escritorio de " + MUEBLE.cm;\n  const FECHA_HOJA = { maderera: HOJA_DE, ferreteria: HOJA_DE, soldador: HOJA_DE };'),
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
