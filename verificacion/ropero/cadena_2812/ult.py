from pathlib import Path
S = Path(__file__).parent / "diseno/software"
def ap(n, ps):
    f = S / n; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, x in ps:
        assert t.count(v) == 1, (t.count(v), v[:80]); t = t.replace(v, x)
    f.write_bytes(t.encode("utf-8"))
ap("app/ropero_metal.js", [
 ("tres enteros con el centro a 20 mm del borde de adelante y tres en media luna, con el centro justo en el borde de atrás.",
  "tres con el centro a ${huecoAdelante} mm del borde de adelante y tres a ${huecoAtras} mm del borde de atrás."),
 ("    const compras = {\n", """    // Centros de los huecos, medidos sobre el costado y los pernos de verdad.
    const costadoRef = piezas.find(p => p.id === "costado_1_2");
    const pernoY = lbl => { const p = piezas.find(q => q.id === `perno_${lbl}_1`); return p ? p.pos[1] + p.dim[1] / 2 : 0; };
    const huecoAdelante = red(pernoY("adelante") - costadoRef.pos[1], 1);
    const huecoAtras = red(costadoRef.pos[1] + costadoRef.dim[1] - pernoY("atrás"), 1);

    const compras = {
"""),
 ("y deja 16 mm libres sobre la caja del cajón superior", "y sus ángulos dejan 16 mm libres sobre la caja del cajón de arriba"),
 ("y las bases de bisagra (de 25 a 85 mm del frente) a ", "y las bases de bisagra, con 2 tornillos cada una (de 25 a 85 mm del frente), a "),
 ("marca la pared por el agujero del ángulo. Saca ese ángulo, taladra con broca de 8 mm y 7 cm de hondo, mete el taco, vuelve a poner el ángulo y aprieta el tornillo 6 × 70 mm.",
  "taladra la pared por el agujero de 9 mm del ángulo, con broca de 8 mm y 7 cm de hondo. Mete el taco por ese mismo agujero hasta la pared y aprieta el tornillo 6 × 70 mm con su arandela."),
 ("con 1 agujero de 7 a 30 mm de la punta", "con 1 agujero de 9 a 30 mm de la punta"),
 ("tornillo 6 × 70 mm con arandela\"", "tornillo 6 × 70 mm con arandela de 18 mm\""),
])
ap("tests/test_ropero_metal.js", [(' && c.detalle.includes("media luna")), `${etiq}: medidas de los huecos`);', """), `${etiq}: medidas de los huecos`);
    if (ancho > 1200) for (const p of res.piezas.filter(q => q.id.startsWith("perno_"))) {   // cada hueco de 35 rodea a su perno y queda entero
      const det = res.compras.maderera.find(c => c.clave === "mad_hueco").detalle, co = res.piezas.find(q => q.id === "costado_1_2");
      const a = +/a ([\\d.]+) mm del borde de adelante/.exec(det)[1], b = +/a ([\\d.]+) mm del borde de atrás/.exec(det)[1];
      const y = p.id.includes("adelante") ? co.pos[1] + a : co.pos[1] + co.dim[1] - b;
      check(Math.abs(y - p.pos[1] - p.dim[1] / 2) < 0.1 && a >= 17.5 && b >= 17.5, `${etiq}: el hueco no coincide con ${p.id} (${a}, ${b})`);
    }""")])
