/* Motor del escritorio_metal en JavaScript.
   Espejo de software/nucleo/despiece_escritorio_metal.py: si cambia una fórmula acá, cambiarla
   allá en el mismo commit. Lo comprueba software/tests/test_motor_metal.py (mismas cifras).
   Todo en milímetros. Sin pantalla ni 3D: solo cuentas. */
const MotorMetal = (() => {
  const TUBO = 40, KG_POR_METRO_TUBO = 2.39, DENSIDAD_TABLERO = 680, VUELO_TAPA = 20;
  const LUZ_MAX_TAPA = 600, ALTO_NIVELADOR = 15, Z_TRAVESANO_BAJO = 100, Z_LARGUERO_BAJO = 250;
  const OREJA = 40, OREJA_AL_BORDE = 150, LIBRE_BANDEJA = 30, LARGO_BARRA = 6000, CORTE_SIERRA = 3;
  // Cada pata termina en una tapa de planchuela de 3 mm con su tuerca: el tubo nace encima de ella
  const TAPA_PATA = 3, BASE_TUBO = ALTO_NIVELADOR + TAPA_PATA, AGUJERO_GUIA = 3;
  const MATERIAL_TUBO = "Tubo de acero 40×40×2 mm", MATERIAL_OREJA = "Planchuela de acero 3 mm";

  const LIMITES = {
    ancho: { min: 900, max: 2000, tope: "Más ancho, el metal empezaría a ceder en el medio." },
    profundidad: { min: 500, max: 900, tope: "Más fondo, no alcanzarías lo que está atrás." },
    alto: { min: 700, max: 800, tope: "Más alto, escribirías con los hombros levantados." },
    brazoLargo: { min: 900, max: 1400, tope: "Más largo, el metal empezaría a ceder en el medio." },
    brazoFondo: { min: 500, max: 700, tope: "Más fondo, te quitaría lugar para la silla." },
  };
  const ANCHO_MINIMO_CON_BRAZO = 1600;
  const redondear = x => Math.floor(x + 0.5);

  function posicionesTravesanos(ancho) {
    const largo = ancho - 2 * VUELO_TAPA;
    let n = 0;
    while ((largo - (n + 2) * TUBO) / (n + 1) > LUZ_MAX_TAPA) n++;
    const paso = (largo - TUBO) / (n + 1);
    return Array.from({ length: n + 2 }, (_, i) => VUELO_TAPA + redondear(paso * i));
  }

  function barrasNecesarias(largos) {
    const libres = [];
    for (const largo of [...largos].sort((a, b) => b - a)) {
      const i = libres.findIndex(libre => largo <= libre);
      if (i >= 0) libres[i] -= largo + CORTE_SIERRA;
      else libres.push(LARGO_BARRA - largo - CORTE_SIERRA);
    }
    return libres.length;
  }

  function posicionesPasacables(ancho, cantidad, diametro, travesanos) {
    const paso = Math.floor(ancho / (cantidad + 1)), margen = TUBO / 2 + diametro / 2 + 15;
    const salida = [];
    for (let k = 1; k <= cantidad; k++) {
      let cx = paso * k;
      for (const x of travesanos) {
        const centro = x + TUBO / 2;
        if (Math.abs(cx - centro) < margen) { cx = cx < centro ? centro - margen : centro + margen; break; }
      }
      salida.push(cx);
    }
    return salida;
  }

  /* receta: {dimensiones:{ancho,profundidad,alto}, tapa:{tipo}, material:{color}, pasacables:{cantidad,diametro}} */
  function despiece(receta) {
    const { ancho: A, profundidad: P, alto: H } = receta.dimensiones;
    const doble = receta.tapa.tipo === "doble_18", t = doble ? 36 : 18;
    const zMarco = H - t, v = VUELO_TAPA, e = TUBO;
    const largo = A - 2 * v, entre = P - 2 * v - 2 * e;
    const yTras = P - v - e, xDer = A - v - e, zSup = zMarco - e, altoPata = zSup - BASE_TUBO;
    const piezas = [], perforaciones = [];
    const pieza = (nombre, l, a, esp, material, pos, dim) =>
      piezas.push({ nombre, largo: l, ancho: a, espesor: esp, material, pos, dim });
    const tubo = (nombre, l, pos, dim) => pieza(nombre, l, e, e, MATERIAL_TUBO, pos, dim);

    const mat = `Melamina 18mm ${receta.material.color}`;
    if (doble) {
      pieza("Tapa capa inferior (oculta)", A, P, 18, "Aglomerado crudo 18mm", [0, 0, H - 36], [A, P, 18]);
      pieza("Tapa capa superior (visible)", A, P, 18, mat, [0, 0, H - 18], [A, P, 18]);
    } else pieza("Tapa", A, P, 18, mat, [0, 0, H - 18], [A, P, 18]);

    tubo("Larguero superior delantero", largo, [v, v, zSup], [largo, e, e]);
    tubo("Larguero superior trasero", largo, [v, yTras, zSup], [largo, e, e]);
    const xs = posicionesTravesanos(A), ultimo = xs.length - 1;
    xs.forEach((x, i) => tubo(
      i === 0 ? "Travesaño superior (izq)" : i === ultimo ? "Travesaño superior (der)" : `Travesaño intermedio ${i}`,
      entre, [x, v + e, zSup], [e, entre, e]));
    for (const [lado, x] of [["izq", v], ["der", xDer]]) {
      tubo(`Pata delantera (${lado})`, altoPata, [x, v, BASE_TUBO], [e, e, altoPata]);
      tubo(`Pata trasera (${lado})`, altoPata, [x, yTras, BASE_TUBO], [e, e, altoPata]);
      tubo(`Travesaño inferior (${lado})`, entre, [x, v + e, Z_TRAVESANO_BAJO], [e, entre, e]);
    }
    tubo("Larguero inferior trasero", largo - 2 * e, [v + e, yTras, Z_LARGUERO_BAJO], [largo - 2 * e, e, e]);

    const conBandeja = Boolean(receta.bandeja);
    let lb = 0, bandejaInfo = null;
    if (conBandeja) {
      lb = Math.min(1100, (A - 2 * v - 2 * e) - 180);   // 90 mm por lado: ahí van las pestañas de la malla y entra el taladro
      const xb = redondear((A - lb) / 2);
      const posB = [xb, yTras - 150, zSup - 80], dimB = [lb, 190, 80];
      pieza("Bandeja de cables", lb, 310, 1.5, "Chapa de acero 1,5 mm", posB, dimB);
      bandejaInfo = { pos: posB, dim: dimB };
    }

    const baseTapa = doble ? "Tapa capa inferior (oculta)" : "Tapa";
    let orejas = 0;
    const pas = receta.pasacables, yPas = P - v - e - 15 - pas.diametro / 2;
    const xPas = posicionesPasacables(A, pas.cantidad, pas.diametro, xs);
    xs.forEach((x, i) => {
      const xOreja = i === ultimo ? x - OREJA : x + e;
      for (let yc of [OREJA_AL_BORDE, P - OREJA_AL_BORDE]) {
        // Si la plaquita quedaría debajo de un agujero de cables, se corre hacia adelante
        const tapa = xPas.some(cx => Math.hypot(cx - Math.max(xOreja, Math.min(cx, xOreja + OREJA)),
          yPas - Math.max(yc - OREJA / 2, Math.min(yPas, yc + OREJA / 2))) < pas.diametro / 2);
        if (tapa) yc = Math.floor(yPas - pas.diametro / 2 - OREJA / 2 - 5);
        // Sobre la bandeja no entra el destornillador: la plaquita se corre hacia adelante
        if (bandejaInfo && xOreja + OREJA > bandejaInfo.pos[0] - LIBRE_BANDEJA && xOreja < bandejaInfo.pos[0] + lb + LIBRE_BANDEJA)
          yc = Math.min(yc, bandejaInfo.pos[1] - LIBRE_BANDEJA - OREJA / 2);
        pieza(`Oreja de fijación ${++orejas}`, OREJA, OREJA, 3, MATERIAL_OREJA,
              [xOreja, yc - OREJA / 2, zMarco - 3], [OREJA, OREJA, 3]);
        perforaciones.push({ pieza: baseTapa, x: xOreja + OREJA / 2, y: yc, diametro: AGUJERO_GUIA });
      }
    });
    for (const x of xPas)
      perforaciones.push({ pieza: "Tapa", x, y: yPas, diametro: pas.diametro });

    const brazoRec = receta.brazo || null;
    const uniones = [];
    let B = 0, F = 0, brazoInfo = null;
    if (brazoRec) {
      B = brazoRec.largo; F = brazoRec.fondo;
      const esIzq = brazoRec.lado === "izq";
      const x1 = A - F + v, x2 = A - v - e, yF = -B + v, entreB = F - 2 * v - 2 * e;
      const iniPiezasB = piezas.length, iniPerfsB = perforaciones.length;

      // 1. Tapa del brazo
      if (doble) {
        pieza("Brazo: tapa capa inferior (oculta)", B, F, 18, "Aglomerado crudo 18mm", [A - F, -B, H - 36], [F, B, 18]);
        pieza("Brazo: tapa capa superior (visible)", B, F, 18, mat, [A - F, -B, H - 18], [F, B, 18]);
      } else {
        pieza("Brazo: tapa", B, F, 18, mat, [A - F, -B, H - 18], [F, B, 18]);
      }

      // 2. Tubos del brazo (40x40)
      tubo("Brazo: barra larga (lado silla)", B, [x1, yF, zSup], [e, B, e]);
      tubo("Brazo: barra larga (lado pared)", B, [x2, yF, zSup], [e, B, e]);
      const ys = posicionesTravesanos(B + 2 * v).map(y => y - v + yF), ultimoB = ys.length - 1;
      ys.forEach((y, i) => tubo(
        i === 0 ? "Brazo: travesaño de la punta" :
        i === ultimoB ? "Brazo: travesaño de unión" : `Brazo: travesaño intermedio ${i}`,
        entreB, [x1 + e, y, zSup], [entreB, e, e]));
      tubo("Brazo: pata (lado silla)", altoPata, [x1, yF, BASE_TUBO], [e, e, altoPata]);
      tubo("Brazo: pata (lado pared)", altoPata, [x2, yF, BASE_TUBO], [e, e, altoPata]);
      tubo("Brazo: barra baja de la punta", entreB, [x1 + e, yF, 250], [entreB, e, e]);
      tubo("Brazo: soporte de la repisa (lado silla)", 300, [x1, yF + e, 250], [e, 300, e]);
      tubo("Brazo: soporte de la repisa (lado pared)", 300, [x2, yF + e, 250], [e, 300, e]);
      tubo("Brazo: frente de la repisa", entreB, [x1 + e, yF + e + 300 - e, 250], [entreB, e, e]);

      // 3. Repisa
      const repisaPieza = { nombre: "Brazo: repisa", largo: F - 2 * v, ancho: 300, espesor: 18, material: mat,
                            pos: [x1, yF + e, 290], dim: [F - 2 * v, 300, 18] };
      piezas.push(repisaPieza);

      // 4. Orejas del brazo y la repisa
      const baseTapaB = doble ? "Brazo: tapa capa inferior (oculta)" : "Brazo: tapa";
      ys.forEach((y, i) => {
        const yOreja = i === ultimoB ? y - OREJA : y + e;
        for (const xc of [A - F + 150, A - 150]) {
          pieza(`Oreja de fijación ${++orejas}`, OREJA, OREJA, 3, MATERIAL_OREJA,
                [xc - OREJA / 2, yOreja, zMarco - 3], [OREJA, OREJA, 3]);
          perforaciones.push({ pieza: baseTapaB, x: xc, y: yOreja + OREJA / 2, diametro: AGUJERO_GUIA });
        }
      });
      for (const ox of [x1 + e, x2 - 40]) {
        pieza(`Oreja de fijación ${++orejas}`, OREJA, OREJA, 3, MATERIAL_OREJA,
              [ox, yF + e + 110, 287], [40, 40, 3]);
        perforaciones.push({ pieza: "Brazo: repisa", x: ox + 20, y: yF + e + 110 + 20, diametro: AGUJERO_GUIA });
      }

      // 5. Pasacables del brazo
      if (pas.cantidad > 0) {
        const tapaVisB = doble ? "Brazo: tapa capa superior (visible)" : "Brazo: tapa";
        const diam = pas.diametro, xpB = x2 - 15 - diam / 2, margen = e / 2 + diam / 2 + 15;
        let ypB = redondear(-B / 2);
        for (const yb of ys) {
          const centro = yb + e / 2;
          if (Math.abs(ypB - centro) < margen) { ypB = ypB >= centro ? centro + margen : centro - margen; break; }
        }
        perforaciones.push({ pieza: tapaVisB, x: xpB, y: ypB, diametro: diam });
      }

      // 6. Uniones (pernos M8)
      const centrosPpal = xs.map(tx => esIzq ? A - (tx + e / 2) : tx + e / 2);
      const uz = zSup + 20;
      for (let ux of [A - F + 100, A - 100]) {
        for (const c of centrosPpal) {
          if (Math.abs(ux - c) < 45) { ux = c - 45 >= A - F + 75 ? c - 45 : c + 45; break; }
        }
        uniones.push({ x: ux, z: uz });
        perforaciones.push({ pieza: "Larguero superior delantero", x: ux, y: uz, diametro: 13 });
        perforaciones.push({ pieza: "Brazo: travesaño de unión", x: ux, y: uz, diametro: 13 });
      }

      if (esIzq) {
        for (let i = iniPiezasB; i < piezas.length; i++) {
          piezas[i].pos[0] = A - piezas[i].pos[0] - piezas[i].dim[0];
        }
        for (let i = iniPerfsB; i < perforaciones.length; i++) {
          perforaciones[i].x = A - perforaciones[i].x;
        }
        for (const u of uniones) u.x = A - u.x;
      }

      brazoInfo = {
        lado: brazoRec.lado,
        x: esIzq ? 0 : A - F,
        y: -B,
        ancho: F,
        largo: B,
        repisa: { pos: repisaPieza.pos, dim: repisaPieza.dim },
      };
    }

    const largos = piezas.filter(p => p.material === MATERIAL_TUBO).map(p => p.largo);
    const mmTubo = largos.reduce((s, l) => s + l, 0);
    const volTapa = A * P * t + (brazoRec ? B * F * t + (F - 2 * v) * 300 * 18 : 0);
    const libre = { alto: zSup, ancho: xDer - (v + e) };  // hueco para las piernas
    if (brazoRec) libre.brazo = B - 2 * v - e - 300;

    // Cantidades para comprar: mismos códigos y cuentas que "herrajes" en Python.
    // Arandelas: una por plaquita. Tornillo largo donde la madera tiene 36 mm, corto en las tablas de 18
    const patas = brazoRec ? 6 : 4, largos36 = doble ? orejas - (brazoRec ? 2 : 0) : 0;
    const compras = { "H-20": barrasNecesarias(largos), "H-21": orejas, "H-22": orejas,
                      "H-24": patas, "H-25": brazoRec ? 8 : 4, "H-26": 1, "H-27": 1, "H-35": patas };
    if (largos36) compras["H-23"] = largos36;
    if (orejas - largos36) compras["H-33"] = orejas - largos36;
    if (brazoRec) compras["H-34"] = 4;
    const grilla = (a, b) => Math.ceil(a / 300) * Math.ceil(b / 300);
    if (doble) compras["H-04"] = grilla(A, P) + (brazoRec ? grilla(B, F) : 0);
    if (pas.cantidad) compras["H-06"] = pas.cantidad + (brazoRec ? 1 : 0);
    // Tapacanto: el de la tapa cubre todo su espesor; el de la repisa, una sola tabla.
    const cantoTapa = 2 * (A + P) + (brazoRec ? 2 * (B + F) : 0);
    const cantoRepisa = brazoRec ? 2 * (F - 2 * v + 300) : 0;
    compras["H-09"] = Math.ceil((cantoTapa + cantoRepisa) * 1.1 / 1000 * 10) / 10;
    if (brazoRec) compras["H-28"] = 2;
    if (conBandeja) Object.assign(compras, { "H-29": 1, "H-30": 4, "H-31": 1, "H-32": 10 });

    return {
      compras, metrosTubo: Math.round(mmTubo / 100) / 10, cantos: { tapa: cantoTapa, repisa: cantoRepisa },
      piezas, perforaciones, orejas, uniones,
      barras: barrasNecesarias(largos), apoyos: xs.length,
      kgMarco: redondear(mmTubo / 1000 * KG_POR_METRO_TUBO),
      kgTapa: redondear(volTapa / 1e9 * DENSIDAD_TABLERO),
      kgBandeja: conBandeja ? redondear(lb * 310 * 1.5 / 1e9 * 7850) : 0,
      pared: { larga: A, corta: brazoRec ? P + B : P },
      libre,
      brazo: brazoInfo,
      bandeja: bandejaInfo,
      espesorTapa: t,
    };
  }
  return { despiece, LIMITES, ANCHO_MINIMO_CON_BRAZO, MATERIAL_TUBO, MATERIAL_OREJA, ALTO_NIVELADOR, TAPA_PATA, BASE_TUBO, TUBO };
})();
if (typeof module !== "undefined") module.exports = MotorMetal;
