const RoperoMetal = (() => {
  "use strict";

  const FONDO = 600;
  const ALTO_MIN = 1800, ALTO_MAX = 2100;
  const TUBO_MARCO = 40;
  const TUBO_FINO = 20, PARED_FINO = 1.6;
  const ANGULO = 20, E_ANGULO = 3;
  const PLANCHA = 3;
  const ESPESOR = 18, TAPA_TRASERA = 3;
  const PATA_REG = 15, PATA_TAPA = 3, ALTO_PATA = PATA_REG + PATA_TAPA;
  const LUZ_PUERTA = 2, MARCO_Y = 577;
  const BARRA_LARGO = 6000, SIERRA = 3;
  const PLACA_LARGO = 2600, PLACA_ANCHO = 1830;

  const KG_M = { "40×40×2": 2.39, "20×20×1,6": 0.92, "ángulo 20×20×3": 0.88 };
  const DENS_MELAMINA = 680, DENS_FIBRO = 800;
  const E_MELAMINA = 1600, ANOS = 3.25, E_ACERO = 200000, G = 9.81;
  const ACERO_LIM = 115;
  // Agujeros del soldador (cuentas y fuentes: AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md)
  const AG_4 = 5, AG_M8 = 9;                    // tornillo de 4 (el mismo de los refuerzos) y rosca M8
  const PUNTA_ANG = 30, PUNTA_ANG_TABLA = 80;   // ángulos de apoyo: del extremo al primer agujero
  const CABEZA_TAPON = 3;                       // solo para el dibujo: la de verdad se mide en el tapón que se compre
  const U_DENTRO = 20.5, U_PARED = 15;          // asiento de la barra
  const AG_HORQ = 10;                           // de la horquilla: a los bordes

  const MODULOS_POR_ANCHO = {
    2400: [{ M: 1200, tipo: "A", x0: 0 }, { M: 1200, tipo: "B", x0: 1200 }],
    1800: [{ M: 900, tipo: "A", x0: 0 }, { M: 900, tipo: "B", x0: 900 }],
    1500: [{ M: 750, tipo: "A", x0: 0 }, { M: 750, tipo: "B", x0: 750 }],
    1200: [{ M: 1200, tipo: "A", x0: 0 }],
    900: [{ M: 900, tipo: "A", x0: 0 }],
    800: [{ M: 800, tipo: "A", x0: 0 }],
  };

  const red = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
  const num = (v, n = 1) => String(red(v, n)).replace(".", ",");
  const cm = mm => String(red(mm / 10, 1)).replace(".", ",");

  function altoMaximo(techo) {
    const t = techo - 30;
    if (t <= FONDO) return ALTO_MIN;
    const h = Math.floor(Math.sqrt(t * t - FONDO * FONDO) / 10) * 10;
    return Math.max(ALTO_MIN, Math.min(ALTO_MAX, h));
  }

  function barrasDe(largos) {
    const libres = [];
    for (const l of [...largos].sort((a, b) => b - a)) {
      const i = libres.findIndex(s => l + SIERRA <= s);
      if (i >= 0) libres[i] -= l + SIERRA;
      else libres.push(BARRA_LARGO - l - SIERRA);
    }
    return libres;
  }

  // Placas enteras que hacen falta, con la veta a lo largo (sin girar) y 4 mm entre tablas.
  // Prueba varios órdenes de corte siempre iguales y se queda con el que gasta menos.
  const SEPARA_CORTE = 4;
  function placasDe(tablas) {
    const todas = tablas.flatMap(t => Array.from({ length: t.cantidad }, () => [t.largo + SEPARA_CORTE, t.ancho + SEPARA_CORTE]));
    const ordenes = [t => t[0] * t[1], t => t[0], t => t[1], t => t[0] + 2 * t[1], t => t[0] + 4 * t[1], t => 2 * t[0] + t[1]];
    let mejor = Infinity;
    for (const o of ordenes) for (const aLoLargo of [true, false]) for (const justo of [(a, b) => Math.min(a, b), (a, b) => b, (a, b) => a]) {
      const placas = [];
      for (const [w, h] of [...todas].sort((a, b) => o(b) - o(a) || b[0] - a[0])) {
        let elegido = null;
        placas.forEach((libres, n) => libres.forEach((q, i) => {
          if (w > q[0] || h > q[1]) return;
          const v = n * 1e5 + justo(q[0] - w, q[1] - h);
          if (!elegido || v < elegido.v) elegido = { v, n, i };
        }));
        if (!elegido) { placas.push([[PLACA_LARGO + SEPARA_CORTE, PLACA_ANCHO + SEPARA_CORTE]]); elegido = { n: placas.length - 1, i: 0 }; }
        const [L, H] = placas[elegido.n].splice(elegido.i, 1)[0];
        placas[elegido.n].push(...(aLoLargo ? [[L - w, h], [L, H - h]] : [[L - w, H], [w, H - h]]));
      }
      mejor = Math.min(mejor, placas.length);
    }
    return mejor;
  }

  function despiece(medidas) {
    const { ancho, fondo = FONDO, alto = ALTO_MAX } = medidas || {};
    const mods = MODULOS_POR_ANCHO[ancho];
    if (!mods) throw new Error("El diseño solo trae roperos de 240, 180, 150, 120, 90 y 80 cm de ancho.");

    const faltan = [];
    let F = fondo;
    if (fondo !== FONDO) {
      faltan.push(`El diseño tiene 60 cm de fondo (600 mm). Pediste ${fondo} mm y no hay diseño para eso: se dibuja con 600.`);
      F = FONDO;
    }
    let H = alto;
    if (alto < ALTO_MIN || alto > ALTO_MAX) {
      faltan.push(`El alto debe estar entre 180 y 210 cm (1800 a 2100 mm). Pediste ${alto} mm: se ajusta al límite.`);
      H = Math.max(ALTO_MIN, Math.min(ALTO_MAX, alto));
    }

    const piezas = [];
    const poner = (id, nombre, grupo, material, pos, dim, modulo) =>
      piezas.push({ id, nombre, grupo, material, pos, dim, modulo });

    const yFrente = 0;
    const yMarco = ESPESOR + LUZ_PUERTA;
    const yPosteTras = yMarco + MARCO_Y - TUBO_MARCO;
    const yTapa = yMarco + MARCO_Y;

    const largos40 = [];
    const largos20 = [];
    const largosAng = [];
    const tablasMap = new Map();
    const addTabla = (nombre, largo, anchoT, espesor, cantidad, cantos, para) => {
      const key = `${nombre}|${largo}|${anchoT}|${espesor}`;
      if (tablasMap.has(key)) tablasMap.get(key).cantidad += cantidad;
      else tablasMap.set(key, { nombre, largo, ancho: anchoT, espesor, cantidad, cantos, para });
    };

    const nMod = mods.length;
    let totalTornillos48x32 = 0;
    let totalTornillos42x16 = 0;
    let totalTornillos4x16 = 0;
    let totalTornillos4x30 = 0;
    let totalConfirmat = 0;
    let totalBisagras = 0;
    let totalCorrederas = 0;
    let totalTiradores = 0;
    let totalHorquillas = 0;
    let totalAngulosPared = 0;
    let totalTapones40 = 0;
    let totalTapones20 = 0;
    let totalPatas = 0;
    let totalHuecos35 = 0;

    const cuentas = [];
    const cu = (que, valor, limite, unidad) => cuentas.push({ que, valor: red(valor, 2), limite: red(limite, 2), unidad });

    const zCostado = ALTO_PATA + TUBO_MARCO; // 58
    const sRep = (H - 884) / 3;
    const alturasRepisasB = [red(484 + sRep, 1), red(484 + 2 * sRep, 1), H - 400];

    mods.forEach((modInfo, idx) => {
      const mNum = idx + 1;
      const modName = `módulo ${mNum} (${modInfo.tipo}, ${modInfo.M} mm)`;
      const M = modInfo.M;
      const x0 = modInfo.x0;
      const x1 = x0 + M;

      const hPoste = H - ALTO_PATA;
      const lRielLargo = M - 2 * TUBO_MARCO;
      const lRielCorto = MARCO_Y - 2 * TUBO_MARCO;

      const postesXY = [
        ["delantero izq", x0, yMarco],
        ["delantero der", x1 - TUBO_MARCO, yMarco],
        ["trasero izq", x0, yPosteTras],
        ["trasero der", x1 - TUBO_MARCO, yPosteTras],
      ];
      postesXY.forEach(([lbl, px, py], pIdx) => {
        poner(`poste_${mNum}_${pIdx + 1}`, `Poste ${lbl}`, "marco", "metal", [px, py, ALTO_PATA], [TUBO_MARCO, TUBO_MARCO, hPoste], modName);
        largos40.push(hPoste);
        poner(`pata_${mNum}_${pIdx + 1}`, `Pata regulable (${lbl})`, "herrajes", "herraje", [px + 4, py + 4, 0], [32, 32, PATA_REG], modName);
        poner(`tapaPata_${mNum}_${pIdx + 1}`, `Tapa de planchuela con tuerca M8 (${lbl})`, "marco", "metal", [px, py, PATA_REG], [TUBO_MARCO, TUBO_MARCO, PATA_TAPA], modName);
        poner(`tapon40_${mNum}_${pIdx + 1}`, `Tapón 40×40 (${lbl})`, "herrajes", "herraje", [px, py, H - 3], [TUBO_MARCO, TUBO_MARCO, 3], modName);
        totalPatas++;
        totalTapones40++;
      });

      [
        ["abajo frente", yMarco, ALTO_PATA],
        ["abajo atrás", yPosteTras, ALTO_PATA],
        ["arriba frente", yMarco, H - TUBO_MARCO],
        ["arriba atrás", yPosteTras, H - TUBO_MARCO],
      ].forEach(([lbl, ry, rz], rIdx) => {
        poner(`rielLargo_${mNum}_${rIdx + 1}`, `Riel largo ${lbl}`, "marco", "metal", [x0 + TUBO_MARCO, ry, rz], [lRielLargo, TUBO_MARCO, TUBO_MARCO], modName);
        largos40.push(lRielLargo);
      });

      [
        ["abajo izq", x0, ALTO_PATA],
        ["abajo der", x1 - TUBO_MARCO, ALTO_PATA],
        ["arriba izq", x0, H - TUBO_MARCO],
        ["arriba der", x1 - TUBO_MARCO, H - TUBO_MARCO],
      ].forEach(([lbl, rx, rz], rIdx) => {
        poner(`rielCorto_${mNum}_${rIdx + 1}`, `Riel corto ${lbl}`, "marco", "metal", [rx, yMarco + TUBO_MARCO, rz], [TUBO_MARCO, lRielCorto, TUBO_MARCO], modName);
        largos40.push(lRielCorto);
      });

      [x0 + 150 - 20, x1 - 150 - 20].forEach((ax, aIdx) => {
        poner(`anguloParedH_${mNum}_${aIdx + 1}`, `Ángulo a la pared (ala abajo ${aIdx + 1})`, "herrajes", "metal", [ax, yPosteTras, H], [40, 43, PLANCHA], modName);
        poner(`anguloParedV_${mNum}_${aIdx + 1}`, `Ángulo a la pared (ala vertical ${aIdx + 1})`, "herrajes", "metal", [ax, F - PLANCHA, H], [40, PLANCHA, 60], modName);
        totalAngulosPared++;
        totalTornillos48x32 += 2;
      });

      const hCostado = H - 117;
      poner(`costado_${mNum}_1`, "Costado izquierdo", "tablas", "melamina", [x0 + TUBO_MARCO, yMarco, zCostado], [ESPESOR, MARCO_Y, hCostado], modName);
      poner(`costado_${mNum}_2`, "Costado derecho", "tablas", "melamina", [x1 - TUBO_MARCO - ESPESOR, yMarco, zCostado], [ESPESOR, MARCO_Y, hCostado], modName);
      addTabla("Costado", hCostado, MARCO_Y, ESPESOR, 2, "Canto en frente (1 largo)", "costados");
      totalTornillos48x32 += 16;

      const lTecho = M - 82;
      const zTecho = H - TUBO_MARCO - ESPESOR;
      poner(`techo_${mNum}`, "Techo", "tablas", "melamina", [x0 + TUBO_MARCO + 1, yMarco, zTecho], [lTecho, MARCO_Y, ESPESOR], modName);
      addTabla("Techo", lTecho, MARCO_Y, ESPESOR, 1, "Canto en frente (1 largo)", "techo");
      totalTornillos48x32 += 6;

      poner(`tapaTrasera_${mNum}`, "Tapa trasera", "tablas", "fibrofacil", [x0, yTapa, ALTO_PATA], [M, TAPA_TRASERA, hPoste], modName);
      addTabla("Tapa trasera (fibrofácil 3 mm)", hPoste, M, TAPA_TRASERA, 1, "Sin canto", "tapa trasera");
      const nTapa = Math.ceil(hPoste / 250) * 2 + Math.ceil(M / 250) * 2;
      totalTornillos42x16 += nTapa;

      const lTablaInt = M - 118;
      const lTuboRef = M - 160;
      const xTablaInt = x0 + TUBO_MARCO + ESPESOR + 1;
      const xCostadoIzqInt = x0 + TUBO_MARCO + ESPESOR;
      const xCostadoDerInt = x1 - TUBO_MARCO - ESPESOR;

      const zPiso = 466;
      poner(`pisoRopa_${mNum}`, "Piso de la ropa", "tablas", "melamina", [xTablaInt, yMarco, zPiso], [lTablaInt, MARCO_Y, ESPESOR], modName);
      addTabla("Piso de la ropa", lTablaInt, MARCO_Y, ESPESOR, 1, "Canto en frente (1 largo)", "piso de la ropa");

      poner(`angPiso_${mNum}_1`, "Ángulo apoyo piso izq", "herrajes", "metal", [xCostadoIzqInt, 60, zPiso - ANGULO], [ANGULO, 500, ANGULO], modName);
      poner(`angPiso_${mNum}_2`, "Ángulo apoyo piso der", "herrajes", "metal", [xCostadoDerInt - ANGULO, 60, zPiso - ANGULO], [ANGULO, 500, ANGULO], modName);
      largosAng.push(500, 500);
      totalTornillos4x16 += 2 * (3 + 2);

      const yCentroPiso = yMarco + MARCO_Y / 2;
      poner(`refPiso_${mNum}`, "Tubo refuerzo piso de la ropa", "marco", "metal", [x0 + 80, yCentroPiso - TUBO_FINO / 2, zPiso - TUBO_FINO], [lTuboRef, TUBO_FINO, TUBO_FINO], modName);
      largos20.push(lTuboRef);
      const nTornRef = Math.max(2, Math.ceil((lTuboRef - 80) / 250) + 1);
      totalTornillos4x16 += nTornRef;

      const zTopRepisas = modInfo.tipo === "A" ? [H - 400] : alturasRepisasB;
      const yRep = yMarco + 70;
      const profRep = 500;
      zTopRepisas.forEach((zTop, rIdx) => {
        const zR = zTop - ESPESOR;
        poner(`repisa_${mNum}_${rIdx + 1}`, `Repisa ${rIdx + 1}`, "tablas", "melamina", [xTablaInt, yRep, zR], [lTablaInt, profRep, ESPESOR], modName);
        addTabla("Repisa", lTablaInt, profRep, ESPESOR, 1, "Canto en frente (1 largo)", "repisas");

        poner(`angRep_${mNum}_${rIdx + 1}_1`, `Ángulo repisa ${rIdx + 1} izq`, "herrajes", "metal", [xCostadoIzqInt, 110, zR - ANGULO], [ANGULO, 460, ANGULO], modName);
        poner(`angRep_${mNum}_${rIdx + 1}_2`, `Ángulo repisa ${rIdx + 1} der`, "herrajes", "metal", [xCostadoDerInt - ANGULO, 110, zR - ANGULO], [ANGULO, 460, ANGULO], modName);
        largosAng.push(460, 460);
        totalTornillos4x16 += 2 * (3 + 2);

        {   // TUBO_EN_TODAS: también en 750, sola se hunde 4,45 mm con los años y el tope es 4,21
          const yCentroRep = yRep + profRep / 2;
          poner(`refRep_${mNum}_${rIdx + 1}`, `Tubo refuerzo repisa ${rIdx + 1}`, "marco", "metal", [x0 + 80, yCentroRep - TUBO_FINO / 2, zR - TUBO_FINO], [lTuboRef, TUBO_FINO, TUBO_FINO], modName);
          largos20.push(lTuboRef);
          totalTornillos4x16 += nTornRef;
        }
      });

      if (modInfo.tipo === "A") {
        const lBarra = M - 124;   // de punta a punta CON sus dos tapones: entre las horquillas hay M - 122
        const zBarra = H - 500 - TUBO_FINO / 2; // H - 510..H - 490, eje en H - 500
        const yBarra = 300 - TUBO_FINO / 2;
        poner(`barra_${mNum}`, "Barra de colgar", "marco", "metal", [x0 + 62 + CABEZA_TAPON, yBarra, zBarra], [lBarra - 2 * CABEZA_TAPON, TUBO_FINO, TUBO_FINO], modName);
        largos20.push(lBarra);
        poner(`tapon20_${mNum}_1`, "Tapón 20×20 barra izq", "herrajes", "herraje", [x0 + 62, yBarra, zBarra], [CABEZA_TAPON, TUBO_FINO, TUBO_FINO], modName);
        poner(`tapon20_${mNum}_2`, "Tapón 20×20 barra der", "herrajes", "herraje", [x1 - 62 - CABEZA_TAPON, yBarra, zBarra], [CABEZA_TAPON, TUBO_FINO, TUBO_FINO], modName);
        totalTapones20 += 2;

        // Horquillas de z = H - 520 a H - 460 (22 mm libres debajo del ángulo de la repisa alta; así la percha pasa bajo el tubo)
        poner(`horquilla_${mNum}_1`, "Horquilla izq", "herrajes", "metal", [xCostadoIzqInt, 280, H - 520], [PLANCHA, 40, 60], modName);
        poner(`horquillaAsiento_${mNum}_1`, "Asiento horquilla izq", "herrajes", "metal", [xCostadoIzqInt + PLANCHA, 287, zBarra - PLANCHA], [20, 26, PLANCHA], modName);
        poner(`horquilla_${mNum}_2`, "Horquilla der", "herrajes", "metal", [xCostadoDerInt - PLANCHA, 280, H - 520], [PLANCHA, 40, 60], modName);
        poner(`horquillaAsiento_${mNum}_2`, "Asiento horquilla der", "herrajes", "metal", [xCostadoDerInt - PLANCHA - 20, 287, zBarra - PLANCHA], [20, 26, PLANCHA], modName);
        totalHorquillas += 2;
        totalTornillos4x16 += 4;
      }

      const lFrenteCaj = M - 84;
      const lFondoCaj = M - 142;
      const lFrenteAtCaja = M - 178;
      const zCajas = [65, 270];
      const zFrentes = [30, 253];
      const zCorrederas = [145 - 23, 350 - 23];

      addTabla("Frente de cajón", lFrenteCaj, 220, ESPESOR, 2, "Canto en los 4 lados", "cajones");
      addTabla("Lado de caja de cajón", 500, 142, ESPESOR, 4, "Canto arriba (1 largo)", "cajones");
      addTabla("Frente y atrás de caja", lFrenteAtCaja, 142, ESPESOR, 4, "Canto arriba (1 largo)", "cajones");
      addTabla("Fondo de cajón", lFondoCaj, 500, ESPESOR, 2, "Sin canto", "cajones");

      [0, 1].forEach(cIdx => {
        const cNum = cIdx + 1;
        const zC = zCajas[cIdx];
        const zF = zFrentes[cIdx];
        const xCaja = x0 + 71;

        poner(`frenteCajon_${mNum}_${cNum}`, `Frente cajón ${cNum}`, "cajones", "melamina", [x0 + 42, yFrente, zF], [lFrenteCaj, ESPESOR, 220], modName);
        poner(`fondoCaja_${mNum}_${cNum}`, `Fondo caja cajón ${cNum}`, "cajones", "melamina", [xCaja, 18, zC], [lFondoCaj, 500, ESPESOR], modName);
        poner(`ladoCajaIzq_${mNum}_${cNum}`, `Lado izq caja cajón ${cNum}`, "cajones", "melamina", [xCaja, 18, zC + ESPESOR], [ESPESOR, 500, 142], modName);
        poner(`ladoCajaDer_${mNum}_${cNum}`, `Lado der caja cajón ${cNum}`, "cajones", "melamina", [xCaja + lFondoCaj - ESPESOR, 18, zC + ESPESOR], [ESPESOR, 500, 142], modName);
        poner(`frenteCaja_${mNum}_${cNum}`, `Frente caja cajón ${cNum}`, "cajones", "melamina", [xCaja + ESPESOR, 18, zC + ESPESOR], [lFrenteAtCaja, ESPESOR, 142], modName);
        poner(`atrasCaja_${mNum}_${cNum}`, `Atrás caja cajón ${cNum}`, "cajones", "melamina", [xCaja + ESPESOR, 500, zC + ESPESOR], [lFrenteAtCaja, ESPESOR, 142], modName);

        poner(`correderaIzq_${mNum}_${cNum}`, `Corredera izq cajón ${cNum}`, "herrajes", "herraje", [xCostadoIzqInt, yMarco, zCorrederas[cIdx]], [13, 500, 46], modName);
        poner(`correderaDer_${mNum}_${cNum}`, `Corredera der cajón ${cNum}`, "herrajes", "herraje", [xCostadoDerInt - 13, yMarco, zCorrederas[cIdx]], [13, 500, 46], modName);
        totalCorrederas++;
        totalTornillos4x16 += 12;
        totalTornillos4x30 += 6;
        totalConfirmat += 16;

        const zTir = zF + 110 - 6;
        if (M === 1200) {
          poner(`tiradorCaj_${mNum}_${cNum}_1`, `Tirador izq cajón ${cNum}`, "herrajes", "herraje", [x0 + 42 + lFrenteCaj * 0.25 - 80, -28, zTir], [160, 28, 12], modName);
          poner(`tiradorCaj_${mNum}_${cNum}_2`, `Tirador der cajón ${cNum}`, "herrajes", "herraje", [x0 + 42 + lFrenteCaj * 0.75 - 80, -28, zTir], [160, 28, 12], modName);
          totalTiradores += 2;
        } else {
          poner(`tiradorCaj_${mNum}_${cNum}`, `Tirador cajón ${cNum}`, "herrajes", "herraje", [x0 + M / 2 - 80, -28, zTir], [160, 28, 12], modName);
          totalTiradores += 1;
        }
      });

      const hPuerta = H - 496;
      const aPuerta = (M - 88) / 2;
      const zPuerta = 476;
      const xPuertaIzq = x0 + 42;
      const xPuertaDer = x0 + 42 + aPuerta + 4;

      poner(`puerta_${mNum}_1`, "Puerta izquierda", "puertas", "melamina", [xPuertaIzq, yFrente, zPuerta], [aPuerta, ESPESOR, hPuerta], modName);
      poner(`puerta_${mNum}_2`, "Puerta derecha", "puertas", "melamina", [xPuertaDer, yFrente, zPuerta], [aPuerta, ESPESOR, hPuerta], modName);
      addTabla("Puerta", hPuerta, aPuerta, ESPESOR, 2, "Canto en los 4 lados", "puertas");

      const zBisagras = [zPuerta + 100, zPuerta + hPuerta / 2, zPuerta + hPuerta - 100];
      zBisagras.forEach((zB, bIdx) => {
        poner(`cazoletaIzq_${mNum}_${bIdx + 1}`, `Cazoleta bisagra izq ${bIdx + 1}`, "herrajes", "herraje", [xPuertaIzq + 4, 5, zB - 17.5], [35, 13, 35], modName);
        poner(`baseBisagraIzq_${mNum}_${bIdx + 1}`, `Base bisagra izq ${bIdx + 1}`, "herrajes", "herraje", [xCostadoIzqInt, 25, zB - 25], [10, 60, 50], modName);
        poner(`cazoletaDer_${mNum}_${bIdx + 1}`, `Cazoleta bisagra der ${bIdx + 1}`, "herrajes", "herraje", [xPuertaDer + aPuerta - 39, 5, zB - 17.5], [35, 13, 35], modName);
        poner(`baseBisagraDer_${mNum}_${bIdx + 1}`, `Base bisagra der ${bIdx + 1}`, "herrajes", "herraje", [xCostadoDerInt - 10, 25, zB - 25], [10, 60, 50], modName);
        totalBisagras += 2;
        totalTornillos4x16 += 8;
      });

      const zTirPuerta = 980;
      poner(`tiradorPta_${mNum}_1`, "Tirador puerta izq", "herrajes", "herraje", [xPuertaIzq + aPuerta - 40 - 12, -28, zTirPuerta], [12, 28, 160], modName);
      poner(`tiradorPta_${mNum}_2`, "Tirador puerta der", "herrajes", "herraje", [xPuertaDer + 40, -28, zTirPuerta], [12, 28, 160], modName);
      totalTiradores += 2;

      const L_est = M - 118;
      const EI_mel = (E_MELAMINA / ANOS) * (profRep * ESPESOR ** 3 / 12);
      const EI_piso = (E_MELAMINA / ANOS) * (MARCO_Y * ESPESOR ** 3 / 12);
      const I_tubo = (TUBO_FINO ** 4 - (TUBO_FINO - 2 * PARED_FINO) ** 4) / 12;
      const EI_tubo = E_ACERO * I_tubo;

      const kgRepTabla = (L_est * profRep * ESPESOR / 1e9) * DENS_MELAMINA;
      const kgPisoTabla = (L_est * MARCO_Y * ESPESOR / 1e9) * DENS_MELAMINA;
      const kgTuboRef = (lTuboRef / 1000) * KG_M["20×20×1,6"];

      const qRep = ((20 * (L_est / 1000) + kgRepTabla + kgTuboRef) * G) / L_est;
      const EI_repTotal = EI_mel + EI_tubo;
      const flechaRep = (5 * qRep * L_est ** 4) / (384 * EI_repTotal);
      cu(`Módulo ${mNum} (${M} mm): flecha de la repisa con los años`, flechaRep, L_est / 150, "mm");

      const qPiso = ((40 + kgPisoTabla + kgTuboRef) * G) / L_est;
      // Tornillos 4×16 (13 mm dentro de la melamina). Corte: Eurocódigo 5, placa fina, carga larga.
      // Tirón: 500 N por tornillo es SUPUESTO y prudente; lo confirma la prueba con retazo.
      const CORTE = 153, TIRON = 115;   // N permitidos, ya con márgenes
      const uso4x16 = (kg, tornillos, sale, brazo, tiran) => { const n = kg * G; return 100 * Math.hypot(n / tornillos / CORTE, n * sale / brazo / tiran / TIRON); };
      cu(`Módulo ${mNum} (${M} mm): tornillos 4 × 16 del ángulo que lleva el piso de la ropa`, uso4x16((40 + kgPisoTabla + kgTuboRef) / 2, 3, ANGULO / 2, ANGULO / 2, 3), 100, "%");
      const flechaPiso = (5 * qPiso * L_est ** 4) / (384 * (EI_piso + EI_tubo));
      cu(`Módulo ${mNum} (${M} mm): flecha del piso de la ropa con 40 kg y años`, flechaPiso, L_est / 150, "mm");

      if (modInfo.tipo === "A") {
        const L_bar = M - 124;
        cu(`Módulo ${mNum} (${M} mm): tornillos 4 × 16 de cada horquilla`, uso4x16((25 + KG_M["20×20×1,6"]) * L_bar / 1000 / 2, 2, 13, 60 - AG_HORQ, 2), 100, "%");
        const qBar = ((25 + KG_M["20×20×1,6"]) * G) / 1000;
        const flechaBar = (5 * qBar * L_bar ** 4) / (384 * EI_tubo);
        const momentoBar = (qBar * L_bar ** 2) / 8;
        const esfuerzoBar = momentoBar / (I_tubo / (TUBO_FINO / 2));
        cu(`Módulo ${mNum} (${M} mm): flecha de la barra de colgar`, flechaBar, L_bar / 300, "mm");
        cu(`Módulo ${mNum} (${M} mm): esfuerzo de la barra de colgar`, esfuerzoBar, ACERO_LIM, "MPa");
      }

      const kgPuerta = (hPuerta * aPuerta / 1e6) * 12.5;
      cu(`Módulo ${mNum} (${M} mm): peso de cada puerta (3 bisagras)`, kgPuerta, 12, "kg");
      cu(`Módulo ${mNum} (${M} mm): ancho de cada puerta`, aPuerta, 600, "mm");
    });

    let totalPernos = 0;
    if (nMod === 2) {
      const xUnion = mods[0].M;
      const zPernos = [250, 1000, H - 250];
      [
        ["adelante", yMarco + TUBO_MARCO / 2],
        ["atrás", yPosteTras + TUBO_MARCO / 2],
      ].forEach(([lbl, py]) => {
        zPernos.forEach((zp, pIdx) => {
          poner(`perno_${lbl}_${pIdx + 1}`, `Perno M8×90 (${lbl} ${pIdx + 1})`, "herrajes", "herraje", [xUnion - 45, py - 4, zp - 4], [90, 8, 8], "unión");
          totalPernos++;
        });
      });
      totalHuecos35 = 12;
    }

    cu("Cada ángulo a la pared, si alguien tira de un módulo con 20 kg desde arriba", 10, 12.5, "kg");
    cu("Tornillo de 4 × 16 mm en ángulo (entra en melamina de 18 mm)", 16 - E_ANGULO, ESPESOR, "mm");
    cu("Tornillo de 4 × 30 mm en frente de cajón (entra en doble tabla de 36 mm)", 30, ESPESOR * 2, "mm");

    const esBarra = l => mods.some(m => m.tipo === "A" && l === m.M - 124);
    const resumenTubo = (tubo, largos, para) => {
      const grupos = new Map();
      for (const l of largos) grupos.set(l, (grupos.get(l) || 0) + 1);
      return [...grupos.entries()].map(([largo, cantidad]) => ({ tubo, largo, cantidad, para: para(largo), ...(tubo === "20×20×1,6" && esBarra(largo) ? { conTapones: true } : {}) }));
    };

    const tubos = [
      ...resumenTubo("40×40×2", largos40, l => l === H - ALTO_PATA ? "postes, parados" : l === MARCO_Y - 2 * TUBO_MARCO ? "rieles cortos, del poste de adelante al de atrás" : "rieles largos, entre los postes de izquierda y derecha"),
      ...resumenTubo("20×20×1,6", largos20, l => esBarra(l) ? "barra de colgar: se corta según el tapón; mira «Qué se entrega suelto»" : "refuerzos de las tablas: se entregan sueltos"),
      ...resumenTubo("ángulo 20×20×3", largosAng, l => l === 500 ? "apoyo del piso de la ropa: se entregan sueltos" : "apoyo de las repisas: se entregan sueltos"),
    ];

    const barras = [
      { tubo: "40×40×2", larg: largos40 },
      { tubo: "20×20×1,6", larg: largos20 },
      { tubo: "ángulo 20×20×3", larg: largosAng },
    ].filter(x => x.larg.length > 0).map(x => {
      const b = barrasDe(x.larg);
      return { tubo: x.tubo, barras: b.length, metros: red(b.length * BARRA_LARGO / 1000, 1) };
    });

    const tablas = [...tablasMap.values()];

    const c = (clave, nombre, cantidad, unidad, detalle) => ({ clave, nombre, cantidad, unidad, detalle });
    const areaMelamina = tablas.filter(t => t.espesor === ESPESOR).reduce((s, t) => s + t.largo * t.ancho * t.cantidad / 1e6, 0);
    const areaFibro = tablas.filter(t => t.espesor === TAPA_TRASERA).reduce((s, t) => s + t.largo * t.ancho * t.cantidad / 1e6, 0);

    const madereraTablas = tablas.map((t, i) =>
      c(`mad_tabla_${i + 1}`,
        `${t.nombre} de ${t.largo} × ${t.ancho} × ${t.espesor} mm`,
        t.cantidad,
        "u",
        `${t.cantos}. Para ${t.para}. Entra en placa de ${PLACA_LARGO} × ${PLACA_ANCHO} mm.`)
    );
    const nPlacas = placasDe(tablas.filter(t => t.espesor === ESPESOR));
    const nPlacasFibro = placasDe(tablas.filter(t => t.espesor === TAPA_TRASERA));
    const clavesTablas = [...madereraTablas.map(x => x.clave), "mad_placas", "mad_placas_fibro"];

    const metrosPlanchuela = red(
      (totalPatas * (40 + SIERRA) + totalHorquillas * (120 + SIERRA) + totalAngulosPared * (103 + SIERRA)) / 1000,
      2
    );

    // Centros de los huecos, medidos sobre el costado y los pernos de verdad.
    const costadoRef = piezas.find(p => p.id === "costado_1_2");
    const pernoY = lbl => { const p = piezas.find(q => q.id === `perno_${lbl}_1`); return p ? p.pos[1] + p.dim[1] / 2 : 0; };
    const huecoAdelante = red(pernoY("adelante") - costadoRef.pos[1], 1);
    const huecoAtras = red(costadoRef.pos[1] + costadoRef.dim[1] - pernoY("atrás"), 1);

    // Lugar de los tornillos que pone el cliente (15_AGUJEROS_DEL_SOLDADOR.md)
    const tornillos = {
      esquina: [ESPESOR + 40, ESPESOR + 142 - 40],      // desde abajo de la caja: 40 a cada punta del lado
      fondoLado: [40, 250, 460],                        // desde el frente de la caja
      frenteAlto: [45, 97], frentePunta: 60,            // por dentro de la caja: desde el fondo y desde la esquina
      techo: { punta: 60, borde: TUBO_MARCO / 2 },      // al centro del riel de 40
    };
    const puertaUno = piezas.find(p => p.id === "puerta_1_1"), cazo = piezas.find(p => p.id === "cazoletaIzq_1_1");
    const alturasCazo = piezas.filter(p => p.id.startsWith("cazoletaIzq_1_")).map(p => Math.round(p.pos[2] + p.dim[2] / 2 - puertaUno.pos[2]));

    const compras = {
      maderera: [
        ...madereraTablas,
        c("mad_placas", `Placas enteras de melamina de 18 mm (${PLACA_LARGO} × ${PLACA_ANCHO} mm)`, nPlacas, "u",
          "De aquí salen todas las tablas de 18 mm de esta lista, con la veta a lo largo. Pide el precio por placas, no por metro cuadrado, y que la maderera confirme el número con su plano de corte."),
        c("mad_placas_fibro", `Placas enteras de fibrofácil de 3 mm (${PLACA_LARGO} × ${PLACA_ANCHO} mm)`, nPlacasFibro, "u",
          "De aquí sale todo el fibrofácil de 3 mm de esta lista (la tapa trasera). Pide que la maderera confirme el número según la medida de placa que trabaje."),
        c("mad_canto", "Canto PVC pegado en los bordes visibles", 1, "servicio",
          `Lo pega la maderera según el detalle de cada tabla (total ${num(areaMelamina, 1)} m² de melamina 18 mm y ${num(areaFibro, 1)} m² de fibrofácil 3 mm).`),
        c("mad_cazoleta", "Hueco Ø35 mm para bisagra en las puertas", totalBisagras, "u",
          `3 en cada puerta, por la cara de adentro. Centro a ${red(cazo.pos[0] + 17.5 - puertaUno.pos[0], 1).toString().replace(".", ",")} mm del borde donde va la bisagra, y a ${alturasCazo.join(", ")} mm desde abajo de la puerta. Hondura: la que pida la bisagra que compres (${cazo.dim[1]} mm en el dibujo). Una puerta es espejo de la otra. Lleva una bisagra a la maderera.`),
        ...(totalHuecos35 > 0 ? [
          c("mad_hueco", "Mecanizado de hueco Ø35 × 10 mm en costados del medio", totalHuecos35, "u",
            `Solo en los dos costados que quedan juntos en el medio, por la cara que mira al otro módulo. 6 en cada uno, a 192, 942 y ${H - 308} mm desde abajo: tres con el centro a ${huecoAdelante} mm del borde de adelante y tres a ${huecoAtras} mm del borde de atrás. Son para la cabeza y la tuerca de los pernos.`),
        ] : []),
      ],
      ferreteria: [
        c("fer_pata", "Pata regulable con rosca M8 de 15 mm", totalPatas, "u", "4 por módulo."),
        c("fer_tapon40", "Tapón plástico 40×40 mm", totalTapones40, "u", "Uno en la punta superior de cada poste."),
        c("fer_tapon20", "Tapón plástico 20×20 mm", totalTapones20, "u", "Uno en cada punta de la barra de colgar. Cómpralos antes de cortar la barra y dale uno al soldador: el largo se saca midiendo su cabeza."),
        c("fer_bisagra", "Bisagra cazoleta Ø35 mm recta (codo 0) con base", totalBisagras, "u", "3 por puerta; con su base y el tornillo de ajuste."),
        c("fer_corredera", "Corredera telescópica de 500 mm (extensión total)", totalCorrederas, "par", "1 par por cajón; verificar que mida 12,7 a 13 mm de espesor."),
        c("fer_tirador", "Tirador de 160 mm con sus tornillos M4 × 25", totalTiradores, "u", mods.some(m => m.M === 1200) ? "1 por puerta y 2 por cajón. Con sus tornillos M4 × 25 mm, para tabla de 18 mm." : "1 por puerta y 1 por cajón. Con sus tornillos M4 × 25 mm, para tabla de 18 mm."),
        c("fer_tornillo48x32", "Tornillo autoperforante avellanado 4,8 × 32 mm", totalTornillos48x32, "u", "Costados, techo y ángulos a la pared. Pide que tengan punta de broca: así entran solos en el tubo de 2 mm."),
        c("fer_tornillo42x16", "Tornillo autoperforante 4,2 × 16 mm", totalTornillos42x16, "u", "Cabeza ancha (lenteja o arandelada) y punta de broca. Tapa trasera, cada 25 cm."),
        c("fer_tornillo4x16", "Tornillo para madera 4 × 16 mm", totalTornillos4x16, "u", "Cabeza plana avellanada. Ángulos de apoyo, tubos de refuerzo, bisagras, correderas y horquillas."),
        c("fer_tornillo4x30", "Tornillo para madera 4 × 30 mm", totalTornillos4x30, "u", "Cabeza plana avellanada. Frentes de cajón, desde adentro."),
        c("fer_confirmat", "Tornillo confirmat 7 × 50 mm", totalConfirmat, "u", "Cajas de cajón (esquinas y fondo). Con una broca común la tabla se revienta: usa su broca escalonada."),
        c("fer_broca25", "Broca de 2,5 mm para madera", 1, "u", "Agujero guía de los tornillos de 4 mm. Pruébala en un retazo."),
        c("fer_broca5", "Broca de 5 mm", 1, "u", "Paso de los tornillos de 4,8 por la tabla, de los de 4 × 30 por la caja y de los del tirador."),
        c("fer_broca12", "Broca de 12 mm para madera", 1, "u", "Lugar para las cabezas de los tornillos del tirador."),
        c("fer_broca_conf", "Broca escalonada para confirmat 7 × 50", 1, "u", "Hace de una vez el agujero fino, el ancho y el de la cabeza. Pide la del mismo tornillo que compres."),
        c("fer_broca_pared", "Broca de 8 mm para pared", 1, "u", "Para el taco de 8 × 40."),
        c("fer_taco", "Taco de nylon 8 × 40 mm y tornillo 6 × 70 mm con arandela de 18 mm", totalAngulosPared, "u", "2 por módulo. Para ladrillo u hormigón. Si tu pared es de yeso o adobe, no los compres: pregunta antes."),
        ...(totalPernos > 0 ? [
          c("fer_perno", "Perno M8 × 90 mm con tuerca M8 común, arandela plana 1,6 mm y fijador de roscas", totalPernos, "juego",
            "Une los dos módulos. Lleva las tuercas al soldador: van soldadas a los postes del medio. Llévale también 1 perno (para soldarlas derechas), 1 pata regulable y 1 tornillo 4 × 16 (para sus pruebas); después te los devuelve."),
        ] : []),
      ],
      soldador: [
        ...barras.map((b, i) =>
          c(`sol_barra_${i + 1}`, `Perfil de acero ${b.tubo} mm (barras de 6 m)`, b.barras, "barra", `Total ${num(b.metros, 1)} m.`)
        ),
        c("sol_planchuela", "Planchuela de acero 40 × 3 mm", metrosPlanchuela, "m",
          `${totalPatas} tapas de 40 mm con agujero al centro, ${totalHorquillas} horquillas de 60 mm con asiento en U y ${totalAngulosPared} ángulos a la pared de 103 mm doblados en L: 43 mm abajo, con 2 agujeros de 5, y 60 mm hacia arriba, con 1 agujero de 9 mm a 30 mm de la punta. El total ya cuenta los asientos en U y lo que se come la sierra.`),
        ...(totalPernos > 0 ? [
          c("sol_casquillo", "Casquillo: tubito redondo de acero de 12,7 mm por fuera, pared 1,5 mm y 40 mm de largo", totalPernos * 2, "u",
            "Uno por agujero de los postes del medio. Pasa de lado a lado y se suelda al ras en las dos caras, para que el poste no se aplaste al apretar. Si no hay, otro de 9 a 10 mm por dentro."),
        ] : []),
        c("sol_tuerca_pata", "Tuerca M8 para las tapas de los postes", totalPatas, "u",
          "Una por tapa, soldada por dentro. Las pone el soldador. Ahí se enrosca la pata regulable."),
        c("sol_trabajo", "Trabajo de soldador (corte, perforado, soldado y pintura)", 1, "trabajo",
          "Armar plano, puntear, medir diagonales y pintar con anticorrosivo y esmalte negro mate (unos 5 m² por mano). Anota abajo si la pintura va en tu precio o la compra el cliente, y cuánta." + (totalPernos > 0 ? ` Incluye soldar otras ${totalPernos} tuercas M8 en los postes del medio: esas las entrega el cliente.` : "")),
      ],
    };

    const clavesBarras = compras.soldador.filter(x => x.clave.startsWith("sol_barra_")).map(x => x.clave);

    // ---- MARCAS (alturas desde abajo del costado = 58 mm del piso; postes desde el piso) ----
    const repMarcas = mods.some(m => m.tipo === "B")
      ? `${alturasRepisasB.map(z => Math.round(z - 18 - 20 - zCostado)).join(", ")} mm`
      : `${H - 438 - zCostado} mm`;

    const notaRep = nMod === 2 ? ` El módulo de la barra (A) lleva solo la de ${H - 438 - zCostado} mm.` : "";

    const lista = xs => `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`;
    const lRef = mods[0].M - 160, nRef = Math.max(2, Math.ceil((lRef - 80) / 250) + 1);
    const agRef = Array.from({ length: nRef }, (_, i) => Math.round(40 + i * (lRef - 80) / (nRef - 1)));
    const horq = piezas.find(p => p.id === "horquilla_1_1"), asiento = piezas.find(p => p.id === "horquillaAsiento_1_1");

    // En la mesa solo está la tabla: su borde de adelante queda detrás del frente del ropero (28-12)
    const costadoUno = piezas.find(p => p.id === "costado_1_1");
    const enTabla = id => { const p = piezas.find(q => q.id.startsWith(id)), a = p.pos[1] - costadoUno.pos[1]; return `de ${a} a ${a + p.dim[1]} mm`; };
    const saleCorredera = costadoUno.pos[1] - piezas.find(p => p.id.startsWith("correderaIzq_")).pos[1];
    const hayRepisa = piezas.some(p => p.id.startsWith("angRep_"));

    const marcas = [
      {
        pieza: "Costados: son tablas de melamina. Estas marcas las hace el cliente, no el soldador (medido desde la punta de abajo de la tabla)",
        texto: `Correderas: ejes a 87 y 292 mm. Ángulos de apoyo del piso de la ropa: cara de abajo a 388 mm (ocupa hasta 408 mm). Ángulos de repisas: cara de abajo a ${repMarcas}.${notaRep} Horquillas de la barra (módulo A): de ${H - 520 - zCostado} a ${H - 460 - zCostado} mm. Bases de bisagra: centros a ${576 - zCostado}, ${num((456 + H) / 2 - zCostado, 1)} y ${H - 120 - zCostado} mm. Desde el borde de adelante de la tabla: bases de bisagra ${enTabla("baseBisagraIzq_")}; ángulos del piso ${enTabla("angPiso_")}${hayRepisa ? `; ángulos de repisa ${enTabla("angRep_")}` : ""}${horq ? `; horquillas ${enTabla("horquilla_")}` : ""}; las correderas van ${saleCorredera === 0 ? "al ras de ese borde" : `a ${-saleCorredera} mm de ese borde`}.`,
      },
      {
        pieza: "Tornillos de los costados en los postes (los pone el cliente; medido desde el piso)",
        texto: `Autoperforantes 4,8 × 32 mm a 80, 700, 1400 y ${H - 80} mm en el poste delantero y en el trasero.`,
      },
      ...(nMod === 2 ? [{
        pieza: "Agujeros de los postes del medio (medido desde la punta de abajo del tubo, sin contar la tapa)",
        texto: `3 agujeros de 13 mm de lado a lado, al centro de la cara, a ${250 - ALTO_PATA}, ${1000 - ALTO_PATA} y ${H - 250 - ALTO_PATA} mm, cada uno con su casquillo soldado. Si usas otro casquillo, el agujero va a la medida de afuera de ese. En uno solo de los dos marcos, suelda además una tuerca M8 sobre cada casquillo, en la cara que mira hacia adentro de su marco, nunca en la que toca al otro marco. Suéldala con el perno puesto para que quede derecha.`,
      }] : []),
      {
        pieza: "Tubos de refuerzo 20×20×1,6",
        texto: `En cada tubo, a ${lista(agRef)} mm de una punta: un agujero de 10 mm en la cara de abajo y uno de 5 mm en la de arriba, uno frente al otro. Por el de 10 entra la cabeza del tornillo de 4 × 16 mm, que aprieta sobre la cara de arriba.`,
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
        pieza: "Ángulos a la pared, cómo se hacen",
        texto: `Ala de abajo, de 43 mm: 2 agujeros de 5 mm a 15 mm del borde de adelante (el que no se dobla) y a 10 mm de cada lado. Ala de arriba, de 60 mm: 1 agujero de 9 mm centrado, a 30 mm de la punta. Las alas se miden por fuera, ya dobladas; si la de arriba sale más larga, corta la punta antes de perforar.`,
      },
      {
        pieza: "Ángulos a la pared, sobre el riel de atrás de arriba (los atornilla el cliente)",
        texto: `Ángulos a la pared centrados a 150 mm de cada punta del marco, sobresaliendo 60 mm sobre ${H} mm.`,
      },
    ];

    // ---- TALLER: lo que el soldador une y lo que entrega suelto (28-12: con la hoja sola soldaba los ángulos a los postes) ----
    const taller = {
      que: `${nMod === 2 ? "Son 2 marcos de tubo separados. El cliente los une después con pernos" : "Es 1 marco de tubo"}. Cada marco mide ${mods[0].M} mm de ancho y ${MARCO_Y} mm de fondo (con las puertas y la tapa de atrás llega a ${FONDO}), con 4 postes y 8 rieles: 4 abajo y 4 arriba. Las tablas de melamina las pone el cliente.`,
      suelda: [
        "Los 4 postes y los 8 rieles de cada marco. Los rieles de abajo van al ras de la punta de abajo del tubo; los de arriba, al ras de la punta de arriba.",
        "Rebaja los cordones por dentro del marco, donde entran el techo y los costados: van con 1 mm de juego y un cordón salido no los deja entrar. Rebaja solo el cordón, no la pared del tubo.",
        "En la punta de abajo de cada poste, su tapa de planchuela con la tuerca M8 soldada por dentro. La punta de arriba queda abierta: el cliente le pone un tapón de plástico.",
        ...(nMod === 2 ? [`Los casquillos de los postes del medio, y ${totalPernos} tuercas M8 en uno solo de los dos marcos.`] : []),
        "En cada horquilla, su asiento en U. La horquilla terminada no se suelda al marco.",
      ],
      suelto: [
        "Los ángulos de apoyo 20×20×3: el cliente los atornilla a las tablas.",
        "Los tubos de refuerzo 20×20×1,6, perforados, y la barra de colgar. No llegan de poste a poste y así está bien: van debajo de las tablas o sobre las horquillas.",
        ...mods.filter(m => m.tipo === "A").slice(0, 1).map(m => `La barra de colgar se corta según el tapón que compre el cliente: pídele uno. Entre las horquillas hay ${m.M - 122} mm; con sus 2 tapones puestos, la barra tiene que medir ${m.M - 124}. Corta ${m.M - 124} menos la cabeza de los 2 tapones, lo que queda fuera del tubo.`),
        `Las ${totalHorquillas} horquillas y los ${totalAngulosPared} ángulos a la pared, ya doblados y perforados.`,
        "Todo va pintado igual que el marco, también lo suelto. Tapa las roscas antes de pintar.",
      ],
      pregunta: "Primero haz solo una muestra, con retazos de tu taller: una horquilla, un ángulo de apoyo de 460 mm y una tapa. Pruébalas con un pedazo del tubo de la barra, y con la pata y los tornillos que te da el cliente: la cabeza del tornillo de 4 mm no tiene que pasar por el agujero de 5. Si algo no entra o lo harías de otra forma, dilo. El resto se hace cuando el cliente te avise.",
    };

    // ---- PASOS (15 en simple, 16 en doble; orden del diseño; sin nombres internos ni '_') ----
    const kgBarraMax = Math.floor(25 * (mods[0].M - 124) / 1000);
    const kgRepisaMax = Math.floor(20 * (mods[0].M - 118) / 1000);
    const kgPisoMax = 40;
    const kgCajonMax = 15;
    const paso = (titulo, hacer, comprueba, cuidado, usa) => ({ titulo, hacer, comprueba, cuidado, usa });
    const pasos = [
      paso(
        "Medir tu cuarto y probar la pared",
        [
          `Mide con cinta la altura real del techo (para pararlo con ${cm(H)} cm de alto hace falta un techo de ${Math.ceil((Math.hypot(H, 600) + 30) / 10)} cm o más), la puerta de entrada (mínimo 80 × 205 cm) y los giros del pasillo.`,
          "Averigua de qué material es la pared donde irá el ropero (ladrillo macizo, hueco, hormigón o panel de yeso) para elegir el taco y tornillo de anclaje correcto.",
          "Antes de mandar a cortar todo, haz una prueba con un retazo de tubo 40×40 mm, un retazo de costado y uno de puerta para confirmar que la bisagra recta abre 90° sin rozar el poste.",
        ],
        "La puerta de tu cuarto mide 80 × 205 cm o más y el retazo de puerta abre 90° sin tocar el retazo de tubo.",
        "No taladres en línea con un enchufe, una llave de agua o un grifo. Todavía no compres ni cortes el lote completo si la puerta roza o si el marco no entra por la puerta o el pasillo.",
        ["fer_taco"]
      ),
      paso(
        "Comprar las correderas antes de cortar las cajas",
        [
          "Compra primero los pares de corredera telescópica de 500 mm y mide su espesor real con calibre o cinta.",
          "Si el espesor está entre 12,7 y 13 mm, confirma la lista completa a la maderera con el servicio de canto PVC y los huecos Ø35 mm de las bisagras en las puertas" +
            (totalHuecos35 > 0 ? ". Pide también los huecos Ø35 × 10 mm en los dos costados centrales." : "."),
          "Encarga al soldador las barras de acero, la planchuela de 40 × 3 mm y el trabajo de corte, soldado y pintura.",
        ],
        "El espesor de la corredera coincide con los 13 mm por lado y el soldador confirma las medidas de los perfiles.",
        "Si la corredera mide otro espesor, ajusta el ancho del fondo y frente/atrás de caja antes de cortar en la maderera.",
        ["fer_corredera", ...clavesTablas, "mad_canto", "mad_cazoleta", ...(totalHuecos35 > 0 ? ["mad_hueco"] : []), ...clavesBarras, "sol_planchuela", ...(totalPernos > 0 ? ["sol_casquillo"] : []), "sol_tuerca_pata", "sol_trabajo"]
      ),
      paso(
        "Preparar los costados en la mesa",
        [
          "Trabaja cómodo sobre una mesa: mide siempre desde la punta de abajo de cada costado (que queda a 58 mm del piso).",
          "Son dos costados por módulo, uno izquierdo y uno derecho. Separa cada bisagra de su base: la base, la placa chica, va en el costado; el resto se guarda para la puerta. Separa cada corredera: estírala hasta el final, aprieta la palanquita y tira. La parte de afuera va en el costado y la de adentro en la caja del cajón.",
          ...(nMod === 2 ? ["Los 2 costados con huecos Ø35 × 10 mm (hechos por la maderera) son los del medio: esos huecos miran al otro módulo, por eso todos los herrajes van en la cara sin huecos."] : []),
          "Atornilla las correderas telescópicas con 3 tornillos para madera 4 × 16 mm cada una, a 87 mm y 292 mm de eje, " + `al ras del borde de adelante de la tabla, y las bases de bisagra, con 2 tornillos cada una (${enTabla("baseBisagraIzq_")} desde ese borde), a ` +
            `${576 - zCostado}, ${num((456 + H) / 2 - zCostado, 1)} y ${H - 120 - zCostado} mm.`,
          `Fija con tornillo para madera 4 × 16 mm los ángulos de acero 20×20×3 del piso de la ropa a 388 mm (${enTabla("angPiso_")} desde el borde de adelante de la tabla) y los de las repisas a ${repMarcas}${hayRepisa ? ` (${enTabla("angRep_")} desde ese borde)` : ""}.${notaRep} Cada ángulo lleva 3 tornillos.` +
            (mods.some(m => m.tipo === "A") ? ` En el módulo A fija también las horquillas de la barra, con 2 tornillos cada una, entre ${H - 520 - zCostado} y ${H - 460 - zCostado} mm.` : ""),
        ],
        "Todos los herrajes quedan firmes, escuadrados y a la altura marcada en ambos costados.",
        "Usa tope en la broca guía para no perforar de lado a lado la melamina de 18 mm.",
        ["fer_corredera", "fer_bisagra", "fer_tornillo4x16"]
      ),
      paso(
        "Entrar y parar cada marco",
        [
          "Coloca una pata regulable con rosca M8 en la base de cada poste y un tapón plástico 40×40 mm en la punta superior.",
          "Entra cada marco soldado acostado por la puerta, llévalo al cuarto y páralo entre dos personas siempre de espaldas o de frente, nunca de costado.",
          "Deja el marco ubicado cerca de la pared con espacio detrás para colocar la tapa trasera.",
        ],
        "El marco está parado, con las cuatro patas apoyadas y sin golpes en la pintura.",
        `Si lo levantas de costado necesita un techo de ${Math.ceil((Math.hypot(H, Math.max(...mods.map(m => m.M))) + 30) / 10)} cm: levántalo siempre de frente.`,
        ["fer_pata", "fer_tapon40"]
      ),
      paso(
        "Atornillar la tapa trasera",
        [
          "Apoya la tapa trasera de fibrofácil de 3 mm contra los postes y rieles traseros, alineada desde 18 mm del piso hasta el borde superior.",
          "Fija todo el perímetro cada 25 cm como máximo usando tornillo autoperforante 4,2 × 16 mm directo al metal.",
        ],
        "La tapa trasera queda cuadrada, sin bordes sobresalidos ni zonas flojas.",
        "No apoyes peso contra el fibrofácil antes de fijar todo el contorno.",
        ["fer_tornillo42x16"]
      ),
      ...(totalPernos > 0 ? [
        paso(
          "Unir los dos módulos con pernos",
          [
            "Junta ambos marcos en su posición final y alinea los casquillos de los postes del medio, a 250, 1000 y " + `${H - 250} mm del piso.`,
            "Pasa los 6 pernos M8 × 90 mm con una arandela plana de 1,6 mm, aplica fijador de roscas líquido y enrosca en las tuercas M8 soldadas.",
          ],
          "Los dos módulos quedan unidos sin luz entre postes y nivelados entre sí.",
          "Coloca los pernos antes de meter los costados de melamina, porque después los costados tapan las cabezas.",
          ["fer_perno"]
        ),
      ] : []),
      paso(
        "Arrimar a la pared, nivelar y anclar",
        [
          "Arrima el marco a la pared y regula las cuatro patas de cada módulo desde adentro, hasta que quede a nivel y a plomo.",
          "Pon los 2 ángulos de cada módulo sobre el riel de atrás de arriba, cada uno con 2 tornillos autoperforantes 4,8 × 32 mm. Si hay menos de 25 cm hasta el techo, usa un adaptador en ángulo para el taladro.", "Desde adentro del marco, taladra la pared por el agujero de 9 mm del ángulo, con broca de 8 mm y 7 cm de hondo. Mete el taco por ese mismo agujero hasta la pared y aprieta el tornillo 6 × 70 mm con su arandela.",
        ],
        "El mueble no se balancea ni se separa de la pared al tirar suave desde arriba.",
        "No taladres en línea con un enchufe, una llave de agua o un grifo. Si la pared es de yeso o adobe, para y pregunta: este taco no sirve. Hazlo ahora, que todavía no hay techo ni costados que estorben. Sin anclar no se ponen cajones ni puertas; si hay zócalo, rellena el hueco detrás del ángulo.",
        [ "fer_tornillo48x32", "fer_taco"]
      ),
      paso(
        "Colocar y atornillar los costados",
        [
          "Mete cada costado preparado por el frente del módulo, apoyándolo sobre el riel corto inferior (a 58 mm del piso) y pegado al interior de los postes.",
          ...(nMod === 2 ? ["Pon en el medio los 2 costados con huecos Ø35 × 10 mm (hechos por la maderera): los huecos miran al otro módulo (encajan sobre los pernos) y los herrajes quedan en la cara sin huecos, mirando hacia adentro de cada módulo."] : []),
          "Atornilla desde adentro hacia los postes delantero y trasero con tornillo autoperforante avellanado 4,8 × 32 mm a 80, 700, 1400 y " + `${H - 80} mm del piso.`,
        ],
        "Los costados asientan parejos sobre los rieles y no se mueven al empujar.",
        "Verifica que los tornillos no coincidan con los pernos que unen los módulos ni con las bases de bisagra.",
        ["fer_tornillo48x32"]
      ),
      paso(
        "Colocar el techo del módulo",
        [
          "Sube el tablero de techo por el frente y apóyalo contra los rieles superiores (cara inferior a " + `${H - 58} mm del piso).`,
          "Fíjalo desde abajo hacia los rieles largo delantero y trasero con 6 tornillos autoperforantes avellanados 4,8 × 32 mm (3 adelante y 3 atrás): a " + `${tornillos.techo.punta} mm de cada punta y uno al centro, siempre a ${tornillos.techo.borde} mm del borde.`,
        ],
        "El techo queda firme y alineado con el frente del marco.",
        "Sostén el tablero entre dos personas mientras pones los dos primeros tornillos.",
        ["fer_tornillo48x32"]
      ),
      paso(
        "Armar el piso de la ropa con su tubo de refuerzo",
        [
          `Atornilla el tubo de refuerzo 20×20×1,6 mm (${mods[0].M - 160} mm de largo) centrado bajo el piso de la ropa con tornillo para madera 4 × 16 mm cada 25 cm (puntas a 40 mm).`,
          "Apoya el piso de la ropa sobre los ángulos de acero 20×20×3 a 466 mm del piso y fíjalo desde abajo con 2 tornillos de 4 × 16 mm por ángulo.",
        ],
        "La cara superior del piso queda a 484 mm del piso y sus ángulos dejan 16 mm libres sobre la caja del cajón de arriba.",
        "No omitas el tubo de refuerzo bajo el piso en ningún ancho.",
        ["fer_tornillo4x16"]
      ),
      paso(
        "Colocar la barra de colgar",
        [
          `Coloca un tapón plástico 20×20 mm en cada punta de la barra de colgar: con los dos puestos mide ${mods.find(m => m.tipo === "A").M - 124} mm. Verifica que las horquillas estén firmes con sus tornillos de 4 × 16 mm.`,
          "Baja la barra desde arriba hasta que asiente dentro del asiento en U de ambas horquillas (centro de la barra a " + `${H - 500} mm del piso y a ${300 - costadoUno.pos[1]} mm del borde de adelante del costado).`,
        ],
        "La barra apoya completa en ambas horquillas sin girar ni salirse.",
        "Las horquillas deben quedar atornilladas antes de bajar la barra para que entre el destornillador.",
        ["fer_tapon20"]
      ),
      paso(
        "Colocar las repisas y sus tubos de refuerzo",
        [
          "Atornilla primero un tubo de refuerzo 20×20×1,6 mm centrado debajo de cada repisa con tornillo para madera 4 × 16 mm cada 25 cm.",
          "Apoya cada repisa sobre sus dos ángulos de acero 20×20×3 (quedan 70 mm detrás del frente del marco) y fíjala desde abajo con 2 tornillos de 4 × 16 mm por ángulo.",
        ],
        "Las repisas quedan niveladas, firmes y sin golpear las bases de las bisagras.",
        "Ninguna repisa va sin su tubo: con los años se hundiría.",
        ["fer_tornillo4x16"]
      ),
      paso(
        "Armar las cajas de los cajones",
        [
          "Apoya los dos lados y el frente y atrás de cada caja encima del fondo de melamina de 18 mm (altura total de caja 160 mm).",
          "Une las 4 esquinas y fija el fondo desde abajo usando tornillos confirmat 7 × 50 mm (8 en esquinas y 8 en el fondo por cajón). En cada esquina, a " + `${tornillos.esquina.join(" y ")} mm desde abajo de la caja. En el fondo, 3 por lado (a ${tornillos.fondoLado.join(", ")} mm desde el frente), 1 al centro del frente y 1 al centro de atrás. Todos a 9 mm del borde.` + " Antes, haz cada agujero con la broca escalonada para confirmat 7 × 50 y pruébala en un retazo.",
        ],
        "Cada caja mide 500 mm de fondo y queda a escuadra midiendo las dos diagonales.",
        "Verifica antes que la caja tenga exactamente 26 mm menos que el hueco entre costados.",
        ["fer_confirmat"]
      ),
      paso(
        "Colocar cajones, frentes y tiradores",
        [
          `Atornilla la parte de adentro de cada corredera a la caja con 3 tornillos para madera 4 × 16 mm por lado, ${yMarco - 18} mm detrás del frente de la caja. Corre las bolitas hacia adelante, mete las dos partes a la vez y empuja hasta el fondo: el cajón traba solo.`,
          "Pon primero los tiradores en los frentes: después la caja tapa sus tornillos. Para sus agujeros, mide en el tirador que compraste, de centro a centro de sus dos tornillos, no el largo total. " + (mods.some(m => m.M === 1200) ? "A lo ancho van donde dice el dibujo" : "A lo ancho va al medio del frente") + ". Presenta cada frente (220 mm de alto, dejando 30 mm abajo y 3 mm entre frentes) y fíjalo desde adentro con 6 tornillos para madera 4 × 30 mm: 3 abajo y 3 arriba, a " + `${tornillos.frenteAlto.join(" y ")} mm del fondo por dentro; en cada fila, a ${tornillos.frentePunta} mm de cada esquina y uno al centro.`,
          "Las cabezas de los tornillos del tirador sobresalen: hazles lugar en la caja con agujeros de 12 mm, marcados con el frente en la mano.",
        ],
        "Los frentes quedan alineados con 3 mm de luz y los cajones salen completos sin rozar.",
        mods.some(m => m.M === 1200) ? "Van 2 tiradores por cajón: con uno solo, un cajón tan ancho se cruza al tirar." : "El tornillo de 30 no debe asomar por delante: prueba con uno antes de poner los demás.",
        ["fer_tornillo4x16", "fer_tornillo4x30", "fer_tirador"]
      ),
      paso(
        "Colgar y ajustar las puertas",
        [
          "Encaja las 3 bisagras cazoleta Ø35 mm rectas en los huecos que hizo la maderera en cada puerta y fíjalas con tornillo para madera 4 × 16 mm (2 en cada cazoleta). La base ya está en el costado desde el paso de la mesa: engancha ahí la bisagra. Si es de clic, empuja hasta que suene; si es de tornillo, deslízala y aprieta. Manda la hoja de la que compres.",
          "Regula los tornillos de las bisagras para dejar 4 mm de luz entre puertas, 2 mm con el poste y 3 mm sobre el cajón superior; coloca un tirador de 160 mm en cada puerta: sus agujeros se marcan con el tirador en la mano. Mide de centro a centro de sus dos tornillos, no el largo total.",
        ],
        "Las puertas giran 90° sin rozar el poste ni los cajones y cierran parejas.",
        mods.some(m => m.M === 1200) ? "No cuelgues espejos ni ganchos pesados: estas puertas ya están cerca de los 12 kg que aguantan sus bisagras." : "No cuelgues espejos ni ganchos pesados en las puertas.",
        ["fer_bisagra", "fer_tornillo4x16", "fer_tirador"]
      ),
      paso(
        "Cargar de a poco y revisar a la semana",
        [
          `Empieza cargando ropa liviana y respeta los topes: ${kgBarraMax} kg en la barra, ${kgRepisaMax} kg en cada repisa, ${kgPisoMax} kg en el piso de la ropa y ${kgCajonMax} kg por cajón.`,
          "A la semana de uso, revisa que los ángulos de anclaje a la pared y las bisagras sigan firmes y reaprieta a mano si hace falta.",
        ],
        "Ningún estante cede ni el ropero se separa de la pared.",
        "Nunca uses el piso de la ropa ni los cajones como escalón ni abras varios cajones cargados si no está anclado.",
        []
      ),
    ];
    // Cada paso dice su broca; ninguno queda callado
    const GUIA = "2,5 mm, 10 mm de hondo (marca el tope con cinta)", SOLO = "ninguna en el metal: el tornillo trae punta de broca";
    const BROCAS = [
      [/^Medir tu cuarto/, "de pared de 8 mm, sin golpe, 40 mm de hondo, en un lugar que tape el ropero. Antes de taladrar: no taladres en línea con un enchufe, una llave de agua o un grifo. Polvo rojo: ladrillo. Gris y duro: cemento. Blanco y blando: yeso", ["fer_broca_pared"]],
      [/^Comprar las correderas/, "ninguna"],
      [/^Preparar los costados/, GUIA, ["fer_broca25"]],
      [/^Entrar y parar/, "ninguna"],
      [/^Atornillar la tapa/, SOLO],
      [/^Unir los dos/, "ninguna: los agujeros los hizo el soldador"],
      [/^Arrimar a la pared/, "de pared de 8 mm, 70 mm de hondo. En el riel, " + SOLO, ["fer_broca_pared"]],
      [/^Colocar y atornillar los costados/, "5 mm en la tabla, de lado a lado; " + SOLO, ["fer_broca5"]],
      [/^Colocar el techo/, "5 mm en la tabla, de lado a lado; " + SOLO, ["fer_broca5"]],
      [/^Armar el piso/, "2,5 mm. Marca por los agujeros del tubo y del ángulo, separa la tabla y taladra la tabla 10 mm de hondo (marca el tope con cinta)", ["fer_broca25"]],
      [/^Colocar la barra/, "ninguna: las horquillas ya están puestas"],
      [/^Colocar las repisas/, "2,5 mm. Marca por los agujeros del tubo y del ángulo, separa la tabla y taladra la tabla 10 mm de hondo (marca el tope con cinta)", ["fer_broca25"]],
      [/^Armar las cajas/, "escalonada para confirmat 7 × 50. Húndela hasta que haga el lugar de la cabeza. Pruébala en un retazo", ["fer_broca_conf"]],
      [/^Colocar cajones/, "2,5 mm para la corredera (10 de hondo). Para el frente: 5 mm en la caja y 2,5 mm en el frente (10 de hondo). Tirador: 5 mm en el frente y 12 mm en la caja", ["fer_broca25", "fer_broca5", "fer_broca12"]],
      [/^Colgar y ajustar/, "2,5 mm para las bisagras (10 de hondo) y 5 mm para el tirador", ["fer_broca25", "fer_broca5"]],
      [/^Cargar de a poco/, "ninguna"],
    ];
    pasos.forEach(p => {
      const b = BROCAS.find(x => x[0].test(p.titulo));
      if (!b) throw new Error("Paso sin broca: " + p.titulo);
      p.broca = b[1]; p.usa = [...(p.usa || []), ...(b[2] || [])];
    });
    // Qué piezas de la maderera y del soldador lleva cada paso, contadas del diseño, y qué quedó puesto antes
    const hay = (re, uno, varios) => { const n = piezas.filter(p => re.test(p.id)).length; return n ? `${n} ${n === 1 ? uno : varios}` : ""; };
    const PIEZAS = [
      [/^Medir tu cuarto/, ["un retazo de tubo, uno de costado y uno de puerta", "1 bisagra cazoleta Ø35 mm recta con su base (compra una primero para probar)"]],
      [/^Comprar las correderas/, []],
      [/^Preparar los costados/, [hay(/^costado_/, "costado", "costados") + (nMod === 2 ? " (los 2 con huecos van al medio: herrajes en la cara sin huecos)" : ""), hay(/^angPiso_/, "ángulo para el piso de la ropa", "ángulos para el piso de la ropa"), hay(/^angRep_/, "ángulo para repisas", "ángulos para repisas"), hay(/^horquilla_/, "horquilla de la barra", "horquillas de la barra"), hay(/^corredera(Izq|Der)_/, "corredera", "correderas"), hay(/^baseBisagra/, "base de bisagra", "bases de bisagra"), `${piezas.reduce((n, p) => n + (/^(corredera(Izq|Der)|angPiso|angRep)_/.test(p.id) ? 3 : /^(baseBisagra|horquilla_)/.test(p.id) ? 2 : 0), 0)} tornillos 4 × 16`]],
      [/^Entrar y parar/, [nMod === 1 ? "1 marco soldado" : `${nMod} marcos soldados`]],
      [/^Atornillar la tapa/, [hay(/^tapaTrasera_/, "tapa trasera", "tapas traseras")]],
      [/^Unir los dos/, [], "los marcos, parados uno al lado del otro"],
      [/^Arrimar a la pared/, [hay(/^anguloParedH_/, "ángulo de pared", "ángulos de pared") + ", del soldador", "un nivel (regla con burbuja)"], `las patas, ${piezas.filter(p => /^pata_1_/.test(p.id)).length} por módulo: aquí solo se regulan`],
      [/^Colocar y atornillar los costados/, [hay(/^costado_/, "costado", "costados") + " con sus herrajes" + (nMod === 2 ? " (los 2 con huecos van al medio, huecos mirando al otro módulo)" : "")]],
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

    const kg40 = largos40.reduce((s, l) => s + l / 1000 * KG_M["40×40×2"], 0);
    const kg20 = largos20.reduce((s, l) => s + l / 1000 * KG_M["20×20×1,6"], 0);
    const kgAng = largosAng.reduce((s, l) => s + l / 1000 * KG_M["ángulo 20×20×3"], 0);
    const kgMel = areaMelamina * (ESPESOR / 1000) * DENS_MELAMINA;
    const kgFib = areaFibro * (TAPA_TRASERA / 1000) * DENS_FIBRO;
    const kgHerrajes = nMod * 7;
    const pesoKg = red(kg40 + kg20 + kgAng + kgMel + kgFib + kgHerrajes, 1);

    if (nMod === 2) {
      // Peor caso: un módulo lleno queda en el aire (piso disparejo) y cuelga entero de los 6 pernos.
      // M8 de clase 4.6: 0,6 × 400 × 36,6 / 1,25 = 7027 N de corte; se permite la mitad.
      const lleno = pesoKg / 2 + 40 + 2 * 15 + 3 * 20 * Math.max(...mods.map(m => m.M)) / 1000;
      cu("Cada perno entre módulos, si un módulo lleno quedara colgado del otro", lleno / totalPernos, 7027 / 2 / G, "kg");
      cu("Largo del perno: dos postes, arandela y tuerca", 80 + 1.6 + 6.5, 90, "mm");
      cu("Tuerca y punta del perno dentro del hueco del costado", 90 - 80 - 1.6, 10, "mm");
    }

    const cargaTexto = `${kgBarraMax} kg en la barra, ${kgRepisaMax} kg en cada repisa, ${kgPisoMax} kg en el piso de la ropa y ${kgCajonMax} kg por cajón.`;
    const avisos = [
      `Todavía no comprar: este diseño de ${cm(ancho)} × ${cm(F)} × ${cm(H)} cm no está probado en taller ni con retazos.`,
      "Es obligatorio anclar el ropero a la pared antes de cargar o abrir los cajones.",
      "Compra las correderas telescópicas antes de cortar las cajas de cajón y verifica su espesor real (12,7 a 13 mm).",
    ];

    faltan.push(
      `Medidas de catálogo sin comprobar en tienda: cazoleta Ø35×13, base de bisagra 10×60×50 (${enTabla("baseBisagraIzq_")} desde el borde de adelante del costado), corredera 13×500×46, horquilla 40×60×3, tirador 160×12×28.`,
      "De qué es tu pared, si tiene zócalo y medidas reales de techo, puerta y pasillo.",
      "Prueba con retazo de poste, costado y puerta para confirmar que la bisagra recta no roza el poste al abrir 90°.",
      "Confirmar si la maderera hace los huecos Ø35×10 mm en los costados del medio (si es doble).",
      "Prueba con retazo: atornilla un ángulo con sus 3 tornillos de 4 × 16 mm y cuélgale 50 kg, el doble de lo que llevará.",
      ...(piezas.some(p => p.id === "refRep_1_1") ? [`Sobre la barra quedan ${piezas.find(p => p.id === "refRep_1_1").pos[2] - (H - 490)} mm libres hasta el tubo de la repisa. Las guías piden unos 51. Igual prueba con tu percha más grande antes de soldar.`] : []),
      "Preguntar al soldador si haría así la U que sostiene la barra y los agujeros, y probar una muestra de cada pieza: están calculados, no probados.",
      "Visto bueno de un soldador y revisión independiente antes de fabricar."
    );

    return {
      piezas,
      tubos,
      barras,
      tablas,
      compras,
      marcas,
      taller,
      pasos,
      tornillos,
      cuentas,
      pesoKg,
      cargaTexto,
      avisos,
      faltan,
    };
  }

  return { despiece, altoMaximo };
})();
if (typeof module !== "undefined") module.exports = RoperoMetal;
