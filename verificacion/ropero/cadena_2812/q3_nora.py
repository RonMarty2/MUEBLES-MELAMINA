"""Lo que a Nora le faltó ver. Todo ya estaba en el diseño. Lo llama p2c.py al final."""
from p1p3 import cambia, N
cambia("app/ropero_metal.js", [
    ('"Las medidas del cuarto superan al módulo y la puerta de prueba abre 90° sin tocar el poste."', '"La puerta de tu cuarto mide 80 × 205 cm o más y el pedazo de prueba abre 90° sin tocar el poste."'),
    ('"de pared de 8 mm, sin golpe, en un lugar que tape el ropero.', '"de pared de 8 mm, sin golpe, 40 mm de hondo, en un lugar que tape el ropero.'),
    ('"escalonada para confirmat 7 × 50. Pruébala en un retazo"', '"escalonada para confirmat 7 × 50. Húndela hasta que haga el lugar de la cabeza. Pruébala en un retazo"'),
    ('["fer_tapon20", "fer_tornillo4x16"]', '["fer_tapon20"]'),
    ('no está anclado.",\n        ["fer_taco"]', 'no está anclado.",\n        []'),
    ('"Hazlo ahora, que todavía no hay techo', '"No taladres en línea con un enchufe, una llave de agua o un grifo. Si la pared es de yeso o adobe, para y pregunta: este taco no sirve. Hazlo ahora, que todavía no hay techo'),
    ('"Tirador de 160 mm"', '"Tirador de 160 mm con sus tornillos M4 × 25"'),
])
cambia("app/ropero_dibujos.js", [
    ("Corredera: riel del cajón · Comprar", "Por ahí corre el cajón · Comprar"),
    ("desde el borde del riel", "desde el borde de ella"),
    ("function detalleTornilloMelamina(a) {\n    const W = 420, H = 232,", "function detalleTornilloMelamina(a) {\n    const W = 420, H = 260,"),
    ("Horquilla: sostiene la barra · Corredera: riel", "Horquilla: sostiene la barra"),
    ('"Corredera: riel del cajón", fs', '"Corredera: por ahí corre el cajón", fs'),
    ("txt: `Repisa ${idx + 1}, cara de abajo: ${mmEnt(zAbajo)}`", "txt: `Ángulo repisa ${idx + 1}, abajo: ${mmEnt(zAbajo)}`"),
    ("titulo: `Costado del módulo ${mNum} (${mod.tipo}) sobre la mesa`", "titulo: a.modulos.length === 1 ? \"Costado sobre la mesa\" : `Costado del módulo ${mNum}: el de la ${mNum === 1 ? \"izquierda\" : \"derecha\"}, visto de frente`"),
    ('"3 en corredera/ángulo · 2 en bisagra/horquilla", fs, "middle", "rd-txt-sub");', '"3 en corredera/ángulo · 2 en bisagra/horquilla", fs, "middle", "rd-txt-sub");\n    body += txt(W / 2, 246, "Ángulo: su parte acostada queda arriba", fs, "middle", "rd-txt-b");'),
    ('"Entra desde atrás (cabeza ancha)"', '"A 20 mm desde el borde de la tapa"'),
    ("`Desde punta: ${a.agRefTxt} mm`", "`Punta del tubo: ${a.agRefTxt} mm`"),
    ('"Los agujeros los hizo el soldador"', '`Tubo a ${mmEnt((largoTabla - a.porId("refPiso_1").dim[0]) / 2)} mm de la punta (lo hizo el soldador)`'),
    ("yCorrCaja === 0 ? \"Al ras de adelante\" : `${mmEnt(yCorrCaja)} mm hacia atrás`", "yCorrCaja === 0 ? \"Al ras de adelante\" : `a ${mmEnt(yCorrCaja)} mm del frente`"),
    ("mm desde el fondo`, fs, \"middle\", \"rd-txt-b\");\n    b += txt(W / 2, 232", "mm desde abajo, por dentro`, fs, \"middle\", \"rd-txt-b\");\n    b += txt(W / 2, 232"),
    ("6 tornillos 4×30: a ${", "6 de 4×30: a ${"),
    ("`Primero tirador · Doble tabla: ${mmEnt(a.espesor * 2)} mm`", "`Primero el tirador, atornillado desde atrás`"),
    ("body += txt(mx + wMod / 2, yBar + 26, `Barra: ${a.cargas.barra} kg/m`", "body += txt(mx + wMod / 2, yBar + 26, `Barra: ${kilos(a.cargas.barra)} kg`"),
    ("yRep - 10, `Repisa: ${a.cargas.repisa} kg/m`", "yRep - 10, `Repisa: ${kilos(a.cargas.repisa)} kg`"),
    ("yR - 8, `Repisa: ${a.cargas.repisa} kg/m`", "yR - 8, `Repisa: ${kilos(a.cargas.repisa)} kg`"),
    ("    a.modulos.forEach((mod, idx) => {\n      const mx = x0 + idx * wMod;\n      body += rect(mx, yTop, wMod, hTot, \"rd-tabla\");", "    a.modulos.forEach((mod, idx) => {\n      const mx = x0 + idx * wMod;\n      const kilos = porMetro => Math.floor(porMetro * a.porId(`repisa_${idx + 1}_1`).dim[0] / 1000);   // lo que aguanta entera\n      body += rect(mx, yTop, wMod, hTot, \"rd-tabla\");"),
    ("  function pasoColocarCostados(d, a) {", '''  // Corte de costado: qué va delante del marco. Todo sale de las piezas
  function corteFrente(d, a, arriba) {
    const W = 460, H = 290, fs = 17, K = 1.6;
    const pu = a.porId("puerta_1_1"), po = a.porId("poste_1_1"), te = a.porId("techo_1"), f1 = a.porId("frenteCajon_1_1");
    const X = y => 40 + y * K, alto = po.pos[2] + po.dim[2];
    let b = rect(X(po.pos[1]), 34, po.dim[1] * K, 150, "rd-metal", ` data-poste="${po.pos[1]}"`);
    const pz = arriba ? pu : f1;
    b += rect(X(pz.pos[1]), arriba ? 34 + (alto - pu.pos[2] - pu.dim[2]) * K : 34, pz.dim[1] * K, arriba ? 150 - (alto - pu.pos[2] - pu.dim[2]) * K : 150 - (f1.pos[2] - po.pos[2]) * K, "rd-new");
    if (arriba) b += rect(X(te.pos[1]), 34 + (alto - te.pos[2] - te.dim[2]) * K, 118, te.dim[2] * K, "rd-new2");
    const luz = po.pos[1] - pz.pos[1] - pz.dim[1];
    b += txt(218, 56, arriba ? "Puerta: por DELANTE" : "Frente: por DELANTE", fs, "start", "rd-txt-b") + txt(218, 80, "del marco, no adentro", fs, "start", "rd-txt");
    b += txt(218, 124, `Quedan ${mmEnt(luz)} mm libres`, fs, "start", "rd-txt-b") + txt(218, 148, `desde el marco`, fs, "start", "rd-txt");
    b += linea(X(0) - 6, 184, 200, 184, "rd-guia");
    b += txt(W / 2, 218, "Frente del ropero a la izquierda", fs, "middle", "rd-txt-sub");
    b += txt(W / 2, 246, "Costado, techo y piso de la ropa:", fs, "middle", "rd-txt") + txt(W / 2, 270, "borde de adelante al ras del marco", fs, "middle", "rd-txt-b");
    return { titulo: "Corte de costado: qué va delante del marco", svg: hoja(W, H, "Corte de costado del frente del ropero: la puerta o el frente pasan por delante del marco", b) };
  }

  function ajustarBisagra() {
    const W = 460, H = 236, fs = 17;
    let b = rect(40, 40, 170, 60, "rd-metal-new") + `<circle class="rd-tornillo" cx="85" cy="70" r="9"/><circle class="rd-tornillo" cx="165" cy="70" r="9"/>`;
    b += txt(85, 124, "1", fs, "middle", "rd-txt-b") + txt(165, 124, "2", fs, "middle", "rd-txt-b");
    b += txt(232, 60, "1: mueve de lado", fs, "start", "rd-txt-b") + txt(232, 88, "2: acerca o aleja", fs, "start", "rd-txt-b");
    b += txt(24, 160, "Media vuelta, cierra y mira", fs, "start", "rd-txt");
    b += txt(24, 188, "Más arriba o abajo: afloja la base", fs, "start", "rd-txt");
    b += txt(24, 216, "Si la tuya trae hoja, manda su hoja", fs, "start", "rd-txt-sub");
    return { titulo: "Cómo se ajusta la bisagra", svg: hoja(W, H, "Los dos tornillos de la bisagra: uno mueve la puerta de lado y el otro la acerca o aleja", b) };
  }

  function pasoColocarCostados(d, a) {'''),
    ('      { titulo: "Puerta vista por dentro: cazoletas y tirador"', '      corteFrente(d, a, true),\n      ajustarBisagra(),\n      { titulo: "Puerta vista por dentro: cazoletas y tirador"'),
    ('      { titulo: "Tirador y 6 tornillos 4 × 30 desde adentro"', '      corteFrente(d, a, false),\n      { titulo: "Tirador y 6 tornillos 4 × 30 desde adentro"'),
    ('      { titulo: "Corte: tornillo 4,8 × 32 desde abajo"', '      corteFrente(d, a, true),\n      { titulo: "Corte: tornillo 4,8 × 32 desde abajo"'),
])
cambia("tests/test_ropero_metal.js", [("Array.isArray(p.usa) && p.usa.length > 0", "Array.isArray(p.usa) && (p.usa.length > 0 || /^(Cargar|Colocar la barra)/.test(p.titulo))")])
cambia("tests/test_ropero_dibujos.js", [
    ("dibs.length <= 6, `${ctx}: debe devolver 1 a 6 dibujos`", "dibs.length <= 7, `${ctx}: debe devolver 1 a 7 dibujos`"),
])
t = N / "software/tests/test_ropero_dibujos.js"; s = t.read_text(encoding="utf-8")
lineas = s.split("\n")
for a, b, pista in ((6, 7, "costado, frente y corte"), (3, 5, "puerta por dentro"), (3, 4, "iso, frente y corte")):
    k = [n for n, l in enumerate(lineas) if f"dibs.length, {a}," in l and pista in l]
    assert len(k) == 1, (a, pista, k); lineas[k[0]] = lineas[k[0]].replace(f"dibs.length, {a},", f"dibs.length, {b},").replace(f"traer {a} dibujos", f"traer {b} dibujos")
t.write_text("\n".join(lineas) + '''
// 28-12: el corte dice la verdad: puertas y frentes por delante del marco; costado, techo y piso al ras
{
  const R = require("../app/ropero_metal.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 900]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), P = id => d.piezas.find(p => p.id === id), marco = P("poste_1_1").pos[1];
    for (const id of ["puerta_1_1", "frenteCajon_1_1", "frenteCajon_1_2"]) ok(P(id).pos[1] + P(id).dim[1] === marco - 2, `${id} no pasa por delante del marco`);
    for (const id of ["costado_1_1", "techo_1", "pisoRopa_1"]) ok(P(id).pos[1] === marco, `${id} no está al ras del marco`);
    const ta = P("tapaTrasera_1"), po = P("poste_1_1");
    ok(ta.pos[0] === po.pos[0] && ta.pos[2] === po.pos[2] && po.dim[0] === 40, "la tapa no empieza al ras del poste: 20 mm no es su centro");
  }
  console.log("OK corte de costado");
}
''', encoding="utf-8")
with open(N / "AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md", "a", encoding="utf-8") as f:
    f.write("- **Ajuste de la bisagra** (un tornillo mueve de lado, el otro acerca o aleja): práctica común, sin fuente abierta. Manda la hoja de la que se compre.\n")
print("lo de Nora puesto")
