import re, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
S = Path(__file__).parent / "diseno/software"
def ap(n, pares):
    f = S / n; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, x in pares:
        assert t.count(v) == 1, (n, t.count(v), v[:90]); t = t.replace(v, x)
    f.write_bytes(t.encode("utf-8")); return t
R = "app/ropero_metal.js"
t = (S / R).read_bytes().decode("utf-8")
if "media luna" not in t:
    m = re.search(r"const metrosPlanchuela = red\((.*?)\);", t.replace("\r\n", "\n"), re.S); print("planchuela:", m.group(0))
    nuevo = m.group(0).replace("120", "103"); assert nuevo != m.group(0)
    t = ap(R, [
      (m.group(0), nuevo),
      ("${totalAngulosPared} ángulos de 120 mm (dos alas de 60 mm).", "${totalAngulosPared} ángulos a la pared de 103 mm doblados en L: 43 mm abajo, con 2 agujeros de 5, y 60 mm hacia arriba, con 1 agujero de 7 a 30 mm de la punta."),
      ('"Armar plano, puntear, medir diagonales y pintar con anticorrosivo y esmalte."', '"Armar plano, puntear, medir diagonales y pintar con anticorrosivo y esmalte negro mate." + (totalPernos > 0 ? ` Incluye soldar ${totalPernos} tuercas M8: te las entrega el cliente.` : "")'),
      ('"En la cara exterior de los dos costados centrales, para alojar cabeza y tuerca de los pernos M8."', '`Solo en los dos costados que quedan juntos en el medio, por la cara que mira al otro módulo. 6 en cada uno, a 192, 942 y ${H - 308} mm desde abajo: tres enteros con el centro a 20 mm del borde de adelante y tres en media luna, con el centro justo en el borde de atrás. Son para la cabeza y la tuerca de los pernos.`'),
      ('"3 por puerta."', '"3 por puerta; con su base y el tornillo de ajuste."'),
      ('"1 por puerta; 2 por cajón si el módulo es de 120 cm."', 'mods.some(m => m.M === 1200) ? "1 por puerta y 2 por cajón. Con sus tornillos M4 × 25 mm, para tabla de 18 mm." : "1 por puerta y 1 por cajón. Con sus tornillos M4 × 25 mm, para tabla de 18 mm."'),
      ('"Tapa trasera cada 25 cm."', '"Cabeza ancha (lenteja o arandelada). Tapa trasera, cada 25 cm."'),
      ('"Ángulos de apoyo, tubos de refuerzo, bisagras, correderas y horquillas."', '"Cabeza plana avellanada. Ángulos de apoyo, tubos de refuerzo, bisagras, correderas y horquillas."'),
      ('"Frentes de cajón desde adentro."', '"Cabeza plana avellanada. Frentes de cajón, desde adentro."'),
      ('"Taco y tornillo para anclar a la pared (según pared)", totalAngulosPared, "u", "2 por módulo."', '"Taco de nylon 8 × 40 mm y tornillo 6 × 70 mm con arandela", totalAngulosPared, "u", "2 por módulo. Para ladrillo u hormigón. Si tu pared es de yeso o adobe, no los compres: pregunta antes."'),
      ('"Unión entre módulos (tuerca soldada al poste)."', '"Une los dos módulos. Lleva las tuercas al soldador: van soldadas a los postes del medio."'),
      ("Agujeros pasantes cada 250 mm como máximo (los de las puntas a 40 mm) para atornillar desde abajo con tornillo de 4 × 16 mm.", "Cada 250 mm como máximo (los de las puntas a 40 mm), un agujero de 10 mm en la cara de abajo y uno de 5 mm en la de arriba, uno frente al otro. Por el de 10 entra la cabeza del tornillo de 4 × 16 mm, que aprieta sobre la cara de arriba."),
      ("Ángulos de repisas: cara de abajo a ${repMarcas}.", "Ángulos de repisas: cara de abajo a ${repMarcas}.${notaRep}"),
      ("y los de las repisas a ${repMarcas}.`", "y los de las repisas a ${repMarcas}.${notaRep} Cada ángulo lleva 3 tornillos.`"),
      ("    const marcas = [\n", "    const notaRep = nMod === 2 ? ` El módulo de la barra (A) lleva solo la de ${H - 438 - zCostado} mm.` : \"\";\n\n    const marcas = [\n"),
      ("con tornillo para madera 4 × 16 mm a 87 mm y 292 mm de eje,", "con 3 tornillos para madera 4 × 16 mm cada una, a 87 mm y 292 mm de eje,"),
      ("fija también las horquillas de la barra entre", "fija también las horquillas de la barra, con 2 tornillos cada una, entre"),
      ('"En módulos de 120 cm la diagonal lateral es de 241,9 cm y no pasa bajo un techo de 240 cm si lo levantas de costado."', '`Si lo levantas de costado necesita un techo de ${Math.ceil((Math.hypot(H, Math.max(...mods.map(m => m.M))) + 30) / 10)} cm: levántalo siempre de frente.`'),
      ('"No cuelgues espejos ni ganchos pesados en puertas de 55,6 cm porque quedan cerca del tope de 12 kg."', 'mods.some(m => m.M === 1200) ? "No cuelgues espejos ni ganchos pesados: estas puertas ya están cerca de los 12 kg que aguantan sus bisagras." : "No cuelgues espejos ni ganchos pesados en las puertas."'),
      ("Presenta cada frente de cajón (220 mm de alto, dejando 30 mm abajo y 3 mm entre frentes), fíjalo desde adentro con 6 tornillos para madera 4 × 30 mm y coloca cada tirador de 160 mm.", "Pon primero los tiradores en los frentes: después la caja tapa sus tornillos. Presenta cada frente (220 mm de alto, dejando 30 mm abajo y 3 mm entre frentes) y fíjalo desde adentro con 6 tornillos para madera 4 × 30 mm."),
      ('"Usa 2 tiradores por cajón si el módulo es de 120 cm para que no se cruce al tirar."', 'mods.some(m => m.M === 1200) ? "Van 2 tiradores por cajón: con uno solo, un cajón tan ancho se cruza al tirar." : "El tornillo de 30 no debe asomar por delante: prueba con uno antes de poner los demás."'),
      ("Arrima el ropero contra la pared y regula las patas con rosca M8 hasta que quede a nivel y a plomo en todo el frente y los costados.", "Arrima el marco a la pared y regula las cuatro patas de cada módulo desde adentro, hasta que quede a nivel y a plomo."),
      ("Fija los ángulos superiores a la pared sobre el riel trasero con tornillo autoperforante 4,8 × 32 mm, perfora la pared y ancla cada ángulo con su taco y tornillo.", "Pon los 2 ángulos de cada módulo sobre el riel de atrás, cada uno con 2 tornillos autoperforantes 4,8 × 32 mm. Si hay menos de 25 cm hasta el techo, usa un adaptador en ángulo para el taladro.\", \"Desde adentro del marco, marca la pared por el agujero del ángulo. Saca ese ángulo, taladra con broca de 8 mm y 7 cm de hondo, mete el taco, vuelve a poner el ángulo y aprieta el tornillo 6 × 70 mm."),
      ("Es obligatorio dejarlo anclado antes de colocar o abrir cajones cargados;", "Hazlo ahora, que todavía no hay techo ni costados que estorben. Sin anclar no se ponen cajones ni puertas;"),
    ])
    # anclar apenas están los marcos: pesan poco y se trabaja desde adentro
    a = t.index('      paso(\n        "Arrimar a la pared, nivelar y anclar"'); b = t.index('      paso(\n        "Colocar la barra de colgar"')
    bloque = t[a:b]; t = t[:a] + t[b:]
    c = t.index('      paso(\n        "Colocar y atornillar los costados"'); t = t[:c] + bloque + t[c:]
    (S / R).write_bytes(t.encode("utf-8"))
    ap("app/repisas_metal.js", [("Es el largo justo, sin lo que se pierde al pegar.", "Es el largo justo: si lo compras tú por rollo, suma 1 metro."),
                                ('"Tornillo para aglomerado 5×16"', '"Tornillo para aglomerado 5×16, cabeza redonda"')])
    p = ap("app/plano_pantalla.js", [
      ("${numTexto(it.cantidad, 2)} ${it.unidad}`", "${numTexto(it.cantidad, 2)} ${enPlural(it.cantidad, it.unidad)}`"),
      ("  function hojas(despiece, info) {", "  const PLURAL = { barra: \"barras\", par: \"pares\", juego: \"juegos\", servicio: \"servicios\", trabajo: \"trabajos\", u: \"unidades\" };\n  function enPlural(n, u) { return n === 1 ? (u === \"u\" ? \"unidad\" : u) : (PLURAL[u] || u); }\n\n  function hojas(despiece, info) {"),
      ('titulo: "Maderera",\n        encabezado,', 'titulo: "Maderera",\n        encabezado: `${encabezado}. Melamina de 18 mm, color Roble oscuro`,'),
    ])
    ap("app/plano.css", [("@media print {\n", "@page {\n  margin: 14mm 12mm 16mm;\n  @bottom-center {\n    content: \"Todavía no comprar: falta la prueba con un retazo y que un soldador revise la hoja. Página \" counter(page) \" de \" counter(pages);\n    font-size: 9pt;\n  }\n}\n@media print {\n  .panel li, .panel tr { break-inside: avoid; }\n")])
    q = S / "tests/test_ropero_metal.js"; x = q.read_bytes().decode("utf-8").replace("\r\n", "\n")
    v = "    for (const p of res.pasos) {"; assert x.count(v) == 1
    x = x.replace(v, """    // lo que encontró el revisor aparte del 27-12
    const orden = n => res.pasos.findIndex(p => p.titulo.startsWith(n));
    check(orden("Arrimar") > orden("Atornillar la tapa") && orden("Arrimar") < orden("Colocar y atornillar los costados"), `${etiq}: se ancla antes de los costados y el techo`);
    const refT = res.marcas.find(m => m.pieza.startsWith("Tubos de refuerzo")).texto;
    check(/10 mm en la cara de abajo/.test(refT) && /5 mm en la de arriba/.test(refT), `${etiq}: agujeros del tubo de refuerzo`);
    const todoTxt = JSON.stringify([res.pasos, res.compras, res.marcas]);
    check(!/según pared|dos alas de 60|55,6/.test(todoTxt), `${etiq}: texto que el revisor marcó`);
    if (ancho > 1200) check(res.compras.maderera.some(c => c.detalle.includes(`192, 942 y ${alto - 308}`) && c.detalle.includes("media luna")), `${etiq}: medidas de los huecos`);
""" + v); q.write_bytes(x.encode("utf-8"))
for s in ("cuarto", "plano"): print(subprocess.run([sys.executable, str(S / f"app/construir_{s}.py")], capture_output=True, text=True, encoding="utf-8", errors="replace").stdout.strip())
for s in ("plano_pantalla", "ropero_metal", "repisas_metal", "cuarto_pantalla", "mueble"):
    x = subprocess.run(["node", str(S / f"tests/test_{s}.js")], capture_output=True, text=True, encoding="utf-8"); print(s, x.returncode, (x.stdout + x.stderr).strip()[-700:])
