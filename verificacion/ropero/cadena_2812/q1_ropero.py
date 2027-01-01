"""28-12 tarde: barra más baja, corredera al ras, lugar de los tornillos y broca de cada paso. Lo llama p2c.py al final."""
import re
from p1p3 import cambia, N

# ---------- datos ----------
q = N / "software/app/ropero_metal.js"; s = q.read_text(encoding="utf-8").replace("\r\n", "\n")
i = s.index("      ...(piezas.some(p => p.id === \"refRep_1_1\") ? [`Probar con una percha"); j = s.index("\n", i)
s = s[:i] + '''      ...(piezas.some(p => p.id === "refRep_1_1") ? [`Sobre la barra quedan ${piezas.find(p => p.id === "refRep_1_1").pos[2] - (H - 490)} mm libres hasta el tubo de la repisa. Las guías piden unos 51. Igual prueba con tu percha más grande antes de soldar.`] : []),''' + s[j:]
# toda la barra y sus horquillas bajan 20 mm
for a, b, n in (("H - 490..H - 470", "H - 510..H - 490", 1), ("H - 500", "H - 520", 5), ("H - 440", "H - 460", 3), ("H - 480", "H - 500", 3)):
    assert s.count(a) == n, (a, s.count(a)); s = s.replace(a, b)
s = s.replace("(2 mm libres debajo del ángulo de la repisa alta)", "(22 mm libres debajo del ángulo de la repisa alta; así la percha pasa bajo el tubo)")
# corredera: la parte del mueble al ras de la tabla; en la caja, 2 mm detrás del frente
for lado in ("xCostadoIzqInt", "xCostadoDerInt - 13"):
    a = f"[{lado}, 18, zCorrederas[cIdx]]"; assert s.count(a) == 1, a; s = s.replace(a, f"[{lado}, yMarco, zCorrederas[cIdx]]")


def uno(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)


uno("; las correderas sobresalen ${saleCorredera} mm de ese borde.`", "; las correderas van ${saleCorredera === 0 ? \"al ras de ese borde\" : `a ${-saleCorredera} mm de ese borde`}.`")
uno("`sobresaliendo ${saleCorredera} mm del borde de adelante de la tabla, y", "`al ras del borde de adelante de la tabla, y")
uno('"Atornilla las correderas telescópicas con', '"Separa cada corredera: estírala hasta el final, aprieta la palanquita y tira. La parte de afuera va en el costado y la de adentro en la caja del cajón.",\n          "Atornilla las correderas telescópicas con')
uno('6 tornillos autoperforantes avellanados 4,8 × 32 mm (3 adelante y 3 atrás).",',
    '6 tornillos autoperforantes avellanados 4,8 × 32 mm (3 adelante y 3 atrás): a " + `${tornillos.techo.punta} mm de cada punta y uno al centro, siempre a ${tornillos.techo.borde} mm del borde.`,')
uno('(8 en esquinas y 8 en el fondo por cajón).', '(8 en esquinas y 8 en el fondo por cajón). En cada esquina, a " + `${tornillos.esquina.join(" y ")} mm desde abajo de la caja. En el fondo, 3 por lado (a ${tornillos.fondoLado.join(", ")} mm desde el frente), 1 al centro del frente y 1 al centro de atrás. Todos a 9 mm del borde.` + "')
uno('"Fija las cajas a las correderas telescópicas con 3 tornillos para madera 4 × 16 mm por lado y comprueba que entren y salgan suaves.",',
    '`Atornilla la parte de adentro de cada corredera a la caja con 3 tornillos para madera 4 × 16 mm por lado, ${yMarco - 18} mm detrás del frente de la caja. Corre las bolitas hacia adelante, mete las dos partes a la vez y empuja hasta el fondo: el cajón traba solo.`,')
uno('y fíjalo desde adentro con 6 tornillos para madera 4 × 30 mm.",',
    'y fíjalo desde adentro con 6 tornillos para madera 4 × 30 mm: 3 abajo y 3 arriba, a " + `${tornillos.frenteAlto.join(" y ")} mm del fondo por dentro; en cada fila, a ${tornillos.frentePunta} mm de cada esquina y uno al centro.`,\n          "Las cabezas de los tornillos del tirador sobresalen: hazles lugar en la caja con agujeros de 12 mm, marcados con el frente en la mano.",')
uno('coloca un tirador de 160 mm en cada puerta.",', 'coloca un tirador de 160 mm en cada puerta: sus agujeros se marcan con el tirador en la mano.",')
# lugar de cada tornillo (cuentas en 15_AGUJEROS_DEL_SOLDADOR.md)
uno("    const puertaUno = piezas.find(", '''    // Lugar de los tornillos que pone el cliente (15_AGUJEROS_DEL_SOLDADOR.md)
    const tornillos = {
      esquina: [ESPESOR + 40, ESPESOR + 142 - 40],      // desde abajo de la caja: 40 a cada punta del lado
      fondoLado: [40, 250, 460],                        // desde el frente de la caja
      frenteAlto: [45, 97], frentePunta: 60,            // por dentro de la caja: desde el fondo y desde la esquina
      techo: { punta: 60, borde: TUBO_MARCO / 2 },      // al centro del riel de 40
    };
    const puertaUno = piezas.find(''')
uno("      pasos,\n      cuentas,", "      pasos,\n      tornillos,\n      cuentas,")
# brocas: se compran y cada paso dice cuál
uno('        c("fer_taco", "Taco de nylon', '''        c("fer_broca25", "Broca de 2,5 mm para madera", 1, "u", "Agujero guía de los tornillos de 4 mm. Pruébala en un retazo."),
        c("fer_broca5", "Broca de 5 mm", 1, "u", "Paso de los tornillos de 4,8 por la tabla, de los de 4 × 30 por la caja y de los del tirador."),
        c("fer_broca12", "Broca de 12 mm para madera", 1, "u", "Lugar para las cabezas de los tornillos del tirador."),
        c("fer_broca_conf", "Broca escalonada para confirmat 7 × 50", 1, "u", "Hace de una vez el agujero fino, el ancho y el de la cabeza. Pide la del mismo tornillo que compres."),
        c("fer_broca_pared", "Broca de 8 mm para pared", 1, "u", "Para el taco de 8 × 40."),
        c("fer_taco", "Taco de nylon''')
uno('"Costados, techo y ángulos a la pared."', '"Costados, techo y ángulos a la pared. Pide que tengan punta de broca: así entran solos en el tubo de 2 mm."')
uno('"Cabeza ancha (lenteja o arandelada). Tapa trasera, cada 25 cm."', '"Cabeza ancha (lenteja o arandelada) y punta de broca. Tapa trasera, cada 25 cm."')
uno('Pide también su broca escalonada para 7 × 50: con una broca común la tabla se revienta."', 'Con una broca común la tabla se revienta: usa su broca escalonada."')
i = s.index("    const pasos = ["); fin = s.index("\n    ];\n", i) + len("\n    ];\n")
s = s[:fin] + '''    // Cada paso dice su broca; ninguno queda callado
    const GUIA = "2,5 mm, 10 mm de hondo (marca el tope con cinta)", SOLO = "ninguna en el metal: el tornillo trae punta de broca";
    const BROCAS = [
      [/^Medir tu cuarto/, "de pared de 8 mm, sin golpe, en un lugar que tape el ropero. Polvo rojo: ladrillo. Gris y duro: cemento. Blanco y blando: yeso", ["fer_broca_pared"]],
      [/^Comprar las correderas/, "ninguna"],
      [/^Preparar los costados/, GUIA, ["fer_broca25"]],
      [/^Entrar y parar/, "ninguna"],
      [/^Atornillar la tapa/, SOLO],
      [/^Unir los dos/, "ninguna: los agujeros los hizo el soldador"],
      [/^Arrimar a la pared/, "de pared de 8 mm, 70 mm de hondo. En el riel, " + SOLO, ["fer_broca_pared"]],
      [/^Colocar y atornillar los costados/, "5 mm en la tabla, de lado a lado; " + SOLO, ["fer_broca5"]],
      [/^Colocar el techo/, "5 mm en la tabla, de lado a lado; " + SOLO, ["fer_broca5"]],
      [/^Armar el piso/, GUIA + ", por los agujeros del tubo y del ángulo", ["fer_broca25"]],
      [/^Colocar la barra/, "ninguna: las horquillas ya están puestas"],
      [/^Colocar las repisas/, GUIA + ", por los agujeros del tubo y del ángulo", ["fer_broca25"]],
      [/^Armar las cajas/, "escalonada para confirmat 7 × 50. Pruébala en un retazo", ["fer_broca_conf"]],
      [/^Colocar cajones/, "2,5 mm para la corredera (10 de hondo). Para el frente: 5 mm en la caja y 2,5 mm en el frente (10 de hondo). Tirador: 5 mm en el frente y 12 mm en la caja", ["fer_broca25", "fer_broca5", "fer_broca12"]],
      [/^Colgar y ajustar/, "2,5 mm para las bisagras (10 de hondo) y 5 mm para el tirador", ["fer_broca25", "fer_broca5"]],
      [/^Cargar de a poco/, "ninguna"],
    ];
    pasos.forEach(p => {
      const b = BROCAS.find(x => x[0].test(p.titulo));
      if (!b) throw new Error("Paso sin broca: " + p.titulo);
      p.broca = b[1]; p.usa = [...(p.usa || []), ...(b[2] || [])];
    });
''' + s[fin:]
q.write_text(s, encoding="utf-8")

cambia("app/plano_pantalla.js", [
    ("const VERSION_HOJA = { ropero: 4,", "const VERSION_HOJA = { ropero: 5,"),
    ("    // Primero el dibujo con sus milímetros;", '''    if (p.broca) {
      const pBroca = document.createElement("p");
      pBroca.className = "paso-mano";
      pBroca.innerHTML = `<strong>Broca:</strong> ${esc(limpiarTexto(p.broca))}.`;
      card.appendChild(pBroca);
    }

    // Primero el dibujo con sus milímetros;'''),
])

# ---------- dibujos ----------
cambia("app/ropero_dibujos.js", [
    ("`Corredera: sale ${-dCorr} mm` : `Corredera: ${dCorr} mm`}", "`Corredera: sale ${-dCorr} mm` : dCorr === 0 ? \"Corredera: al ras del borde\" : `Corredera: ${dCorr} mm`}"),
    ("    out.push(detalleTornilloMelamina(a));\n    return out;", "    out.push(separarCorredera());\n    out.push(detalleTornilloMelamina(a));\n    return out;"),
    ("  function pasoCostadosMesa(d, a) {", '''  function separarCorredera() {
    const W = 460, H = 290, fs = 17;
    let b = rect(30, 40, 190, 44, "rd-metal-new") + rect(38, 50, 174, 24, "rd-tabla");
    b += rect(246, 50, 184, 24, "rd-new2") + rect(254, 57, 34, 10, "rd-tornillo");
    b += flecha(330, 62, 400, 62);
    b += txt(125, 110, "Parte del costado", fs, "middle", "rd-txt-b") + txt(338, 110, "Parte del cajón", fs, "middle", "rd-txt-b");
    b += txt(24, 154, "1) Estira la corredera hasta el final", fs, "start", "rd-txt");
    b += txt(24, 184, "2) Aprieta la palanquita negra y tira", fs, "start", "rd-txt");
    b += txt(24, 214, "3) Al costado va la parte de afuera", fs, "start", "rd-txt");
    b += txt(24, 244, "4) Guarda la otra para la caja", fs, "start", "rd-txt");
    b += txt(24, 274, "Si la tuya trae hoja, manda su hoja", fs, "start", "rd-txt-sub");
    return { titulo: "Cómo se separa la corredera en dos partes", svg: hoja(W, H, "La corredera separada en la parte del costado y la parte del cajón, con su palanquita", b) };
  }

  function pasoCostadosMesa(d, a) {'''),
    ("const W2 = 440, H2 = 200, fs2 = 16;\n    let b2 = \"\";\n    b2 += rect(52, 26,", "const W2 = 440, H2 = 230, fs2 = 16;\n    let b2 = \"\";\n    b2 += rect(52, 26,"),
    ("    b2 += txt(W2 / 2, 178, `Cara abajo del techo: ${mmEnt(zTecho)} mm desde el piso`, fs2, \"middle\", \"rd-txt-sub\");",
     "    b2 += txt(W2 / 2, 176, `A ${d.tornillos.techo.punta} mm desde cada punta y 1 al centro`, fs2, \"middle\", \"rd-txt\");\n"
     "    b2 += txt(W2 / 2, 206, `A ${mmEnt(d.tornillos.techo.borde)} mm desde el borde de adelante y de atrás`, fs2, \"middle\", \"rd-txt\");"),
    ('''        svg: hoja(W2, H2, "Vista desde arriba de la caja del cajón con el largo de los lados y los 2 confirmat por esquina", d2),
      },
''', '''        svg: hoja(W2, H2, "Vista desde arriba de la caja del cajón con el largo de los lados y los 2 confirmat por esquina", d2),
      },
      ladoCajaAgujeros(d),
      fondoCajaAgujeros(d),
'''),
    ("  function pasoCajasCajon(d, a) {", '''  function ladoCajaAgujeros(d) {
    const W = 460, H = 270, fs = 17, t = d.tornillos, y = v => 170 - v * 0.8;
    let b = rect(80, y(160), 300, y(18) - y(160), "rd-new") + rect(80, y(18), 300, 18 * 0.8, "rd-tabla");
    b += txt(230, y(89) + 6, "Lado de la caja", fs, "middle", "rd-txt");
    t.esquina.forEach(v => {
      b += `<circle class="rd-tornillo" cx="89" cy="${num(y(v))}" r="5" data-alto="${v}"/><circle class="rd-tornillo" cx="371" cy="${num(y(v))}" r="5"/>`;
      b += linea(376, y(v), 392, y(v), "rd-cota") + txt(396, y(v) + 6, `${v}`, fs, "start", "rd-txt-b");
    });
    b += txt(W / 2, 200, `En cada punta: a ${t.esquina.join(" y ")} mm desde abajo`, fs, "middle", "rd-txt-b");
    b += txt(W / 2, 228, "A 9 mm desde la punta del lado", fs, "middle", "rd-txt");
    b += txt(W / 2, 256, "Cabeza al ras: encima va la corredera", fs, "middle", "rd-txt-sub");
    return { titulo: "Lado de la caja: los confirmat de las esquinas", svg: hoja(W, H, "Lado de la caja con dos agujeros en cada punta y su altura desde abajo de la caja", b) };
  }

  function fondoCajaAgujeros(d) {
    const W = 460, H = 330, fs = 17, t = d.tornillos, y = v => 200 - v * 0.3;
    const p = (cx, cy) => `<circle class="rd-tornillo" cx="${cx}" cy="${num(cy)}" r="5"/>`;
    let b = rect(110, 50, 240, 150, "rd-new");
    t.fondoLado.forEach(v => {
      b += p(118, y(v)) + p(342, y(v)) + linea(350, y(v), 366, y(v), "rd-cota") + txt(370, y(v) + 6, `${v}`, fs, "start", "rd-txt-b");
    });
    b += p(230, 57) + p(230, 193);
    b += txt(230, 38, "Atrás", fs, "middle", "rd-txt") + txt(230, 224, "Frente", fs, "middle", "rd-txt-b") + txt(230, 131, "Fondo, desde abajo", fs, "middle", "rd-txt");
    b += txt(W / 2, 256, `Lados: a ${t.fondoLado.join(", ")} mm desde el frente`, fs, "middle", "rd-txt-b");
    b += txt(W / 2, 284, "Frente y atrás: 1 al centro", fs, "middle", "rd-txt");
    b += txt(W / 2, 312, "Los 8, a 9 mm desde el borde", fs, "middle", "rd-txt");
    return { titulo: "Fondo de la caja: 8 confirmat desde abajo", svg: hoja(W, H, "Fondo de la caja visto desde abajo con sus 8 agujeros medidos desde el frente y el borde", b) };
  }

  function pasoCajasCajon(d, a) {'''),
    ('yCorrCaja === 0 ? "Al ras de adelante" : `A ${mmEnt(yCorrCaja)} mm adelante`', 'yCorrCaja === 0 ? "Al ras de adelante" : `${mmEnt(yCorrCaja)} mm hacia atrás`'),
    ("a 80 mm desde abajo y al ras de adelante, y el frente", "a su altura desde abajo de la caja y un poco detrás del frente, y el frente"),
    ("    return [\n      { titulo: \"Cajones y frentes en su lugar\", svg: svgIso },", '''    return [
      { titulo: "Cajones y frentes en su lugar", svg: svgIso },
      encajarCajon(),
      frentePorDentro(d, a),'''),
    ("  function pasoCajonesFrentes(d, a) {", '''  function encajarCajon() {
    const W = 460, H = 270, fs = 17;
    let b = rect(30, 36, 190, 44, "rd-metal") + rect(38, 46, 174, 24, "rd-tabla");
    [176, 188, 200].forEach(x => { b += `<circle class="rd-tornillo" cx="${x}" cy="58" r="4"/>`; });
    b += rect(270, 46, 160, 24, "rd-metal-new") + flecha(262, 58, 226, 58);
    b += txt(125, 108, "Parte del costado", fs, "middle", "rd-txt") + txt(350, 108, "Parte del cajón", fs, "middle", "rd-txt-b");
    b += txt(24, 150, "1) Corre las bolitas hacia adelante", fs, "start", "rd-txt");
    b += txt(24, 180, "2) Mete los dos lados a la vez, derecho", fs, "start", "rd-txt");
    b += txt(24, 210, "3) Empuja hasta el fondo: traba solo", fs, "start", "rd-txt");
    b += txt(24, 240, "Si roza, afloja y acomoda. No lo fuerces", fs, "start", "rd-txt-sub");
    return { titulo: "Cómo se encaja el cajón en su corredera", svg: hoja(W, H, "La parte del cajón entrando en la parte del costado con las bolitas adelante", b) };
  }

  function frentePorDentro(d, a) {
    const W = 460, H = 350, fs = 17, t = d.tornillos, fr = a.porId("frenteCaja_1_1");
    const x0 = 70, w = 320, y = v => 170 - v * 0.95;
    const tirs = a.pref("tiradorCaj_1_1");
    let b = rect(x0, y(142), w, 142 * 0.95, "rd-new2");
    t.frenteAlto.forEach(v => {
      [x0 + 32, x0 + w / 2, x0 + w - 32].forEach(x => { b += `<circle class="rd-tornillo" cx="${x}" cy="${num(y(v))}" r="5" data-frente="${v}"/>`; });
      b += linea(x0 + w, y(v), x0 + w + 14, y(v), "rd-cota") + txt(x0 + w + 18, y(v) + 6, `${v}`, fs, "start", "rd-txt-b");
    });
    const zt = tirs[0].pos[2] + tirs[0].dim[2] / 2 - fr.pos[2];
    tirs.forEach(p => {
      const c = x0 + (p.pos[0] + p.dim[0] / 2 - fr.pos[0]) / fr.dim[0] * w;
      [-26, 26].forEach(k => { b += `<circle class="rd-new" cx="${num(c + k)}" cy="${num(y(zt))}" r="8"/>`; });
    });
    b += txt(W / 2, 204, `6 tornillos 4×30: a ${t.frenteAlto.join(" y ")} mm desde el fondo`, fs, "middle", "rd-txt-b");
    b += txt(W / 2, 232, `A ${t.frentePunta} mm desde cada esquina y al centro`, fs, "middle", "rd-txt");
    b += txt(W / 2, 266, "Agujeros claros de 12 mm: para las cabezas", fs, "middle", "rd-txt-b");
    b += txt(W / 2, 294, "de los tornillos del tirador", fs, "middle", "rd-txt");
    b += txt(W / 2, 328, "Se marcan con el frente en la mano", fs, "middle", "rd-txt-sub");
    return { titulo: "Caja por dentro: dónde van los 6 tornillos del frente", svg: hoja(W, H, "Frente de la caja visto por dentro con 6 tornillos y los agujeros para las cabezas del tirador", b) };
  }

  function pasoCajonesFrentes(d, a) {'''),
    ("    d2 += txt(W2 / 2, 212, `Cazoleta Ø${mmEnt(caz.dim[0])}: taza (desde arriba)`,", "    d2 += txt(W2 / 2, 212, `Hueco Ø${mmEnt(caz.dim[0])}: lo hizo la maderera (desde arriba)`,"),
])

# ---------- pruebas ----------
t = N / "software/tests/test_ropero_dibujos.js"; s = t.read_text(encoding="utf-8")
v = "dibs.length <= 4, `${ctx}: debe devolver 1 a 4 dibujos`"; assert s.count(v) == 1
s = s.replace(v, "dibs.length <= 6, `${ctx}: debe devolver 1 a 6 dibujos`")
s += '''
// 28-12 tarde: ningún paso sin broca, ningún tornillo choca con otro y la percha pasa
{
  const R = require("../app/ropero_metal.js"), B = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 1500, 900]) for (const alto of [2100, 1870]) {
    const d = R.despiece({ ancho, fondo: 600, alto }), t = d.tornillos, e = `${ancho}x${alto}`, P = id => d.piezas.find(p => p.id === id);
    for (const p of d.pasos) {
      ok(p.broca, `${e}: ${p.titulo} sin broca`);
      for (const k of p.usa.filter(x => /broca/.test(x))) ok(d.compras.ferreteria.some(c => c.clave === k), `${e}: ${k} no está en la compra`);
      if (/\\b2,5 mm/.test(p.broca)) ok(p.usa.includes("fer_broca25"), `${e}: ${p.titulo} pide 2,5 y no la trae`);
      if (/\\b5 mm (en|para)/.test(p.broca.replace(/2,5 mm/g, ""))) ok(p.usa.includes("fer_broca5"), `${e}: ${p.titulo} pide 5 y no la trae`);
    }
    // percha: 51 mm sobre la barra hasta lo primero que estorbe
    const ba = P("barra_1"), arriba = d.piezas.filter(p => /^(repisa|refRep)_1_/.test(p.id)).map(p => p.pos[2]);
    ok(Math.min(...arriba) - (ba.pos[2] + ba.dim[2]) >= 51, `${e}: la percha no pasa`);
    const hq = P("horquilla_1_1");
    for (const b of d.piezas.filter(p => /^baseBisagraIzq_1_/.test(p.id))) ok(b.pos[1] + b.dim[1] < hq.pos[1] || b.pos[2] > hq.pos[2] + hq.dim[2] || b.pos[2] + b.dim[2] < hq.pos[2], `${e}: horquilla y bisagra`);
    // caja: el confirmat del fondo sube 32 mm; no llega ni al de la esquina ni al del frente
    const lado = P("ladoCajaIzq_1_1"), fr = P("frenteCaja_1_1"), sube = 50 - 18;
    ok(t.fondoLado.length * 2 + 2 === 8 && t.esquina.length * 4 === 8 && t.frenteAlto.length * 3 === 6, `${e}: cantidades`);
    ok(18 + sube + 3.5 + 3.5 <= t.esquina[0], `${e}: confirmat del fondo contra el de la esquina`);
    ok(sube + 3.5 + 2 < t.frenteAlto[0], `${e}: confirmat del fondo contra el 4x30`);
    ok(t.esquina.every(v => v - 18 >= 40 && 18 + lado.dim[2] - v >= 40), `${e}: esquina a menos de 40 de la punta`);
    ok(t.frentePunta > sube + 3.5 + 2 && t.frenteAlto.every(v => v >= 25 && fr.dim[2] - v >= 25), `${e}: 4x30 y su borde`);
    // las cabezas del tirador (agujero de 12) no pisan los 4x30 aunque el tirador tenga los agujeros a 64
    for (const p of d.piezas.filter(p => /^tiradorCaj_1_/.test(p.id))) for (const k of [-64, -48, -32, 32, 48, 64]) {
      const x = p.pos[0] + 80 + k - fr.pos[0], caja = P(`frenteCaja_1_${p.id.split("_")[2]}`), z = p.pos[2] + 6 - caja.pos[2];
      for (const c of [t.frentePunta, fr.dim[0] / 2, fr.dim[0] - t.frentePunta]) for (const h of t.frenteAlto) ok(Math.hypot(x - c, z - h) > 6 + 4, `${e}: tirador contra 4x30`);
    }
    // techo: los tornillos no caen sobre los ángulos de la pared
    const te = P("techo_1"), xs = [t.techo.punta, te.dim[0] / 2, te.dim[0] - t.techo.punta].map(x => te.pos[0] + x);
    const an = d.piezas.filter(p => /pared/i.test(p.id) && p.dim[0] <= 60 && p.pos[0] < te.pos[0] + te.dim[0]);
    ok(an.length >= 2, `${e}: no hallo los ángulos de pared`);
    for (const g of an) for (const x of xs) ok(x < g.pos[0] - 5 || x > g.pos[0] + g.dim[0] + 5, `${e}: tornillo del techo sobre ${g.id}`);
    // corredera: al ras de la tabla y 1,6 a 3,2 mm detrás del frente de la caja (hoja CSH 1170)
    const co = P("correderaIzq_1_1"), dy = co.pos[1] - P("fondoCaja_1_1").pos[1];
    ok(co.pos[1] === P("costado_1_1").pos[1] && dy >= 1.6 && dy <= 3.2, `${e}: corredera`);
    const todo = d.pasos.map((_, i) => B.paso(d, i).map(x => x.svg).join("")).join("");
    for (const v of [...t.esquina, ...t.fondoLado, ...t.frenteAlto]) ok(todo.includes(`>${v}<`), `${e}: ${v} no está dibujado`);
  }
  console.log("OK brocas, percha y tornillos sin choques");
}
'''
lineas = s.split("\n")   # paso 13 pasa de 2 a 4 dibujos y el 14 de 4 a 6
for a, b in ((2, 4), (4, 6)):
    k = [n for n, l in enumerate(lineas) if f"dibs.length, {a}," in l and ("debe traer 2 dibujos`" in l or "costado, frente y corte" in l)]
    assert len(k) == 1, (a, k); lineas[k[0]] = lineas[k[0]].replace(f"dibs.length, {a},", f"dibs.length, {b},").replace(f"traer {a} dibujos", f"traer {b} dibujos")
s = "\n".join(lineas)
t.write_text(s, encoding="utf-8")

with open(N / "AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md", "a", encoding="utf-8") as f:
    f.write('''
## 28-12 tarde: lo que hace quien arma
- **Barra 20 mm más abajo** (centro a alto − 500). Quedan 52 mm hasta el tubo de la repisa y 72 hasta la tabla. Piden 51 mm (2 pulgadas): engineerfix.com/how-much-space-between-closet-rod-and-shelf, livinggeorge.com/closet-rod-height; con 38 «cuesta» (woodweb.com, hilo 815871). No son de un fabricante: prueba con tu percha más grande.
- **Corredera.** Hoja D806 de LHMC (PDF en images.homedepot-static.com): palanca, parte del mueble al ras, 3 tornillos por parte. Hoja CSH 1170 (PDF en images.thdstatic.com): parte del cajón 1,6 a 3,2 mm detrás del frente; bolitas adelante al meter. Manda la hoja de la que se compre. La D806 usa cabeza redonda; aquí va cabeza plana: comprobar que no roce.
- **Brocas.** Tornillo de 4 en melamina: 2,5 mm (csfasteners.com da 2,4 en la cara; lizhan-hardware.net 2,5 a 3). Borde: 10 a 12 mm como mínimo (lizhan), 25 si se puede (ez-level.com). 5 mm deja pasar el 4,8, el 4 y el M4. Confirmat: broca escalonada y 40 mm hasta la punta (ez-level.com).
- **Lugar de los tornillos de cajón y techo:** calculado para que no se choquen por dentro (prueba en test_ropero_dibujos.js). No es de un fabricante.
- **Tirador:** la cabeza del M4 sobresale detrás del frente y no dejaba apoyar la caja. Se le hace lugar con agujeros de 12. Se marca con la pieza en la mano.
''')
print("ropero de la tarde puesto")
