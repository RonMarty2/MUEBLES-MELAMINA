"""01-01-2027 (Carmen y Darío): cada paso nombra las piezas que trae y lo que ya está puesto; el tirador se mide en el comprado. Solo sobre la copia `diseno`."""
from pathlib import Path
N = Path(__file__).parent / "diseno"
def cambia(f, pares, final=""):
    q = N / f; s = q.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in s else "\n"; s = s.replace("\r\n", "\n")
    for a, b in pares:
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    q.write_bytes((s + final).replace("\n", nl).encode("utf-8"))
cambia("software/app/ropero_metal.js", [
 ('''      p.broca = b[1]; p.usa = [...(p.usa || []), ...(b[2] || [])];
    });
''', '''      p.broca = b[1]; p.usa = [...(p.usa || []), ...(b[2] || [])];
    });
    // Qué piezas de la maderera y del soldador lleva cada paso, contadas del diseño, y qué quedó puesto antes
    const hay = (re, uno, varios) => { const n = piezas.filter(p => re.test(p.id)).length; return n ? `${n} ${n === 1 ? uno : varios}` : ""; };
    const PIEZAS = [
      [/^Medir tu cuarto/, ["un retazo de tubo, uno de costado y uno de puerta"]],
      [/^Comprar las correderas/, []],
      [/^Preparar los costados/, [hay(/^costado_/, "costado", "costados"), hay(/^angPiso_/, "ángulo para el piso de la ropa", "ángulos para el piso de la ropa"), hay(/^angRep_/, "ángulo para repisas", "ángulos para repisas"), hay(/^horquilla_/, "horquilla de la barra", "horquillas de la barra")]],
      [/^Entrar y parar/, [nMod === 1 ? "1 marco soldado" : `${nMod} marcos soldados`]],
      [/^Atornillar la tapa/, [hay(/^tapaTrasera_/, "tapa trasera", "tapas traseras")]],
      [/^Unir los dos/, [], "los marcos, parados uno al lado del otro"],
      [/^Arrimar a la pared/, [hay(/^anguloParedH_/, "ángulo de pared", "ángulos de pared") + ", del soldador", "un nivel (regla con burbuja)"], `las patas, ${piezas.filter(p => /^pata_1_/.test(p.id)).length} por módulo: aquí solo se regulan`],
      [/^Colocar y atornillar los costados/, [hay(/^costado_/, "costado", "costados") + " con sus herrajes"]],
      [/^Colocar el techo/, [hay(/^techo_/, "techo", "techos")]],
      [/^Armar el piso/, [hay(/^pisoRopa_/, "piso de la ropa", "pisos de la ropa"), hay(/^refPiso_/, "tubo de refuerzo", "tubos de refuerzo")], "sus ángulos, en los costados"],
      [/^Colocar la barra/, [hay(/^barra_/, "barra de colgar", "barras de colgar")], "las horquillas, en los costados"],
      [/^Colocar las repisas/, [hay(/^repisa_/, "repisa", "repisas"), hay(/^refRep_/, "tubo de refuerzo", "tubos de refuerzo")], "sus ángulos, en los costados"],
      [/^Armar las cajas/, [hay(/^fondoCaja_/, "fondo", "fondos"), hay(/^ladoCaja/, "lado", "lados"), hay(/^(frenteCaja|atrasCaja)_/, "tabla de frente y atrás", "tablas de frente y atrás")]],
      [/^Colocar cajones/, [hay(/^fondoCaja_/, "caja armada", "cajas armadas"), hay(/^frenteCajon_/, "frente de cajón", "frentes de cajón"), "la parte de la corredera que guardaste"], "la otra parte de la corredera, en los costados"],
      [/^Colgar y ajustar/, [hay(/^puerta_/, "puerta", "puertas")], "la base de cada bisagra, en los costados"],
      [/^Cargar de a poco/, []],
    ];
    pasos.forEach(p => {
      const b = PIEZAS.find(x => x[0].test(p.titulo));
      if (!b) throw new Error("Paso sin piezas: " + p.titulo);
      p.trae = b[1].filter(Boolean); p.puesto = b[2] || "";
    });
'''),
 ('sus agujeros se marcan con el tirador en la mano.', 'sus agujeros se marcan con el tirador en la mano. Mide de centro a centro de sus dos tornillos, no el largo total.'),
 ('"Pon primero los tiradores en los frentes: después la caja tapa sus tornillos. ', '"Pon primero los tiradores en los frentes: después la caja tapa sus tornillos. Para sus agujeros, mide en el tirador que compraste, de centro a centro de sus dos tornillos, no el largo total. '),
])
s = (N / "software/app/ropero_metal.js").read_text(encoding="utf-8"); i = s.index('"Arrimar a la pared, nivelar y anclar"'); j = s.index('["fer_pata", ', i); assert j - i < 2600 and "paso(" not in s[i:j]
cambia("software/app/ropero_metal.js", [(s[i:j + 12].replace("\r\n", "\n"), s[i:j + 1].replace("\r\n", "\n"))])
cambia("software/app/plano_pantalla.js", [('''      card.appendChild(pMano);
    }

    if (p.broca) {''', '''      card.appendChild(pMano);
    }
    for (const [rot, tx] of [["Piezas", (p.trae || []).join(" · ")], ["Ya está puesto", p.puesto]]) {
      if (!tx) continue;
      const pz = document.createElement("p");
      pz.className = "paso-mano";
      pz.innerHTML = `<strong>${rot}:</strong> ${esc(limpiarTexto(tx))}.`;
      card.appendChild(pz);
    }

    if (p.broca) {''')])
cambia("software/app/ropero_dibujos.js", [("Wd = 480, Hd = 344", "Wd = 480, Hd = 392"), ('''"Es la puerta derecha. La izquierda va en espejo", fsd, "middle", "rd-txt-b");''', '''"Es la puerta derecha. La izquierda va en espejo", fsd, "middle", "rd-txt-b");
    bd += txt(Wd / 2, 352, "Agujeros del tirador: mide en el que compraste,", fsd, "middle", "rd-txt");
    bd += txt(Wd / 2, 376, "de centro a centro de sus dos tornillos", fsd, "middle", "rd-txt");''')])
cambia("software/tests/test_ropero_metal.js", [], r'''
// 01-01-2027 (Carmen y Darío): cada paso nombra sus piezas, con la cantidad del diseño, y no pide lo que ya está puesto
{
  const R = require("../app/ropero_metal.js"), ok = require("assert");
  for (const ancho of [900, 1200, 1800, 2400]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), n = re => d.piezas.filter(p => re.test(p.id)).length, de = t => d.pasos.find(p => p.titulo.startsWith(t));
    for (const [t, re] of [["Preparar los costados", /^costado_/], ["Atornillar la tapa", /^tapaTrasera_/], ["Arrimar", /^anguloParedH_/], ["Colocar y atornillar los costados", /^costado_/], ["Colocar el techo", /^techo_/], ["Armar el piso", /^pisoRopa_/], ["Colocar la barra", /^barra_/], ["Colocar las repisas", /^repisa_/], ["Armar las cajas", /^fondoCaja_/], ["Colgar y ajustar", /^puerta_/]]) {
      const p = de(t); if (!p) continue;
      ok(p.trae[0].startsWith(n(re) + " "), `${ancho} ${t}: ${p.trae[0]} y son ${n(re)}`);
    }
    const a = de("Arrimar"); ok(!a.usa.includes("fer_pata") && /patas/.test(a.puesto), `${ancho}: pide patas ya puestas`); ok(de("Entrar y parar").usa.includes("fer_pata"));
    ok(d.pasos.every(p => Array.isArray(p.trae) && !/undefined|NaN|^ /.test(p.trae.join("|") + p.puesto)));
    for (const t of ["Colocar cajones", "Colgar y ajustar"]) ok(/centro a centro/.test(de(t).hacer.join(" ")), `${ancho} ${t}: agujeros del tirador`);
  }
  console.log("OK piezas de cada paso");
}
''')
cambia("AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md", [], """- **Agujeros del tirador (01-01-2027):** se miden en el comprado, de centro a centro. En las fichas vistas, los de «160» tienen 160 mm entre agujeros y un largo total de 168 a 210: Hettich Pomezia 168, Aosta 176, Ogulin 184 (shop.hettich.com); Leroy Merlin 18697294, 174; Obramat 25067707, 210. Por eso el largo total no sirve para marcar. El dibujo usa 160 como largo de la pieza: es solo una figura.
""")
print("puesto")
