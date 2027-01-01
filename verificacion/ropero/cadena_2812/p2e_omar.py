"""Lo que encontró Omar: huecos de bisagra sin pedir, percha bajo el tubo, y rótulos. Lo llama p2c.py al final."""
from p1p3 import cambia, N
cambia("app/ropero_metal.js", [
    ('''        ...(totalHuecos35 > 0 ? [
          c("mad_hueco",''', '''        c("mad_cazoleta", "Hueco Ø35 mm para bisagra en las puertas", totalBisagras, "u",
          `3 en cada puerta, por la cara de adentro. Centro a ${red(cazo.pos[0] + 17.5 - puertaUno.pos[0], 1).toString().replace(".", ",")} mm del borde donde va la bisagra, y a ${alturasCazo.join(", ")} mm desde abajo de la puerta. Hondura: la que pida la bisagra que compres (${cazo.dim[1]} mm en el dibujo). Una puerta es espejo de la otra. Lleva una bisagra a la maderera.`),
        ...(totalHuecos35 > 0 ? [
          c("mad_hueco",'''),
    ('    const compras = {\n      maderera: [', '''    const puertaUno = piezas.find(p => p.id === "puerta_1_1"), cazo = piezas.find(p => p.id === "cazoletaIzq_1_1");
    const alturasCazo = piezas.filter(p => p.id.startsWith("cazoletaIzq_1_")).map(p => Math.round(p.pos[2] + p.dim[2] / 2 - puertaUno.pos[2]));

    const compras = {
      maderera: ['''),
    ('con el servicio de canto PVC" +\n            (totalHuecos35 > 0 ? " y el mecanizado de los huecos Ø35 × 10 mm en los dos costados centrales." : "."),',
     'con el servicio de canto PVC y los huecos Ø35 mm de las bisagras en las puertas" +\n            (totalHuecos35 > 0 ? ". Pide también los huecos Ø35 × 10 mm en los dos costados centrales." : "."),'),
    ('...(totalHuecos35 > 0 ? ["mad_hueco"] : []), ...clavesBarras', '"mad_cazoleta", ...(totalHuecos35 > 0 ? ["mad_hueco"] : []), ...clavesBarras'),
    ('"Encaja las 3 bisagras cazoleta Ø35 mm rectas en cada puerta', '"Encaja las 3 bisagras cazoleta Ø35 mm rectas en los huecos que hizo la maderera en cada puerta'),
    ('asiento en U de ambas horquillas (eje a " + `${H - 480} mm del piso y 300 mm del frente).`,', 'asiento en U de ambas horquillas (centro de la barra a " + `${H - 480} mm del piso y a ${300 - costadoUno.pos[1]} mm del borde de adelante del costado).`,'),
    ('"Preguntar al soldador si haría así la U', '...(piezas.some(p => p.id === "refRep_1_1") ? [`Probar con una percha de verdad antes de soldar: sobre la barra quedan ${H - 418 - (H - 470)} mm hasta la repisa, pero solo ${piezas.find(p => p.id === "refRep_1_1").pos[2] - (H - 470)} mm hasta su tubo de refuerzo, que va un poco más atrás.`] : []),\n      "Preguntar al soldador si haría así la U'),
])
cambia("app/ropero_dibujos.js", [
    ('"1 tornillo cada 250 mm en 4 bordes (y medio)"', '"2 tapas: 1 tornillo cada 250 en todo su borde"'),
    ('"1) Broca 8 por hueco 9 (70 mm hondo)"', '"1) Broca 8 de pared, 70 mm hondo"'),
    ('`Ángulo: 2 tornillos a ${distsAng} desde punta`', '`Ángulo: a ${distsAng} desde cualquier punta`'),
    ('`A ${mmEnt(yEje)} mm desde el frente`', '`A ${mmEnt(yEje - d.piezas.find(p => p.id === "costado_1_1").pos[1])} desde borde del costado`'),
    ('`Cajón 1: frente baja', '`Cajón de abajo: frente baja'), ('`Cajón 2: frente baja', '`Cajón de arriba: frente baja'),
    ('`Tirador centrado: a ${mmEnt(zTir)} mm desde abajo`', '`Tirador: a ${mmEnt(zTir)} mm desde abajo del frente`'),
])
cambia("app/plano_pantalla.js", [
    ('aMano.map(x => limpiarTexto(x.nombre))', 'aMano.map(x => limpiarTexto(x.nombre).replace(" con tuerca M8 común", ""))'),
])
cambia("tests/test_ropero_metal.js", [('    const refT = res.marcas.find(', '''    // 28-12: cada bisagra tiene su hueco pedido a la maderera, donde está la pieza
    const mz = res.compras.maderera.find(x => x.clave === "mad_cazoleta"), pu = res.piezas.find(p => p.id === "puerta_1_1"), cz = res.piezas.filter(p => p.id.startsWith("cazoletaIzq_1_"));
    check(mz && mz.cantidad === res.piezas.filter(p => /^cazoleta/.test(p.id)).length, `${etiq}: huecos de bisagra pedidos`);
    check(mz && cz.every(p => mz.detalle.includes(String(Math.round(p.pos[2] + p.dim[2] / 2 - pu.pos[2])))), `${etiq}: alturas de los huecos de bisagra`);
    const refT = res.marcas.find(''')])
with open(N / "AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md", "a", encoding="utf-8") as f:
    f.write('''- **Huecos Ø35 de las bisagras en las puertas:** no estaban pedidos a nadie. Ahora van en la lista de la maderera, con su lugar.
- **Percha bajo la repisa:** quedan 52 mm de la barra a la repisa (guías generales piden unas 2 pulgadas, vistas en resultados de búsqueda, páginas no abiertas) y 32 mm al tubo de refuerzo, que va 20 mm más atrás de la barra. **Sin comprobar:** se prueba con una percha antes de soldar. Si no entra, se baja la barra o se corre el tubo, y se recalcula.
''')
print("lo de Omar puesto")
