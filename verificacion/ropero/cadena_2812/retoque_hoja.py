from pathlib import Path
D = Path(__file__).parent


def cambia(n, pares):
    p = D / n
    s = p.read_text(encoding="utf-8")
    for a, b in pares:
        assert s.count(a) == 1, (n, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s, encoding="utf-8")


cambia("hoja3.py", [
    # un agujero, una sola medida: la del soldador desde la punta del tubo
    ('''        pieza: `Postes (medido desde el piso; el tubo empieza a ${ALTO_PATA} mm del piso, por la pata y la tapa)`,
        texto: (nMod === 2 ? `Para marcar desde la punta de abajo del tubo, resta ${ALTO_PATA}: los agujeros de 13 mm van a ${250 - ALTO_PATA}, ${1000 - ALTO_PATA} y ${H - 250 - ALTO_PATA} mm. ` : "") + `Los tornillos de los costados los pone el cliente: autoperforantes 4,8 × 32 mm a 80\'\'\'),''',
     '''        pieza: "Tornillos de los costados en los postes (los pone el cliente; medido desde el piso)",
        texto: `Autoperforantes 4,8 × 32 mm a 80\'\'\'),
    (\'\'\' en el poste delantero y en el trasero.` +
          (nMod === 2 ? ` En los postes del medio: 3 agujeros de 13 mm de lado a lado, a 250, 1000 y ${H - 250} mm, cada uno con su casquillo soldado. En uno solo de los dos módulos, suelda además una tuerca M8 sobre cada casquillo, en la cara que mira al costado, con el perno puesto para que quede derecha.` : ""),
      },\'\'\', \'\'\' en el poste delantero y en el trasero.`,
      },
      ...(nMod === 2 ? [{
        pieza: "Agujeros de los postes del medio (medido desde la punta de abajo del tubo, sin contar la tapa)",
        texto: `3 agujeros de 13 mm de lado a lado, a ${250 - ALTO_PATA}, ${1000 - ALTO_PATA} y ${H - 250 - ALTO_PATA} mm, cada uno con su casquillo soldado. En uno solo de los dos marcos, suelda además una tuerca M8 sobre cada casquillo, en la cara que mira hacia adentro de su marco, nunca en la que toca al otro marco. Suéldala con el perno puesto para que quede derecha.`,
      }] : []),\'\'\'),'''),
    ('y ${MARCO_Y} mm de fondo, con 4 postes', 'y ${MARCO_Y} mm de fondo (con las puertas y la tapa de atrás llega a ${FONDO}), con 4 postes'),
    ('los agujeros de los ángulos de apoyo y de las horquillas todavía no tienen medida ni lugar en esta hoja.",',
     'todavía no están en esta hoja la medida y el lugar de los agujeros de los ángulos de apoyo y de las horquillas, la forma del asiento en U, el agujero del centro de las tapas ni el lugar de los agujeros de 5 mm de los ángulos a la pared.",'),
    ('"Definir la medida y el lugar de los agujeros de los ángulos de apoyo y de las horquillas: la hoja del soldador todavía no los trae.",',
     '"Definir para el soldador: los agujeros de los ángulos de apoyo y de las horquillas, la forma del asiento en U, el agujero del centro de las tapas y el lugar de los agujeros de 5 mm de los ángulos a la pared.",'),
    ("    ('pieza: \"Riel trasero superior\"',", '''    ('con 1 agujero de 9 a 30 mm de la punta.`', 'con 1 agujero de 9 mm a 30 mm de la punta. El total ya cuenta los asientos en U y lo que se come la sierra.`'),
    ('centrados a 150 mm de cada punta del módulo', 'centrados a 150 mm de cada punta del marco'),
    ('pieza: "Riel trasero superior"','''),
])
cambia("avisos.py", [
    ('El marco de acero lo hace el soldador; tú pones las tablas.', 'El marco de acero lo hace el soldador; las tablas se atornillan después.'),
])
cambia("hoja3b.py", [
    ('''    check(/ángulos de apoyo/''', '''    if (nPer) check(!/1000 y|a 250,/.test(res.marcas.map(m => m.texto).join()) && /232, 982 y/.test(JSON.stringify(res.marcas)), `${etiq}: los agujeros del medio, con una sola medida (desde el tubo)`);
    check(/ángulos de apoyo/'''),
])
print("retoque puesto")
