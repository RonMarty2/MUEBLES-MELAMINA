from pathlib import Path
V = Path(__file__).parent / "v1"
def cambia(f, pares):
    t = (V / f).read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, n in pares:
        assert t.count(v) == 1, (f, t.count(v), v[:60]); t = t.replace(v, n)
    (V / f).write_bytes(t.encode("utf-8"))
cambia("app/cuarto.js", [
    ("  function textoPorque(puesto, rev) {", '  // En la pantalla las paredes se llaman A, B, C y D\n  const LETRA = { norte: "A", este: "B", sur: "C", oeste: "D" };\n  function textoPorque(puesto, rev) {'),
    ("return `Entra en la pared ${puesto.pared} con ${dim}, buen paso y sin avisos.`;", "return `Mide ${dim}. Cabe en la pared ${LETRA[puesto.pared]} y queda paso cómodo para caminar.`;"),
    ("return `Entra en la pared ${puesto.pared} con ${dim} (${rev.avisos[0].texto.toLowerCase()}).`;", "return `Mide ${dim}. Cabe en la pared ${LETRA[puesto.pared]}, con un detalle: ${rev.avisos[0].texto.charAt(0).toLowerCase()}${rev.avisos[0].texto.slice(1)}`;"),
    ('      motivo = "No queda espacio libre con paso suficiente para ningún tamaño.";', '      motivo = cat.tamanos.every(t => cat.desdePiso + t[2] > cuarto.alto)\n        ? "El techo es muy bajo para este mueble."\n        : "No queda lugar donde entre y además se pueda caminar, ni con el tamaño más chico.";'),
    ("return { ", "return { LETRA, ") if (V / "app/cuarto.js").read_text(encoding="utf-8").count("return { ") == 1 else ('    return { propuestas, motivo };\n', '    return { propuestas, motivo };\n'),
])
cambia("tests/test_cuarto.js", [
    ('nombre: "D", pared: "norte", desde: 2600, ancho: 1000', 'nombre: "D", pared: "norte", desde: 3000, ancho: 1000'),
    ('  const ev590 = Cuarto.evaluar(c, dest);', '  // desde 3000: con 2600 las esquinas (2000,2200) y (2600,2400) quedaban a 632 mm y el paso SÍ era justo\n  const ev590 = Cuarto.evaluar(c, dest);'),
])
