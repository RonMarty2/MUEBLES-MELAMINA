import shutil
from pathlib import Path
D = Path(__file__).parent
A = D / "diseno/software/app"
for n in ("ropero_metal.js", "plano_pantalla.js"):   # siempre parte del original: se puede correr dos veces
    r = D / (n + ".antes_2812")
    if not r.exists():
        shutil.copy2(A / n, r)
    shutil.copy2(r, A / n)


def cambia(n, pares):
    p = A / n
    s = p.read_bytes().decode("utf-8")
    crlf = "\r\n" in s
    s = s.replace("\r\n", "\n")
    for a, b in pares:
        assert s.count(a) == 1, (n, s.count(a), a[:80])
        s = s.replace(a, b)
    p.write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))


cambia("ropero_metal.js", [
    ('({ tubo, largo, cantidad, para }));', '({ tubo, largo, cantidad, para: para(largo) }));'),
    ('largos40, "postes y rieles")', 'largos40, l => l === H - ALTO_PATA ? "postes, parados" : l === MARCO_Y - 2 * TUBO_MARCO ? "rieles cortos, del poste de adelante al de atrás" : "rieles largos, entre los postes de izquierda y derecha")'),
    ('largos20, "refuerzos y barra")', 'largos20, l => mods.some(m => m.tipo === "A" && l === m.M - 124) ? "barra de colgar: se entrega suelta" : "refuerzos de las tablas: se entregan sueltos")'),
    ('largosAng, "ángulos de apoyo")', 'largosAng, l => l === 500 ? "apoyo del piso de la ropa: se entregan sueltos" : "apoyo de las repisas: se entregan sueltos")'),
    ('tapas de 40 mm, ${totalHorquillas}', 'tapas de 40 mm con agujero al centro, ${totalHorquillas}'),
    ('        c("sol_trabajo", "Trabajo', '''        c("sol_tuerca_pata", "Tuerca M8 para las tapas de los postes", totalPatas, "u",
          "Una por tapa, soldada por dentro. Las pone el soldador. Ahí se enrosca la pata regulable."),
        c("sol_trabajo", "Trabajo'''),
    ('` Incluye soldar ${totalPernos} tuercas M8: te las entrega el cliente.`', '` Incluye soldar otras ${totalPernos} tuercas M8 en los postes del medio: esas las entrega el cliente.`'),
    ('["sol_casquillo"] : []), "sol_trabajo"]', '["sol_casquillo"] : []), "sol_tuerca_pata", "sol_trabajo"]'),
    ('pieza: "Costados (medido desde la punta de abajo del costado)"', 'pieza: "Costados: son tablas de melamina. Estas marcas las hace el cliente, no el soldador (medido desde la punta de abajo de la tabla)"'),
    ('''        pieza: "Postes (medido desde el piso)",
        texto: `Tornillos autoperforantes 4,8 × 32 mm para los costados a 80''', '''        pieza: "Tornillos de los costados en los postes (los pone el cliente; medido desde el piso)",
        texto: `Autoperforantes 4,8 × 32 mm a 80'''),
    (''' en el poste delantero y en el trasero.` +
          (nMod === 2 ? ` En los postes del medio: 3 agujeros de 13 mm de lado a lado, a 250, 1000 y ${H - 250} mm, cada uno con su casquillo soldado. En uno solo de los dos módulos, suelda además una tuerca M8 sobre cada casquillo, en la cara que mira al costado, con el perno puesto para que quede derecha.` : ""),
      },''', ''' en el poste delantero y en el trasero.`,
      },
      ...(nMod === 2 ? [{
        pieza: "Agujeros de los postes del medio (medido desde la punta de abajo del tubo, sin contar la tapa)",
        texto: `3 agujeros de 13 mm de lado a lado, a ${250 - ALTO_PATA}, ${1000 - ALTO_PATA} y ${H - 250 - ALTO_PATA} mm, cada uno con su casquillo soldado. En uno solo de los dos marcos, suelda además una tuerca M8 sobre cada casquillo, en la cara que mira hacia adentro de su marco, nunca en la que toca al otro marco. Suéldala con el perno puesto para que quede derecha.`,
      }] : []),'''),
    ('con 1 agujero de 9 a 30 mm de la punta.`', 'con 1 agujero de 9 mm a 30 mm de la punta. El total ya cuenta los asientos en U y lo que se come la sierra.`'),
    ('centrados a 150 mm de cada punta del módulo', 'centrados a 150 mm de cada punta del marco'),
    ('pieza: "Riel trasero superior"', 'pieza: "Ángulos a la pared, sobre el riel de atrás de arriba (los atornilla el cliente)"'),
    ('    // ---- PASOS (15', '''    // ---- TALLER: lo que el soldador une y lo que entrega suelto (28-12: con la hoja sola soldaba los ángulos a los postes) ----
    const taller = {
      que: `${nMod === 2 ? "Son 2 marcos de tubo separados. El cliente los une después con pernos" : "Es 1 marco de tubo"}. Cada marco mide ${mods[0].M} mm de ancho y ${MARCO_Y} mm de fondo (con las puertas y la tapa de atrás llega a ${FONDO}), con 4 postes y 8 rieles: 4 abajo y 4 arriba. Las tablas de melamina las pone el cliente.`,
      suelda: [
        "Los 4 postes y los 8 rieles de cada marco. Los rieles de abajo van al ras de la punta de abajo del tubo; los de arriba, al ras de la punta de arriba.",
        "En la punta de abajo de cada poste, su tapa de planchuela con la tuerca M8 soldada por dentro. La punta de arriba queda abierta: el cliente le pone un tapón de plástico.",
        ...(nMod === 2 ? [`Los casquillos de los postes del medio, y ${totalPernos} tuercas M8 en uno solo de los dos marcos.`] : []),
        "En cada horquilla, su asiento en U. La horquilla terminada no se suelda al marco.",
      ],
      suelto: [
        "Los ángulos de apoyo 20×20×3: el cliente los atornilla a las tablas.",
        "Los tubos de refuerzo 20×20×1,6, perforados, y la barra de colgar. No llegan de poste a poste y así está bien: van debajo de las tablas o sobre las horquillas.",
        `Las ${totalHorquillas} horquillas y los ${totalAngulosPared} ángulos a la pared, ya doblados y perforados.`,
      ],
      pregunta: "Antes de empezar, pregunta al cliente: todavía no están en esta hoja la medida y el lugar de los agujeros de los ángulos de apoyo y de las horquillas, la forma del asiento en U, el agujero del centro de las tapas ni el lugar de los agujeros de 5 mm de los ángulos a la pared.",
    };

    // ---- PASOS (15'''),
    ('      "Visto bueno de un soldador y revisión', '''      "Definir para el soldador: los agujeros de los ángulos de apoyo y de las horquillas, la forma del asiento en U, el agujero del centro de las tapas y el lugar de los agujeros de 5 mm de los ángulos a la pared.",
      "Visto bueno de un soldador y revisión'''),
    ('      marcas,\n      pasos,', '      marcas,\n      taller,\n      pasos,'),
])

cambia("plano_pantalla.js", [
    ('        marcas,\n      },\n    };', '''        marcas,
        taller: (despiece && despiece.taller) || null,
        dibujo: despiece && despiece.taller ? dibujoMarco(despiece.piezas) : "",
      },
    };'''),
    ('  function piezasDePaso(', '''  // Marco visto de frente y de costado, sacado de las piezas: ninguna medida se escribe a mano.
  function dibujoMarco(piezas) {
    const marco = piezas.filter(p => /^(poste|riel(Largo|Corto))_/.test(p.id));
    if (!marco.length) return "";
    const fin = (p, e) => p.pos[e] + p.dim[e];
    const alto = Math.max(...marco.map(p => fin(p, 2))), ancho = Math.max(...marco.map(p => fin(p, 0)));
    const y0 = Math.min(...marco.map(p => p.pos[1])), y1 = Math.max(...marco.map(p => fin(p, 1)));
    const X = 260, Y = 170, lado = X + ancho + 330, suelo = Y + alto;
    const txt = (x, y, t, giro) => `<text x="${x}" y="${y}" font-size="78" text-anchor="middle" fill="#000"${giro ? ` transform="rotate(-90 ${x} ${y})"` : ""}>${t}</text>`;
    const caja = (x, p, w) => `<rect x="${x}" y="${suelo - fin(p, 2)}" width="${w}" height="${p.dim[2]}" fill="#fff" stroke="#000" stroke-width="8"/>`;
    const frente = marco.filter(p => p.pos[1] === y0 && !/^rielCorto/.test(p.id));
    const costado = marco.filter(p => p.pos[0] === 0 && !/^rielLargo/.test(p.id));
    const poste = marco.find(p => /^poste_/.test(p.id));
    let s = frente.map(p => caja(X + p.pos[0], p, p.dim[0])).join("") + costado.map(p => caja(lado + p.pos[1] - y0, p, p.dim[1])).join("");
    s += `<path d="M${X - 60} ${suelo}H${lado + y1 - y0 + 60}" stroke="#000" stroke-width="5"/>`;
    s += txt(X + ancho / 2, 90, "De frente") + txt(lado + (y1 - y0) / 2, 90, "De costado") + txt(X - 90, Y + alto / 2, `poste ${poste.dim[2]}`, true);
    const arriba = (lista, x, e) => lista.filter(p => /^riel/.test(p.id) && p.pos[2] > alto / 2).forEach(p => { s += txt(x + p.pos[e] + p.dim[e] / 2, suelo - p.pos[2] + 110, `riel ${p.dim[e]}`); });
    arriba(frente, X, 0);
    arriba(costado, lado - y0, 1);
    [...new Set(marco.map(p => p.id.split("_")[1]))].forEach(m => {
      const suyos = frente.filter(p => p.id.split("_")[1] === m), a = Math.min(...suyos.map(p => p.pos[0])), b = Math.max(...suyos.map(p => fin(p, 0)));
      s += txt(X + (a + b) / 2, suelo + 120, `marco ${m}: ${b - a}`);
    });
    s += txt(lado + (y1 - y0) / 2, suelo + 120, `fondo ${y1 - y0}`);
    const pernos = piezas.filter(p => /^perno_adelante/.test(p.id));
    pernos.forEach(p => {
      const z = p.pos[2] + p.dim[2] / 2, x = X + p.pos[0] + p.dim[0] / 2;
      s += [-20, 20].map(d => `<circle cx="${x + d}" cy="${suelo - z}" r="13" fill="#000"/>`).join("") + txt(x + 160, suelo - z + 26, String(z - poste.pos[2]));
    });
    return `<svg viewBox="0 0 ${lado + y1 - y0 + 100} ${suelo + 170}" role="img" aria-label="Marco de tubo visto de frente y de costado, con sus medidas en milímetros" style="display:block;width:100%;min-width:560px;max-height:440px;font-family:inherit">${s}</svg>`
      + `<p>Medidas en mm. Postes y rieles son de tubo 40×40×2.${pernos.length ? " Los puntos negros son los agujeros de 13 mm de los postes del medio, medidos desde la punta de abajo del tubo; van igual en los postes de atrás." : ""}</p>`;
  }

  function piezasDePaso('''),
    ('      sec.appendChild(renderListaCompras(hoja));\n', '''      if (hoja.taller) {
        const t = document.createElement("div");
        const lista = xs => `<ul>${xs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
        t.innerHTML = `<h2>Qué es</h2><p>${esc(hoja.taller.que)}</p><div class="tabla-wrap">${hoja.dibujo}</div>`
          + `<h2>Qué se suelda</h2>${lista(hoja.taller.suelda)}<h2>Qué se entrega suelto, sin soldar al marco</h2>${lista(hoja.taller.suelto)}`
          + `<p><strong>${esc(hoja.taller.pregunta)}</strong></p><h2>Material y trabajo</h2>`;
        sec.appendChild(t);
      }
      sec.appendChild(renderListaCompras(hoja));
'''),
])
print("cambios puestos")
