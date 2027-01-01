"""Puntos 1 y 3: parte de lo INSTALADO y escribe en la copia (se puede correr de nuevo)."""
import shutil
from pathlib import Path
D = Path(__file__).parent; N = D / "diseno"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA"); B = D / "base_p1"
for n in ["software/app/plano.css", "software/app/ropero_metal.js", "software/app/repisas_metal.js", "software/app/plano_pantalla.js", "software/tests/test_ropero_metal.js", "software/tests/test_repisas_metal.js", "software/tests/test_plano_pantalla.js"]:
    if not (B / n).exists():
        (B / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / n, B / n)
    shutil.copy2(B / n, N / n)


def cambia(n, pares):
    p = N / "software" / n; s = p.read_bytes().decode("utf-8"); crlf = "\r\n" in s; s = s.replace("\r\n", "\n")
    for a, b in pares:
        assert s.count(a) == 1, (n, s.count(a), a[:90]); s = s.replace(a, b)
    p.write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))


# ---------- 1. ropero ----------
cambia("app/ropero_metal.js", [
    ('  const ACERO_LIM = 115;\n', '''  const ACERO_LIM = 115;
  // Agujeros del soldador (cuentas y fuentes: AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md)
  const AG_4 = 5, AG_M8 = 9;                    // tornillo de 4 (el mismo de los refuerzos) y rosca M8
  const PUNTA_ANG = 30, PUNTA_ANG_TABLA = 80;   // ángulos de apoyo: del extremo al primer agujero
  const U_DENTRO = 20.5, U_PARED = 15;          // asiento de la barra
  const AG_HORQ = 10;                           // de la horquilla: a los bordes
'''),
    ('tornillos 4 × 16 de cada horquilla`, uso4x16((25 + KG_M["20×20×1,6"]) * L_bar / 1000 / 2, 2, 13, 40, 1)', 'tornillos 4 × 16 de cada horquilla`, uso4x16((25 + KG_M["20×20×1,6"]) * L_bar / 1000 / 2, 2, 13, 60 - AG_HORQ, 2)'),
    ('''        texto: "Cada 250 mm como máximo (los de las puntas a 40 mm), un agujero de 10 mm en la cara de abajo y uno de 5 mm en la de arriba, uno frente al otro. Por el de 10 entra la cabeza del tornillo de 4 × 16 mm, que aprieta sobre la cara de arriba.",
      },''', '''        texto: `En cada tubo, a ${lista(agRef)} mm de una punta: un agujero de 10 mm en la cara de abajo y uno de 5 mm en la de arriba, uno frente al otro. Por el de 10 entra la cabeza del tornillo de 4 × 16 mm, que aprieta sobre la cara de arriba.`,
      },
      {
        pieza: "Tapas de los postes",
        texto: `Cuadrado de 40 × 40 mm con un agujero de ${AG_M8} mm al centro. La tuerca M8 va soldada en la cara que queda dentro del tubo, con un perno puesto para que quede centrada. Prueba que la pata enrosque antes de soldar la tapa al poste.`,
      },
      {
        pieza: "Ángulos de apoyo 20×20×3 (sirven igual a la izquierda y a la derecha)",
        texto: `Agujeros de ${AG_4} mm, al medio del ala: a 10 mm del borde. En un ala, 3 agujeros para el costado; en la otra, 2 para la tabla. ` + [...new Set(largosAng)].map(l => `El de ${l} mm: a ${lista([PUNTA_ANG, l / 2, l - PUNTA_ANG])} mm en un ala, y a ${lista([PUNTA_ANG_TABLA, l - PUNTA_ANG_TABLA])} mm en la otra.`).join(" "),
      },
      ...(horq ? [{
        pieza: "Horquillas (las 2 iguales)",
        texto: `Placa de ${horq.dim[1]} × ${horq.dim[2]} mm, parada. 2 agujeros de ${AG_4} mm, a ${AG_HORQ} mm del borde de arriba y a ${AG_HORQ} mm de cada lado. Asiento: tira de ${asiento.dim[0]} mm de ancho doblada en U abierta hacia arriba, de ${String(U_DENTRO).replace(".", ",")} a 22 mm por dentro y paredes de ${U_PARED} mm por dentro. Va soldada de canto en el medio de la placa, con su cara de abajo a ${asiento.pos[2] - horq.pos[2]} mm del borde de abajo. La barra ya pintada tiene que entrar sin golpes. Si no la quieres doblar, haz la U con 3 pedazos soldados.`,
      }] : []),
      {
        pieza: "Ángulos a la pared, en la mesa",
        texto: `Ala de abajo, de 43 mm: 2 agujeros de 5 mm a 15 mm del borde de adelante y a 10 mm de cada lado. Ala de arriba, de 60 mm: 1 agujero de 9 mm centrado, a 30 mm de la punta. Las alas se miden por fuera, ya dobladas; si la de arriba sale más larga, corta la punta antes de perforar.`,
      },'''),
    ('    const marcas = [\n', '''    const lista = xs => `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`;
    const lRef = mods[0].M - 160, nRef = Math.max(2, Math.ceil((lRef - 80) / 250) + 1);
    const agRef = Array.from({ length: nRef }, (_, i) => Math.round(40 + i * (lRef - 80) / (nRef - 1)));
    const horq = piezas.find(p => p.id === "horquilla_1_1"), asiento = piezas.find(p => p.id === "horquillaAsiento_1_1");

    const marcas = [
'''),
    ('red(z - 18 - 20 - zCostado, 1)).join(", ")} mm`', 'Math.round(z - 18 - 20 - zCostado)).join(", ")} mm`'),
    ('ángulos a la pared, ya doblados y perforados.`,\n      ],\n', 'ángulos a la pared, ya doblados y perforados.`,\n        "Todo va pintado igual que el marco, también lo suelto.",\n      ],\n'),
    ('"Antes de empezar, pregunta al cliente: todavía no están en esta hoja la medida y el lugar de los agujeros de los ángulos de apoyo y de las horquillas, la forma del asiento en U, el agujero del centro de las tapas ni el lugar de los agujeros de 5 mm de los ángulos a la pared."',
     '"Empieza por una muestra: una horquilla, un ángulo de apoyo y una tapa. Pruébalas con la barra, la pata y los tornillos del cliente: la cabeza del tornillo de 4 mm no tiene que pasar por el agujero de 5. Si algo no entra o lo harías de otra forma, dilo antes de hacer el resto."'),
    ('"Definir para el soldador: los agujeros de los ángulos de apoyo y de las horquillas, la forma del asiento en U, el agujero del centro de las tapas y el lugar de los agujeros de 5 mm de los ángulos a la pared."',
     '"Preguntar al soldador si haría así la U que sostiene la barra y los agujeros, y probar una muestra de cada pieza: están calculados, no probados."'),
])
cambia("tests/test_ropero_metal.js", [
    ('    const refT = res.marcas.find(', '''    // 28-12: agujeros del soldador, comprobados contra las piezas y los tornillos que se compran
    const mk = t => (res.marcas.find(m => m.pieza.startsWith(t)) || { texto: "" }).texto;
    const nums = t => (t.match(/\\d+/g) || []).map(Number);
    for (const l of [460, 500]) {
      const [a1, a2, a3, b1, b2] = nums(new RegExp(`El de ${l} mm: a ([^.]*)\\\\.`).exec(mk("Ángulos de apoyo"))[1]);
      check(a1 === l - a3 && a2 === l / 2 && b1 === l - b2 && a1 >= 6 && b1 - a1 >= 20 && a2 - b1 >= 20, `${etiq}: agujeros del ángulo de ${l}`);
    }
    const agR = nums(/a ([^:]*) mm de una punta/.exec(mk("Tubos de refuerzo"))[1]), lR = res.piezas.find(p => p.id.startsWith("refPiso_")).dim[0];
    check(agR[0] === 40 && agR[agR.length - 1] === lR - 40 && agR.every((x, i) => !i || x - agR[i - 1] <= 250), `${etiq}: agujeros del refuerzo ${agR}`);
    const nRefs = res.piezas.filter(p => /^ref(Piso|Rep)_/.test(p.id)).length, nAng = res.piezas.filter(p => /^ang(Piso|Rep)_/.test(p.id)).length;
    const n4 = nRefs * agR.length + nAng * 5 + res.piezas.filter(p => /^horquilla_/.test(p.id)).length * 2 + res.piezas.filter(p => /^cazoleta/.test(p.id)).length * 4 + res.piezas.filter(p => /^frenteCajon_/.test(p.id)).length * 12;
    check(res.compras.ferreteria.find(x => x.clave === "fer_tornillo4x16").cantidad === n4, `${etiq}: tornillos 4×16 comprados contra agujeros (${n4})`);
    const ba = res.piezas.find(p => p.id === "barra_1"), hq = res.piezas.find(p => p.id === "horquilla_1_1"), as = res.piezas.find(p => p.id === "horquillaAsiento_1_1"), ar = res.piezas.find(p => p.id === "angRep_1_1_1");
    const [, uMin, uMax, uPared] = /de ([\\d,]+) a (\\d+) mm por dentro y paredes de (\\d+)/.exec(mk("Horquillas")).map(x => +String(x).replace(",", "."));
    check(uMin > ba.dim[1] && uMax + 6 < hq.dim[1] && ba.pos[2] + ba.dim[2] + uPared <= ar.pos[2], `${etiq}: la barra entra desde arriba en la U`);
    check(as.pos[2] + as.dim[2] + uPared < hq.pos[2] + hq.dim[2] - 10 - 4, `${etiq}: la U no tapa los tornillos de la horquilla`);
'''  + '    const refT = res.marcas.find('),
])

# ---------- 3. repisas ----------
cambia("app/repisas_metal.js", [
    ('    // ---- pasos ----\n', '''    // ---- TALLER: lo que ve el soldador antes de la lista (28-12, igual que en el ropero) ----
    const taller = {
      que: `Son ${nPostes} postes separados que van atornillados a una pared. Cada poste es un tubo de ${LARGO_POSTE} mm con ${Z_BRAZOS.length} brazos de ${LARGO_BRAZO} mm que salen hacia adelante. Encima de los brazos, el cliente pone tablas. El dibujo muestra un poste; las medidas de los ${nPostes} son iguales.`,
      suelda: [
        `En cada poste, sus ${Z_BRAZOS.length} brazos, a 90° y centrados en la cara de adelante, por los 4 lados.`,
        `En cada brazo, su oreja: una plaquita de ${OREJA} × ${OREJA} mm pegada al costado del brazo, al ras por arriba. Ahí se atornilla la tabla.`,
        nPostes > 1 ? `Lo único que cambia es el lado de las orejas: en ${nPostes === 3 ? "los postes 1 y 2 van a la derecha" : "el poste 1 van a la derecha"} y en el poste ${nPostes} a la izquierda, mirando de frente.` : "",
      ].filter(Boolean),
      suelto: ["Nada: cada poste sale entero, pintado y con sus agujeros. Las puntas de los tubos quedan abiertas; el cliente les pone tapones de plástico."],
      pregunta: "Empieza por una muestra: un brazo soldado a un trozo del mismo tubo del poste, para que el cliente le cuelgue 40 kg a 13 cm. Si cede, o si lo harías de otra forma, dilo antes de hacer el resto.",
    };

    // ---- pasos ----
'''),
    ('compras, marcas, pasos,', 'compras, marcas, taller, pasos,'),
    ('m("Pared", `Línea', 'm("Pared (la marca el cliente)", `Línea'),
    ('m("Pared", `Centros', 'm("Pared (la marca el cliente)", `Centros'),
    ('m("Cada tabla", `Agujeros', 'm("Cada tabla (la perfora el cliente)", `Agujeros'),
    ('en las dos caras, centrados: 14 mm en la de adelante y 7 mm en la de atrás, a', 'en las dos caras, uno frente al otro y centrados: 14 mm en la de adelante (la de los brazos) y 7 mm en la de atrás (la que toca la pared), a'),
])
cambia("app/plano_pantalla.js", [
    ('const FECHA_HOJA = { ropero: "28-12-2026", repisas: "27-12-2026" };', 'const FECHA_HOJA = { ropero: "28-12-2026", repisas: "28-12-2026" };'),
    ('ropero: 3, repisas: 2 };   // ropero 3: dibujo del marco, qué se suelda y tuercas de las patas;', 'ropero: 4, repisas: 3 };   // ropero 4: agujeros, U de la barra y tapas; repisas 3: dibujo del poste y qué se suelda;'),
    ('despiece.taller ? dibujoMarco(despiece.piezas) : ""', 'despiece.taller ? (info.tipo === "repisas" ? dibujoPoste(despiece) : dibujoMarco(despiece.piezas) + dibujoHorquilla(despiece)) : ""'),
    ('  // Marco visto de frente y de costado,', '''  // Dibujos planos en mm: ninguna medida se escribe a mano, sale de las piezas o de las marcas.
  const cotaV = (x, a, b, t, letra) => `<path d="M${x - letra / 4} ${a}h${letra / 2}M${x} ${a}V${b}M${x - letra / 4} ${b}h${letra / 2}" stroke="#000" stroke-width="${letra / 14}" fill="none"/><text x="${x + letra / 2}" y="${(a + b) / 2 + letra / 3}" font-size="${letra}">${t}</text>`;
  const cotaH = (y, a, b, t, letra) => `<path d="M${a} ${y - letra / 4}v${letra / 2}M${a} ${y}H${b}M${b} ${y - letra / 4}v${letra / 2}" stroke="#000" stroke-width="${letra / 14}" fill="none"/><text x="${(a + b) / 2}" y="${y + letra * 1.15}" font-size="${letra}" text-anchor="middle">${t}</text>`;
  const rec = (x, y, w, h, g, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="${g}" ${extra}/>`;
  const marcoSvg = (w, h, etiqueta, dentro, alto) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${etiqueta}" style="display:block;width:100%;max-width:${Math.round(alto * w / h)}px;font-family:inherit">${dentro}</svg>`;

  function dibujoHorquilla(d) {
    const h = d.piezas.find(p => p.id === "horquilla_1_1"), a = d.piezas.find(p => p.id === "horquillaAsiento_1_1");
    const t = ((d.marcas.find(m => m.pieza.startsWith("Horquillas")) || {}).texto) || "";
    const r = /(\\d+) agujeros de (\\d+) mm, a (\\d+) mm del borde.*?de ([\\d,]+) a \\d+ mm por dentro y paredes de (\\d+)/.exec(t);
    if (!h || !a || !r) return "";
    const ag = +r[2], borde = +r[3], dentro = +r[4].replace(",", "."), pared = +r[5], e = a.dim[2], L = 6.5;
    const W = h.dim[1], H = h.dim[2], X = 22, Y = 16, baja = a.pos[2] - h.pos[2], u0 = X + (W - dentro) / 2 - e, base = Y + H - baja;
    let s = `<g fill="#000"><text x="${X + W / 2}" y="8" font-size="${L}" text-anchor="middle">Horquilla de frente</text>` + rec(X, Y, W, H, .7);
    s += [X + borde, X + W - borde].map(x => `<circle cx="${x}" cy="${Y + borde}" r="${ag / 2}" fill="#fff" stroke="#000" stroke-width=".7"/>`).join("");
    s += `<path d="M${u0} ${base - e - pared}V${base}H${u0 + dentro + 2 * e}V${base - e - pared}h${-e}v${pared}h${-dentro}v${-pared}z" fill="#ccc" stroke="#000" stroke-width=".7"/>`;
    s += cotaV(X + W + 6, Y, Y + H, H, L) + cotaH(Y + H + 6, X, X + W, W, L) + `<text x="${X - 2}" y="${Y + borde + 2}" font-size="${L}" text-anchor="end">Ø${ag}</text><text x="${X + W / 2}" y="${base - e - 3}" font-size="${L}" text-anchor="middle">${r[4]}</text>`;
    const x2 = 118;
    s += `<text x="${x2 + 12}" y="8" font-size="${L}" text-anchor="middle">De costado</text>` + rec(x2, Y, h.dim[0], H, .7) + `<rect x="${x2 + h.dim[0]}" y="${base - e - pared}" width="${a.dim[0]}" height="${e + pared}" fill="#ccc" stroke="#000" stroke-width=".7"/>`;
    s += cotaH(Y + H + 6, x2 + h.dim[0], x2 + h.dim[0] + a.dim[0], a.dim[0], L) + cotaV(x2 + h.dim[0] + a.dim[0] + 5, base - e - pared, base, e + pared, L) + "</g>";
    return `<div>${marcoSvg(165, Y + H + 18, "Horquilla con su asiento en U, de frente y de costado, en milímetros", s, 230)}<p>Horquilla: en gris, el asiento en U donde se apoya la barra de colgar.</p></div>`;
  }

  function dibujoPoste(d) {
    const suyo = id => d.piezas.filter(p => p.id.startsWith(id));
    const po = suyo("poste1")[0], br = suyo("brazo1-"), or = suyo("oreja1-"), tor = suyo("tornilloPared1-").map(p => p.pos[2] + p.dim[2] / 2);
    const H = po.dim[2], L = 26, X = 150, Y = 60, suelo = Y + H;
    const t = (x, y, m, an = "middle") => `<text x="${x}" y="${y}" font-size="${L}" text-anchor="${an}">${m}</text>`;
    let s = `<g fill="#000">` + t(X + 20, 32, "De frente") + rec(X, Y, po.dim[0], H, 3);
    tor.forEach(z => { s += `<circle cx="${X + 20}" cy="${suelo - z}" r="7" fill="#000"/>` + t(X - 14, suelo - z + 9, z, "end"); });
    br.forEach((b, i) => { s += rec(X + b.pos[0] - po.pos[0], suelo - b.pos[2] - b.dim[2], b.dim[0], b.dim[2], 3) + rec(X + or[i].pos[0] - po.pos[0], suelo - or[i].pos[2] - or[i].dim[2], or[i].dim[0], or[i].dim[2], 3); });
    const Q = 480, fin = po.pos[1] + po.dim[1], px = y => Q + (fin - y);   // de costado: la pared a la izquierda
    s += t(px(fin) + 130, 32, "De costado") + `<path d="M${Q - 6} ${Y - 10}V${suelo + 10}" stroke="#000" stroke-width="8"/>` + rec(Q, Y, po.dim[1], H, 3);
    br.forEach((b, i) => {
      const x = px(b.pos[1] + b.dim[1]), y = suelo - b.pos[2] - b.dim[2];
      s += rec(x, y, b.dim[1], b.dim[2], 3) + `<rect x="${px(or[i].pos[1] + or[i].dim[1])}" y="${y}" width="${or[i].dim[1]}" height="${b.dim[2]}" fill="#bbb" stroke="#000" stroke-width="3"/>` + t(x + b.dim[1] + 14, y + b.dim[2], b.pos[2], "start");
    });
    const b0 = br[0], xb = px(b0.pos[1] + b0.dim[1]), co = px(or[0].pos[1] + or[0].dim[1] / 2);
    s += cotaH(suelo + 34, xb, xb + b0.dim[1], `brazo ${b0.dim[1]}`, L) + cotaH(suelo - b0.pos[2] - 70, xb, co, Math.round(co - xb), L) + cotaV(X + 110, Y, suelo, `poste ${H}`, L) + "</g>";
    return `<div>${marcoSvg(920, suelo + 80, "Un poste con sus brazos, de frente y de costado, en milímetros", s, 420)}<p>Medidas en mm, desde la punta de abajo del poste. De frente: a la izquierda, la altura de cada agujero (puntos negros). De costado: a la derecha, la altura de la cara de abajo de cada brazo; en gris, el lugar de la oreja, medido hasta su centro. Poste de tubo 40×40×2 y brazos de 20×20×1,6.</p></div>`;
  }

  // Marco visto de frente y de costado,'''),
])
cambia("tests/test_plano_pantalla.js", [
    ('  // Cuentas como frases simples', '''  comprobar(h.soldador.taller && h.soldador.taller.suelda.length >= 2 && /muestra/.test(h.soldador.taller.pregunta), `Falta qué se suelda (${tag})`);
  if (info.tipo === "repisas") {
    const alturas = [...d.piezas.filter(p => p.id.startsWith("tornilloPared1-")).map(p => p.pos[2] + p.dim[2] / 2), ...d.piezas.filter(p => p.id.startsWith("brazo1-")).map(p => p.pos[2])];
    for (const z of alturas) comprobar(h.soldador.dibujo.includes(`>${z}<`), `El dibujo del poste no muestra ${z} (${tag})`);
    comprobar(/>150</.test(h.soldador.dibujo) && /brazo 230</.test(h.soldador.dibujo) && /poste 702</.test(h.soldador.dibujo), `Cotas del poste (${tag})`);
  } else comprobar(/Horquilla de frente/.test(h.soldador.dibujo) && />20,5</.test(h.soldador.dibujo), `Falta el dibujo de la horquilla (${tag})`);
  comprobar(!/NaN|undefined/.test(h.soldador.dibujo), `Dibujo con datos rotos (${tag})`);

  // Cuentas como frases simples'''),
])
with open(N / "software/app/plano.css", "a", encoding="utf-8") as f:
    f.write("\n/* 28-12: un titulo o un dibujo no quedan partidos entre dos hojas */\n@media print { h2, h3, h4 { break-after: avoid; } tr, svg, li { break-inside: avoid; } }\n")
(N / "AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md").write_text('''# Agujeros y piezas chicas del soldador, ropero (28-12-2026)

Resueltos con `experto-fabricacion`. Niveles: **C** fuente abierta y leída · **CÁLC** calculado, no ensayado · **PC** práctica común sin fuente propia abierta.
Nada de esto lo aprobó un soldador real. Cargas del módulo de 120 cm, el peor.

| Pieza | Decisión | Respaldo |
|---|---|---|
| Tapa de poste | Agujero de 9 mm al centro para la rosca M8 | C: «use a 9 mm clearance hole», get-it-made.co.uk/thread/m8-metric-thread (ajuste medio de ISO 273) |
| Ángulos de apoyo | Agujeros de 5 mm para tornillo de 4, al medio del ala (a 10 del borde) | La misma holgura que ya usaban los refuerzos. A 10 del borde es el brazo con que se calculó el tornillo (86 % del tope en 120 cm). Borde mínimo usual 1,2 × agujero = 6 mm (PC: regla de EN 1993-1-8 vista en resultados de búsqueda, página no abierta) |
| Ángulos: a lo largo | 3 al costado (30, medio, 30) y 2 a la tabla (80 de cada punta) | Cantidades del diseño. Quedan 50 mm o más entre un tornillo y otro; simétrico: sirve a los dos lados |
| Horquilla: agujeros | 2 de 5 mm, a 10 del borde de arriba y de los lados | CÁLC: 13,9 kg por horquilla, tornillos al 47 % del tope. Quedan por encima de la U: entra el destornillador |
| Asiento en U | 20,5 a 22 por dentro, 20 de hondo, paredes de 15 | 20,5 y 20: diseño del ropero. Hasta 22 por la pintura (PC). Pared 15: la barra sube 15 para salir y hay 32 libres (CÁLC). Asiento 34 MPa de 115; cordón 8 MPa de 124 (CÁLC) |
| Ángulo a la pared | Ala de abajo: 2 de 5 mm a 15 del borde de adelante; ala de arriba: 1 de 9 a 30 de la punta | CÁLC: tirón de 10 kg, doblez 49 MPa de 115, 53 N por tornillo. A 15 queda más lugar para el taladro |
| Largo de 103 mm | Alcanza | CÁLC: doblado a 43 + 60 por fuera pide unos 98; por eso se corta la punta |

**Queda para el soldador real:** si haría así la U, y si la cabeza del tornillo de 4 que consiga no pasa por el agujero de 5 (no se halló una ficha abierta con el diámetro de la cabeza). Por eso la hoja pide una muestra primero.
''', encoding="utf-8")
print("puntos 1 y 3 puestos")
