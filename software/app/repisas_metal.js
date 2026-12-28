/* Repisas de pared: postes de tubo 40×40 con 3 brazos 20×20 soldados y 3 tablas de melamina.
   Diseño: diseno/DISENO_REPISAS.md (con la corrección de la revisión: 5 tacos por poste, fondo 295).
   x a la derecha, y hacia la pared (y = fondo es la pared), z = 0 es la punta de abajo del poste.
   RepisasMetal.despiece({ ancho, fondo, alto }) es pura. Opcional `tacos` (alturas desde abajo del
   poste): solo sirve para probar que la cuenta falla con menos tacos. Sin DOM ni dependencias. */
const RepisasMetal = (() => {
  "use strict";
  const FONDO = 295, ALTO = 710, DESDE_PISO = 1390;
  const POSTE = 40, PARED_POSTE = 2, LARGO_POSTE = 702, BRAZO = 20, LARGO_BRAZO = 230;
  const Z_BRAZOS = [10, 341, 672], SEPARA = 5;
  const OREJA = 40, E_OREJA = 3, OREJA_DEL_POSTE = 150;
  const PROF_TABLA = 250, ESPESOR = 18;
  const TACOS = [80, 300, 450, 570, 640];
  const CERCA_DEL_DE_ARRIBA = 100;              // tiran hacia afuera los que están a 100 o menos del más alto
  const PERMITIDO_TACO = 12.5, CARGA_TABLA = 25;
  const KG_M = { "40×40×2": 2.39, "20×20×1,6": 0.92 };
  const DENS_TABLA = 680, DENS_ACERO = 7850, E_TABLA = 1600, ANOS = 3.25, G = 9.81;
  const UNION_PERMITIDA = 44, ACERO_PERMITIDO = 117;   // N·m y MPa, ya con margen de 2
  const BARRA = 6000, SIERRA = 3;
  const TORNILLO_PARED = 70, HONDO_TALADRO = 70, ARANDELA = 12, ALTO_CABEZA = 5;
  const TORNILLO_TABLA = 16, PUNTA_EXTENSION = 60;
  const HERRAMIENTA_DEBAJO = 250;               // supuesto: taladro con punta, sin medir
  const REPUESTO = 2;
  const POSTES = { 1200: [100, 600, 1100], 900: [100, 450, 800], 600: [120, 480] };

  const red = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
  const cm = mm => String(red(mm / 10, 1)).replace(".", ",");

  // Peso puesto solo entre dos postes, sin contar la ayuda del resto de la tabla (caso más duro).
  const TRAMO = { 1200: 10, 900: 20, 600: 20 };   // kg que se permiten entre dos postes vecinos
  const hundeTramo = (kg, luz) => 5 * (kg / luz + PROF_TABLA * ESPESOR * DENS_TABLA / 1e9) * G * luz ** 4 /
    (384 * E_TABLA * PROF_TABLA * ESPESOR ** 3 / 12) * ANOS;

  // Viga de la tabla: carga pareja w (kg/mm), apoyada en los postes, con puntas voladas.
  function viga(largo, apoyos, w) {
    const cada10 = Array.from({ length: Math.floor(largo / 10) }, (_, i) => i * 10);
    const cortes = [...new Set([0, largo, ...apoyos, ...cada10])].sort((a, b) => a - b);
    const n = cortes.length * 2, EI = E_TABLA * PROF_TABLA * ESPESOR ** 3 / 12;
    const K = Array.from({ length: n }, () => new Array(n).fill(0)), F = new Array(n).fill(0);
    for (let e = 0; e + 1 < cortes.length; e++) {
      const L = cortes[e + 1] - cortes[e], k = EI / L ** 3, q = w * G;
      const m = [[12, 6 * L, -12, 6 * L], [6 * L, 4 * L * L, -6 * L, 2 * L * L],
                 [-12, -6 * L, 12, -6 * L], [6 * L, 2 * L * L, -6 * L, 4 * L * L]];
      const f = [q * L / 2, q * L * L / 12, q * L / 2, -q * L * L / 12];
      for (let i = 0; i < 4; i++) {
        F[2 * e + i] += f[i];
        for (let j = 0; j < 4; j++) K[2 * e + i][2 * e + j] += k * m[i][j];
      }
    }
    const fijos = apoyos.map(x => 2 * cortes.indexOf(x));
    const libres = [...Array(n).keys()].filter(i => !fijos.includes(i));
    const A = libres.map(i => [...libres.map(j => K[i][j]), F[i]]);
    for (let c = 0; c < A.length; c++) {
      for (let f = c + 1; f < A.length; f++) {
        if (!A[f][c]) continue;
        const r = A[f][c] / A[c][c];
        for (let j = c; j <= A.length; j++) A[f][j] -= r * A[c][j];
      }
    }
    const u = new Array(n).fill(0), x = new Array(A.length).fill(0);
    for (let i = A.length - 1; i >= 0; i--) {
      let s = A[i][A.length];
      for (let j = i + 1; j < A.length; j++) s -= A[i][j] * x[j];
      x[i] = s / A[i][i];
      u[libres[i]] = x[i];
    }
    // Fuerza en cada apoyo (kg): la carga que baja por él.
    const reacciones = fijos.map(d => (F[d] - K[d].reduce((s, v, j) => s + v * u[j], 0)) / G);
    const flecha = Math.max(...cortes.map((_, i) => Math.abs(u[2 * i])));
    return { reacciones, flecha };
  }

  // Devuelve lo que sobra en cada barra usada.
  function barrasDe(largos) {
    const libres = [];
    for (const l of [...largos].sort((a, b) => b - a)) {
      const i = libres.findIndex(s => l + SIERRA <= s);
      if (i >= 0) libres[i] -= l + SIERRA;
      else libres.push(BARRA - l - SIERRA);
    }
    return libres;
  }

  function despiece(medidas) {
    const { ancho, fondo = FONDO, alto = ALTO, tacos = TACOS } = medidas || {};
    const centros = POSTES[ancho];
    if (!centros) throw new Error("El diseño solo trae repisas de 120, 90 y 60 cm de ancho.");
    const faltan = [];
    if (fondo !== FONDO) faltan.push(`El diseño sale 29,5 cm de la pared (295 mm). Pediste ${fondo} mm y no hay diseño para eso: se dibuja con 295.`);
    if (alto !== ALTO) faltan.push(`El conjunto mide 71 cm de alto (710 mm). Pediste ${alto} mm y no hay diseño para eso: se dibuja con 710.`);

    const piezas = [];
    const poner = (id, nombre, grupo, material, pos, dim, modulo) =>
      piezas.push({ id, nombre, grupo, material, pos, dim, modulo });
    const yPoste = FONDO - POSTE, yPunta = yPoste - LARGO_BRAZO, yOreja = yPoste - OREJA_DEL_POSTE;
    const yTabla = yPoste - SEPARA - PROF_TABLA;
    const xTornillos = [];

    centros.forEach((cx, i) => {
      const P = i + 1, mod = `poste ${P}`, derecha = i < centros.length - 1;
      poner(`poste${P}`, `Poste ${P}`, "marco", "metal", [cx - POSTE / 2, yPoste, 0], [POSTE, POSTE, LARGO_POSTE], mod);
      const xo = derecha ? cx + BRAZO / 2 : cx - BRAZO / 2 - OREJA;
      xTornillos.push(xo + OREJA / 2);
      Z_BRAZOS.forEach((z, j) => {
        const N = `${P}-${j + 1}`, arriba = z + BRAZO;
        poner(`brazo${N}`, `Brazo ${j + 1} del poste ${P}`, "marco", "metal", [cx - BRAZO / 2, yPunta, z], [BRAZO, LARGO_BRAZO, BRAZO], mod);
        poner(`oreja${N}`, `Oreja ${j + 1} del poste ${P}`, "marco", "metal", [xo, yOreja - OREJA / 2, arriba - E_OREJA], [OREJA, OREJA, E_OREJA], mod);
        poner(`tornilloTabla${N}`, "Tornillo 5×16 de la tabla", "herrajes", "herraje",
          [xo + OREJA / 2 - 2.5, yOreja - 2.5, arriba - E_OREJA], [5, 5, TORNILLO_TABLA], mod);
        poner(`taponBrazo${N}`, "Tapón 20×20", "herrajes", "herraje", [cx - BRAZO / 2, yPunta, z], [BRAZO, 3, BRAZO], mod);
      });
      tacos.forEach((h, k) => poner(`tornilloPared${P}-${k + 1}`, "Cabeza y arandela del tornillo 6×70", "herrajes", "herraje",
        [cx - ARANDELA / 2, FONDO - PARED_POSTE - ALTO_CABEZA, h - ARANDELA / 2], [ARANDELA, ALTO_CABEZA, ARANDELA], mod));
      [0, LARGO_POSTE - 3].forEach((z, k) => poner(`taponPoste${P}-${k + 1}`, "Tapón 40×40", "herrajes", "herraje",
        [cx - POSTE / 2, yPoste, z], [POSTE, POSTE, 3], mod));
    });
    ["de abajo", "del medio", "de arriba"].forEach((cual, j) => poner(`tabla${j + 1}`, `Tabla ${cual}`,
      "tablas", "melamina", [0, yTabla, Z_BRAZOS[j] + BRAZO], [ancho, PROF_TABLA, ESPESOR], "tablas"));

    // ---- cortes y compras ----
    const nPostes = centros.length, nBrazos = nPostes * Z_BRAZOS.length, nTacos = nPostes * tacos.length;
    const tubos = [
      { tubo: "40×40×2", largo: LARGO_POSTE, cantidad: nPostes, para: "postes" },
      { tubo: "20×20×1,6", largo: LARGO_BRAZO, cantidad: nBrazos, para: "brazos" },
    ];
    const sobras = {};
    const barras = tubos.map(t => {
      const b = barrasDe(Array(t.cantidad).fill(t.largo));
      sobras[t.tubo] = Math.max(...b);
      return { tubo: t.tubo, barras: b.length, metros: b.length * BARRA / 1000 };
    });
    const tablas = [{ nombre: "Tabla de repisa", largo: ancho, ancho: PROF_TABLA, espesor: ESPESOR, cantidad: 3,
      cantos: "PVC de 2 mm en los 4 lados", para: "las 3 repisas" }];

    // `clave` es como los pasos nombran cada compra; `van` es cuántas quedan puestas.
    const c = (clave, nombre, cantidad, unidad, detalle, van) =>
      ({ clave, nombre, cantidad, unidad, detalle, ...(van === undefined ? {} : { van }) });
    const conRepuesto = (clave, nombre, van) => c(clave, nombre, van + REPUESTO, "u",
      `${van} van puestos y ${REPUESTO} son para la prueba y de repuesto.`, van);
    const compras = {
      maderera: [
        c("tabla", `Tabla de melamina ${ancho} × ${PROF_TABLA} × ${ESPESOR} mm`, 3, "u",
          "Medida final, con el canto ya incluido. Veta a lo largo. Esquinas redondeadas.", 3),
        c("canto", "Canto PVC de 2 mm", red(3 * 2 * (ancho + PROF_TABLA) / 1000, 1), "m",
          "En los 4 lados de cada tabla; lo pega la maderera. Es el largo justo: si lo compras tú por rollo, suma 1 metro."),
      ],
      ferreteria: [
        conRepuesto("taco", "Taco universal de nylon 8×40 (como fischer DuoPower)", nTacos),
        conRepuesto("tornillo 6×70", "Tornillo 6×70 cabeza Phillips o Torx", nTacos),
        conRepuesto("arandela", "Arandela de 12 mm para tornillo de 6", nTacos),
        conRepuesto("tornillo 5×16", "Tornillo para aglomerado 5×16, cabeza redonda", nBrazos),
        c("tapón 40×40", "Tapón plástico a presión 40×40", nPostes * 2, "u", "Uno en cada punta de cada poste.", nPostes * 2),
        c("tapón 20×20", "Tapón plástico a presión 20×20", nBrazos, "u", "Uno en la punta de cada brazo.", nBrazos),
        c("taladro", "Taladro con percusión que se pueda apagar", 1, "u", "Si no tienes, pídelo prestado."),
        c("broca de 6", "Broca de pared de 6 mm", 1, "u", "Para saber de qué es la pared."),
        c("broca de 8", "Broca de pared de 8 mm", 1, "u", "Para los tacos."),
        c("broca de 3", "Broca de 3 mm", 1, "u", "Agujero guía en las tablas."),
        c("punta con extensión", "Punta Phillips o Torx (la de tus tornillos) con extensión de 6 cm o más", 1, "u", "Tiene que pasar por un agujero de 14 mm."),
        c("destornillador", "Destornillador de mano", 1, "u", "Para reapretar sin quitar las tablas."),
        c("nivel", "Nivel", 1, "u", "Para la línea, los postes y las tablas."),
        c("metro", "Metro (cinta de medir)", 1, "u", "Para marcar."),
        c("lápiz", "Lápiz", 1, "u", "Para marcar."),
        c("cinta de papel", "Cinta de papel", 1, "rollo", "Para marcar el hondo en las brocas."),
      ],
      soldador: [
        ...barras.map(b => c(b.tubo, `Tubo de acero ${b.tubo} mm, barra de 6 m`, b.barras, "barra",
          `De una barra sobran ${cm(sobras[b.tubo])} cm: de ahí sale la prueba del brazo.`)),
        c("planchuela", "Planchuela de acero 40 × 3 mm", red(nBrazos * (OREJA + SIERRA) / 1000, 2), "m",
          `${nBrazos} orejas de 4 × 4 cm con un agujero de 6 mm.`),
        c("anticorrosivo", "Pintura anticorrosiva para metal", 1, "tarro chico", "Antes del esmalte."),
        c("esmalte", "Esmalte para metal", 1, "tarro chico", "Color a tu gusto."),
        c("soldador", "Trabajo de soldador: cortar, perforar, soldar y pintar", 1, "trabajo",
          `${nPostes} postes iguales sobre la misma plantilla, más un brazo de prueba.`),
      ],
    };

    // ---- cuentas ----
    const kgTabla = ancho * PROF_TABLA * ESPESOR * DENS_TABLA / 1e9;
    const kgOreja = OREJA * OREJA * E_OREJA * DENS_ACERO / 1e9;
    const kgPoste = LARGO_POSTE / 1000 * KG_M["40×40×2"];
    const kgBrazo = LARGO_BRAZO / 1000 * KG_M["20×20×1,6"] + kgOreja;
    const v = viga(ancho, centros, (CARGA_TABLA + kgTabla) / ancho);
    const porBrazo = Math.max(...v.reacciones);
    const P = Z_BRAZOS.length * (porBrazo + kgBrazo) + kgPoste;   // poste más cargado, las 3 tablas llenas
    const centroTabla = yTabla + PROF_TABLA / 2;
    const hMax = Math.max(...tacos);
    const tiran = tacos.filter(h => hMax - h <= CERCA_DEL_DE_ARRIBA);
    // Gira sobre la punta de abajo del poste; cada taco que tira lo hace en proporción a su altura.
    const afuera = P * (FONDO - centroTabla) * hMax / tiran.reduce((s, h) => s + h * h, 0);
    const abajo = P / tacos.length;
    const luz = Math.max(...centros.slice(1).map((x, i) => x - centros[i]));
    const momento = porBrazo * G * (yPoste - centroTabla);        // N·mm
    const moduloBrazo = (BRAZO ** 4 - (BRAZO - 3.2) ** 4) / 12 / (BRAZO / 2);
    const libreDebajo = Z_BRAZOS[1] - Z_BRAZOS[0] - E_OREJA;      // de una oreja a la punta de arriba de la de abajo
    const huecoBrazo = Math.min(...tacos.map(h => Math.min(...Z_BRAZOS.map(z => Math.max(z - h, h - z - BRAZO)))));
    const cu = (que, valor, limite, unidad) => ({ que, valor: red(valor, 2), limite: red(limite, 2), unidad });
    const cuentas = [
      cu("Taco de arriba: tirón hacia afuera", afuera, PERMITIDO_TACO, "kg"),
      cu("Taco de arriba: peso hacia abajo", abajo, PERMITIDO_TACO, "kg"),
      cu("Taco de arriba: las dos fuerzas juntas", Math.hypot(afuera, abajo), PERMITIDO_TACO, "kg"),
      cu("Tabla: cuánto se hunde al cargarla", v.flecha, luz / 150, "mm"),
      cu("Tabla: cuánto se hunde con los años", v.flecha * ANOS, luz / 150, "mm"),
      cu(`Tabla: cuánto se hunde con los años si pones ${TRAMO[ancho]} kg solo entre dos postes,`, hundeTramo(TRAMO[ancho], luz), luz / 150, "mm"),
      cu("Brazo: fuerza en la soldadura con el poste", momento / 1000, UNION_PERMITIDA, "N·m"),
      cu("Brazo: esfuerzo del tubo", momento / moduloBrazo, ACERO_PERMITIDO, "MPa"),
      cu("Tornillo de la tabla: cuánto entra (que no asome)", TORNILLO_TABLA - E_OREJA, ESPESOR, "mm"),
      cu("Tornillo de pared: cuánto entra en la pared (cabe en el agujero)", TORNILLO_PARED - PARED_POSTE - 1.6, HONDO_TALADRO, "mm"),
      cu("Hondo del poste hasta la cabeza (la extensión llega)", POSTE - PARED_POSTE, PUNTA_EXTENSION, "mm"),
      cu("La arandela pasa por el agujero de adelante", ARANDELA, 14, "mm"),
      cu("Agujero de 14 sin tocar un brazo (su radio entra en el hueco)", 7, huecoBrazo, "mm"),
      cu("Lugar para atornillar las tablas desde abajo", HERRAMIENTA_DEBAJO, libreDebajo, "mm"),
    ];

    // ---- marcas ----
    const marcas = [];
    const m = (pieza, texto) => marcas.push({ pieza, texto });
    m("Pared (la marca el cliente)", `Línea a nivel a ${DESDE_PISO} mm del piso: ahí va la punta de abajo de cada poste.`);
    m("Pared (la marca el cliente)", `Centros de los postes, desde la punta izquierda de las tablas: ${centros.join(", ")} mm.`);
    m("Cada poste", `Agujeros en las dos caras, uno frente al otro y centrados: 14 mm en la de adelante (la de los brazos) y 7 mm en la de atrás (la que toca la pared), a ${tacos.join(", ")} mm desde la punta de abajo.`);
    m("Cada poste", `Cara de abajo de los brazos a ${Z_BRAZOS.join(", ")} mm desde la punta de abajo. Brazo a 90°, centrado, soldado por los 4 lados.`);
    centros.forEach((cx, i) => m(`Poste ${i + 1}`, `Orejas en el costado ${i < nPostes - 1 ? "derecho" : "izquierdo"} de cada brazo (mirando de frente).`));
    m("Cada brazo", `Oreja al ras por arriba, con su centro a ${OREJA_DEL_POSTE} mm del poste (${LARGO_BRAZO - OREJA_DEL_POSTE} mm desde la punta). Agujero de 6 mm en el centro de la oreja.`);
    m("Cada tabla (la perfora el cliente)", `Agujeros guía de 3 mm y 10 mm de hondo, por abajo, a ${yOreja - yTabla} mm del borde de adelante y a ${xTornillos.join(", ")} mm desde la punta izquierda.`);

    // ---- TALLER: lo que ve el soldador antes de la lista (28-12, igual que en el ropero) ----
    const taller = {
      que: `Son ${nPostes} postes separados que van atornillados a una pared. Cada poste es un tubo de ${LARGO_POSTE} mm con ${Z_BRAZOS.length} brazos de ${LARGO_BRAZO} mm que salen hacia adelante. Encima de los brazos, el cliente pone tablas. Mirando de frente, el poste 1 es el de la izquierda. El dibujo muestra ese; las medidas de los ${nPostes} son iguales.`,
      suelda: [
        `En cada poste, sus ${Z_BRAZOS.length} brazos, a 90° y centrados en la cara de adelante, por los 4 lados.`,
        `En cada brazo, su oreja: una plaquita de ${OREJA} × ${OREJA} mm, acostada (paralela al piso), pegada al costado del brazo y al ras por arriba. Por su agujero sube el tornillo que sujeta la tabla. Si queda soldadura por arriba, límala: la tabla tiene que asentar.`,
        nPostes > 1 ? `Lo único que cambia es el lado de las orejas: en ${nPostes === 3 ? "los postes 1 y 2 van a la derecha" : "el poste 1 van a la derecha"} y en el poste ${nPostes} a la izquierda, mirando de frente.` : "",
      ].filter(Boolean),
      suelto: ["Ninguna pieza: cada poste sale entero, pintado y con sus agujeros. Las puntas de los tubos quedan abiertas; el cliente les pone tapones de plástico."],
      pregunta: `Primero haz solo una muestra, con retazos de tu taller: un brazo de ${LARGO_BRAZO} mm soldado a un trozo del mismo tubo del poste. El cliente le cuelga 40 kg a 13 cm del poste. Si el brazo baja o la pared del poste se hunde, no sirve. Si lo harías de otra forma, dilo. El resto se hace cuando el cliente te avise.`,
    };

    // ---- pasos ----
    const paso = (titulo, hacer, comprueba, cuidado) => ({ titulo, hacer, comprueba, cuidado });
    const pasos = [
      paso("Preparar: saber de qué es tu pared", [
        "Golpea con los nudillos donde irían los postes.",
        "En un punto que después tape un poste, taladra con el taladro y la broca de 6, sin percusión.",
        "Polvo rojizo, o gris y firme: es ladrillo u hormigón y puedes seguir.",
      ], "El polvo es de ladrillo u hormigón.", "Polvo blanco (panel de yeso) o tierra café (adobe): aquí no van. Si no sabes, que la vea un albañil. No taladres encima ni debajo de enchufes, ni cerca de llaves de agua."),
      paso("Preparar: probar un taco", [
        "En el mismo lugar, agranda el agujero con la broca de 8 hasta 7 cm de hondo (marca el hondo en la broca con cinta de papel) y mete un taco.",
        "Atornilla un tornillo 6×70 con su arandela sobre un retazo de tubo, usando la punta con extensión.",
      ], "El tornillo aprieta firme y el taco no gira ni se sale.", "En ladrillo hueco, sin percusión. Si el revoque tiene más de 2 cm, no compres todavía: hace falta un tornillo más largo."),
      paso("Armar: probar un brazo", [
        "Pide al soldador que suelde un brazo de prueba (tubo 20×20×1,6) a un trozo de tubo 40×40×2, antes de hacer los demás.",
        "Cuelga 40 kg a 13 cm del poste.",
      ], "No cede ni se hunde la pared del poste.", "Si cede, no se sigue: hay que agregar una diagonal y revisar el diseño."),
      paso("Armar: soldar y pintar los postes", [
        `El soldador corta y perfora según las marcas: ${nPostes} postes y ${nBrazos} brazos de las barras, y ${nBrazos} orejas de planchuela.`,
        "Suelda brazos y orejas sobre la misma plantilla y pinta con anticorrosivo y después esmalte.",
        "Cuando seque, pon a presión un tapón 40×40 en cada punta de los postes y un tapón 20×20 en cada brazo.",
      ], "Los postes, uno junto a otro, tienen brazos y agujeros a la misma altura.", "Las orejas van al ras por arriba: si sobresalen, la tabla no asienta."),
      paso("Fijar a la pared: marcar y taladrar", [
        `Con el metro, el nivel y el lápiz marca la línea a ${cm(DESDE_PISO)} cm del piso y los centros de los postes.`,
        "Presenta cada poste, marca por los agujeros y retíralo.",
        "Con el taladro y la broca de 8 haz agujeros de 7 cm de hondo (cinta de papel como tope) y mete un taco en cada uno.",
      ], `${tacos.length} tacos por poste, todos al ras.`, "La broca de 8 no pasa por el agujero de atrás del poste: taladra con el poste retirado."),
      paso("Fijar a la pared: atornillar los postes", [
        "Mete cada tornillo 6×70 con su arandela por el agujero de 14 de adelante; la cabeza queda dentro, contra la cara de atrás.",
        "Con la punta con extensión pon el de arriba sin apretar, aploma con el nivel y aprieta todos.",
      ], "Cada poste no se mueve y está a plomo.", "No cuelgues nada si un tornillo gira sin apretar."),
      paso("Fijar a la pared: poner las tablas, de arriba hacia abajo", [
        "Apoya la tabla de arriba, marca con el lápiz por las orejas y haz el agujero guía con la broca de 3, 1 cm de hondo (cinta de papel como tope).",
        "Atornilla desde abajo un tornillo 5×16 por oreja. Sigue con la del medio y después la de abajo.",
        "El canto ya viene puesto. Comprueba cada tabla con el nivel.",
      ], "Las tres tablas quedan a nivel y sin juego.", "No uses un tornillo más largo en la tabla: la puede atravesar."),
      paso("Fijar a la pared: cargar de a poco", [
        `Pon como máximo ${CARGA_TABLA} kg en cada tabla, repartidos: entre dos postes, no más de ${TRAMO[ancho]} kg.`,
        "A la semana mira que los postes sigan pegados a la pared y reaprieta con el destornillador.",
      ], "Nada se separó de la pared.", "No sirven para apoyarse, colgarse ni subirse."),
    ];

    const pesoKg = red(nPostes * (kgPoste + Z_BRAZOS.length * kgBrazo) + 3 * kgTabla, 1);
    const cargaTexto = `Máximo ${CARGA_TABLA} kg en cada tabla (${CARGA_TABLA * 3} kg las tres), sin contar la tabla. ` +
      `Repártelos: entre dos postes, no más de ${TRAMO[ancho]} kg.`;
    const avisos = [
      "Todavía no comprar: primero mira de qué es tu pared, prueba un taco y que el soldador pruebe un brazo. Nada de esto está probado.",
      "Solo van en pared de ladrillo (hueco o macizo) u hormigón. No van en panel de yeso ni en adobe.",
      `Máximo ${CARGA_TABLA} kg por tabla.`,
      "La tabla de abajo queda a 142 cm del piso y sale 29,5 cm de la pared: te puedes golpear. No las pongas sobre la cabecera de la cama, junto a la puerta, en un paso ni detrás de una silla.",
      "En la tabla de arriba, nada pesado ni suelto.",
    ];
    faltan.push(
      "De qué es tu pared y cuánto revoque tiene.",
      "Dónde van en tu cuarto y si hay cables o caños ahí. Cuenta 29,5 cm de fondo.",
      "La soldadura del brazo con el poste está sin comprobar (brazo de prueba). El diseño no dice el largo del trozo de poste para probar: lo pone el soldador.",
      "El taco no está comprobado en tu pared, ni que 5 tacos tan juntos no rompan el ladrillo hueco. El diseño no dice cuánto peso usar para probar un taco.",
      "Lugar para atornillar desde abajo: se supuso que el taladro con la punta mide 25 cm. Mide el tuyo.",
      "Falta que un soldador y un revisor aparte miren el diseño.");
    if (nPostes === 3) faltan.push("El diseño no dice hacia qué lado mira la oreja del poste del medio: se puso a la derecha.");
    return { piezas, tubos, barras, tablas, compras, marcas, taller, pasos, cuentas, pesoKg, cargaTexto, avisos, faltan, desdePiso: DESDE_PISO };
  }

  return { despiece };
})();
if (typeof module !== "undefined") module.exports = RepisasMetal;
