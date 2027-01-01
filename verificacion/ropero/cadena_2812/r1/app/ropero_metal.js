const RoperoMetal = (() => {
  "use strict";

  const FONDO = 600;
  const ALTO_MIN = 1800, ALTO_MAX = 2100;
  const TUBO_MARCO = 40, PARED_MARCO = 2;
  const TUBO_FINO = 20, PARED_FINO = 1.6;
  const ANGULO = 20, E_ANGULO = 3;
  const PLANCHA = 3;
  const ESPESOR = 18, TAPA_TRASERA = 3;
  const PATA_REG = 15, PATA_TAPA = 3, ALTO_PATA = PATA_REG + PATA_TAPA;
  const LUZ_PUERTA = 2, MARCO_Y = 577;
  const BARRA_LARGO = 6000, SIERRA = 3;
  const PLACA_LARGO = 2600, PLACA_ANCHO = 1830;

  const KG_M = { "40×40×2": 2.39, "20×20×1,6": 0.92, "20×20×3_ang": 0.88 };
  const DENS_MELAMINA = 680, DENS_FIBRO = 800, DENS_ACERO = 7850;
  const E_MELAMINA = 1600, ANOS = 3.25, E_ACERO = 200000, G = 9.81;
  const ACERO_LIM = 115;

  const MODULOS_POR_ANCHO = {
    2400: [{ M: 1200, tipo: "A", x0: 0 }, { M: 1200, tipo: "B", x0: 1200 }],
    1800: [{ M: 900, tipo: "A", x0: 0 }, { M: 900, tipo: "B", x0: 900 }],
    1500: [{ M: 750, tipo: "A", x0: 0 }, { M: 750, tipo: "B", x0: 750 }],
    1200: [{ M: 1200, tipo: "A", x0: 0 }],
    900: [{ M: 900, tipo: "A", x0: 0 }],
    800: [{ M: 800, tipo: "A", x0: 0 }],
  };

  const red = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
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
    let totalAngulosApoyo = 0;
    let totalTapones40 = 0;
    let totalTapones20 = 0;
    let totalPatas = 0;
    let totalHuecos35 = 0;

    const cuentas = [];
    const cu = (que, valor, limite, unidad) => cuentas.push({ que, valor: red(valor, 2), limite: red(limite, 2), unidad });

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
      const zCostado = ALTO_PATA + TUBO_MARCO;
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
      totalAngulosApoyo += 2;
      totalTornillos4x16 += 2 * (3 + 2);

      const yCentroPiso = yMarco + MARCO_Y / 2;
      poner(`refPiso_${mNum}`, "Tubo refuerzo piso de la ropa", "marco", "metal", [x0 + 80, yCentroPiso - TUBO_FINO / 2, zPiso - TUBO_FINO], [lTuboRef, TUBO_FINO, TUBO_FINO], modName);
      largos20.push(lTuboRef);
      const nTornRef = Math.max(2, Math.ceil((lTuboRef - 80) / 250) + 1);
      totalTornillos4x16 += nTornRef;

      const sRep = (H - 884) / 3;
      const zTopRepisas = modInfo.tipo === "A" ? [H - 400] : [red(484 + sRep, 1), red(484 + 2 * sRep, 1), H - 400];
      const yRep = yMarco + 70;
      const profRep = 500;
      zTopRepisas.forEach((zTop, rIdx) => {
        const zR = zTop - ESPESOR;
        poner(`repisa_${mNum}_${rIdx + 1}`, `Repisa ${rIdx + 1}`, "tablas", "melamina", [xTablaInt, yRep, zR], [lTablaInt, profRep, ESPESOR], modName);
        addTabla("Repisa", lTablaInt, profRep, ESPESOR, 1, "Canto en frente (1 largo)", "repisas");

        poner(`angRep_${mNum}_${rIdx + 1}_1`, `Ángulo repisa ${rIdx + 1} izq`, "herrajes", "metal", [xCostadoIzqInt, 110, zR - ANGULO], [ANGULO, 460, ANGULO], modName);
        poner(`angRep_${mNum}_${rIdx + 1}_2`, `Ángulo repisa ${rIdx + 1} der`, "herrajes", "metal", [xCostadoDerInt - ANGULO, 110, zR - ANGULO], [ANGULO, 460, ANGULO], modName);
        largosAng.push(460, 460);
        totalAngulosApoyo += 2;
        totalTornillos4x16 += 2 * (3 + 2);

        if (M >= 800) {
          const yCentroRep = yRep + profRep / 2;
          poner(`refRep_${mNum}_${rIdx + 1}`, `Tubo refuerzo repisa ${rIdx + 1}`, "marco", "metal", [x0 + 80, yCentroRep - TUBO_FINO / 2, zR - TUBO_FINO], [lTuboRef, TUBO_FINO, TUBO_FINO], modName);
          largos20.push(lTuboRef);
          totalTornillos4x16 += nTornRef;
        }
      });

      if (modInfo.tipo === "A") {
        const lBarra = M - 124;
        const zBarra = H - 480 - TUBO_FINO / 2;
        const yBarra = 300 - TUBO_FINO / 2;
        poner(`barra_${mNum}`, "Barra de colgar", "marco", "metal", [x0 + 62, yBarra, zBarra], [lBarra, TUBO_FINO, TUBO_FINO], modName);
        largos20.push(lBarra);
        poner(`tapon20_${mNum}_1`, "Tapón 20×20 barra izq", "herrajes", "herraje", [x0 + 62, yBarra, zBarra], [3, TUBO_FINO, TUBO_FINO], modName);
        poner(`tapon20_${mNum}_2`, "Tapón 20×20 barra der", "herrajes", "herraje", [x1 - 65, yBarra, zBarra], [3, TUBO_FINO, TUBO_FINO], modName);
        totalTapones20 += 2;

        poner(`horquilla_${mNum}_1`, "Horquilla izq", "herrajes", "metal", [xCostadoIzqInt, 280, zBarra - PLANCHA], [PLANCHA, 40, 60], modName);
        poner(`horquillaAsiento_${mNum}_1`, "Asiento horquilla izq", "herrajes", "metal", [xCostadoIzqInt + PLANCHA, 287, zBarra - PLANCHA], [20, 26, PLANCHA], modName);
        poner(`horquilla_${mNum}_2`, "Horquilla der", "herrajes", "metal", [xCostadoDerInt - PLANCHA, 280, zBarra - PLANCHA], [PLANCHA, 40, 60], modName);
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

        poner(`correderaIzq_${mNum}_${cNum}`, `Corredera izq cajón ${cNum}`, "herrajes", "herraje", [xCostadoIzqInt, 18, zCorrederas[cIdx]], [13, 500, 46], modName);
        poner(`correderaDer_${mNum}_${cNum}`, `Corredera der cajón ${cNum}`, "herrajes", "herraje", [xCostadoDerInt - 13, 18, zCorrederas[cIdx]], [13, 500, 46], modName);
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

      const qRep = ((20 * (L_est / 1000) + kgRepTabla + (M >= 800 ? kgTuboRef : 0)) * G) / L_est;
      const EI_repTotal = M >= 800 ? EI_mel + EI_tubo : EI_mel;
      const flechaRep = (5 * qRep * L_est ** 4) / (384 * EI_repTotal);
      cu(`Módulo ${mNum} (${M}): flecha repisa con los años`, flechaRep, L_est / 150, "mm");

      const qPiso = ((40 + kgPisoTabla + kgTuboRef) * G) / L_est;
      const flechaPiso = (5 * qPiso * L_est ** 4) / (384 * (EI_piso + EI_tubo));
      cu(`Módulo ${mNum} (${M}): flecha piso de ropa con 40 kg y años`, flechaPiso, L_est / 150, "mm");

      if (modInfo.tipo === "A") {
        const L_bar = M - 124;
        const qBar = ((25 + KG_M["20×20×1,6"]) * G) / 1000;
        const flechaBar = (5 * qBar * L_bar ** 4) / (384 * EI_tubo);
        const momentoBar = (qBar * L_bar ** 2) / 8;
        const esfuerzoBar = momentoBar / (I_tubo / (TUBO_FINO / 2));
        cu(`Módulo ${mNum} (${M}): flecha barra de colgar`, flechaBar, L_bar / 300, "mm");
        cu(`Módulo ${mNum} (${M}): esfuerzo barra de colgar`, esfuerzoBar, ACERO_LIM, "MPa");
      }

      const kgPuerta = (hPuerta * aPuerta / 1e6) * 12.5;
      cu(`Módulo ${mNum} (${M}): peso de cada puerta (3 bisagras)`, kgPuerta, 12, "kg");
      cu(`Módulo ${mNum} (${M}): ancho de cada puerta`, aPuerta, 600, "mm");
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

    cu("Tornillo 4×16 en ángulo (entra en melamina de 18)", 16 - E_ANGULO, ESPESOR, "mm");
    cu("Tornillo 4×30 frente de cajón (entra en doble tabla 36)", 30, ESPESOR * 2, "mm");

    const resumenTubo = (tubo, largos, para) => {
      const grupos = new Map();
      for (const l of largos) grupos.set(l, (grupos.get(l) || 0) + 1);
      return [...grupos.entries()].map(([largo, cantidad]) => ({ tubo, largo, cantidad, para }));
    };

    const tubos = [
      ...resumenTubo("40×40×2", largos40, "postes y rieles"),
      ...resumenTubo("20×20×1,6", largos20, "refuerzos y barra"),
      ...resumenTubo("20×20×3_ang", largosAng, "ángulos de apoyo"),
    ];

    const barras = [
      { tubo: "40×40×2", larg: largos40 },
      { tubo: "20×20×1,6", larg: largos20 },
      { tubo: "20×20×3_ang", larg: largosAng },
    ].filter(x => x.larg.length > 0).map(x => {
      const b = barrasDe(x.larg);
      return { tubo: x.tubo, barras: b.length, metros: red(b.length * BARRA_LARGO / 1000, 1) };
    });

    const tablas = [...tablasMap.values()];

    const c = (clave, nombre, cantidad, unidad, detalle) => ({ clave, nombre, cantidad, unidad, detalle });
    const areaMelamina = tablas.filter(t => t.espesor === ESPESOR).reduce((s, t) => s + t.largo * t.ancho * t.cantidad / 1e6, 0);
    const areaFibro = tablas.filter(t => t.espesor === TAPA_TRASERA).reduce((s, t) => s + t.largo * t.ancho * t.cantidad / 1e6, 0);

    const compras = {
      maderera: [
        c("melamina", `Tablas de melamina 18 mm cortadas (${red(areaMelamina, 1)} m²)`, tablas.filter(t => t.espesor === ESPESOR).reduce((s, t) => s + t.cantidad, 0), "piezas",
          `Incluye costados, techos, pisos, repisas, puertas y cajones. Entra en placas de ${PLACA_LARGO}×${PLACA_ANCHO} mm.`),
        c("fibrofacil", `Tapa trasera de fibrofácil 3 mm (${red(areaFibro, 1)} m²)`, nMod, "u", "Una por módulo."),
        c("canto", "Canto PVC pegado en bordes visibles", 1, "lote", "Lo pega la maderera según detalle de tablas."),
      ],
      ferreteria: [
        c("pata", "Pata regulable con rosca M8 (15 mm)", totalPatas, "u", "4 por módulo."),
        c("tapon40", "Tapón plástico 40×40", totalTapones40, "u", "Arriba de cada poste."),
        c("tapon20", "Tapón plástico 20×20", totalTapones20, "u", "En las puntas de la barra de colgar."),
        c("bisagra", "Bisagra cazoleta Ø35 recta (codo 0) con base", totalBisagras, "u", "3 por puerta."),
        c("corredera", "Corredera telescópica 500 mm (extensión total)", totalCorrederas, "par", "1 par por cajón."),
        c("tirador", "Tirador 160 mm", totalTiradores, "u", "1 por puerta; 2 por cajón si el módulo es de 120 cm."),
        c("tornillo48x32", "Tornillo autoperforante avellanado 4,8×32", totalTornillos48x32, "u", "Costados, techo y ángulos a la pared."),
        c("tornillo42x16", "Tornillo autoperforante 4,2×16", totalTornillos42x16, "u", "Tapa trasera cada 25 cm."),
        c("tornillo4x16", "Tornillo para madera 4×16", totalTornillos4x16, "u", "Ángulos de apoyo, tubos de refuerzo, bisagras, correderas y horquillas."),
        c("tornillo4x30", "Tornillo para madera 4×30", totalTornillos4x30, "u", "Frentes de cajón desde adentro."),
        c("confirmat", "Tornillo confirmat 7×50", totalConfirmat, "u", "Cajas de cajón (esquinas y fondo)."),
        c("tacoPared", "Taco y tornillo para anclar a la pared (según pared)", totalAngulosPared, "u", "2 por módulo."),
        ...(totalPernos > 0 ? [
          c("pernoM8", "Perno M8×90 con tuerca M8 común, arandela plana 1,6 y fijador de roscas", totalPernos, "juego", "Unión entre módulos (tuerca soldada al poste)."),
        ] : []),
      ],
      soldador: [
        ...barras.map(b => c(b.tubo, `Perfil de acero ${b.tubo} mm (barras de 6 m)`, b.barras, "barra", `Total ${b.metros} m.`)),
        c("planchuela", "Planchuela 40×3 mm (tapas de patas, horquillas y ángulos a la pared)", 1, "lote",
          `${totalPatas} tapas de 40×40, ${totalHorquillas} horquillas de 40×60 con asiento U y ${totalAngulosPared} ángulos de 40 con alas de 60.`),
        c("soldador", "Trabajo de soldador (corte, perforado, soldado y pintura)", 1, "trabajo",
          "Armar plano, puntear, medir diagonales y pintar con anticorrosivo y esmalte."),
      ],
    };

    if (totalHuecos35 > 0) {
      compras.maderera.push(c("hueco35", "Mecanizado hueco Ø35 × 10 mm en costados del medio", totalHuecos35, "u", "Para alojar cabeza y tuerca de los pernos M8."));
    }

    const marcas = [
      { pieza: "Postes", texto: "Tornillos de costado a 80, 700, 1400 y H − 80 mm desde el piso (en poste delantero y trasero)." },
      { pieza: "Postes del medio (si es doble)", texto: `Agujeros de 13 mm con casquillo/tuerca M8 soldada a 250, 1000 y ${H - 250} mm del piso.` },
      { pieza: "Costados", texto: "Ángulos de apoyo del piso a 446–466 mm; correderas a ejes 145 y 350 mm; bases de bisagra de 25 a 85 mm del frente." },
      { pieza: "Tubos de refuerzo", texto: "Agujeros pasantes cada 250 mm máximo (puntas a 40 mm) para fijar con 4×16 a la tabla." },
      { pieza: "Riel trasero de arriba", texto: "Ángulos a la pared a 150 mm de cada punta del módulo, sobresaliendo 60 mm sobre H." },
    ];

    const paso = (titulo, hacer, comprueba, cuidado) => ({ titulo, hacer, comprueba, cuidado });
    const pasos = [
      paso("Preparar: confirmar pared, medidas y pruebas", [
        "Mide techo, puerta de entrada y pasillo, y revisa de qué es la pared para elegir el tacoPared.",
        "Pide a la maderera la melamina, el fibrofacil con canto" + (totalHuecos35 > 0 ? " y el hueco35 en los costados del medio." : "."),
        "Pide al soldador cortar los perfiles 40×40×2, 20×20×1,6, 20×20×3_ang y la planchuela, soldar los marcos y pintar.",
      ], "Las escuadras y diagonales del marco dan igual (error máximo 1 mm).", "Todavía no compres hasta confirmar la prueba de la bisagra recta con retazo."),
      paso("Armar: marcos, tapa trasera y unión", [
        "Coloca cada pata regulable abajo y cada tapon40 arriba de los postes.",
        "Entra los marcos de a uno, páralos y atornilla la tapa trasera con tornillo42x16 cada 25 cm.",
        ...(totalPernos > 0 ? ["Junta los dos módulos y coloca los 6 pernoM8 antes de poner los costados."] : []),
      ], "Los marcos quedan firmes, a plomo y nivelados con las patas.", "En módulos dobles, no pongas los costados antes que los pernos."),
      paso("Armar: costados, techo y piso", [
        "Atornilla cada corredera y las bases de bisagra (con tornillo4x16) a los costados en la mesa.",
        "Mete los costados por el frente y fíjalos con tornillo48x32 desde adentro.",
        "Coloca el techo con tornillo48x32 desde abajo, y arma el piso de la ropa con sus ángulos (tornillo4x16) y tubo 20×20×1,6.",
      ], "El piso queda nivelado y libre sobre la caja del cajón 2.", "Usa broca guía para no partir la melamina."),
      paso("Fijar a la pared: anclar el ropero", [
        "Arrima el ropero a la pared, nivela con cada pata y fija los ángulos superiores al riel con tornillo48x32.",
        "Perfora la pared y ancla cada ángulo con tacoPared.",
      ], "El mueble no se mueve al tirar de arriba.", "Obligatorio anclarlo antes de abrir los cajones cargados."),
      paso("Armar: barra, repisas, cajones y puertas", [
        "Atornilla cada horquilla con tornillo4x16, coloca cada tapon20 en la barra y bájala desde arriba.",
        "Fija los ángulos de las repisas y sus tubos de refuerzo con tornillo4x16.",
        "Arma las cajas de cajón con confirmat, fija los frentes con tornillo4x30, cuelga puertas con bisagra y coloca cada tirador.",
      ], "Las puertas giran 90° sin rozar y los cajones corren suaves.", "Aprieta a mano el último giro de los tornillos en melamina."),
    ];

    const kg40 = largos40.reduce((s, l) => s + l / 1000 * KG_M["40×40×2"], 0);
    const kg20 = largos20.reduce((s, l) => s + l / 1000 * KG_M["20×20×1,6"], 0);
    const kgAng = largosAng.reduce((s, l) => s + l / 1000 * KG_M["20×20×3_ang"], 0);
    const kgMel = areaMelamina * (ESPESOR / 1000) * DENS_MELAMINA;
    const kgFib = areaFibro * (TAPA_TRASERA / 1000) * DENS_FIBRO;
    const kgHerrajes = nMod * 7;
    const pesoKg = red(kg40 + kg20 + kgAng + kgMel + kgFib + kgHerrajes, 1);

    const cargaTexto = "Hasta 25 kg/m en barra, 20 kg/m en repisas, 40 kg en piso de ropa y 15 kg por cajón.";
    const avisos = [
      `Todavía no comprar: este diseño de ${cm(ancho)} × ${cm(F)} × ${cm(H)} cm no está probado en taller ni con retazos.`,
      "Es obligatorio anclar el ropero a la pared antes de cargar o abrir los cajones.",
      "Compra las correderas telescópicas antes de cortar las cajas de cajón y verifica su espesor real (12,7 a 13 mm).",
    ];

    faltan.push(
      "Medidas de catálogo sin comprobar en tienda: cazoleta Ø35×13, base de bisagra 10×60×50 (de 25 a 85 mm), corredera 13×500×46, horquilla 40×60×3, tirador 160×12×28.",
      "De qué es tu pared, si tiene zócalo y medidas reales de techo, puerta y pasillo.",
      "Prueba con retazo de poste, costado y puerta para confirmar que la bisagra recta no roza el poste al abrir 90°.",
      "Confirmar si la maderera hace los huecos Ø35×10 mm en los costados del medio (si es doble).",
      "Visto bueno de un soldador y revisión independiente antes de fabricar."
    );

    return {
      piezas,
      tubos,
      barras,
      tablas,
      compras,
      marcas,
      pasos,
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