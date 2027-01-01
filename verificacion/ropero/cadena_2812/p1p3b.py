"""Arreglos por lo que dijeron los dos soldadores simulados. Se corre después de p1p3.py."""
from p1p3 import cambia, N
cambia("app/ropero_metal.js", [
    ('`3 agujeros de 13 mm de lado a lado, a ', '`3 agujeros de 13 mm de lado a lado, al centro de la cara, a '),
    ('cada uno con su casquillo soldado. En uno solo', 'cada uno con su casquillo soldado. Si usas otro casquillo, el agujero va a la medida de afuera de ese. En uno solo'),
    ('mm del borde de adelante y a 10 mm de cada lado. Ala de arriba', 'mm del borde de adelante (el que no se dobla) y a 10 mm de cada lado. Ala de arriba'),
    ('"Todo va pintado igual que el marco, también lo suelto.",', '"Todo va pintado igual que el marco, también lo suelto. Tapa las roscas antes de pintar.",'),
    ('"Empieza por una muestra: una horquilla, un ángulo de apoyo y una tapa. Pruébalas con la barra, la pata y los tornillos del cliente: la cabeza',
     '"Primero haz solo una muestra, con retazos de tu taller: una horquilla, un ángulo de apoyo y una tapa. Pruébalas con un pedazo del tubo de la barra, y con la pata y los tornillos que te da el cliente: la cabeza'),
    ('Si algo no entra o lo harías de otra forma, dilo antes de hacer el resto."', 'Si algo no entra o lo harías de otra forma, dilo. El resto se hace cuando el cliente te avise."'),
])
cambia("app/repisas_metal.js", [
    ('El dibujo muestra un poste; las medidas de los ${nPostes} son iguales.', 'Mirando de frente, el poste 1 es el de la izquierda. El dibujo muestra ese; las medidas de los ${nPostes} son iguales.'),
    ('mm pegada al costado del brazo, al ras por arriba. Ahí se atornilla la tabla.', 'mm, acostada (paralela al piso), pegada al costado del brazo y al ras por arriba. Por su agujero sube el tornillo que sujeta la tabla. Si queda soldadura por arriba, límala: la tabla tiene que asentar.'),
    ('"Nada: cada poste sale entero, pintado y con sus agujeros.', '"Ninguna pieza: cada poste sale entero, pintado y con sus agujeros.'),
    ('Empieza por una muestra: un brazo soldado a un trozo del mismo tubo del poste, para que el cliente le cuelgue 40 kg a 13 cm. Si cede, o si lo harías de otra forma, dilo antes de hacer el resto.',
     'Primero haz solo una muestra, con retazos de tu taller: un brazo de ${LARGO_BRAZO} mm soldado a un trozo del mismo tubo del poste. El cliente le cuelga 40 kg a 13 cm del poste. Si el brazo baja o la pared del poste se hunde, no sirve. Si lo harías de otra forma, dilo. El resto se hace cuando el cliente te avise.'),
    ('pregunta: "Primero', 'pregunta: `Primero'), ('cuando el cliente te avise.",', 'cuando el cliente te avise.`,'),
])
cambia("app/plano_pantalla.js", [
    ('que un soldador revise su hoja: él hace el marco de acero.`', 'que un soldador revise su hoja: él hace ${info.tipo === "repisas" ? "los postes" : "el marco"} de acero.`'),
    ('<h2>Qué se entrega suelto, sin soldar al marco</h2>', '<h2>Qué se entrega suelto</h2>'),
    ('"Cortes de tubo y ángulo (en mm)"', '(info.tipo === "repisas" ? "Cortes de tubo (en mm)" : "Cortes de tubo y ángulo (en mm)")'),
    ('</strong></p><h2>Material y trabajo</h2>`;', '</strong></p><p>Cliente y teléfono: ______________________________<br>Quién compra el material: ______________________<br>Precio y fecha de entrega: _____________________</p><h2>Material y trabajo</h2>`;'),
    # la oreja va acostada: de costado se ve solo su canto, y las alturas dicen que son alturas
    ('y="${y}" width="${or[i].dim[1]}" height="${b.dim[2]}" fill="#bbb"', 'y="${suelo - or[i].pos[2] - or[i].dim[2]}" width="${or[i].dim[1]}" height="${or[i].dim[2]}" fill="#000"'),
    ('t(x + b.dim[1] + 14, y + b.dim[2], b.pos[2], "start")', 't(x + b.dim[1] + 14, y + b.dim[2], `alto ${b.pos[2]}`, "start")'),
    ('en gris, el lugar de la oreja, medido hasta su centro.', 'la raya gruesa es la oreja, que va acostada; los 150 mm van del poste a su centro.'),
    ('    return `<div>${marcoSvg(165, Y + H + 18,', '''    // ángulo a la pared, de costado
    const pv = d.piezas.find(p => p.id === "anguloParedV_1_1"), ph = d.piezas.find(p => p.id === "anguloParedH_1_1");
    const m = /de (\\d+) mm: 2 agujeros de (\\d+) mm a (\\d+) mm del borde.*?1 agujero de (\\d+) mm centrado, a (\\d+) mm/.exec((d.marcas.find(q => q.pieza.startsWith("Ángulos a la pared, en")) || {}).texto || "");
    if (pv && ph && m) {
      const x3 = 186, al = ph.dim[1], av = pv.dim[2], g = ph.dim[2], y0 = Y, y1 = Y + av;
      s += `<text x="${x3 + al / 2}" y="8" font-size="${L}" text-anchor="middle">Ángulo a la pared</text><path d="M${x3} ${y1}v${-g}h${al - g}V${y0}h${g}V${y1}z" fill="#ccc" stroke="#000" stroke-width=".7"/>`;
      s += `<path d="M${x3 + al - g - 3} ${y0 + +m[5]}h${g + 6}M${x3 + +m[3]} ${y1 - g - 3}v${g + 6}" stroke="#000" stroke-width="1.2"/><text x="${x3 + al - g - 5}" y="${y0 + +m[5] + 2}" font-size="${L}" text-anchor="end">Ø${m[4]}</text><text x="${x3 + +m[3]}" y="${y1 - g - 6}" font-size="${L}" text-anchor="middle">2 × Ø${m[2]}</text>`;
      s += cotaV(x3 + al + 5, y0, y0 + +m[5], m[5], L) + cotaV(x3 + al + 20, y0, y1, av, L) + cotaH(y1 + 5, x3, x3 + +m[3], m[3], L) + cotaH(y1 + 17, x3, x3 + al, al, L);
    }
    return `<div>${marcoSvg(270, Y + H + 30,'''),
    ('"Horquilla con su asiento en U, de frente y de costado, en milímetros", s, 230)', '"Horquilla con su asiento en U y ángulo a la pared, en milímetros", s, 260)'),
    ('en gris, el asiento en U donde se apoya la barra de colgar.</p>', 'en gris, el asiento en U donde se apoya la barra de colgar. Los agujeros van a 10 mm de los bordes. Ángulo a la pared: visto de costado, con la pared a la derecha.</p>'),
])
cambia("tests/test_plano_pantalla.js", [
    ('  comprobar(!/NaN|undefined/.test(h.soldador.dibujo)', '''  for (const [, ancho, dentro] of h.soldador.dibujo.matchAll(/<svg viewBox="0 0 ([\\d.]+) [^>]*>([\\s\\S]*?)<\\/svg>/g)) {
    for (const [, x, resto, t] of dentro.matchAll(/<text x="([-\\d.]+)"([^>]*)>([^<]*)</g)) {   // ningún rótulo cortado
      if (/rotate/.test(resto)) continue;
      const letra = +((/font-size="([\\d.]+)"/.exec(resto) || [])[1] || 0), w = t.length * letra * 0.6;
      const a = /"middle"/.test(resto) ? +x - w / 2 : /"end"/.test(resto) ? +x - w : +x;
      comprobar(letra === 0 || (a >= -1 && a + w <= +ancho + 1), `Rótulo cortado «${t}» (${tag})`);
    }
  }
  comprobar(!/NaN|undefined/.test(h.soldador.dibujo)'''),
    ('const alturas = [...d.piezas.filter(p => p.id.startsWith("tornilloPared1-")).map(p => p.pos[2] + p.dim[2] / 2), ...d.piezas.filter(p => p.id.startsWith("brazo1-")).map(p => p.pos[2])];',
     'const alturas = [...d.piezas.filter(p => p.id.startsWith("tornilloPared1-")).map(p => p.pos[2] + p.dim[2] / 2), ...d.piezas.filter(p => p.id.startsWith("brazo1-")).map(p => `alto ${p.pos[2]}`)];'),
    ('&& />20,5</.test(h.soldador.dibujo), `Falta el dibujo de la horquilla', '&& />20,5</.test(h.soldador.dibujo) && /Ángulo a la pared</.test(h.soldador.dibujo) && />60</.test(h.soldador.dibujo) && />43</.test(h.soldador.dibujo), `Falta el dibujo de la horquilla'),
])
s = (N / "software/app/ropero_metal.js").read_text(encoding="utf-8")
print("arreglos de los soldadores simulados puestos")
