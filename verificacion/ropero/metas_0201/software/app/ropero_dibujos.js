const RoperoDibujos = (() => {
  "use strict";

  const armado = () => (typeof Armado !== "undefined" ? Armado : require("./armado.js"));

  const esc = s => String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  const num = x => Math.round(x * 10) / 10;
  const mmTxt = x => String(Math.round(x * 10) / 10).replace(".", ",");
  const mmEnt = x => String(Math.round(x));

  const ESTILO_SVG = `<style>
    .iso-arriba{fill:#f3f4f6;stroke:#6b7280;stroke-width:1.1;vector-effect:non-scaling-stroke}
    .iso-frente{fill:#e5e7eb;stroke:#6b7280;stroke-width:1.1;vector-effect:non-scaling-stroke}
    .iso-costado{fill:#d1d5db;stroke:#6b7280;stroke-width:1.1;vector-effect:non-scaling-stroke}
    .iso-arriba.iso-resaltada{fill:#fef3c7;stroke:#111827;stroke-width:1.9;vector-effect:non-scaling-stroke}
    .iso-frente.iso-resaltada{fill:#fde68a;stroke:#111827;stroke-width:1.9;vector-effect:non-scaling-stroke}
    .iso-costado.iso-resaltada{fill:#fcd34d;stroke:#111827;stroke-width:1.9;vector-effect:non-scaling-stroke}
    .iso-fantasma{fill:#f9fafb;fill-opacity:.45;stroke:#9ca3af;stroke-width:.9;stroke-dasharray:4 3;vector-effect:non-scaling-stroke}
    .iso-pared{fill:#f9fafb;stroke:#d1d5db;stroke-width:1;vector-effect:non-scaling-stroke}
    .iso-punto{fill:#ffffff;stroke:#111827;stroke-width:1.5;vector-effect:non-scaling-stroke}
    .iso-marca{fill:#111827}
    .det-linea{fill:none;stroke:#111827;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .det-txt{fill:#111827;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
    .rd-prev{fill:#f3f4f6;stroke:#9ca3af;stroke-width:1.2}
    .rd-new{fill:#fde68a;stroke:#111827;stroke-width:2}
    .rd-new2{fill:#fef3c7;stroke:#111827;stroke-width:1.8}
    .rd-metal{fill:#e5e7eb;stroke:#374151;stroke-width:1.5}
    .rd-metal-new{fill:#fcd34d;stroke:#111827;stroke-width:2}
    .rd-tabla{fill:#f9fafb;stroke:#374151;stroke-width:1.5}
    .rd-pared{fill:#e5e7eb;stroke:#4b5563;stroke-width:1.5}
    .rd-cota{fill:none;stroke:#374151;stroke-width:1.1}
    .rd-guia{fill:none;stroke:#6b7280;stroke-width:1;stroke-dasharray:4 3}
    .rd-flecha{fill:none;stroke:#b91c1c;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
    .rd-flecha-p{fill:#b91c1c;stroke:none}
    .rd-tornillo{fill:#111827;stroke:#111827;stroke-width:1}
    .rd-taco{fill:#d1d5db;stroke:#111827;stroke-width:1.4}
    .rd-txt{fill:#111827;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
    .rd-txt-b{fill:#111827;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-weight:700}
    .rd-txt-sub{fill:#374151;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
  </style>`;

  function inyectarEstilo(svg) {
    return svg.replace(/(<svg\b[^>]*>)/, `$1${ESTILO_SVG}`);
  }

  function hoja(w, h, etiqueta, cuerpo) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${num(w)} ${num(h)}" role="img" aria-label="${esc(etiqueta)}">${ESTILO_SVG}${cuerpo}</svg>`;
  }

  const rect = (x, y, w, h, cls, extra = "") =>
    `<rect class="${cls}" x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}"${extra}/>`;
  const linea = (x1, y1, x2, y2, cls = "rd-cota") =>
    `<line class="${cls}" x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}"/>`;
  const poli = (pts, cls) =>
    `<polygon class="${cls}" points="${pts.map(p => `${num(p[0])},${num(p[1])}`).join(" ")}"/>`;
  const txt = (x, y, s, fs, ancla = "start", cls = "rd-txt") =>
    `<text class="${cls}" x="${num(x)}" y="${num(y)}" font-size="${num(fs)}" text-anchor="${ancla}">${esc(s)}</text>`;

  function flecha(x1, y1, x2, y2, cls = "rd-flecha", pcls = "rd-flecha-p", tam = 9) {
    const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
    const ux = dx / l, uy = dy / l, px = -uy, py = ux;
    const bx = x2 - ux * tam, by = y2 - uy * tam;
    const p1 = [x2, y2];
    const p2 = [bx + px * tam * 0.45, by + py * tam * 0.45];
    const p3 = [bx - px * tam * 0.45, by - py * tam * 0.45];
    return linea(x1, y1, bx, by, cls) + poli([p1, p2, p3], pcls);
  }

  function cotaH(x1, x2, y, texto, fs, arriba = true) {
    const t = 5;
    const ty = arriba ? y - 10 : y + fs + 6;
    return linea(x1, y, x2, y, "rd-cota") +
      linea(x1, y - t, x1, y + t, "rd-cota") +
      linea(x2, y - t, x2, y + t, "rd-cota") +
      txt((x1 + x2) / 2, ty, texto, fs, "middle", "rd-txt-b");
  }

  function cotaV(x, y1, y2, texto, fs, izq = true) {
    const t = 5;
    const tx = izq ? x - 8 : x + 8;
    const ancla = izq ? "end" : "start";
    return linea(x, y1, x, y2, "rd-cota") +
      linea(x - t, y1, x + t, y1, "rd-cota") +
      linea(x - t, y2, x + t, y2, "rd-cota") +
      txt(tx, (y1 + y2) / 2 + fs * 0.35, texto, fs, ancla, "rd-txt-b");
  }

  function repartirY(items, minGap, yMin, yMax) {
    const arr = items.map(it => Object.assign({}, it, { yDib: it.y })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < arr.length; i++) {
      if (arr[i].yDib - arr[i - 1].yDib < minGap) arr[i].yDib = arr[i - 1].yDib + minGap;
    }
    if (arr.length && arr[arr.length - 1].yDib > yMax) {
      arr[arr.length - 1].yDib = yMax;
      for (let i = arr.length - 2; i >= 0; i--) {
        if (arr[i + 1].yDib - arr[i].yDib < minGap) arr[i].yDib = arr[i + 1].yDib - minGap;
      }
    }
    if (arr.length && arr[0].yDib < yMin) {
      arr[0].yDib = yMin;
      for (let i = 1; i < arr.length; i++) {
        if (arr[i].yDib - arr[i - 1].yDib < minGap) arr[i].yDib = arr[i - 1].yDib + minGap;
      }
    }
    return arr;
  }

  function analizar(d) {
    const piezas = d.piezas;
    const porId = id => piezas.find(p => p.id === id);
    const pref = pre => piezas.filter(p => p.id.startsWith(pre));

    const postes = pref("poste_");
    const tapas = pref("tapaTrasera_");
    const costados = pref("costado_");
    const patas = pref("pata_");
    const tapaPatas = pref("tapaPata_");
    const tapones40 = pref("tapon40_");

    const ancho = Math.max(...postes.map(p => p.pos[0] + p.dim[0])) - Math.min(...postes.map(p => p.pos[0]));
    const fondo = Math.max(...tapas.map(p => p.pos[1] + p.dim[1]));
    const alto = Math.max(...postes.map(p => p.pos[2] + p.dim[2]));
    const tuboMarco = postes[0].dim[0];
    const altoPata = postes[0].pos[2];
    const pataReg = patas[0].dim[2];
    const pataTapa = tapaPatas[0].dim[2];
    const hPoste = postes[0].dim[2];
    const espesor = costados[0].dim[0];
    const yMarco = costados[0].pos[1];
    const zCostado = costados[0].pos[2];
    const hCostado = costados[0].dim[2];
    const profCostado = costados[0].dim[1];
    const espTapaTras = tapas[0].dim[1];

    const modNums = [...new Set(postes.map(p => Number(p.id.split("_")[1])))].sort((a, b) => a - b);
    const modulos = modNums.map(mNum => {
      const mp = postes.filter(p => p.id.startsWith(`poste_${mNum}_`));
      const x0 = Math.min(...mp.map(p => p.pos[0]));
      const x1 = Math.max(...mp.map(p => p.pos[0] + p.dim[0]));
      const tieneBarra = piezas.some(p => p.id === `barra_${mNum}`);
      return { num: mNum, tipo: tieneBarra ? "A" : "B", x0, x1, M: x1 - x0 };
    });

    const buscarMarca = re => (d.marcas || []).find(m => re.test(m.pieza));

    const marcaCost = buscarMarca(/Tornillos de los costados/i);
    let zTornCostado = [];
    if (marcaCost) {
      const m = marcaCost.texto.match(/a\s+([\d.,\s]+y\s+[\d.,]+)\s*mm/i);
      if (m) zTornCostado = m[1].split(/[,y]+/).map(s => Number(s.trim().replace(",", "."))).filter(n => !Number.isNaN(n));
    }

    const marcaRef = buscarMarca(/Tubos de refuerzo/i);
    let agRef = [];
    let agRefTxt = "";
    if (marcaRef) {
      const m = marcaRef.texto.match(/a\s+([\d.,\s]+y\s+[\d.,]+)\s*mm/i);
      if (m) {
        agRefTxt = m[1].trim();
        agRef = agRefTxt.split(/[,y]+/).map(s => Number(s.trim().replace(",", "."))).filter(n => !Number.isNaN(n));
      }
    }

    const marcaAng = buscarMarca(/Ángulos de apoyo/i);
    const agAngTabla = {};
    if (marcaAng) {
      const re = /El de (\d+) mm:[^.]*y a ([\d.,\s]+y\s+[\d.,]+) mm en la otra/g;
      let m;
      while ((m = re.exec(marcaAng.texto)) !== null) {
        agAngTabla[Number(m[1])] = m[2].trim();
      }
    }

    const marcaHorq = buscarMarca(/^Horquillas/i);
    const horqInfo = { uDentro: "20,5 a 22", uPared: "15", baseAbajo: "7", agBorde: "10" };
    if (marcaHorq) {
      const mU = marcaHorq.texto.match(/de ([\d,]+\s+a\s+[\d,]+) mm por dentro/i);
      const mP = marcaHorq.texto.match(/paredes de (\d+) mm/i);
      const mB = marcaHorq.texto.match(/cara de abajo a (\d+) mm/i);
      const mA = marcaHorq.texto.match(/a (\d+) mm del borde de arriba/i);
      if (mU) horqInfo.uDentro = mU[1];
      if (mP) horqInfo.uPared = mP[1];
      if (mB) horqInfo.baseAbajo = mB[1];
      if (mA) horqInfo.agBorde = mA[1];
    }

    const cTxt = d.cargaTexto || "";
    const leerNum = re => { const m = cTxt.match(re); return m ? m[1] : ""; };
    const cargas = {
      barra: leerNum(/(\d+)\s*kg\s+en\s+la\s+barra/i),
      repisa: leerNum(/(\d+)\s*kg\s+en\s+cada\s+repisa/i),
      piso: leerNum(/(\d+)\s*kg\s+en\s+el\s+piso/i),
      cajon: leerNum(/(\d+)\s*kg\s+por\s+caj/i),
    };

    return {
      piezas, porId, pref, ancho, fondo, alto, tuboMarco, altoPata, pataReg, pataTapa,
      hPoste, espesor, yMarco, zCostado, hCostado, profCostado, espTapaTras, modulos,
      zTornCostado, agRef, agRefTxt, agAngTabla, horqInfo, cargas, tapones40,
    };
  }

  const ETAPAS = [
    ["marco", ["poste_", "tapaPata_", "rielLargo_", "rielCorto_", "pata_", "tapon40_"]],
    ["tapa", ["tapaTrasera_"]],
    ["pernos", ["perno_"]],
    ["anclar", ["anguloParedH_", "anguloParedV_"]],
    ["costados", ["costado_", "corredera", "angPiso_", "angRep_", "horquilla", "baseBisagra"]],
    ["techo", ["techo_"]],
    ["piso", ["pisoRopa_", "refPiso_"]],
    ["barra", ["barra_", "tapon20_"]],
    ["repisas", ["repisa_", "refRep_"]],
    ["cajones", ["fondoCaja_", "ladoCaja", "frenteCaja_", "atrasCaja_", "frenteCajon_", "tiradorCaj_"]],
    ["puertas", ["puerta_", "cazoleta", "tiradorPta_"]],
  ];

  function piezasHasta(d, etapaNombre, resaltarPrefijos) {
    const idx = ETAPAS.findIndex(e => e[0] === etapaNombre);
    const permitidos = ETAPAS.slice(0, idx + 1).flatMap(e => e[1]);
    const filtradas = d.piezas
      .filter(p => permitidos.some(pre => p.id.startsWith(pre)))
      .map(p => Object.assign({}, p, { nombre: p.id }));
    const resaltar = filtradas
      .filter(p => resaltarPrefijos.some(pre => p.id.startsWith(pre)))
      .map(p => p.nombre);
    return { filtradas, resaltar };
  }

  function isoPaso(d, etapaNombre, resaltarPrefijos, op = {}) {
    const { filtradas, resaltar } = piezasHasta(d, etapaNombre, resaltarPrefijos);
    const svg = armado().iso(filtradas, Object.assign({
      lado: 1,
      resaltar,
      pie: op.pie !== undefined ? op.pie : "frente",
    }, op));
    return inyectarEstilo(svg);
  }

  /* ───────────── Paso 1: Medir tu cuarto ───────────── */
  function pasoMedirCuarto(d, a) {
    const W = 480, H = 306, fs = 18;
    const diag = Math.hypot(a.alto, a.fondo);
    const techoMinMm = Math.ceil((diag + 30) / 10) * 10;

    const sc = 136 / a.alto;
    const rw = a.fondo * sc;
    const rh = a.alto * sc;
    const yTecho = 44;
    const yPiso = 228;
    const x1 = 98;

    const x2 = 258;
    const ang = Math.atan2(a.fondo, a.alto);
    const cx = x2, cy = yPiso;
    const rot = (lx, ly) => [
      cx + lx * Math.cos(ang) - ly * Math.sin(ang),
      cy + lx * Math.sin(ang) + ly * Math.cos(ang),
    ];
    const pA = rot(0, 0);
    const pB = rot(-rw, 0);
    const pC = rot(-rw, -rh);
    const pD = rot(0, -rh);
    const maxX = Math.max(pA[0], pB[0], pC[0], pD[0]);

    let body = "";
    body += txt(18, 30, `Ancho total: ${mmEnt(a.ancho)} mm`, fs, "start", "rd-txt-b");
    body += txt(W - 18, 30, `Techo mínimo: ${techoMinMm} mm`, fs, "end", "rd-txt-b");
    body += linea(18, yTecho, W - 18, yTecho, "rd-guia");
    body += linea(18, yPiso, W - 18, yPiso, "det-linea");

    body += rect(x1, yPiso - rh, rw, rh, "rd-new");
    body += txt(x1 + rw / 2, yPiso - rh - 10, "Parado", fs, "middle", "rd-txt");
    body += cotaV(x1 - 12, yPiso - rh, yPiso, `${mmEnt(a.alto)} mm`, fs, true);
    body += cotaH(x1, x1 + rw, yPiso + 14, `${mmEnt(a.fondo)}`, fs, false);

    body += poli([pA, pB, pC, pD], "rd-new2");
    body += linea(pA[0], pA[1], pC[0], pC[1], "rd-flecha");
    body += flecha(x2 - rw - 20, yPiso - 18, x2 - rw - 8, yPiso - 58);

    const xDiag = maxX + 16;
    body += txt(xDiag, 136, "Diagonal:", fs, "start", "rd-txt-b");
    body += txt(xDiag, 160, `${Math.round(diag)} mm`, fs, "start", "rd-txt-b");
    body += txt(x2 + 20, yPiso + 36, "Levantar de frente", fs, "middle", "rd-txt");
    body += txt(W / 2, 294, "Alto y techo: medidos desde el piso", fs, "middle", "rd-txt-sub");

    return [{
      titulo: "Altura del ropero y espacio para levantarlo",
      svg: hoja(W, H, "Ropero parado y al levantarlo de frente con su alto desde el piso, fondo y diagonal", body),
    }];
  }

  /* ───────────── Paso 2: Comprar correderas ───────────── */
  function pasoCorrederas(d, a) {
    const corr = a.porId("correderaIzq_1_1");
    const caja = a.porId("ladoCajaIzq_1_1");
    const nPares = a.pref("correderaIzq_").length;
    const espCorr = corr.dim[0];
    const largoCorr = corr.dim[1];
    const altoCorr = corr.dim[2];
    const espTab = caja.dim[0];

    // Dibujo 1: Riel largo visto de lado (500 × 46 mm)
    const W1 = 440, H1 = 204, fs1 = 16;
    let b1 = "";
    b1 += rect(52, 62, 260, 44, "rd-metal-new");
    b1 += rect(62, 72, 240, 24, "rd-new2");
    [82, 182, 282].forEach(cx => {
      b1 += `<circle class="rd-tornillo" cx="${cx}" cy="84" r="3.5"/>`;
    });
    b1 += cotaH(52, 312, 46, `${mmEnt(largoCorr)} mm (largo)`, fs1, true);
    b1 += cotaV(326, 62, 106, `${mmEnt(altoCorr)} mm`, fs1, false);
    b1 += txt(W1 / 2, 146, `Por ahí corre el cajón · Comprar ${nPares} pares`, fs1, "middle", "rd-txt-b");
    b1 += txt(W1 / 2, 178, "Largo y alto medidos desde el borde de ella", fs1, "middle", "rd-txt-sub");

    // Dibujo 2: Corte con su espesor
    const W2 = 420, H2 = 250, fs2 = 16;
    let b2 = "";
    const y0 = 56, hC = 104;
    const xCost = 48, wTab = 42;
    const xCorr = xCost + wTab + 6, wCorr = 36;
    const xCaja = xCorr + wCorr + 6;

    b2 += rect(xCost, y0 - 12, wTab, hC + 24, "rd-prev");
    b2 += txt(xCost + wTab / 2, y0 + hC + 34, "Costado", fs2, "middle", "rd-txt");
    b2 += txt(xCost + wTab / 2, y0 + hC + 54, `${mmEnt(espTab)} mm`, fs2, "middle", "rd-txt-sub");

    b2 += rect(xCorr, y0, wCorr, hC, "rd-metal-new");
    b2 += rect(xCorr + 9, y0 + 18, wCorr - 18, hC - 36, "rd-new2");
    b2 += cotaH(xCorr, xCorr + wCorr, y0 - 18, `${mmTxt(espCorr)} mm`, fs2, true);

    b2 += rect(xCaja, y0 - 6, wTab, hC + 12, "rd-tabla");
    b2 += txt(xCaja + wTab / 2, y0 + hC + 34, "Caja", fs2, "middle", "rd-txt");
    b2 += txt(xCaja + wTab / 2, y0 + hC + 54, `${mmEnt(espTab)} mm`, fs2, "middle", "rd-txt-sub");

    const xInfo = 212;
    b2 += txt(xInfo, 42, "Espesor cerrado:", fs2, "start", "rd-txt-b");
    b2 += txt(xInfo, 68, `12,7 a ${mmTxt(espCorr)} mm`, fs2, "start", "rd-txt");
    b2 += txt(xInfo, 102, "Medido desde costado", fs2, "start", "rd-txt-sub");
    b2 += txt(xInfo, 124, "hasta la caja.", fs2, "start", "rd-txt-sub");
    b2 += txt(xInfo, 166, "Si mide distinto,", fs2, "start", "rd-txt-sub");
    b2 += txt(xInfo, 188, "ajusta la caja.", fs2, "start", "rd-txt-sub");

    return [
      {
        titulo: `Corredera vista de lado (${nPares} pares)`,
        svg: hoja(W1, H1, "Corredera telescópica vista de lado con su largo y alto en milímetros", b1),
      },
      {
        titulo: "Corte: cómo medir el espesor de la corredera",
        svg: hoja(W2, H2, "Corte de la corredera entre costado y caja mostrando su espesor en milímetros", b2),
      },
    ];
  }

  /* ───────────── Paso 3: Preparar costados en la mesa ───────────── */
  function dibujoCostadoModulo(d, a, mod) {
    const mNum = mod.num;
    const cost = a.porId(`costado_${mNum}_1`);
    const zBase = cost.pos[2];
    const hCost = cost.dim[2];
    const profCost = cost.dim[1];
    const yFrontCost = cost.pos[1];

    const W = 600, H = 696, fs = 22;
    const xC = 16, wC = 92;
    const yTop = 36, yBot = 408, hDib = yBot - yTop;
    const scZ = hDib / hCost;
    const scY = wC / profCost;
    const zToY = zRel => yBot - zRel * scZ;
    const yToX = yAbs => xC + Math.max(0, Math.min(profCost, yAbs - yFrontCost)) * scY;

    let body = "";
    body += txt(xC, 24, "FRENTE", fs, "start", "rd-txt-sub");
    body += txt(xC + wC + 10, 24, "ATRÁS", fs, "start", "rd-txt-sub");

    body += rect(xC, yTop, wC, hDib, "rd-tabla", ` data-pieza="${esc(cost.id)}"`);
    body += linea(xC - 8, yBot, xC + wC + 12, yBot, "det-linea");

    const etiqs = [];

    const corrs = a.pref(`correderaIzq_${mNum}_`);
    corrs.forEach((c, idx) => {
      const zEje = c.pos[2] + c.dim[2] / 2 - zBase;
      const y1 = zToY(c.pos[2] + c.dim[2] - zBase);
      const y2 = zToY(c.pos[2] - zBase);
      const rx = yToX(c.pos[1]);
      const rw = Math.min(xC + wC - rx, c.dim[1] * scY);
      body += rect(rx, y1, rw, Math.max(6, y2 - y1), "rd-metal-new", ` data-pieza="${esc(c.id)}"`);
      body += linea(rx, zToY(zEje), rx + rw, zToY(zEje), "rd-cota");
      etiqs.push({ y: zToY(zEje), txt: `Corredera ${idx + 1}, centro: ${mmEnt(zEje)}`, xObj: rx + rw });
    });

    const bases = a.pref(`baseBisagraIzq_${mNum}_`);
    bases.forEach((b, idx) => {
      const zEje = b.pos[2] + b.dim[2] / 2 - zBase;
      const y1 = zToY(b.pos[2] + b.dim[2] - zBase);
      const y2 = zToY(b.pos[2] - zBase);
      const rx = yToX(b.pos[1]);
      const rw = Math.max(12, b.dim[1] * scY);
      body += rect(rx, y1, rw, Math.max(8, y2 - y1), "rd-metal-new", ` data-pieza="${esc(b.id)}"`);
      etiqs.push({ y: zToY(zEje), txt: `Bisagra ${idx + 1}, centro: ${mmEnt(zEje)}`, xObj: rx + rw });
    });

    const angPiso = a.porId(`angPiso_${mNum}_1`);
    if (angPiso) {
      const zAbajo = angPiso.pos[2] - zBase;
      const y1 = zToY(zAbajo + angPiso.dim[2]);
      const y2 = zToY(zAbajo);
      const rx = yToX(angPiso.pos[1]);
      const rw = Math.min(xC + wC - rx, angPiso.dim[1] * scY);
      body += rect(rx, y1, rw, Math.max(6, y2 - y1), "rd-new", ` data-pieza="${esc(angPiso.id)}"`);
      etiqs.push({ y: (y1 + y2) / 2, txt: `Ángulo del piso, cara de abajo: ${mmEnt(zAbajo)}`, xObj: rx + rw });
    }

    const angReps = a.pref(`angRep_${mNum}_`).filter(p => p.id.endsWith("_1"));
    angReps.forEach((r, idx) => {
      const zAbajo = r.pos[2] - zBase;
      const y1 = zToY(zAbajo + r.dim[2]);
      const y2 = zToY(zAbajo);
      const rx = yToX(r.pos[1]);
      const rw = Math.min(xC + wC - rx, r.dim[1] * scY);
      body += rect(rx, y1, rw, Math.max(6, y2 - y1), "rd-new", ` data-pieza="${esc(r.id)}"`);
      etiqs.push({ y: (y1 + y2) / 2, txt: `Ángulo repisa ${idx + 1}, abajo: ${mmEnt(zAbajo)}`, xObj: rx + rw });
    });

    const horq = a.porId(`horquilla_${mNum}_1`);
    if (horq) {
      const z1 = horq.pos[2] - zBase;
      const z2 = horq.pos[2] + horq.dim[2] - zBase;
      const y1 = zToY(z2), y2 = zToY(z1);
      const rx = yToX(horq.pos[1]);
      const rw = Math.max(12, horq.dim[1] * scY);
      body += rect(rx, y1, rw, Math.max(10, y2 - y1), "rd-metal-new", ` data-pieza="${esc(horq.id)}"`);
      etiqs.push({ y: (y1 + y2) / 2, txt: `Horquilla, de ${mmEnt(z1)} a ${mmEnt(z2)}`, xObj: rx + rw });
    }

    const minGap = fs + 12;
    repartirY(etiqs, minGap, yTop + 14, yBot - 14).forEach(it => {
      body += linea(it.xObj, it.y, xC + wC + 10, it.yDib, "rd-cota");
      body += txt(xC + wC + 16, it.yDib + fs * 0.35, it.txt, fs, "start", "rd-txt-b");
    });

    // Bloque inferior: desde abajo + distancias desde el borde de adelante + tornillos por pieza
    const dCorr = Math.round(corrs[0].pos[1] - yFrontCost);
    const dBis0 = Math.round(bases[0].pos[1] - yFrontCost);
    const dBis1 = Math.round(bases[0].pos[1] + bases[0].dim[1] - yFrontCost);
    const dPiso0 = Math.round(angPiso.pos[1] - yFrontCost);
    const dPiso1 = Math.round(angPiso.pos[1] + angPiso.dim[1] - yFrontCost);
    const dRep0 = Math.round(angReps[0].pos[1] - yFrontCost);
    const dRep1 = Math.round(angReps[0].pos[1] + angReps[0].dim[1] - yFrontCost);

    body += txt(16, 438, `Alturas desde abajo de la tabla (alto: ${mmEnt(hCost)} mm)`, fs, "start", "rd-txt-b");
    body += linea(16, 452, W - 16, 452, "rd-guia");
    body += txt(16, 480, "Desde el borde de adelante (y tornillos 4×16):", fs, "start", "rd-txt-b");
    body += txt(16, 512, `${dCorr < 0 ? `Corredera: sale ${-dCorr} mm` : dCorr === 0 ? "Corredera: al ras del borde" : `Corredera: ${dCorr} mm`} · 3 tornillos c/u`, fs, "start", "rd-txt");
    body += txt(16, 544, `Base de la bisagra: ${dBis0} a ${dBis1} mm · 2 tornillos c/u`, fs, "start", "rd-txt");
    body += txt(16, 576, `Ángulo piso: ${dPiso0} a ${dPiso1} mm · 3 tornillos`, fs, "start", "rd-txt");
    body += txt(16, 608, `Ángulo repisa: ${dRep0} a ${dRep1} mm · 3 tornillos`, fs, "start", "rd-txt");
    if (horq) {
      const dH0 = Math.round(horq.pos[1] - yFrontCost);
      const dH1 = Math.round(horq.pos[1] + horq.dim[1] - yFrontCost);
      body += txt(16, 640, `Horquilla: ${dH0} a ${dH1} mm · 2 tornillos`, fs, "start", "rd-txt");
      body += txt(16, 674, "Horquilla: sostiene la barra", fs, "start", "rd-txt-sub");
    } else {
      body += txt(16, 646, "Corredera: por ahí corre el cajón", fs, "start", "rd-txt-sub");
    }

    return {
      titulo: a.modulos.length === 1 ? "Costado sobre la mesa" : `Módulo ${mNum} (${mNum === 1 ? "izquierda" : "derecha"}): sus dos costados llevan esto`,
      svg: hoja(W, H, `Costado del módulo ${mNum} con alturas desde abajo de la tabla y distancias desde el borde de adelante`, body),
    };
  }

  function dibujoCostadosEspejo(d) {
    const W = 460, H = 346, fs = 17;
    const yTop = 44, hC = 178, wC = 156;
    const xIzq = 58, xDer = 246;
    let body = "";
    body += txt(xIzq + wC / 2, 28, "Derecho", fs, "middle", "rd-txt-b");
    body += txt(W / 2, 28, "FRENTE", fs, "middle", "rd-txt-sub");
    body += txt(xDer + wC / 2, 28, "Izquierdo", fs, "middle", "rd-txt-b");

    // Dos costados acostados con los bordes FRENTE tocándose al medio
    body += rect(xIzq, yTop, wC, hC, "rd-tabla");
    body += rect(xDer, yTop, wC, hC, "rd-tabla");
    body += linea(W / 2, yTop - 4, W / 2, yTop + hC + 4, "rd-guia");

    // Herrajes reflejados respecto al eje central (xIzq + wC = 214, xDer = 246)
    // Todo sale de las piezas del módulo 1, a escala
    const co = d.piezas.find(p => p.id === "costado_1_1"), sy = wC / co.dim[1], sz = hC / co.dim[2];
    for (const p of d.piezas.filter(x => /^(correderaIzq|angPiso|angRep|baseBisagraIzq|horquilla)_1_/.test(x.id) && Math.abs(x.pos[0] - co.pos[0] - co.dim[0]) < 1)) {
      const w = p.dim[1] * sy, h = Math.max(4, p.dim[2] * sz), dF = (p.pos[1] - co.pos[1]) * sy;
      const y = yTop + hC - (p.pos[2] - co.pos[2] + p.dim[2] / 2) * sz - h / 2;
      body += rect(xIzq + wC - dF - w, y, w, h, "rd-new", ` data-espejo="${esc(p.id)}"`);
      body += rect(xDer + dF, y, w, h, "rd-new", ` data-espejo="${esc(p.id)}"`);
    }

    body += txt(W / 2, 254, "Los bordes FRENTE se tocan al medio", fs, "middle", "rd-txt-b");
    body += txt(W / 2, 282, "Caras de adentro hacia arriba: son reflejados", fs, "middle", "rd-txt-sub");
    body += txt(W / 2, 310, "Izquierdo: el que queda a tu izquierda", fs, "middle", "rd-txt-b");
    body += txt(W / 2, 334, "cuando miras el ropero de frente", fs, "middle", "rd-txt-b");

    return {
      titulo: "Costado izquierdo y derecho: van en espejo",
      svg: hoja(W, H, "Dos costados acostados con los bordes de adelante tocándose al medio mostrando los herrajes reflejados", body),
    };
  }

  function detalleTornilloMelamina(a) {
    const W = 420, H = 260, fs = 16;
    const esp = a.espesor;
    const sc = 4;
    const yTab = 82, hTab = esp * sc;
    const hAng = 3 * sc;
    const entra = 16 - 3;

    let body = "";
    body += rect(36, yTab, 210, hTab, "rd-tabla");
    body += txt(62, yTab + hTab + 26, `Melamina ${mmEnt(esp)} mm`, fs, "start", "rd-txt");

    body += rect(86, yTab - hAng, 110, hAng, "rd-metal-new");
    body += txt(204, yTab - hAng - 4, "Herraje (3 mm)", fs, "start", "rd-txt");

    const tx = 140;
    const punta = yTab + entra * sc;
    body += poli([
      [tx - 8, yTab - hAng - 6], [tx + 8, yTab - hAng - 6],
      [tx + 4, yTab - hAng], [tx + 4, punta - 10],
      [tx, punta], [tx - 4, punta - 10], [tx - 4, yTab - hAng],
    ], "rd-tornillo");
    body += flecha(tx, 14, tx, yTab - hAng - 12);
    body += txt(tx + 14, 34, "4 × 16 desde arriba", fs, "start", "rd-txt-b");

    body += cotaV(256, yTab, punta, `Entra ${entra} mm`, fs, false);
    body += txt(264, yTab + hTab - 4, "No traspasa", fs, "start", "rd-txt-sub");
    body += txt(W / 2, 218, "3 en corredera/ángulo · 2 en bisagra/horquilla", fs, "middle", "rd-txt-sub");
    body += txt(W / 2, 246, "Ángulo: su parte acostada queda arriba", fs, "middle", "rd-txt-b");

    return {
      titulo: "Cómo entra el tornillo 4 × 16 en el costado",
      svg: hoja(W, H, "Corte de la tabla de melamina con herraje y tornillo 4 por 16 entrando desde arriba", body),
    };
  }

  function separarCorredera() {
    const W = 460, H = 290, fs = 17;
    let b = rect(30, 40, 190, 44, "rd-metal-new") + rect(38, 50, 174, 24, "rd-tabla");
    b += rect(246, 50, 184, 24, "rd-new2") + rect(254, 57, 34, 10, "rd-tornillo");
    b += flecha(330, 62, 400, 62);
    b += txt(125, 110, "Parte del costado", fs, "middle", "rd-txt-b") + txt(338, 110, "Parte del cajón", fs, "middle", "rd-txt-b");
    b += txt(24, 154, "1) Estira la corredera hasta el final", fs, "start", "rd-txt");
    b += txt(24, 184, "2) Aprieta la palanquita negra y tira", fs, "start", "rd-txt");
    b += txt(24, 214, "3) Al costado va la parte de afuera", fs, "start", "rd-txt");
    b += txt(24, 244, "4) Guarda la otra para la caja", fs, "start", "rd-txt");
    b += txt(24, 274, "Si la tuya trae hoja, manda su hoja", fs, "start", "rd-txt-sub");
    return { titulo: "Cómo se separa la corredera en dos partes", svg: hoja(W, H, "La corredera separada en la parte del costado y la parte del cajón, con su palanquita", b) };
  }

  function pasoCostadosMesa(d, a) {
    const out = [dibujoCostadoModulo(d, a, a.modulos[0])];
    if (a.modulos.length > 1 && a.modulos[1].tipo !== a.modulos[0].tipo) {
      out.push(dibujoCostadoModulo(d, a, a.modulos[1]));
    }
    out.push(dibujoCostadosEspejo(d));
    out.push(separarCorredera());
    out.push(detalleTornilloMelamina(a));
    return out;
  }

  /* ───────────── Paso 4: Entrar y parar cada marco ───────────── */
  function detallePataYTapon(a) {
    const W = 420, H = 264, fs = 16;
    let body = "";

    const x1 = 68, wT = 68, yT1 = 72;
    body += rect(x1, yT1, wT, 122, "rd-prev");
    body += rect(x1 + 8, yT1 + 10, wT - 16, 112, "rd-tabla");
    body += rect(x1, yT1 - 12, wT, 12, "rd-new");
    body += flecha(x1 + wT / 2, 16, x1 + wT / 2, yT1 - 18);
    body += txt(x1 + wT / 2, 220, `Tapón ${mmEnt(a.tuboMarco)}×${mmEnt(a.tuboMarco)}`, fs, "middle", "rd-txt-b");
    body += txt(x1 + wT / 2, 242, "Arriba del poste", fs, "middle", "rd-txt-sub");

    const x2 = 248, yB = 154, hPata = 42;
    body += rect(x2, 36, wT, yB - 36, "rd-prev");
    body += rect(x2, yB - 10, wT, 10, "rd-metal");
    body += rect(x2 + wT / 2 - 14, yB - 24, 28, 14, "rd-metal");
    body += rect(x2 + wT / 2 - 7, yB - 24, 14, hPata + 12, "rd-new");
    body += rect(x2 + wT / 2 - 22, yB + hPata - 12, 44, 12, "rd-new");
    body += linea(210, yB + hPata, 396, yB + hPata, "det-linea");
    body += flecha(x2 + wT / 2, yB + hPata + 30, x2 + wT / 2, yB + hPata + 5);
    body += cotaV(x2 + wT + 14, yB, yB + hPata, `${mmEnt(a.pataReg)} mm`, fs, false);
    body += txt(x2 + wT / 2, 250, "Pata M8 desde el piso", fs, "middle", "rd-txt-b");

    return {
      titulo: "Tapón arriba y pata regulable abajo",
      svg: hoja(W, H, "Detalle del tapón plástico arriba del poste y la pata regulable enroscada abajo desde el piso", body),
    };
  }

  function pasoEntrarMarco(d, a) {
    return [
      {
        titulo: "Marco parado con patas y tapones",
        svg: isoPaso(d, "marco", ["pata_", "tapon40_"], {
          etiqueta: "Marco de metal parado con patas regulables abajo y tapones arriba resaltados",
        }),
      },
      detallePataYTapon(a),
    ];
  }

  /* ───────────── Paso 5: Tapa trasera ───────────── */
  function pasoTapaTrasera(d, a) {
    const W = 440, H = 296, fs = 16;
    const sc = Math.min(250 / a.ancho, 174 / a.alto);
    const mw = a.ancho * sc;
    const mh = a.hPoste * sc;
    const x0 = 112, yBot = 216, yTop = yBot - mh;

    let body = "";
    const nV = Math.max(3, Math.round(a.hPoste / 250));
    a.modulos.forEach((mod, idx) => {
      const mx = x0 + mod.x0 * sc + (idx > 0 ? 1.5 : 0);
      const mAncho = mod.M * sc - (a.modulos.length === 2 ? 1.5 : 0);
      body += rect(mx, yTop, mAncho, mh, "rd-new");
      const nH = Math.max(2, Math.round(mod.M / 250));
      for (let k = 0; k <= nV; k++) {
        const y = yTop + (mh * k) / nV;
        body += `<circle class="rd-tornillo" cx="${num(mx + 4)}" cy="${num(y)}" r="2.6"/>`;
        body += `<circle class="rd-tornillo" cx="${num(mx + mAncho - 4)}" cy="${num(y)}" r="2.6"/>`;
      }
      for (let k = 1; k < nH; k++) {
        const x = mx + (mAncho * k) / nH;
        body += `<circle class="rd-tornillo" cx="${num(x)}" cy="${num(yTop + 4)}" r="2.6"/>`;
        body += `<circle class="rd-tornillo" cx="${num(x)}" cy="${num(yBot - 4)}" r="2.6"/>`;
      }
    });

    body += linea(x0 - 16, yBot + 10, x0 + mw + 16, yBot + 10, "det-linea");
    body += cotaV(x0 - 10, yTop, yBot, `${mmEnt(a.hPoste)} mm`, fs, true);
    body += cotaH(x0, x0 + mw, yTop - 10, `${mmEnt(a.ancho)} mm`, fs, true);
    body += txt(W / 2, yBot + 36, `Empieza a ${mmEnt(a.altoPata)} mm desde el piso`, fs, "middle", "rd-txt-b");
    const nota = a.modulos.length === 2
      ? "2 tapas: 1 tornillo cada 250 en todo su borde"
      : "1 tornillo cada 250 mm en todo el borde";
    body += txt(W / 2, yBot + 62, nota, fs, "middle", "rd-txt");

    const W2 = 380, H2 = 196, fs2 = 15;
    let d2 = "";
    d2 += rect(80, 36, 86, 86, "rd-prev");
    d2 += rect(92, 48, 62, 62, "rd-tabla");
    d2 += txt(123, 84, "Poste", fs2, "middle", "rd-txt");
    d2 += rect(166, 20, 14, 118, "rd-new");
    d2 += txt(173, 162, `Tapa ${mmEnt(a.espTapaTras)} mm`, fs2, "middle", "rd-txt-b");
    const yt = 79;
    d2 += poli([
      [190, yt - 9], [190, yt + 9], [182, yt + 4], [148, yt + 4],
      [140, yt], [148, yt - 4], [182, yt - 4],
    ], "rd-tornillo");
    d2 += flecha(258, yt, 196, yt);
    d2 += txt(264, yt - 6, "4,2 × 16 mm", fs2, "start", "rd-txt-b");
    d2 += txt(264, yt + 15, "cada 250 mm", fs2, "start", "rd-txt-sub");
    d2 += txt(W2 / 2, 186, "A 20 mm desde el borde de la tapa", fs2, "middle", "rd-txt-sub");

    return [
      {
        titulo: "Tapa trasera vista desde atrás",
        svg: hoja(W, H, "Vista trasera del ropero mostrando una tapa por módulo desde 18 mm del piso y tornillos cada 250 mm", body),
      },
      {
        titulo: "Cómo atornillar la tapa al poste",
        svg: hoja(W2, H2, "Corte del poste y la tapa trasera con tornillo 4,2 por 16 entrando desde atrás", d2),
      },
    ];
  }

  /* ───────────── Paso 6: Unir módulos con pernos ───────────── */
  function pasoUnirPernos(d, a) {
    const pernosAd = a.pref("perno_adelante_");
    const alturas = pernosAd.map(p => p.pos[2] + p.dim[2] / 2).sort((x, y) => x - y);
    const largoPerno = pernosAd[0].dim[0];
    const diamPerno = pernosAd[0].dim[1];
    const totalPernos = a.pref("perno_").length;

    const W = 460, H = 352, fs = 17;
    const xP1 = 152, xP2 = 264, wP = 24;
    const yBot = 280, yTop = 36, hDib = yBot - yTop;
    const zToY = z => yBot - (z / a.alto) * hDib;

    let body = "";
    body += txt(xP1 + wP / 2, 24, "Poste frente", fs, "middle", "rd-txt-sub");
    body += txt(xP2 + wP / 2, 24, "Poste atrás", fs, "middle", "rd-txt-sub");
    body += rect(xP1, yTop, wP, hDib, "rd-prev");
    body += rect(xP2, yTop, wP, hDib, "rd-prev");
    body += linea(80, yBot, 380, yBot, "det-linea");
    body += txt(W / 2, yBot + 28, `Alturas al centro desde el piso (${totalPernos} pernos)`, fs, "middle", "rd-txt-b");
    body += txt(W / 2, yBot + 54, "Los agujeros ya vienen hechos por el soldador", fs, "middle", "rd-txt-sub");

    alturas.forEach((z, idx) => {
      const y = zToY(z);
      body += `<circle class="rd-metal-new" cx="${num(xP1 + wP / 2)}" cy="${num(y)}" r="6"/>`;
      body += `<circle class="rd-metal-new" cx="${num(xP2 + wP / 2)}" cy="${num(y)}" r="6"/>`;
      body += linea(122, y, xP1, y, "rd-cota");
      body += txt(116, y + fs * 0.35, `${mmEnt(z)} mm`, fs, "end", "rd-txt-b");
      body += txt(xP2 + wP + 14, y + fs * 0.35, `Perno ${idx + 1}`, fs, "start", "rd-txt");
    });

    const W2 = 460, H2 = 278, fs2 = 17;
    const t = 78, y0 = 76, x1 = 148, x2 = x1 + t, yc = y0 + t / 2;
    let d2 = "";
    d2 += rect(x1, y0, t, t, "rd-prev");
    d2 += rect(x1 + 8, y0 + 8, t - 16, t - 16, "rd-tabla");
    d2 += rect(x2, y0, t, t, "rd-prev");
    d2 += rect(x2 + 8, y0 + 8, t - 16, t - 16, "rd-tabla");
    d2 += rect(x1, yc - 14, t, 8, "rd-metal");
    d2 += rect(x1, yc + 6, t, 8, "rd-metal");
    d2 += rect(x2, yc - 14, t, 8, "rd-metal");
    d2 += rect(x2, yc + 6, t, 8, "rd-metal");
    d2 += rect(x1 - 18, yc - 14, 12, 28, "rd-metal-new");
    d2 += rect(x1 - 6, yc - 18, 6, 36, "rd-tornillo");
    d2 += rect(x1, yc - 6, t * 2 + 16, 12, "rd-metal-new");
    d2 += rect(x2 + t, yc - 14, 14, 28, "rd-tornillo");

    d2 += flecha(50, yc, x1 - 24, yc);
    d2 += txt(16, yc - 18, "Entra", fs2, "start", "rd-txt-b");

    // Rótulos señalando arandela, casquillo y tuerca soldada
    d2 += linea(x1 - 3, yc - 18, 96, 49, "rd-cota");
    d2 += txt(16, 42, "Arandela", fs2, "start", "rd-txt-b");

    d2 += linea(x1 + t / 2, yc - 14, x1 + t / 2, 46, "rd-cota");
    d2 += txt(x1 + t / 2, 34, "Casquillo", fs2, "middle", "rd-txt-b");

    d2 += linea(x2 + t + 7, yc - 14, 340, 49, "rd-cota");
    d2 += txt(444, 42, "Tuerca soldada", fs2, "end", "rd-txt-b");

    d2 += txt(W2 / 2, y0 + t + 32, `Casquillo: tubito que ya soldó el soldador`, fs2, "middle", "rd-txt-b");
    d2 += txt(W2 / 2, y0 + t + 60, `${totalPernos} pernos M${mmEnt(diamPerno)}×${mmEnt(largoPerno)} (con fijador) · de lado a lado`, fs2, "middle", "rd-txt-sub");

    return [
      {
        titulo: "Alturas de los pernos en los postes del medio",
        svg: hoja(W, H, "Vista lateral de los postes del medio con las tres alturas de pernos desde el piso", body),
      },
      {
        titulo: "El perno por dentro de los dos postes",
        svg: hoja(W2, H2, "Corte de los dos postes unidos rotulando arandela, casquillo y tuerca soldada", d2),
      },
    ];
  }

  /* ───────────── Paso 7: Arrimar, nivelar y anclar ───────────── */
  function pasoAnclar(d, a) {
    const angH = a.porId("anguloParedH_1_1");
    const angV = a.porId("anguloParedV_1_1");
    const alaH = angH.dim[1];
    const alaV = angV.dim[2];
    const distPunta = Math.round(angH.pos[0] + angH.dim[0] / 2 - a.modulos[0].x0);

    const W = 480, H = 344, fs = 18;
    const xPared = 304, yTope = 152;
    const wRiel = 74;
    const xRiel = xPared - 12 - wRiel;

    let body = "";
    body += rect(xPared, 22, 82, 208, "rd-pared");
    body += txt(xPared + 41, 220, "PARED", fs, "middle", "rd-txt-b");

    body += rect(xRiel, yTope, wRiel, wRiel, "rd-prev");
    body += rect(xRiel + 8, yTope + 8, wRiel - 16, wRiel - 16, "rd-tabla");
    body += txt(xRiel - 10, yTope + 32, "Riel de atrás", fs, "end", "rd-txt-b");
    body += txt(xRiel - 10, yTope + 56, "del marco", fs, "end", "rd-txt");

    body += rect(xRiel, yTope - 10, xPared - xRiel, 10, "rd-metal-new");
    body += rect(xPared - 10, yTope - 108, 10, 108, "rd-metal-new");

    const yTaco = yTope - 58;
    body += rect(xPared, yTaco - 11, 64, 22, "rd-taco");
    body += rect(xPared - 18, yTaco - 5, 82, 10, "rd-tornillo");
    body += flecha(184, yTaco, xPared - 24, yTaco);
    body += txt(176, yTaco - 6, "1 tornillo 6×70", fs, "end", "rd-txt-b");
    body += txt(176, yTaco + 16, "desde adentro", fs, "end", "rd-txt");

    body += txt(xPared + 41, 174, "Taco 8×40", fs, "middle", "rd-txt-b");
    body += txt(xPared + 41, 196, "(tarugo)", fs, "middle", "rd-txt-sub");

    body += flecha(xRiel + 22, yTope - 40, xRiel + 22, yTope - 14);
    body += flecha(xRiel + 50, yTope - 40, xRiel + 50, yTope - 14);
    body += txt(xRiel - 10, yTope - 14, "2 tornillos 4,8×32", fs, "end", "rd-txt-b");

    body += cotaV(xPared + 94, yTope - 108, yTope, `${mmEnt(alaV)} mm`, fs, false);

    body += txt(W / 2, 260, `Riel de ARRIBA · Parte acostada: ${mmEnt(alaH)} mm`, fs, "middle", "rd-txt-b");
    body += txt(W / 2, 286, `Centro a ${distPunta} mm de cada punta del módulo`, fs, "middle", "rd-txt");
    body += txt(W / 2, 312, "1) Broca 8 de pared, 70 mm hondo", fs, "middle", "rd-txt-sub");
    body += txt(W / 2, 336, "2) Meter taco 8×40   3) Apretar tornillo 6×70", fs, "middle", "rd-txt-sub");

    return [
      {
        titulo: "Ángulo, taco y tornillo en la pared (2 por módulo)",
        svg: hoja(W, H, "Vista de costado del anclaje a la pared sobre el riel de atrás del marco con orden de taladrado, taco y tornillo", body),
      },
      {
        titulo: "Cómo revisar el nivel con las patas (4 por módulo, ya puestas bajo los postes)",
        svg: inyectarEstilo(armado().detalleNivel()),
      },
    ];
  }

  /* ───────────── Paso 8: Colocar y atornillar los costados ───────────── */
  // Corte de costado: qué va delante del marco. Todo sale de las piezas
  function corteFrente(d, a, arriba) {
    const W = 460, H = 290, fs = 17, K = 1.6;
    const pu = a.porId("puerta_1_1"), po = a.porId("poste_1_1"), te = a.porId("techo_1"), f1 = a.porId("frenteCajon_1_1");
    const X = y => 40 + y * K, alto = po.pos[2] + po.dim[2];
    let b = rect(X(po.pos[1]), 34, po.dim[1] * K, 150, "rd-metal", ` data-poste="${po.pos[1]}"`);
    const pz = arriba ? pu : f1;
    b += rect(X(pz.pos[1]), arriba ? 34 + (alto - pu.pos[2] - pu.dim[2]) * K : 34, pz.dim[1] * K, arriba ? 150 - (alto - pu.pos[2] - pu.dim[2]) * K : 150 - (f1.pos[2] - po.pos[2]) * K, "rd-new");
    if (arriba) b += rect(X(te.pos[1]), 34 + (alto - te.pos[2] - te.dim[2]) * K, 118, te.dim[2] * K, "rd-new2");
    const luz = po.pos[1] - pz.pos[1] - pz.dim[1];
    b += txt(218, 56, arriba ? "Puerta: por DELANTE" : "Frente: por DELANTE", fs, "start", "rd-txt-b") + txt(218, 80, "del marco, no adentro", fs, "start", "rd-txt");
    b += txt(218, 124, `Por detrás: ${mmEnt(luz)} mm libres`, fs, "start", "rd-txt-b") + txt(218, 148, "desde el marco", fs, "start", "rd-txt");
    b += linea(X(0) - 6, 184, 200, 184, "rd-guia");
    b += txt(W / 2, 218, "Frente del ropero a la izquierda", fs, "middle", "rd-txt-sub");
    b += txt(W / 2, 246, "Costado, techo y piso de la ropa:", fs, "middle", "rd-txt") + txt(W / 2, 270, "borde de adelante al ras del marco", fs, "middle", "rd-txt-b");
    return { titulo: "Corte de costado: qué va delante del marco", svg: hoja(W, H, "Corte de costado del frente del ropero: la puerta o el frente pasan por delante del marco", b) };
  }

  function ajustarBisagra() {
    const W = 460, H = 264, fs = 17;
    let b = rect(40, 40, 170, 60, "rd-metal-new") + `<circle class="rd-tornillo" cx="85" cy="70" r="9"/><circle class="rd-tornillo" cx="165" cy="70" r="9"/>`;
    b += txt(85, 124, "1", fs, "middle", "rd-txt-b") + txt(165, 124, "2", fs, "middle", "rd-txt-b");
    b += txt(232, 60, "1: mueve de lado", fs, "start", "rd-txt-b") + txt(232, 88, "2: acerca o aleja", fs, "start", "rd-txt-b");
    b += txt(24, 160, "Media vuelta, cierra y mira", fs, "start", "rd-txt");
    b += txt(24, 188, "Más arriba o abajo: afloja la base", fs, "start", "rd-txt");
    b += txt(24, 216, "Si la tuya trae hoja, manda su hoja", fs, "start", "rd-txt-sub");
    b += txt(24, 244, "Antes: engánchala en su base del costado", fs, "start", "rd-txt-b");
    return { titulo: "Cómo se ajusta la bisagra", svg: hoja(W, H, "Los dos tornillos de la bisagra: uno mueve la puerta de lado y el otro la acerca o aleja", b) };
  }

  function pasoColocarCostados(d, a) {
    const pAdel = a.porId("poste_1_1");
    const pAtras = a.porId("poste_1_3");
    const cost1 = a.porId("costado_1_1");
    const distAdel = Math.round((pAdel.pos[1] + pAdel.dim[1] / 2) - cost1.pos[1]);
    const distAtras = Math.round((cost1.pos[1] + cost1.dim[1]) - (pAtras.pos[1] + pAtras.dim[1] / 2));

    const svgIso = isoPaso(d, "costados", ["costado_"], {
      etiqueta: "El marco ya anclado con los costados de melamina resaltados entrando por el frente",
      pie: "Los costados entran por el frente",
    });

    const W = 460, H = 408, fs = 17;
    const xP1 = 158, xP2 = 304, wP = 20;
    const yBot = 280, yTop = 26, hDib = yBot - yTop;
    const zToY = z => yBot - (z / a.alto) * hDib;

    let body = "";
    body += rect(xP1, yTop, wP, hDib, "rd-prev");
    body += rect(xP2, yTop, wP, hDib, "rd-prev");
    body += rect(xP1, zToY(a.zCostado + a.hCostado), xP2 + wP - xP1, zToY(a.zCostado) - zToY(a.zCostado + a.hCostado), "rd-new2");
    body += linea(90, yBot, 380, yBot, "det-linea");
    body += txt(W / 2, yBot + 26, `Alturas desde el piso · Apoya a ${mmEnt(a.zCostado)} mm`, fs, "middle", "rd-txt-b");
    body += txt(W / 2, yBot + 50, `A ${distAdel} mm desde borde adelante y ${distAtras} mm atrás`, fs, "middle", "rd-txt");
    body += txt(W / 2, yBot + 72, "4 tornillos 4,8×32 por poste (8 por costado)", fs, "middle", "rd-txt-sub");
    const desdeTabla = a.zTornCostado.map(z => mmEnt(z - a.zCostado));
    body += txt(W / 2, yBot + 98, "¿Alargaste las patas? Desde abajo de la tabla:", fs, "middle", "rd-txt");
    body += txt(W / 2, yBot + 120, `${desdeTabla.slice(0, -1).join(", ")} y ${desdeTabla[desdeTabla.length - 1]} mm`, fs, "middle", "rd-txt-b");

    const etiqs = a.zTornCostado.map(z => ({ y: zToY(z), z }));
    repartirY(etiqs, fs + 10, yTop + 14, yBot - 16).forEach(it => {
      body += `<circle class="rd-tornillo" cx="${num(xP1 + wP / 2)}" cy="${num(it.y)}" r="4.5"/>`;
      body += `<circle class="rd-tornillo" cx="${num(xP2 + wP / 2)}" cy="${num(it.y)}" r="4.5"/>`;
      body += linea(122, it.yDib, xP1, it.y, "rd-cota");
      body += txt(116, it.yDib + fs * 0.35, `${mmEnt(it.z)} mm`, fs, "end", "rd-txt-b");
    });

    const W3 = 400, H3 = 202, fs3 = 15;
    let d3 = "";
    d3 += rect(74, 30, 82, 92, "rd-prev");
    d3 += rect(86, 42, 58, 68, "rd-tabla");
    d3 += txt(115, 81, "Poste", fs3, "middle", "rd-txt");
    d3 += rect(156, 20, 34, 112, "rd-new");
    d3 += txt(173, 158, `Costado ${mmEnt(a.espesor)} mm`, fs3, "middle", "rd-txt-b");
    const yt = 76;
    d3 += poli([
      [190, yt - 9], [190, yt + 9], [182, yt + 4], [134, yt + 4],
      [126, yt], [134, yt - 4], [182, yt - 4],
    ], "rd-tornillo");
    d3 += flecha(264, yt, 198, yt);
    d3 += txt(270, yt - 6, "4,8 × 32 mm", fs3, "start", "rd-txt-b");
    d3 += txt(270, yt + 15, "desde adentro", fs3, "start", "rd-txt-sub");
    d3 += txt(W3 / 2, 188, `Al centro del poste (${distAdel} mm desde el borde)`, fs3, "middle", "rd-txt-sub");

    return [
      { titulo: "Los costados entran por el frente", svg: svgIso },
      { titulo: "Alturas de los 4 tornillos 4,8 × 32 en cada poste", svg: hoja(W, H, "Vista lateral del costado con las 4 alturas de tornillos desde el piso y distancia a los bordes", body) },
      { titulo: "Cómo atornillar el costado al poste desde adentro", svg: hoja(W3, H3, "Corte del costado y poste con tornillo 4,8 por 32 entrando desde adentro", d3) },
    ];
  }

  /* ───────────── Paso 9: Colocar el techo ───────────── */
  function pasoTecho(d, a) {
    const techo = a.porId("techo_1");
    const zTecho = techo.pos[2];
    const svgIso = isoPaso(d, "techo", ["techo_"], {
      etiqueta: "El ropero con el techo resaltado apoyado bajo los rieles de arriba",
    });

    // Dibujo 2: Vista de frente mostrando 3 tornillos adelante y 3 atrás
    const W2 = 440, H2 = 230, fs2 = 16;
    let b2 = "";
    b2 += rect(52, 26, 336, 26, "rd-prev");
    b2 += txt(220, 44, "Rieles de arriba (adelante y atrás)", fs2, "middle", "rd-txt");
    b2 += rect(62, 52, 316, 24, "rd-new");
    b2 += txt(220, 70, `Techo (${mmEnt(techo.dim[0])} mm)`, fs2, "middle", "rd-txt-b");
    [110, 220, 330].forEach(tx => {
      b2 += flecha(tx, 118, tx, 80);
    });
    b2 += txt(W2 / 2, 148, "6 tornillos 4,8×32: 3 adelante y 3 atrás", fs2, "middle", "rd-txt-b");
    b2 += txt(W2 / 2, 176, `A ${d.tornillos.techo.punta} mm desde cada punta y 1 al centro`, fs2, "middle", "rd-txt");
    b2 += txt(W2 / 2, 206, `A ${mmEnt(d.tornillos.techo.borde)} mm desde el borde de adelante y de atrás`, fs2, "middle", "rd-txt");

    // Dibujo 3: Corte del tornillo desde abajo
    const W = 400, H = 208, fs = 15;
    let body = "";
    body += rect(116, 18, 76, 68, "rd-prev");
    body += rect(126, 28, 56, 48, "rd-tabla");
    body += txt(154, 57, "Riel", fs, "middle", "rd-txt");
    body += rect(56, 86, 200, 34, "rd-new");
    body += txt(266, 108, `Techo ${mmEnt(techo.dim[2])} mm`, fs, "start", "rd-txt-b");
    const tx = 154;
    body += poli([
      [tx - 8, 120], [tx + 8, 120], [tx + 4, 114], [tx + 4, 72],
      [tx, 64], [tx - 4, 72], [tx - 4, 114],
    ], "rd-tornillo");
    body += flecha(tx, 174, tx, 126);
    body += txt(tx + 14, 164, "4,8 × 32 desde abajo", fs, "start", "rd-txt-b");
    body += txt(W / 2, 198, `Cara abajo a ${mmEnt(zTecho)} mm desde piso (6)`, fs, "middle", "rd-txt-sub");

    return [
      { titulo: "Dónde va el techo del módulo", svg: svgIso },
      { titulo: "Vista de frente: 3 tornillos adelante y 3 atrás", svg: hoja(W2, H2, "Vista de frente del techo bajo los rieles mostrando 3 tornillos adelante y 3 atrás", b2) },
      corteFrente(d, a, true),
      { titulo: "Corte: tornillo 4,8 × 32 desde abajo", svg: hoja(W, H, "Corte del riel superior y el techo con tornillo 4,8 por 32 entrando desde abajo", body) },
    ];
  }

  /* ───────────── Pasos 10 y 12: Piso de la ropa y Repisas ───────────── */
  function detalleVistaAbajoTabla(a, titulo, largoTabla, largoAng, extraNota) {
    const W = 480, H = extraNota ? 326 : 300, fs = 18;
    const distsAng = a.agAngTabla[largoAng] || "80 y 420";
    const nTubo = a.agRef.length;
    const xT = 46, yT = 26, wT = 388, hT = 136;

    let body = "";
    // Tabla vista desde abajo
    body += rect(xT, yT, wT, hT, "rd-new2");
    // Ángulos en los dos extremos
    body += rect(xT, yT + 14, 14, hT - 28, "rd-metal");
    body += rect(xT + wT - 14, yT + 14, 14, hT - 28, "rd-metal");
    [yT + 36, yT + hT - 36].forEach(ya => {
      body += `<circle class="rd-tornillo" cx="${xT + 7}" cy="${ya}" r="3.5"/>`;
      body += `<circle class="rd-tornillo" cx="${xT + wT - 7}" cy="${ya}" r="3.5"/>`;
    });
    // Tubo centrado debajo
    const xTub = xT + 34, wTub = wT - 68, yTub = yT + hT / 2 - 11;
    body += rect(xTub, yTub, wTub, 22, "rd-metal-new");
    const nPuntos = Math.max(2, nTubo);
    for (let k = 0; k < nPuntos; k++) {
      const cx = xTub + 16 + ((wTub - 32) * k) / (nPuntos - 1);
      body += `<circle class="rd-tornillo" cx="${num(cx)}" cy="${num(yT + hT / 2)}" r="3.8"/>`;
    }
    body += txt(W / 2, yT + hT / 2 - 22, "Tubo 20×20 centrado", fs, "middle", "rd-txt-b");

    body += txt(W / 2, 194, `Tubo: ${nTubo} tornillos 4×16 (largo tabla: ${mmEnt(largoTabla)})`, fs, "middle", "rd-txt-b");
    body += txt(W / 2, 220, `Punta del tubo: ${a.agRefTxt} mm`, fs, "middle", "rd-txt");
    body += txt(W / 2, 246, `Ángulo: a ${distsAng} desde cualquier punta`, fs, "middle", "rd-txt");
    body += txt(W / 2, 274, `Tubo a ${mmEnt((largoTabla - a.porId("refPiso_1").dim[0]) / 2)} mm de la punta (lo hizo el soldador)`, fs, "middle", "rd-txt-sub");
    if (extraNota) {
      body += txt(W / 2, 304, extraNota, fs, "middle", "rd-txt-b");
    }

    return {
      titulo,
      svg: hoja(W, H, "Vista desde abajo de la tabla con el tubo centrado, los agujeros de tornillos desde la punta y los dos ángulos", body),
    };
  }

  function detalleTuboRefuerzo(a, titulo, subtexto, tuboDim) {
    const W = 420, H = 232, fs = 16;
    const nTubo = a.agRef.length;
    let body = "";
    body += rect(46, 26, 210, 38, "rd-new");
    body += txt(266, 50, `Tabla ${mmEnt(a.espesor)} mm`, fs, "start", "rd-txt-b");
    const tx = 126, tw = 50, th = 50, yT = 64;
    body += rect(tx, yT, tw, th, "rd-metal-new");
    body += rect(tx + 7, yT + 7, tw - 14, th - 14, "rd-tabla");
    const cx = tx + tw / 2;
    body += rect(cx - 10, yT + th - 8, 20, 9, "rd-tabla");
    body += rect(cx - 5, yT - 1, 10, 9, "rd-tabla");
    body += poli([
      [cx - 7, yT + 14], [cx + 7, yT + 14], [cx + 3.5, yT + 8], [cx + 3.5, yT - 20],
      [cx, yT - 26], [cx - 3.5, yT - 20], [cx - 3.5, yT + 8],
    ], "rd-tornillo");
    body += flecha(cx, 172, cx, yT + th + 4);
    body += txt(cx + 16, 146, `${nTubo} tornillos 4×16`, fs, "start", "rd-txt-b");
    body += txt(cx + 16, 168, "por hueco 10 mm", fs, "start", "rd-txt-sub");
    body += txt(W / 2, 208, `${subtexto} · Tubo ${mmEnt(tuboDim[1])}×${mmEnt(tuboDim[2])} mm`, fs, "middle", "rd-txt");

    return {
      titulo,
      svg: hoja(W, H, "Corte de la tabla y el tubo de refuerzo 20 por 20 con tornillo 4 por 16 desde abajo", body),
    };
  }

  function detalleTablaEnAngulo(a, titulo, largoAng, pieTexto) {
    const W = 440, H = 248, fs = 16;
    const dists = a.agAngTabla[largoAng] || "80 y 420";
    let body = "";
    body += rect(38, 20, 34, 168, "rd-prev");
    body += txt(55, 208, "Costado", fs, "middle", "rd-txt");
    body += rect(72, 82, 10, 54, "rd-metal");
    body += rect(72, 82, 58, 10, "rd-metal");
    body += rect(74, 40, 178, 42, "rd-new");
    body += txt(163, 66, `Tabla ${mmEnt(a.espesor)} mm`, fs, "middle", "rd-txt-b");
    const tx = 108;
    body += poli([
      [tx - 7, 94], [tx + 7, 94], [tx + 3.5, 88], [tx + 3.5, 62],
      [tx, 56], [tx - 3.5, 62], [tx - 3.5, 88],
    ], "rd-tornillo");
    body += flecha(tx, 166, tx, 100);

    body += txt(146, 118, "2 tornillos 4×16 por ángulo", fs, "start", "rd-txt-b");
    body += txt(146, 140, "suben desde abajo", fs, "start", "rd-txt");
    body += txt(146, 170, `A ${dists} mm desde punta`, fs, "start", "rd-txt-sub");
    body += txt(W / 2, 234, pieTexto, fs, "middle", "rd-txt-b");

    return {
      titulo,
      svg: hoja(W, H, "Corte del costado, ángulo 20 por 20 por 3, tabla apoyada encima y tornillo 4 por 16 desde abajo", body),
    };
  }

  function pasoPisoRopa(d, a) {
    const piso = a.porId("pisoRopa_1");
    const ref = a.porId("refPiso_1");
    const ang = a.porId("angPiso_1_1");
    const svgIso = isoPaso(d, "piso", ["pisoRopa_", "refPiso_"], {
      etiqueta: "El ropero con el piso de la ropa y su tubo de refuerzo resaltados",
    });
    const vistaAbajo = detalleVistaAbajoTabla(
      a,
      "Vista desde abajo: dónde van tubo y ángulos",
      piso.dim[0],
      ang.dim[1],
      ""
    );
    const detTubo = detalleTuboRefuerzo(
      a,
      `Tubo bajo el piso (${mmEnt(ref.dim[0])} mm de largo)`,
      `Cara arriba a ${mmEnt(piso.pos[2] + piso.dim[2])} desde piso`,
      ref.dim
    );
    const detAng = detalleTablaEnAngulo(
      a,
      "Cómo fijar el piso al ángulo 20×20×3",
      ang.dim[1],
      `Desde el piso: ${mmEnt(piso.pos[2])} abajo / ${mmEnt(piso.pos[2] + piso.dim[2])} arriba`
    );
    return [
      { titulo: "Piso de la ropa apoyado en sus ángulos", svg: svgIso },
      vistaAbajo,
      detTubo,
      detAng,
    ];
  }

  /* ───────────── Paso 11: Barra de colgar ───────────── */
  function pasoBarra(d, a) {
    const barra = a.porId("barra_1");
    const horq = a.porId("horquilla_1_1");
    const zEje = barra.pos[2] + barra.dim[2] / 2;
    const yEje = barra.pos[1] + barra.dim[1] / 2;

    const svgIso = isoPaso(d, "barra", ["barra_", "tapon20_"], {
      etiqueta: "El ropero con la barra de colgar resaltada bajando a las horquillas",
    });

    const W = 480, H = 286, fs = 18;
    const xPl = 44, yPl = 82, wPl = 104, hPl = 156;
    const cx = xPl + wPl / 2;
    let body = "";
    body += rect(xPl, yPl, wPl, hPl, "rd-prev");
    body += `<circle class="rd-tornillo" cx="${num(xPl + 26)}" cy="${num(yPl + 26)}" r="5"/>`;
    body += `<circle class="rd-tornillo" cx="${num(xPl + wPl - 26)}" cy="${num(yPl + 26)}" r="5"/>`;
    const yUInt = yPl + hPl - 26;
    const yUTop = yUInt - 39;
    body += rect(cx - 36, yUTop, 8, 47, "rd-metal-new");
    body += rect(cx - 36, yUInt, 72, 8, "rd-metal-new");
    body += rect(cx + 28, yUTop, 8, 47, "rd-metal-new");
    body += rect(cx - 26, 20, 52, 52, "rd-new");
    body += flecha(cx, 78, cx, yUInt - 10);

    const xInfo = 172;
    body += txt(xInfo, 36, "Horquilla: sostiene la barra", fs, "start", "rd-txt-b");
    body += txt(xInfo, 64, `Placa ${mmEnt(horq.dim[1])}×${mmEnt(horq.dim[2])} · 2 tornillos 4×16`, fs, "start", "rd-txt");
    body += txt(xInfo, 100, "U abierta hacia arriba:", fs, "start", "rd-txt-b");
    body += txt(xInfo, 126, `${a.horqInfo.uDentro} mm · pared ${a.horqInfo.uPared} mm`, fs, "start", "rd-txt");
    body += txt(xInfo, 162, `Barra ${mmEnt(barra.dim[1])}×${mmEnt(barra.dim[2])} baja de arriba`, fs, "start", "rd-txt-b");
    body += txt(xInfo, 192, `A ${mmEnt(yEje - d.piezas.find(p => p.id === "costado_1_1").pos[1])} desde borde del costado`, fs, "start", "rd-txt");
    body += txt(xInfo, 222, `Tapón ${mmEnt(barra.dim[1])}×${mmEnt(barra.dim[2])} en cada punta`, fs, "start", "rd-txt-sub");
    body += txt(W / 2, 270, `${mmEnt(zEje)} mm desde el piso, al centro de la barra`, fs, "middle", "rd-txt-b");

    return [
      { titulo: `Dónde va la barra de colgar (tubo ${mmEnt(barra.dim[1])}×${mmEnt(barra.dim[2])} de ${mmEnt(barra.dim[0])} mm)`, svg: svgIso },
      { titulo: "Vista de costado: la barra baja a la U de la horquilla", svg: hoja(W, H, "Vista de costado de la horquilla con la U abierta hacia arriba y la barra 20 por 20 bajando entre sus paredes", body) },
    ];
  }

  function pasoRepisas(d, a) {
    const rep = a.porId("repisa_1_1");
    const ref = a.porId("refRep_1_1");
    const ang = a.porId("angRep_1_1_1");
    const retiro = rep.pos[1] - a.yMarco;
    const porModulo = a.modulos.map((_, k) => d.piezas.filter(p => p.id.startsWith(`repisa_${k + 1}_`)).length);
    const cuantas = porModulo.length === 1 ? `${porModulo[0]}` : porModulo.map((n, k) => `${n} en el módulo ${k + 1}`).join(", ");

    const svgIso = isoPaso(d, "repisas", ["repisa_", "refRep_"], {
      etiqueta: "El ropero con las repisas y sus tubos de refuerzo resaltados",
    });
    const vistaAbajo = detalleVistaAbajoTabla(
      a,
      "Vista desde abajo: tubo y ángulos en cada repisa",
      rep.dim[0],
      ang.dim[1],
      `La repisa queda ${mmEnt(retiro)} mm detrás del frente`
    );
    const detTubo = detalleTuboRefuerzo(
      a,
      `Tubo bajo cada repisa (${mmEnt(ref.dim[0])} mm)`,
      `Repisa: ${mmEnt(retiro)} mm desde el frente`,
      ref.dim
    );
    const detAng = detalleTablaEnAngulo(
      a,
      "Cómo fijar cada repisa al ángulo 20×20×3",
      ang.dim[1],
      "Ángulo 20×20×3 ya atornillado al costado"
    );
    return [
      { titulo: `Repisas apoyadas en sus ángulos (${cuantas})`, svg: svgIso },
      vistaAbajo,
      detTubo,
      detAng,
    ];
  }

  /* ───────────── Paso 13: Armar cajas de los cajones ───────────── */
  function ladoCajaAgujeros(d) {
    const W = 460, H = 270, fs = 17, t = d.tornillos, y = v => 170 - v * 0.8;
    let b = rect(80, y(160), 300, y(18) - y(160), "rd-new") + rect(80, y(18), 300, 18 * 0.8, "rd-tabla");
    b += txt(230, y(89) + 6, "Lado de la caja", fs, "middle", "rd-txt");
    t.esquina.forEach(v => {
      b += `<circle class="rd-tornillo" cx="89" cy="${num(y(v))}" r="5" data-alto="${v}"/><circle class="rd-tornillo" cx="371" cy="${num(y(v))}" r="5"/>`;
      b += linea(376, y(v), 392, y(v), "rd-cota") + txt(396, y(v) + 6, `${v}`, fs, "start", "rd-txt-b");
    });
    b += txt(W / 2, 200, `En cada punta: a ${t.esquina.join(" y ")} mm desde abajo`, fs, "middle", "rd-txt-b");
    b += txt(W / 2, 228, "A 9 mm desde la punta del lado", fs, "middle", "rd-txt");
    b += txt(W / 2, 256, "Cabeza al ras: encima va la corredera", fs, "middle", "rd-txt-sub");
    return { titulo: "Lado de la caja: los confirmat de las esquinas", svg: hoja(W, H, "Lado de la caja con dos agujeros en cada punta y su altura desde abajo de la caja", b) };
  }

  function fondoCajaAgujeros(d) {
    const W = 460, H = 330, fs = 17, t = d.tornillos, y = v => 200 - v * 0.3;
    const p = (cx, cy) => `<circle class="rd-tornillo" cx="${cx}" cy="${num(cy)}" r="5"/>`;
    let b = rect(110, 50, 240, 150, "rd-new");
    t.fondoLado.forEach(v => {
      b += p(118, y(v)) + p(342, y(v)) + linea(350, y(v), 366, y(v), "rd-cota") + txt(370, y(v) + 6, `${v}`, fs, "start", "rd-txt-b");
    });
    b += p(230, 57) + p(230, 193);
    b += txt(230, 38, "Atrás", fs, "middle", "rd-txt") + txt(230, 224, "Frente", fs, "middle", "rd-txt-b") + txt(230, 131, "Fondo, desde abajo", fs, "middle", "rd-txt");
    b += txt(W / 2, 256, `Lados: a ${t.fondoLado.join(", ")} mm desde el frente`, fs, "middle", "rd-txt-b");
    b += txt(W / 2, 284, "Frente y atrás: 1 al centro", fs, "middle", "rd-txt");
    b += txt(W / 2, 312, "Los 8, a 9 mm desde el borde", fs, "middle", "rd-txt");
    return { titulo: "Fondo de la caja: 8 confirmat desde abajo", svg: hoja(W, H, "Fondo de la caja visto desde abajo con sus 8 agujeros medidos desde el frente y el borde", b) };
  }

  function pasoCajasCajon(d, a) {
    const fondo = a.porId("fondoCaja_1_1");
    const lado = a.porId("ladoCajaIzq_1_1");
    const frente = a.porId("frenteCaja_1_1");
    const altoTotal = fondo.dim[2] + lado.dim[2];

    // Dibujo 1: Corte de frente
    const W = 460, H = 264, fs = 17;
    const x0 = 92, wCaja = 236, yBot = 170;
    const hFondo = 26, hLado = 104, wLado = 26;
    let body = "";
    body += rect(x0, yBot - hFondo, wCaja, hFondo, "rd-new2", ` data-pieza="${esc(fondo.id)}"`);
    body += txt(x0 + wCaja / 2, yBot - 6, `Fondo (${mmEnt(fondo.dim[0])} × ${mmEnt(fondo.dim[1])})`, fs, "middle", "rd-txt-b");
    body += rect(x0, yBot - hFondo - hLado, wLado, hLado, "rd-new", ` data-pieza="${esc(lado.id)}"`);
    body += rect(x0 + wCaja - wLado, yBot - hFondo - hLado, wLado, hLado, "rd-new");
    body += rect(x0 + wLado, yBot - hFondo - hLado, wCaja - 2 * wLado, hLado, "rd-tabla", ` data-pieza="${esc(frente.id)}"`);
    body += txt(x0 + wCaja / 2, yBot - hFondo - hLado / 2 + 5, `Frente/atrás: ${mmEnt(frente.dim[0])}`, fs, "middle", "rd-txt");

    body += flecha(34, yBot - hFondo - hLado * 0.5, x0 - 6, yBot - hFondo - hLado * 0.5);
    body += flecha(x0 + wCaja + 54, yBot - hFondo - hLado * 0.5, x0 + wCaja + 6, yBot - hFondo - hLado * 0.5);
    body += flecha(x0 + wLado / 2, yBot + 32, x0 + wLado / 2, yBot + 4);
    body += flecha(x0 + wCaja - wLado / 2, yBot + 32, x0 + wCaja - wLado / 2, yBot + 4);

    body += cotaV(x0 + wCaja + 64, yBot - hFondo - hLado, yBot, `${mmEnt(altoTotal)}`, fs, false);
    body += txt(W / 2, 228, "Confirmat: tornillo grueso · 16 por caja", fs, "middle", "rd-txt-b");
    body += txt(W / 2, 254, `Alto desde abajo de la caja: ${mmEnt(altoTotal)} mm`, fs, "middle", "rd-txt-sub");

    // Dibujo 2: Vista desde arriba
    const W2 = 460, H2 = 294, fs2 = 17;
    const bx = 102, by = 28, bw = 256, bh = 148, esp = 22;
    let d2 = "";
    d2 += rect(bx, by, esp, bh, "rd-new", ` data-pieza="${esc(lado.id)}"`);
    d2 += rect(bx + bw - esp, by, esp, bh, "rd-new");
    d2 += rect(bx + esp, by, bw - 2 * esp, esp, "rd-tabla");
    d2 += rect(bx + esp, by + bh - esp, bw - 2 * esp, esp, "rd-tabla", ` data-pieza="${esc(frente.id)}"`);
    d2 += txt(bx + bw / 2, by + 17, "Atrás", fs2, "middle", "rd-txt-b");
    d2 += txt(bx + bw / 2, by + bh - 5, "Frente", fs2, "middle", "rd-txt-b");
    d2 += txt(bx + bw / 2, by + bh / 2 + 5, "Lados tapan frente y atrás", fs2, "middle", "rd-txt");

    d2 += flecha(42, by + 11, bx - 4, by + 11);
    d2 += flecha(42, by + bh - 11, bx - 4, by + bh - 11);
    d2 += flecha(bx + bw + 60, by + 11, bx + bw + 4, by + 11);
    d2 += flecha(bx + bw + 60, by + bh - 11, bx + bw + 4, by + bh - 11);
    d2 += txt(24, by + bh / 2 - 4, "Lado", fs2, "start", "rd-txt-b");
    d2 += txt(24, by + bh / 2 + 18, `${mmEnt(lado.dim[1])} mm`, fs2, "start", "rd-txt");
    d2 += txt(436, by + bh / 2 - 4, "Lado", fs2, "end", "rd-txt-b");
    d2 += txt(436, by + bh / 2 + 18, `${mmEnt(lado.dim[1])} mm`, fs2, "end", "rd-txt");

    d2 += txt(W2 / 2, 210, "2 en cada esquina, uno arriba del otro", fs2, "middle", "rd-txt-b");
    d2 += txt(W2 / 2, 238, "8 confirmat en esquinas + 8 en el fondo = 16", fs2, "middle", "rd-txt");
    d2 += txt(W2 / 2, 266, `Desde bordes de caja · Frente/atrás: ${mmEnt(frente.dim[0])} mm`, fs2, "middle", "rd-txt-sub");

    return [
      {
        titulo: "Corte de frente: lados y frente van encima del fondo",
        svg: hoja(W, H, "Corte frontal de la caja del cajón mostrando que los lados van encima del fondo y el alto desde abajo de la caja", body),
      },
      {
        titulo: "Vista desde arriba: 8 confirmat en las 4 esquinas",
        svg: hoja(W2, H2, "Vista desde arriba de la caja del cajón con el largo de los lados y los 2 confirmat por esquina", d2),
      },
      ladoCajaAgujeros(d),
      fondoCajaAgujeros(d),
    ];
  }

  /* ───────────── Paso 14: Cajones, frentes y tiradores ───────────── */
  function encajarCajon() {
    const W = 460, H = 270, fs = 17;
    let b = rect(30, 36, 190, 44, "rd-metal") + rect(38, 46, 174, 24, "rd-tabla");
    [176, 188, 200].forEach(x => { b += `<circle class="rd-tornillo" cx="${x}" cy="58" r="4"/>`; });
    b += rect(270, 46, 160, 24, "rd-metal-new") + flecha(262, 58, 226, 58);
    b += txt(125, 108, "Parte del costado", fs, "middle", "rd-txt") + txt(350, 108, "Parte del cajón", fs, "middle", "rd-txt-b");
    b += txt(24, 150, "1) Corre las bolitas hacia adelante", fs, "start", "rd-txt");
    b += txt(24, 180, "2) Mete los dos lados a la vez, derecho", fs, "start", "rd-txt");
    b += txt(24, 210, "3) Empuja hasta el fondo: traba solo", fs, "start", "rd-txt");
    b += txt(24, 240, "Si roza, afloja y acomoda. No lo fuerces", fs, "start", "rd-txt-sub");
    return { titulo: "Cómo se encaja el cajón en su corredera", svg: hoja(W, H, "La parte del cajón entrando en la parte del costado con las bolitas adelante", b) };
  }

  function frentePorDentro(d, a) {
    const W = 460, H = 350, fs = 17, t = d.tornillos, fr = a.porId("frenteCaja_1_1");
    const x0 = 70, w = 320, y = v => 170 - v * 0.95;
    const tirs = a.pref("tiradorCaj_1_1");
    let b = rect(x0, y(142), w, 142 * 0.95, "rd-new2");
    t.frenteAlto.forEach(v => {
      [x0 + 32, x0 + w / 2, x0 + w - 32].forEach(x => { b += `<circle class="rd-tornillo" cx="${x}" cy="${num(y(v))}" r="5" data-frente="${v}"/>`; });
      b += linea(x0 + w, y(v), x0 + w + 14, y(v), "rd-cota") + txt(x0 + w + 18, y(v) + 6, `${v}`, fs, "start", "rd-txt-b");
    });
    const zt = tirs[0].pos[2] + tirs[0].dim[2] / 2 - fr.pos[2];
    tirs.forEach(p => {
      const c = x0 + (p.pos[0] + p.dim[0] / 2 - fr.pos[0]) / fr.dim[0] * w;
      [-26, 26].forEach(k => { b += `<circle class="rd-new" cx="${num(c + k)}" cy="${num(y(zt))}" r="8"/>`; });
    });
    b += txt(W / 2, 204, `6 de 4×30: a ${t.frenteAlto.join(" y ")} mm desde abajo, por dentro`, fs, "middle", "rd-txt-b");
    b += txt(W / 2, 232, `A ${t.frentePunta} mm desde cada esquina y al centro`, fs, "middle", "rd-txt");
    b += txt(W / 2, 266, "Agujeros claros de 12 mm: para las cabezas", fs, "middle", "rd-txt-b");
    b += txt(W / 2, 294, "de los tornillos del tirador", fs, "middle", "rd-txt");
    b += txt(W / 2, 328, "Se marcan con el frente en la mano", fs, "middle", "rd-txt-sub");
    return { titulo: "Caja por dentro: dónde van los 6 tornillos del frente", svg: hoja(W, H, "Frente de la caja visto por dentro con 6 tornillos y los agujeros para las cabezas del tirador", b) };
  }

  function pasoCajonesFrentes(d, a) {
    const f1 = a.porId("frenteCajon_1_1");
    const f2 = a.porId("frenteCajon_1_2");
    const caja1 = a.porId("fondoCaja_1_1");
    const caja2 = a.porId("fondoCaja_1_2");
    const lado1 = a.porId("ladoCajaIzq_1_1");
    const corr1 = a.porId("correderaIzq_1_1");
    const pta = a.porId("puerta_1_1");
    const tir1 = a.pref("tiradorCaj_1_1")[0];

    const espAbajo = f1.pos[2];
    const altoF = f1.dim[2];
    const espEntre = f2.pos[2] - (f1.pos[2] + f1.dim[2]);
    const espArriba = pta.pos[2] - (f2.pos[2] + f2.dim[2]);
    const nTirCaj = a.pref("tiradorCaj_1_1").length;

    // Medidas de costado: corredera en caja y frente sobre caja
    const zCorrCaja = (corr1.pos[2] + corr1.dim[2] / 2) - caja1.pos[2];
    const yCorrCaja = corr1.pos[1] - caja1.pos[1];
    const hCaja = caja1.dim[2] + lado1.dim[2];
    const baja1 = caja1.pos[2] - f1.pos[2];
    const sube1 = (f1.pos[2] + f1.dim[2]) - (caja1.pos[2] + hCaja);
    const baja2 = caja2.pos[2] - f2.pos[2];
    const sube2 = (f2.pos[2] + f2.dim[2]) - (caja2.pos[2] + hCaja);
    const sobresale = caja1.pos[0] - f1.pos[0];
    const zTir = (tir1.pos[2] + tir1.dim[2] / 2) - f1.pos[2];

    const svgIso = isoPaso(d, "cajones", ["fondoCaja_", "ladoCaja", "frenteCaja_", "atrasCaja_", "frenteCajon_", "tiradorCaj_"], {
      etiqueta: "El ropero con los cajones, sus frentes y tiradores resaltados",
    });

    // Dibujo 2: Vista de costado — corredera en la caja y frente sobre la caja
    const Wc = 480, Hc = 348, fsc = 18;
    let bc = "";
    // Frente (izquierda), tirador, caja (derecha), corredera en lado de la caja
    bc += rect(62, 22, 16, 134, "rd-new");
    bc += rect(46, 84, 16, 10, "rd-tornillo");
    bc += rect(78, 42, 162, 92, "rd-prev");
    bc += rect(78, 76, 156, 24, "rd-metal-new");
    [102, 156, 210].forEach(cx => {
      bc += `<circle class="rd-tornillo" cx="${cx}" cy="88" r="3.5"/>`;
    });
    const xI = 258;
    bc += txt(xI, 40, "Corredera en caja:", fsc, "start", "rd-txt-b");
    bc += txt(xI, 66, `centro a ${mmEnt(zCorrCaja)} mm`, fsc, "start", "rd-txt");
    bc += txt(xI, 90, "desde abajo de caja", fsc, "start", "rd-txt-sub");
    bc += txt(xI, 118, yCorrCaja === 0 ? "Al ras de adelante" : `a ${mmEnt(yCorrCaja)} mm del frente`, fsc, "start", "rd-txt");
    bc += txt(xI, 144, "3 tornillos 4×16/lado", fsc, "start", "rd-txt-b");

    bc += txt(18, 194, `Cajón de abajo: frente baja ${mmEnt(baja1)}, sube ${mmEnt(sube1)} mm`, fsc, "start", "rd-txt-b");
    bc += txt(18, 222, `Cajón de arriba: frente baja ${mmEnt(baja2)}, sube ${mmEnt(sube2)} mm`, fsc, "start", "rd-txt");
    bc += txt(18, 250, `Sobresale ${mmEnt(sobresale)} mm a cada lado de la caja`, fsc, "start", "rd-txt");
    bc += txt(18, 278, `Tirador: a ${mmEnt(zTir)} mm desde abajo del frente`, fsc, "start", "rd-txt");
    const tirX = a.pref("tiradorCaj_1_1").map(t => t.pos[0] + t.dim[0] / 2 - f1.pos[0]);
    bc += txt(18, 306, tirX.length === 1 ? `y al medio: su centro a ${mmEnt(tirX[0])} mm de cada punta` : `a lo ancho: a ${tirX.map(mmEnt).join(" y ")} mm de la izquierda`, fsc, "start", "rd-txt");
    bc += txt(17, 334, "El tirador se mide en el frente, no en la caja", fsc, "start", "rd-txt-sub");

    // Dibujo 3: Vista frontal — espacios entre frentes
    const W = 440, H = 266, fs = 16;
    const x0 = 162, wf = 190, hf = 62, gap = 10;
    const yPiso = 200;
    const yF1 = yPiso - 24 - hf;
    const yF2 = yF1 - gap - hf;

    let body = "";
    body += linea(50, yPiso, 390, yPiso, "det-linea");
    body += rect(x0, yF1, wf, hf, "rd-new", ` data-pieza="${esc(f1.id)}"`);
    body += rect(x0, yF2, wf, hf, "rd-new", ` data-pieza="${esc(f2.id)}"`);
    const dibTir = y => {
      if (nTirCaj === 2) {
        body += rect(x0 + wf * 0.25 - 22, y - 4, 44, 8, "rd-tornillo");
        body += rect(x0 + wf * 0.75 - 22, y - 4, 44, 8, "rd-tornillo");
      } else {
        body += rect(x0 + wf / 2 - 26, y - 4, 52, 8, "rd-tornillo");
      }
    };
    dibTir(yF1 + hf / 2);
    dibTir(yF2 + hf / 2);

    body += txt(x0 - 10, yPiso - 6, `Desde piso: ${mmEnt(espAbajo)}`, fs, "end", "rd-txt-b");
    body += txt(x0 - 10, yF1 - gap / 2 + 5, `Espacio: ${mmEnt(espEntre)} mm`, fs, "end", "rd-txt-b");
    body += txt(x0 - 10, yF2 - 8, `Arriba: ${mmEnt(espArriba)} mm`, fs, "end", "rd-txt-b");
    body += cotaV(x0 + wf + 10, yF1, yF1 + hf, `${mmEnt(altoF)}`, fs, false);
    body += txt(W / 2, 230, `${nTirCaj === 2 ? "2 tiradores" : "1 tirador"} por cajón · Ancho: ${mmEnt(f1.dim[0])} mm`, fs, "middle", "rd-txt");
    body += txt(W / 2, 254, "6 tornillos 4×30 por frente · desde el piso", fs, "middle", "rd-txt-sub");

    // Dibujo 4: Detalle tornillo 4×30 desde adentro
    const W3 = 400, H3 = 248, fs3 = 15;
    let d3 = "";
    d3 += rect(108, 26, 36, 114, "rd-new");
    d3 += rect(144, 26, 36, 114, "rd-prev");
    d3 += rect(80, 66, 28, 12, "rd-tornillo");
    d3 += txt(138, 164, "Frente", fs3, "end", "rd-txt-b");
    d3 += txt(148, 164, "Caja", fs3, "start", "rd-txt");
    const yt = 106;
    d3 += poli([
      [182, yt - 8], [182, yt + 8], [174, yt + 4], [126, yt + 4],
      [118, yt], [126, yt - 4], [174, yt - 4],
    ], "rd-tornillo");
    d3 += flecha(256, yt, 188, yt);
    d3 += txt(262, yt - 6, "6 × (4×30 mm)", fs3, "start", "rd-txt-b");
    d3 += txt(262, yt + 14, "desde adentro", fs3, "start", "rd-txt-sub");
    d3 += txt(W3 / 2, 188, `Primero el tirador, atornillado desde atrás`, fs3, "middle", "rd-txt-sub");
    d3 += txt(W3 / 2, 212, "Sus agujeros: mide en el que compraste,", fs3, "middle", "rd-txt");
    d3 += txt(W3 / 2, 234, "de centro a centro de sus dos tornillos", fs3, "middle", "rd-txt");

    return [
      { titulo: "Cajones y frentes en su lugar", svg: svgIso },
      encajarCajon(),
      frentePorDentro(d, a),
      { titulo: "Vista de costado: corredera en la caja y frente", svg: hoja(Wc, Hc, "Vista de costado de la caja con la corredera a su altura desde abajo de la caja y un poco detrás del frente, y el frente con su tirador", bc) },
      { titulo: "Espacios entre frentes de cajón", svg: hoja(W, H, "Vista frontal de los dos frentes de cajón con sus espacios en milímetros desde el piso", body) },
      corteFrente(d, a, false),
      { titulo: "Tirador y 6 tornillos 4 × 30 desde adentro", svg: hoja(W3, H3, "Corte del frente de cajón y la caja con el tirador y los 6 tornillos 4 por 30 entrando desde adentro", d3) },
    ];
  }

  /* ───────────── Paso 15: Puertas ───────────── */
  function pasoPuertas(d, a) {
    const p1 = a.porId("puerta_1_1");
    const p2 = a.porId("puerta_1_2");
    const poste = a.porId("poste_1_1");
    const f2 = a.porId("frenteCajon_1_2");
    const espCentro = p2.pos[0] - (p1.pos[0] + p1.dim[0]);
    const espPoste = p1.pos[0] - (poste.pos[0] + poste.dim[0]);
    const espCajon = p1.pos[2] - (f2.pos[2] + f2.dim[2]);
    const cazs = a.pref("cazoletaIzq_1_");
    const caz = cazs[0];
    const zCazs = cazs.map(c => (c.pos[2] + c.dim[2] / 2) - p1.pos[2]).sort((x, y) => x - y);
    const xCazBorde = (caz.pos[0] + caz.dim[0] / 2) - p1.pos[0];
    const tir = a.porId("tiradorPta_1_1");
    const zTirCentro = (tir.pos[2] + tir.dim[2] / 2) - p1.pos[2];
    const xTirBorde = (p1.pos[0] + p1.dim[0]) - (tir.pos[0] + tir.dim[0] / 2);

    // Dibujo 1: Vista frontal — espacios entre puertas, poste y cajón
    const W = 460, H = 296, fs = 17;
    const x0 = 148, wP = 92, gapC = 14, hP = 176, yTop = 34;
    let body = "";
    body += rect(x0 - 18, yTop - 6, 14, hP + 16, "rd-prev");
    body += rect(x0 + 2 * wP + gapC + 4, yTop - 6, 14, hP + 16, "rd-prev");
    body += rect(x0, yTop, wP, hP, "rd-new", ` data-pieza="${esc(p1.id)}"`);
    body += rect(x0 + wP + gapC, yTop, wP, hP, "rd-new", ` data-pieza="${esc(p2.id)}"`);
    body += rect(x0 + wP - 14, yTop + hP * 0.56, 7, 36, "rd-tornillo");
    body += rect(x0 + wP + gapC + 7, yTop + hP * 0.56, 7, 36, "rd-tornillo");
    [0.12, 0.5, 0.88].forEach(k => {
      const yb = yTop + hP * k;
      body += rect(x0 + 4, yb - 7, 12, 14, "rd-metal");
      body += rect(x0 + 2 * wP + gapC - 16, yb - 7, 12, 14, "rd-metal");
    });

    body += txt(x0 + wP + gapC / 2, yTop - 12, `Entre puertas: ${mmEnt(espCentro)} mm`, fs, "middle", "rd-txt-b");
    body += txt(x0 - 24, yTop + hP / 2 - 14, "Borde puerta", fs, "end", "rd-txt");
    body += txt(x0 - 24, yTop + hP / 2 + 8, "y poste:", fs, "end", "rd-txt");
    body += txt(x0 - 24, yTop + hP / 2 + 30, `${mmEnt(espPoste)} mm`, fs, "end", "rd-txt-b");
    body += txt(W / 2, yTop + hP + 28, `Sobre cajón: ${mmEnt(espCajon)} mm · Puerta: ${mmEnt(p1.dim[0])} × ${mmEnt(p1.dim[2])}`, fs, "middle", "rd-txt-b");
    body += txt(W / 2, yTop + hP + 54, "Desde borde puerta · 3 bisagras por puerta", fs, "middle", "rd-txt-sub");

    // Dibujo 2: Puerta vista por dentro (cazoletas + tirador)
    const Wd = 480, Hd = 392, fsd = 18;
    const dx = 30, dy = 22, dw = 92, dh = 228;
    let bd = "";
    bd += rect(dx, dy, dw, dh, "rd-new2");
    const yCazs = [dy + dh - 20, dy + dh / 2, dy + 20];
    yCazs.forEach(yc => {
      bd += `<circle class="rd-metal-new" cx="${dx + 16}" cy="${num(yc)}" r="10"/>`;
    });
    bd += rect(dx + dw - 14, dy + dh * 0.56, 7, 36, "rd-tornillo");
    bd += linea(dx + dw, yCazs[2], dx + dw + 14, yCazs[2], "rd-cota");
    bd += linea(dx + dw, yCazs[1], dx + dw + 14, yCazs[1], "rd-cota");
    bd += linea(dx + dw, yCazs[0], dx + dw + 14, yCazs[0], "rd-cota");

    const xL = 144;
    bd += txt(xL, yCazs[2] + 6, `Cazoleta 3, centro: ${mmEnt(zCazs[2])} mm`, fsd, "start", "rd-txt-b");
    bd += txt(xL, 76, `Cazoleta: la taza de la bisagra`, fsd, "start", "rd-txt");
    bd += txt(xL, 102, `Ø${mmEnt(caz.dim[0])} · centro a ${mmTxt(xCazBorde)} desde borde`, fsd, "start", "rd-txt-sub");
    bd += txt(xL, yCazs[1] + 6, `Cazoleta 2, centro: ${mmEnt(zCazs[1])} mm`, fsd, "start", "rd-txt-b");
    bd += txt(xL, 172, `Tirador: centro a ${mmEnt(zTirCentro)} mm`, fsd, "start", "rd-txt");
    bd += txt(xL, 198, `y a ${mmEnt(xTirBorde)} mm desde otro borde`, fsd, "start", "rd-txt-sub");
    bd += txt(xL, yCazs[0] + 6, `Cazoleta 1, centro: ${mmEnt(zCazs[0])} mm`, fsd, "start", "rd-txt-b");
    bd += txt(Wd / 2, 290, "Desde abajo de la puerta · 2 × 4×16 c/u", fsd, "middle", "rd-txt-sub");
    bd += txt(Wd / 2, 322, "Es la puerta derecha. La izquierda va en espejo", fsd, "middle", "rd-txt-b");
    bd += txt(Wd / 2, 352, "Agujeros del tirador: mide en el que compraste,", fsd, "middle", "rd-txt");
    bd += txt(Wd / 2, 376, "de centro a centro de sus dos tornillos", fsd, "middle", "rd-txt");

    // Dibujo 3: Bisagra cazoleta vista desde arriba
    const W2 = 420, H2 = 224, fs2 = 16;
    let d2 = "";
    d2 += rect(54, 46, 62, 62, "rd-prev");
    d2 += txt(85, 82, "Poste", fs2, "middle", "rd-txt");
    d2 += rect(116, 46, 28, 120, "rd-prev");
    d2 += txt(130, 186, "Costado", fs2, "middle", "rd-txt");
    d2 += rect(120, 18, 152, 24, "rd-new");
    d2 += txt(280, 36, `Puerta ${mmEnt(p1.dim[1])} mm`, fs2, "start", "rd-txt-b");
    d2 += rect(144, 26, 42, 16, "rd-metal-new");
    d2 += rect(144, 50, 14, 54, "rd-metal-new");
    d2 += linea(164, 42, 152, 66, "det-linea");
    d2 += flecha(228, 78, 164, 78);
    d2 += txt(234, 74, "2 en cazoleta", fs2, "start", "rd-txt-b");
    d2 += txt(234, 96, "y 2 en base (4×16)", fs2, "start", "rd-txt-sub");
    d2 += txt(234, 134, "Abre 90° sin tocar", fs2, "start", "rd-txt");
    d2 += txt(234, 156, "el poste", fs2, "start", "rd-txt");
    d2 += txt(W2 / 2, 212, `Hueco Ø${mmEnt(caz.dim[0])}: lo hizo la maderera (desde arriba)`, fs2, "middle", "rd-txt-sub");

    return [
      { titulo: `Puertas colgadas y sus espacios (2 por módulo, ${d.piezas.filter(p => /^puerta_/.test(p.id)).length} en total)`, svg: hoja(W, H, "Vista frontal de las puertas con los espacios entre puertas, borde de puerta y poste, y cajón", body) },
      corteFrente(d, a, true),
      ajustarBisagra(),
      { titulo: "Puerta vista por dentro: cazoletas y tirador", svg: hoja(Wd, Hd, "Vista interior de la puerta con los centros de las 3 cazoletas desde abajo de la puerta y desde el borde, y el tirador", bd) },
      { titulo: "Bisagra cazoleta Ø35 vista desde arriba", svg: hoja(W2, H2, "Vista desde arriba de la bisagra cazoleta de 35 mm entre puerta y costado", d2) },
    ];
  }

  /* ───────────── Paso 16: Cargar de a poco ───────────── */
  function pasoCargar(d, a) {
    const W = 460, H = 308, fs = 17;
    const x0 = 32, wTot = 396, yTop = 20, yBot = 264, hTot = yBot - yTop;
    const nMod = a.modulos.length;
    const wMod = wTot / nMod;

    let body = "";
    a.modulos.forEach((mod, idx) => {
      const mx = x0 + idx * wMod;
      const kilos = porMetro => Math.floor(porMetro * a.porId(`repisa_${idx + 1}_1`).dim[0] / 1000);   // lo que aguanta entera
      body += rect(mx, yTop, wMod, hTot, "rd-tabla");
      const yPiso = yBot - 76;
      const yCajMid = yBot - 38;
      body += rect(mx + 8, yPiso + 4, wMod - 16, 32, "rd-new2");
      body += rect(mx + 8, yCajMid + 4, wMod - 16, 30, "rd-new2");
      body += txt(mx + wMod / 2, yPiso + 26, `Cajón: ${a.cargas.cajon} kg`, fs, "middle", "rd-txt-b");
      body += txt(mx + wMod / 2, yCajMid + 24, `Cajón: ${a.cargas.cajon} kg`, fs, "middle", "rd-txt-b");

      body += linea(mx + 4, yPiso, mx + wMod - 4, yPiso, "det-linea");
      body += txt(mx + wMod / 2, yPiso - 8, `Piso ropa: ${a.cargas.piso} kg`, fs, "middle", "rd-txt-b");

      if (mod.tipo === "A") {
        const yRep = yTop + 46;
        body += linea(mx + 4, yRep, mx + wMod - 4, yRep, "det-linea");
        body += txt(mx + wMod / 2, yRep - 10, `Repisa: ${kilos(a.cargas.repisa)} kg`, fs, "middle", "rd-txt-b");
        const yBar = yRep + 28;
        body += linea(mx + 12, yBar, mx + wMod - 12, yBar, "rd-flecha");
        body += txt(mx + wMod / 2, yBar + 26, `Barra: ${kilos(a.cargas.barra)} kg`, fs, "middle", "rd-txt-b");
      } else {
        [yTop + 44, yTop + 94, yTop + 144].forEach(yR => {
          body += linea(mx + 4, yR, mx + wMod - 4, yR, "det-linea");
          body += txt(mx + wMod / 2, yR - 8, `Repisa: ${kilos(a.cargas.repisa)} kg`, fs, "middle", "rd-txt-b");
        });
      }
    });

    body += txt(W / 2, yBot + 30, "No subirse a cajones · Revisar a la semana", fs, "middle", "rd-txt-sub");

    return [{
      titulo: "Límites de carga en cada zona del ropero",
      svg: hoja(W, H, "Esquema frontal del ropero con los kilos máximos permitidos en barra, repisas, piso y cajones", body),
    }];
  }

  const RUTAS = [
    [/^Medir tu cuarto/i, pasoMedirCuarto],
    [/^Comprar las correderas/i, pasoCorrederas],
    [/^Preparar los costados/i, pasoCostadosMesa],
    [/^Entrar y parar/i, pasoEntrarMarco],
    [/^Atornillar la tapa trasera/i, pasoTapaTrasera],
    [/^Unir los dos módulos/i, pasoUnirPernos],
    [/^Arrimar a la pared/i, pasoAnclar],
    [/^Colocar y atornillar los costados/i, pasoColocarCostados],
    [/^Colocar el techo/i, pasoTecho],
    [/^Armar el piso de la ropa/i, pasoPisoRopa],
    [/^Colocar la barra/i, pasoBarra],
    [/^Colocar las repisas/i, pasoRepisas],
    [/^Armar las cajas/i, pasoCajasCajon],
    [/^Colocar cajones/i, pasoCajonesFrentes],
    [/^Colgar y ajustar/i, pasoPuertas],
    [/^Cargar de a poco/i, pasoCargar],
  ];

  function paso(d, i) {
    if (!d || !Array.isArray(d.pasos) || !d.pasos[i]) {
      throw new Error(`Paso inexistente en el índice ${i}.`);
    }
    const titulo = d.pasos[i].titulo || "";
    const ruta = RUTAS.find(([re]) => re.test(titulo));
    if (!ruta) {
      throw new Error(`No hay dibujo definido para el paso: "${titulo}".`);
    }
    const a = analizar(d);
    return ruta[1](d, a);
  }

  return { paso };
})();
if (typeof module !== "undefined") module.exports = RoperoDibujos;
