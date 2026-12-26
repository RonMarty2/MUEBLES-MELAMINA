/* Pantallas «Preparar», «Armar» y «Terminado»: datos de los pasos y dibujos.
   Armado.pasos(receta, metal, d) y Armado.iso(piezas, op) son puras (sin DOM).
   Armado.montar vive en armado_pantalla.js. Navegador (global) y node (module.exports), como compras.js.
   Los SVG no llevan colores: solo clases (iso-*, det-*) que pinta el CSS. */
const Armado = (() => {
  "use strict";
  const motor = () => (typeof MotorMetal !== "undefined" ? MotorMetal : require("./motor_metal.js"));

  // Datos de los herrajes y herramientas (no salen del despiece)
  const HONDO_TUERCA = 14, BROCA_AGRANDAR = 10, LARGO_PERNO = 100, LLAVE = 13, CABLE_M = 3, TOLERANCIA = 2;

  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const coma = x => String(x).replace(".", ",");
  const cmTxt = mm => coma(Math.round(mm) / 10);          // 2000 -> "200", 605 -> "60,5"
  const num = x => +x.toFixed(1);

  /* ───────────── Isométrica ───────────── */
  const A30 = Math.PI / 6, B25 = 25 * Math.PI / 180;
  const COS_A = Math.cos(A30), SEN_A = Math.sin(A30), COS_B = Math.cos(B25), SEN_B = Math.sin(B25);
  const proyectar = (x, y, z, s) => [x * COS_A - s * y * SEN_A, -(z * COS_B + (s * x * SEN_A + y * COS_A) * SEN_B)];

  const caja = (p, inv) => {
    const [x, y, z] = p.pos, [dx, dy, dz] = p.dim;
    const y0 = inv ? -(y + dy) : y, z0 = inv ? -(z + dz) : z;       // media vuelta sobre el eje x
    return { nombre: p.nombre, x0: x, x1: x + dx, y0, y1: y0 + dy, z0, z1: z0 + dz };
  };

  // Contorno en pantalla (envolvente convexa de las 8 esquinas)
  function contorno(c, s) {
    const pts = [];
    for (const x of [c.x0, c.x1]) for (const y of [c.y0, c.y1]) for (const z of [c.z0, c.z1]) pts.push(proyectar(x, y, z, s));
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const giro = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const media = lista => {
      const h = [];
      for (const p of lista) {
        while (h.length > 1 && giro(h[h.length - 2], h[h.length - 1], p) <= 1e-9) h.pop();
        h.push(p);
      }
      h.pop();
      return h;
    };
    return media(pts).concat(media(pts.slice().reverse()));
  }

  function seEnciman(a, b) {
    for (const poli of [a, b]) {
      for (let i = 0; i < poli.length; i++) {
        const p = poli[i], q = poli[(i + 1) % poli.length];
        const nx = q[1] - p[1], ny = p[0] - q[0], largo = Math.hypot(nx, ny);
        if (!largo) continue;
        const rango = pl => pl.reduce((r, v) => {
          const t = (v[0] * nx + v[1] * ny) / largo;
          return [Math.min(r[0], t), Math.max(r[1], t)];
        }, [Infinity, -Infinity]);
        const ra = rango(a), rb = rango(b);
        if (ra[1] <= rb[0] + 0.01 || rb[1] <= ra[0] + 0.01) return false;
      }
    }
    return true;
  }

  const TOL = 0.6;
  const detras = (a, b, s) => a.y0 >= b.y1 - TOL || a.z1 <= b.z0 + TOL || (s > 0 ? a.x0 >= b.x1 - TOL : a.x1 <= b.x0 + TOL);

  // Orden de dibujo: lo de atrás primero (orden topológico; con ciclo sigue la más lejana)
  function ordenar(cajas, s) {
    const polis = cajas.map(c => contorno(c, s));
    const despues = cajas.map(() => []), faltan = cajas.map(() => 0);
    for (let i = 0; i < cajas.length; i++) {
      for (let j = i + 1; j < cajas.length; j++) {
        const ij = detras(cajas[i], cajas[j], s), ji = detras(cajas[j], cajas[i], s);
        if (ij === ji || !seEnciman(polis[i], polis[j])) continue;
        const [a, b] = ij ? [i, j] : [j, i];
        despues[a].push(b);
        faltan[b]++;
      }
    }
    const lejania = c => (c.y0 + c.y1) * COS_A * COS_B + s * (c.x0 + c.x1) * SEN_A * COS_B - (c.z0 + c.z1) * SEN_B;
    const quedan = new Set(cajas.map((_, i) => i)), salida = [];
    while (quedan.size) {
      let libres = [...quedan].filter(i => faltan[i] === 0);
      if (!libres.length) libres = [...quedan];
      const i = libres.reduce((m, k) => (lejania(cajas[k]) > lejania(cajas[m]) ? k : m));
      quedan.delete(i);
      salida.push(cajas[i]);
      despues[i].forEach(j => faltan[j]--);
    }
    return salida;
  }

  function caras(c, s) {
    const x = s > 0 ? c.x0 : c.x1;
    return [
      ["iso-arriba", [[c.x0, c.y0, c.z1], [c.x1, c.y0, c.z1], [c.x1, c.y1, c.z1], [c.x0, c.y1, c.z1]]],
      ["iso-frente", [[c.x0, c.y0, c.z0], [c.x1, c.y0, c.z0], [c.x1, c.y0, c.z1], [c.x0, c.y0, c.z1]]],
      ["iso-costado", [[x, c.y0, c.z0], [x, c.y1, c.z0], [x, c.y1, c.z1], [x, c.y0, c.z1]]],
    ].map(([clase, esquinas]) => [clase, esquinas.map(e => proyectar(e[0], e[1], e[2], s))]);
  }

  // Si la parte corta está a la derecha se mira desde la izquierda (+1); si está a la izquierda, al revés
  function ladoDe(piezas) {
    const corta = piezas.filter(p => /^Brazo: /.test(p.nombre)), resto = piezas.filter(p => !/^Brazo: /.test(p.nombre));
    if (!corta.length || !resto.length) return 1;
    const centro = l => (Math.min(...l.map(p => p.pos[0])) + Math.max(...l.map(p => p.pos[0] + p.dim[0]))) / 2;
    return centro(corta) < centro(resto) ? -1 : 1;
  }

  const choca = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  // Busca un sitio libre alrededor de (x, y) para algo de medio ancho w y medio alto h
  function sitioLibre(x, y, w, h, ocupado, paso) {
    const libre = (cx, cy) => !ocupado.some(o => choca(o, [cx - w, cy - h, cx + w, cy + h]));
    if (libre(x, y)) return [x, y];
    for (let k = 1; k <= 12; k++) {
      for (const g of [-90, 90, 0, 180, -45, -135, 45, 135]) {
        const cx = x + Math.cos(g * Math.PI / 180) * paso * k, cy = y + Math.sin(g * Math.PI / 180) * paso * k;
        if (libre(cx, cy)) return [cx, cy];
      }
    }
    return [x, y];
  }

  function iso(piezas, op = {}) {
    const inv = Boolean(op.invertido), s = op.lado === 1 || op.lado === -1 ? op.lado : ladoDe(piezas);
    const resaltar = new Set(op.resaltar || []), fantasma = new Set(op.fantasma || []);
    const cajas = piezas.map(p => caja(p, inv));
    const orden = ordenar(cajas.filter(c => !fantasma.has(c.nombre)), s)
      .concat(ordenar(cajas.filter(c => fantasma.has(c.nombre)), s));
    const pantalla = q => proyectar(q[0], inv ? -q[1] : q[1], inv ? -q[2] : q[2], s);

    const geo = [Infinity, Infinity, -Infinity, -Infinity];
    const sumar = (l, x0, y0, x1, y1) => {
      l[0] = Math.min(l[0], x0); l[1] = Math.min(l[1], y0); l[2] = Math.max(l[2], x1); l[3] = Math.max(l[3], y1);
    };
    const grupos = orden.map(c => {
      const extra = fantasma.has(c.nombre) ? " iso-fantasma" : resaltar.has(c.nombre) ? " iso-resaltada" : "";
      const polis = caras(c, s).map(([clase, pts]) => {
        pts.forEach(p => sumar(geo, p[0], p[1], p[0], p[1]));
        return `<polygon class="${clase}${extra}" points="${pts.map(p => `${num(p[0])},${num(p[1])}`).join(" ")}"/>`;
      });
      return `<g data-pieza="${esc(c.nombre)}">${polis.join("")}</g>`;
    }).join("");

    const puntos = op.puntos || [], textos = op.textos || [];
    const pie = op.pie === undefined ? (inv ? "pared" : "adelante") : op.pie;
    // La letra depende del ancho final y el ancho depende de la letra: se ajusta en unas vueltas
    let fs = (geo[2] - geo[0]) * 12 / 310, marcas = "", total = geo;
    for (let vuelta = 0; vuelta < 8; vuelta++) {
      const r = fs * 0.85, ocupado = [];
      marcas = "";
      total = geo.slice();
      for (const p of puntos) {
        const [x, y] = pantalla(p.pos);
        const [cx, cy] = sitioLibre(x, y, r, r, ocupado, r * 2.1);
        ocupado.push([cx - r, cy - r, cx + r, cy + r]);
        if (cx !== x || cy !== y) marcas += `<line class="det-linea" x1="${num(x)}" y1="${num(y)}" x2="${num(cx)}" y2="${num(cy)}"/>`;
        marcas += `<circle class="iso-punto" cx="${num(cx)}" cy="${num(cy)}" r="${num(r)}"/>` +
          `<text class="det-txt" x="${num(cx)}" y="${num(cy + fs * 0.35)}" font-size="${num(fs)}" text-anchor="middle">${esc(p.n)}</text>`;
        sumar(total, cx - r, cy - r, cx + r, cy + r);
      }
      const letrero = (texto, x, y) => {
        const w = 0.3 * fs * String(texto).length, h = fs * 0.6;
        const [cx, cy] = sitioLibre(x, y, w, h, ocupado, fs * 1.3);
        ocupado.push([cx - w, cy - h, cx + w, cy + h]);
        marcas += `<text class="det-txt" x="${num(cx)}" y="${num(cy + fs * 0.35)}" font-size="${num(fs)}" text-anchor="middle">${esc(texto)}</text>`;
        sumar(total, cx - w, cy - h, cx + w, cy + h);
      };
      textos.forEach(t => letrero(t.texto, ...pantalla(t.pos)));
      if (pie) letrero(pie, (geo[0] + geo[2]) / 2, Math.max(total[3], geo[3]) + fs);
      const nuevo = (total[2] - total[0] + fs * 1.2) * 12 / 310;
      const listo = Math.abs(nuevo - fs) < 0.5;
      if (listo || vuelta === 7) break;
      fs = nuevo;
    }
    const m = fs * 0.6;
    const vb = [total[0] - m, total[1] - m, total[2] - total[0] + 2 * m, total[3] - total[1] + 2 * m].map(num);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(" ")}" role="img" aria-label="${esc(op.etiqueta || "Dibujo del mueble")}">${grupos}${marcas}</svg>`;
  }

  /* ───────────── Dibujos de detalle (en corte) ───────────── */
  const hoja = (w, h, etiqueta, cuerpo) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(etiqueta)}">${cuerpo}</svg>`;
  const rect = (x, y, w, h, clase) => `<rect class="${clase}" x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}"/>`;
  const linea = (...p) => `<polyline class="det-linea" points="${p.map(num).join(" ")}"/>`;
  const forma = (clase, ...p) => `<polygon class="${clase}" points="${p.map(num).join(" ")}"/>`;
  const txt = (x, y, t, ancla) => `<text class="det-txt" x="${num(x)}" y="${num(y)}" font-size="14" text-anchor="${ancla || "start"}">${esc(t)}</text>`;

  function detalleTuerca(espesorTapa) {
    const e = 4, t = espesorTapa * e, y = 70, hondo = HONDO_TUERCA * e, ancho = 8 * e;
    const x = 110, bx = 245, punta = y + hondo;      // la broca se dibuja metida la misma medida
    let dientes = "";
    for (let k = 8; k < hondo - 6; k += 10) {
      dientes += linea(x - ancho / 2, y + k, x - ancho / 2 + 7, y + k + 4) + linea(x + ancho / 2, y + k, x + ancho / 2 - 7, y + k + 4);
    }
    return hoja(360, y + t + 56, "Corte de la tapa con la tuerca y la broca marcada con cinta",
      rect(20, y, 180, t, "iso-arriba") +
      rect(x - ancho / 2, y, ancho, hondo, "iso-costado") + rect(x - ancho / 4, y, ancho / 2, hondo, "iso-arriba") + dientes +
      linea(x, y - 2, x, y - 24) + txt(x, y - 30, "tuerca al ras", "middle") +
      txt(x, y + t + 24, "tabla boca abajo", "middle") + txt(x, y + t + 44, "el agujero no la atraviesa", "middle") +
      rect(bx - ancho / 2, 20, ancho, punta - 34, "iso-frente") +
      forma("iso-frente", bx - ancho / 2, punta - 14, bx + ancho / 2, punta - 14, bx, punta) +
      linea(bx - 16, 40, bx + 16, 56) + linea(bx - 16, 56, bx + 16, 72) +
      rect(bx - ancho / 2 - 4, y - 16, ancho + 8, 16, "iso-costado") +
      linea(x + ancho / 2 + 4, y, bx - ancho, y) +
      txt(bx + 28, 34, "broca") + txt(bx + 28, y - 4, "cinta:") + txt(bx + 28, y + 13, "hasta aquí") +
      linea(bx + 24, y, bx + 24, punta) + linea(bx + 18, y, bx + 30, y) + linea(bx + 4, punta, bx + 30, punta) +
      txt(bx + 30, punta - 16, `${cmTxt(HONDO_TUERCA)} cm`));
  }

  function detalleTapa() {
    const e = 4, y = 50, t = 18 * e, p = 3 * e, yP = y + t, tubo = 40 * e, xT = 30, xP = xT + tubo, x = xP + 20 * e;
    const hondo = HONDO_TUERCA * e, yArandela = yP + p, yCabeza = yArandela + 6;
    return hoja(360, yP + tubo + 24, "Corte de la tapa, la tuerca, la plaquita y el tornillo desde abajo",
      rect(20, y, 320, t, "iso-arriba") +
      rect(x - 16, yP - hondo, 32, hondo, "iso-costado") +
      rect(xT, yP, tubo, tubo, "iso-frente") + rect(xT + 8, yP + 8, tubo - 16, tubo - 16, "iso-arriba") +
      rect(xP, yP, x - 14 - xP, p, "iso-costado") + rect(x + 14, yP, xP + tubo - x - 14, p, "iso-costado") +
      rect(x - 24, yArandela, 48, 6, "iso-frente") +
      rect(x - 10, yArandela - 16 * e + 6, 20, 16 * e - 6, "iso-frente") +
      rect(x - 22, yCabeza, 44, 18, "iso-costado") +
      linea(x, yCabeza + 62, x, yCabeza + 26) + linea(x - 7, yCabeza + 36, x, yCabeza + 26, x + 7, yCabeza + 36) +
      txt(24, 30, "tapa") + txt(354, 30, "tuerca", "end") + linea(302, 30, x + 12, yP - hondo + 8) +
      txt(xT + tubo / 2, yP + tubo / 2 + 5, "tubo", "middle") +
      txt(354, yP + 42, "plaquita", "end") + linea(332, yP + 28, xP + tubo - 8, yP + p) +
      txt(354, yP + 70, "arandela", "end") + linea(304, yP + 56, x + 24, yArandela + 3) +
      txt(354, yP + tubo - 42, "tornillo:", "end") + txt(354, yP + tubo - 22, "entra desde abajo", "end"));
  }

  function detallePerno() {
    const e = 2.6, t = 40 * e, y = 70, x1 = 180 - t, x2 = 180, yc = y + t / 2, inicio = x1 - 4;
    const tubo = x => rect(x, y, t, t, "iso-frente") + rect(x + 6, y + 6, t - 12, t - 12, "iso-arriba");
    return hoja(360, y + t + 70, "Corte de los dos tubos unidos con el perno",
      tubo(x1) + tubo(x2) +
      rect(inicio, yc - 8, LARGO_PERNO * e, 16, "iso-costado") +
      rect(x1 - 6, yc - 22, 6, 44, "iso-frente") + rect(x1 - 20, yc - 18, 14, 36, "iso-costado") +
      rect(x2 + t, yc - 22, 6, 44, "iso-frente") + rect(x2 + t + 6, yc - 18, 18, 36, "iso-costado") +
      txt(8, 22, "tubo del escritorio") + linea(70, 28, x1 + 30, y) +
      txt(352, 46, "tubo de la parte corta", "end") + linea(300, 52, x2 + t - 30, y) +
      txt(180, y + t + 30, "perno", "middle") + linea(180, y + t + 16, 180, yc + 8) +
      txt(8, y + t + 56, "arandela") + linea(36, y + t + 42, x1 - 3, yc + 22) +
      txt(352, y + t + 56, "tuerca", "end") + linea(326, y + t + 42, x2 + t + 15, yc + 18));
  }

  function detallePata() {
    const alto = motor().ALTO_NIVELADOR * 6, t = 120, x = 90, cx = x + t / 2;
    const yB = 150, piso = yB + alto, yDisco = piso - 22;
    let rosca = "";
    for (let y = yB + 8; y < yDisco; y += 8) rosca += linea(cx - 12, y + 3, cx + 12, y - 3);
    return hoja(360, piso + 40, "Punta de abajo de la pata con la pata regulable",
      rect(x, 30, t, yB - 42, "iso-frente") + rect(x, yB - 12, t, 12, "iso-costado") +
      rect(cx - 12, yB, 24, yDisco - yB, "iso-arriba") + rosca +
      rect(cx - 36, yDisco, 72, 22, "iso-costado") +
      linea(20, piso, 340, piso) + txt(cx, piso + 28, "piso", "middle") +
      txt(cx, 20, "tubo de la pata", "middle") +
      linea(x + t + 6, yB, 270, yB) + linea(258, yB, 258, piso) +
      linea(252, yB + 9, 258, yB, 264, yB + 9) + linea(252, piso - 9, 258, piso, 264, piso - 9) +
      txt(272, yB + alto / 2 + 5, `${cmTxt(motor().ALTO_NIVELADOR)} cm`) +
      linea(cx - 44, yDisco - 6, cx - 58, yDisco + 9, cx - 44, yDisco + 24) +
      linea(cx - 53, yDisco - 6, cx - 44, yDisco - 6, cx - 45, yDisco + 3) +
      txt(8, yB + 16, "gira para") + txt(8, yB + 34, "subir o bajar"));
  }

  // Medidas de afuera del marco del escritorio (sin la parte corta)
  function marcoDe(d) {
    const t = d.piezas.filter(p => p.material === motor().MATERIAL_TUBO && !/^Brazo: /.test(p.nombre));
    const de = i => Math.max(...t.map(p => p.pos[i] + p.dim[i])) - Math.min(...t.map(p => p.pos[i]));
    return { largo: de(0), fondo: de(1), diagonal: Math.hypot(de(0), de(1)) };
  }

  function detalleDiagonales(d) {
    const m = marcoDe(d), w = 300, e = w / m.largo, h = m.fondo * e, t = motor().TUBO * e, x = 30, y = 60;
    return hoja(360, num(y + h + 70), "El marco visto desde arriba con sus dos diagonales",
      rect(x, y, w, h, "iso-frente") + rect(x + t, y + t, w - 2 * t, h - 2 * t, "iso-arriba") +
      linea(x, y, x + w, y + h) + linea(x, y + h, x + w, y) +
      txt(180, 24, "estas dos deben medir igual", "middle") +
      txt(180, 46, `cada una: ${cmTxt(m.diagonal)} cm`, "middle") +
      txt(180, y + h + 26, "marco visto desde arriba", "middle") +
      txt(180, y + h + 50, "se mide de punta a punta, por afuera", "middle"));
  }

  /* ───────────── Pasos ───────────── */
  const esTabla = p => /^(Melamina|Aglomerado)/.test(p.material);
  const nombreTabla = n => {
    if (/repisa/.test(n)) return "Repisa de la parte corta";
    let s = /^Brazo: /.test(n) ? "Tapa de la parte corta" : "Tapa grande";
    if (/inferior/.test(n)) s += ", la de abajo (sin color)";
    if (/superior/.test(n)) s += ", la de arriba (con color)";
    return s;
  };
  const nombres = l => l.map(p => p.nombre);
  const ag = (texto, cantidad) => (cantidad === undefined ? { texto } : { texto, cantidad });
  const si = (s, haz) => ({ si: s, haz });
  const dib = (titulo, svg) => ({ titulo, svg });

  // Todo lo que se reparte del despiece, una sola vez
  function partes(d) {
    const corta = Boolean(d.brazo);
    const tubos = d.piezas.filter(p => p.material === motor().MATERIAL_TUBO);
    const plaquitas = d.piezas.filter(p => /^Oreja/.test(p.nombre));
    const deCorta = p => (/^Oreja/.test(p.nombre) ? p.pos[1] < -20.5 : /^Brazo: /.test(p.nombre));
    const tablas = d.piezas.filter(esTabla);
    const repisa = tablas.filter(p => /repisa/.test(p.nombre));
    const tapa = tablas.filter(p => !deCorta(p));
    const tapaCorta = tablas.filter(p => deCorta(p) && !/repisa/.test(p.nombre));
    const bandeja = d.piezas.filter(p => /^Bandeja/.test(p.nombre));
    const marco = tubos.concat(plaquitas, bandeja).filter(p => !deCorta(p));
    const marcoCorto = tubos.concat(plaquitas).filter(deCorta);
    const tuercas = d.perforaciones.filter(h => h.diametro === 8);
    const enTablas = l => tuercas.filter(h => l.some(p => p.nombre === h.pieza));
    return {
      corta, tubos, plaquitas, tablas, repisa, tapa, tapaCorta, bandeja, marco, marcoCorto,
      hTapa: enTablas(tapa), hCorta: enTablas(tapaCorta), hRepisa: enTablas(repisa),
      cables: d.perforaciones.filter(h => h.diametro >= 20),
      patas: tubos.filter(p => /[Pp]ata/.test(p.nombre)),
    };
  }

  // Dónde va cada tapón: en las puntas abiertas que no tocan otro tubo
  function tapones(d) {
    const t = d.piezas.filter(p => p.material === motor().MATERIAL_TUBO);
    const puntos = [];
    const medio = (p, i) => p.pos[i] + p.dim[i] / 2;
    t.filter(p => /^Larguero superior/.test(p.nombre)).forEach(p => {
      for (const x of [p.pos[0], p.pos[0] + p.dim[0]]) puntos.push([x, medio(p, 1), medio(p, 2)]);
    });
    t.filter(p => /^Brazo: barra larga/.test(p.nombre)).forEach(p => puntos.push([medio(p, 0), p.pos[1], medio(p, 2)]));
    t.filter(p => /^Brazo: soporte/.test(p.nombre)).forEach(p => puntos.push([medio(p, 0), p.pos[1] + p.dim[1], medio(p, 2)]));
    return puntos;
  }

  const numerados = lista => lista.map((pos, i) => ({ pos, n: String(i + 1) }));
  const AIRE = 300;   // separación para dibujar los dos marcos sueltos

  function pasos(receta, metal, d) {
    const q = partes(d), L = q.corta, H = d.compras, conBandeja = q.bandeja.length > 0, conCables = q.cables.length > 0;
    const color = String(metal || "Negro").toLowerCase();
    const doble = q.tapa.length > 1;
    const lado = L && d.brazo.lado === "izq" ? -1 : 1;
    const ladoTxt = L && d.brazo.lado === "izq" ? "izquierdo" : "derecho";
    const tablaV = q.tapa[q.tapa.length - 1];
    const patasMarco = q.patas.filter(p => !/^Brazo/.test(p.nombre));
    const vuelo = Math.min(...patasMarco.map(p => p.pos[0])) - tablaV.pos[0];
    const zMarco = tablaV.pos[2] + tablaV.dim[2] - d.espesorTapa;
    const hondo = cmTxt(HONDO_TUERCA), nivel = cmTxt(motor().ALTO_NIVELADOR);
    const broca = q.hTapa[0].diametro;

    const dibujo = (piezas, op) => iso(piezas, Object.assign({ lado }, op));
    const marcos = q.marco.concat(q.marcoCorto);
    const todo = d.piezas;
    // Los dos marcos todavía sueltos se dibujan separados
    const sueltos = marcos.map(p => (q.marcoCorto.includes(p) ? { ...p, pos: [p.pos[0], p.pos[1] - AIRE, p.pos[2]] } : p));
    const sueltoPunto = pos => (L && pos[1] < 0 ? [pos[0], pos[1] - AIRE, pos[2]] : pos);
    const sobreHoyos = hoyos => numerados(hoyos.map(h => [h.x, h.y, zMarco]));
    const puntosPatas = () => q.patas.map(p => [p.pos[0] + p.dim[0] / 2, p.pos[1] + p.dim[1] / 2, p.pos[2]]);
    const puntosUnion = () => numerados(d.uniones.map(u => [u.x, 20, zMarco]));
    const puntosCables = () => numerados(q.cables.map(h => [h.x, h.y, tablaV.pos[2] + tablaV.dim[2]]));

    const paso = o => Object.assign({ ayuda: false, mal: [], cuidado: null, porque: null, piezas: [], usa: {}, dibujos: [] },
      o, { como: o.como.filter(Boolean).map((t, i) => `${i + 1}. ${t}`) });

    const preparar = [];

    // P1
    const cotas = [{ pos: [d.pared.larga / 2, tablaV.dim[1], zMarco + 320], texto: `largo: ${cmTxt(d.pared.larga)} cm` },
      { pos: [lado > 0 ? -1000 : d.pared.larga + 1000, tablaV.dim[1] / 2, zMarco + 100], texto: `fondo: ${cmTxt(tablaV.dim[1])} cm` }];
    if (L) cotas.push({ pos: [lado > 0 ? d.pared.larga + 450 : -450, -d.brazo.largo / 2, zMarco + 750], texto: `otra pared: ${cmTxt(d.pared.corta)} cm` });
    preparar.push(paso({
      id: "lugar", titulo: "Despeja el lugar y consigue ayuda",
      agarra: [ag("Metro"), ag("Lápiz"), ag("Una manta o cartones grandes")],
      donde: "Contra la pared donde va a vivir el escritorio.",
      como: [
        `Mide la pared: necesitas ${cmTxt(d.pared.larga)} cm de largo` +
          (L ? ` y ${cmTxt(d.pared.corta)} cm en la otra, contando el fondo del escritorio.` : "."),
        "Mira que ninguna puerta ni ventana choque al abrir.",
        `Mira dónde está el enchufe: el cable de la regleta (la tira de enchufes) mide ${CABLE_M} metros.`,
        "Deja al lado un espacio libre en el piso del tamaño de la tapa y tiéndele la manta: ahí vas a trabajar con la tapa boca abajo.",
        `Pide a alguien que te acompañe: el marco pesa unos ${d.kgMarco} kg y las tablas unos ${d.kgTapa} kg.`,
      ],
      queda: "El lugar vacío, la manta tendida y el enchufe a la vista.",
      mal: [si("no entra", "vuelve a «Mi mueble» y achícalo ANTES de comprar o soldar.")],
      dibujos: [dib("Cuánto lugar ocupa", dibujo(todo, { textos: cotas, etiqueta: "El escritorio completo con su largo y su fondo" }))],
    }));

    // P2
    const agujeros = H["H-06"] || 0;
    const usaTablas = { "H-09": H["H-09"] };
    if (H["H-04"]) usaTablas["H-04"] = H["H-04"];
    const tubosTodos = marcos.filter(p => q.tubos.includes(p));
    preparar.push(paso({
      id: "tablas", titulo: "Revisa las tablas de la maderera",
      agarra: q.tablas.map(p => ag(`${nombreTabla(p.nombre)}: ${cmTxt(Math.max(p.dim[0], p.dim[1]))} × ${cmTxt(Math.min(p.dim[0], p.dim[1]))} cm`, 1))
        .concat([ag("Metro")]),
      donde: "Sobre la manta, con el color hacia arriba.",
      como: [
        "Mide largo y ancho de cada una y compáralos con la lista.",
        doble && `Mira el canto (el borde de la tabla): son dos capas pegadas, juntas miden ${cmTxt(d.espesorTapa)} cm.`,
        "Pasa el dedo por los bordes: la cinta está pegada en todos los lados.",
        agujeros ? `Cuenta los agujeros grandes para los cables: ${agujeros}.` : null,
      ],
      queda: `Medidas iguales a la lista (hasta ${TOLERANCIA} mm de diferencia está bien), bordes lisos` +
        (doble ? ", dos capas sin separarse." : "."),
      mal: [si(`una medida falla por más de ${TOLERANCIA} mm`, "no la uses, llévala de vuelta con tu hoja.")]
        .concat(doble ? [si("te dieron las dos capas sueltas",
          `pide que las unan ellos: llevan cola, ${H["H-04"]} tornillos desde abajo y prensas (mordazas que aprietan).`)] : [],
        [si("la cinta se despega", "pide que la peguen de nuevo.")]),
      piezas: nombres(q.tablas), usa: usaTablas,
      dibujos: [dib("Las tablas, cada una en su lugar", dibujo(q.tablas.concat(tubosTodos), {
        resaltar: nombres(q.tablas), fantasma: nombres(tubosTodos), etiqueta: "Las tablas resaltadas sobre el marco punteado" }))],
    }));

    // P3
    const usaMarco = { "H-20": H["H-20"], "H-21": H["H-21"], "H-27": H["H-27"] };
    if (conBandeja) { usaMarco["H-29"] = H["H-29"]; usaMarco["H-30"] = H["H-30"]; }
    preparar.push(paso({
      id: "marco", titulo: "Revisa el marco antes de pagarle al soldador", ayuda: true,
      agarra: [ag("Marco del escritorio", 1)].concat(L ? [ag("Marco de la parte corta", 1)] : [], [ag("Metro")]),
      donde: "En un piso parejo.",
      como: [
        "Para el marco del escritorio sobre sus 4 patas y empújalo de una esquina: no debe bailar.",
        "Mide de esquina a esquina, en cruz (las diagonales): las dos medidas deben ser iguales.",
        `Cuenta las plaquitas (cuadraditos de metal con un agujero): son ${H["H-21"]}.`,
        "Pasa la mano con cuidado por las soldaduras: deben estar lisas.",
        conBandeja && `La bandeja de los cables viene atornillada debajo de la barra de atrás con ${H["H-30"]} tornillos.`,
        "Debajo de cada pata hay una base con rosca, donde entra la pata regulable.",
        L && "La parte corta tiene solo 2 patas y no se para sola: que alguien la sostenga.",
      ],
      queda: `No baila, las dos diagonales iguales (hasta ${TOLERANCIA} mm), nada filoso.`,
      mal: [si("baila o las diagonales no son iguales", "que lo corrija el soldador antes de pintar; después ya no se puede enderezar."),
        si("falta una plaquita", "que la suelde ahora.")],
      piezas: nombres(marcos), usa: usaMarco,
      dibujos: [dib("El marco, con sus plaquitas marcadas", iso(sueltos, { lado, resaltar: nombres(q.plaquitas), etiqueta: "El marco de metal con las plaquitas resaltadas" })),
        dib("Cómo medir en cruz", detalleDiagonales(d))],
    }));

    // P4
    if (L) preparar.push(paso({
      id: "prueba-union", titulo: "Prueba que las dos partes se unan", ayuda: true,
      agarra: [ag("Los dos marcos"), ag("Pernos largos (tornillos que atraviesan los dos tubos)", H["H-28"]), ag("Sus arandelas y tuercas")],
      donde: `La punta de la parte corta que no tiene patas se pega a la barra de adelante del escritorio, del lado ${ladoTxt}.`,
      como: ["Una persona sostiene la parte corta pegada al escritorio, a la misma altura.",
        "La otra pasa cada perno por los dos tubos, con la mano.",
        "Mira que arriba los dos marcos queden a la misma altura.",
        "Saca los pernos y guárdalos."],
      queda: "Los pernos entran sin golpearlos.",
      mal: [si("un perno no entra", `que el soldador agrande ese agujero a ${BROCA_AGRANDAR} mm; no lo fuerces a golpes.`)],
      piezas: nombres(marcos),
      dibujos: [dib("Dónde van los pernos", dibujo(marcos, { resaltar: nombres(q.marcoCorto), puntos: puntosUnion(), etiqueta: "Los dos marcos juntos, con la parte corta resaltada" })),
        dib("El perno por dentro", detallePerno())],
    }));

    // P5
    preparar.push(paso({
      id: "pintar", titulo: "Lija, limpia y pinta el marco",
      agarra: [ag("Lija"), ag("Trapo"), ag("Cinta de papel"), ag("Brocha"), ag(`Pintura color ${color}: anticorrosiva y esmalte`, H["H-26"])],
      donde: "Afuera o con las ventanas abiertas, sobre cartones.",
      como: ["Tapa con cinta de papel la rosca de cada base, para que no le entre pintura.",
        "Pasa la lija por todo el metal hasta que se sienta parejo.",
        "Limpia el polvo con el trapo.",
        "Da una mano de pintura anticorrosiva (la que evita el óxido) y espera lo que dice la lata.",
        "Da dos manos finas de esmalte (la pintura del color), esperando entre una y otra.",
        "Cuando esté seco, quita la cinta."],
      queda: "Color parejo, sin partes de metal a la vista, seco al tocarlo.",
      mal: [si("chorrea", "espera que seque, líjalo ahí y da otra mano fina."),
        si("la tuerca de una base quedó con pintura", "ráspala antes de enroscar.")],
      cuidado: "La pintura marea y se enciende con el fuego: ventila, usa guantes y no fumes cerca.",
      porque: "El acero sin pintura se oxida.",
      piezas: nombres(marcos), usa: { "H-26": H["H-26"] },
      dibujos: [dib("Todo el metal se pinta", iso(sueltos, { lado, resaltar: nombres(marcos), etiqueta: "El marco completo resaltado" }))],
    }));

    // P6
    preparar.push(paso({
      id: "tapones", titulo: "Tapa las puntas abiertas de los tubos",
      agarra: [ag("Tapones de plástico", H["H-25"]), ag("Un trapo")],
      donde: "4 en las dos puntas de las barras de arriba de adelante y de atrás del escritorio" +
        (L ? "; 2 en la punta de la parte corta (las barras largas, en el lado de las patas); 2 en los soportes de la repisa, en la punta que no toca la pata. En las otras 2 puntas de las barras largas, las que se pegan al escritorio, NO va tapón: ahí los tubos se tocan y estorbaría." : "."),
      como: ["Apoya el tapón.", "Empújalo con la palma.", "Si cuesta, golpéalo suave con un trapo de por medio."],
      queda: "Tapón al ras, no se ve el hueco.",
      mal: [si("queda flojo", "un poco de cinta de papel alrededor de la parte que entra.")],
      piezas: nombres(q.tubos.filter(p => /^Larguero superior|^Brazo: (barra larga|soporte)/.test(p.nombre))),
      usa: { "H-25": H["H-25"] },
      dibujos: [dib("Un número en cada punta", iso(sueltos, { lado, puntos: numerados(tapones(d).map(sueltoPunto)), etiqueta: "El marco con un número en cada punta que lleva tapón" }))],
    }));

    // P7, P8, P9
    const herramientas = [ag("Lápiz"), ag("Taladro"), ag(`Broca de ${broca} mm (la punta que hace el agujero)`), ag("Cinta de papel"), ag("Metro")];
    const tuercasAg = n => ag("Tuercas para madera y su llave", n);
    const malTuercas = [si("una tuerca baila", "ponle cola de carpintero y déjala secar un día."),
      si("una marca quedó corrida", "vuelve a poner el marco encima antes de agujerear.")];
    const porqueTuercas = "Con tuercas de metal puedes sacar y poner la tapa sin gastar la madera.";
    const agujerear = [`Pega cinta de papel en la broca a ${hondo} cm de la punta: es tu tope.`,
      "Haz un agujero en cada marca, derecho, hasta que la cinta toque la tapa.",
      "Enrosca una tuerca en cada agujero, con su llave, hasta que quede al ras (parejo con la madera)."];
    const cuidadoTapa = `No atravieses la tapa: tiene ${cmTxt(d.espesorTapa)} cm y el agujero es de ${hondo} cm. Usa lentes.`;
    const quedaTuercas = n => `${n} tuercas al ras y la cara de arriba sin ningún agujero nuevo.`;

    preparar.push(paso({
      id: "tuercas-tapa", titulo: "Pon las tuercas en la tapa", ayuda: true,
      agarra: [ag("La tapa grande"), ag("El marco del escritorio"), tuercasAg(q.hTapa.length)].concat(herramientas),
      donde: "En la cara de abajo de la tapa, donde cae el agujero de cada plaquita.",
      como: ["Pon la tapa boca abajo sobre la manta.",
        "Entre dos, pon el marco boca abajo encima. " + (conCables ? "La barra baja de atrás va del lado de los agujeros de los cables."
          : "La barra baja de atrás va del lado de la tapa que irá contra la pared."),
        `Mide: el borde de la tapa sobresale ${cmTxt(vuelo)} cm del marco por los cuatro lados.`,
        `Con el lápiz, marca la tapa por el agujero de cada plaquita: son ${q.hTapa.length} marcas.`,
        "Quita el marco.", ...agujerear],
      queda: quedaTuercas(q.hTapa.length), mal: malTuercas, cuidado: cuidadoTapa, porque: porqueTuercas,
      piezas: nombres(q.tapa), usa: { "H-22": q.hTapa.length },
      dibujos: [dib("Todo boca abajo: dónde va cada tuerca", dibujo(q.tapa.concat(q.marco), { invertido: true, puntos: sobreHoyos(q.hTapa), etiqueta: "La tapa boca abajo con el marco encima" })),
        dib("La tuerca y la broca", detalleTuerca(d.espesorTapa))],
    }));

    if (L) {
      const xPared = lado > 0 ? d.pared.larga + 160 : -160;
      preparar.push(paso({
        id: "tuercas-corta", titulo: "Pon las tuercas en la tapa de la parte corta", ayuda: true,
        agarra: [ag("La tapa de la parte corta"), ag("El marco de la parte corta"), tuercasAg(q.hCorta.length)].concat(herramientas),
        donde: "En la cara de abajo de la tapa de la parte corta, donde cae el agujero de cada plaquita.",
        como: ["Pon esa tapa boca abajo sobre la manta.",
          "Entre dos, pon su marco boca abajo encima." + (conCables ? " El agujero de los cables va del lado de la pared." : ""),
          `Mide: el borde de la tapa sobresale ${cmTxt(vuelo)} cm del marco en los dos costados y en la punta de las patas. En el lado que se une al escritorio es al revés: el marco sobresale ${cmTxt(vuelo)} cm de la tapa.`,
          `Con el lápiz, marca la tapa por el agujero de cada plaquita: son ${q.hCorta.length} marcas.`,
          "Quita el marco.", ...agujerear],
        queda: quedaTuercas(q.hCorta.length), mal: malTuercas, cuidado: cuidadoTapa, porque: porqueTuercas,
        piezas: nombres(q.tapaCorta), usa: { "H-22": q.hCorta.length },
        dibujos: [dib("La parte corta boca abajo", dibujo(q.tapaCorta.concat(q.marcoCorto), { invertido: true, puntos: sobreHoyos(q.hCorta), pie: "se une al escritorio",
          textos: [{ pos: [xPared, -d.brazo.largo / 2, zMarco], texto: "pared" }], etiqueta: "La tapa de la parte corta boca abajo con su marco encima" })),
          dib("La tuerca y la broca", detalleTuerca(d.espesorTapa))],
      }));

      const esp = q.repisa[0].dim[2];
      preparar.push(paso({
        id: "tuercas-repisa", titulo: "Pon las tuercas en la repisa", ayuda: true,
        agarra: [ag("La repisa"), ag("El marco de la parte corta"), tuercasAg(q.hRepisa.length)].concat(herramientas),
        donde: "En la cara de abajo de la repisa.",
        como: ["Pon la repisa en su lugar, sobre los dos soportes bajos de la parte corta, pegada a las patas y pareja con los costados.",
          `Alguien sostiene la parte corta. Marca desde abajo por el agujero de las ${q.hRepisa.length} plaquitas.`,
          `Quita la repisa, ponla boca abajo sobre la manta y haz los agujeros de ${broca} mm con la cinta a ${hondo} cm de la punta.`,
          "Enrosca las tuercas al ras (parejo con la madera)."],
        queda: `${q.hRepisa.length} tuercas al ras y la cara de arriba sin ningún agujero nuevo.`,
        mal: [malTuercas[0], /* malRepisa */ si("una marca quedó corrida", "vuelve a poner la repisa en su lugar y marca otra vez antes de agujerear.")],
        cuidado: `La repisa tiene solo ${cmTxt(esp)} cm: quedan ${esp - HONDO_TUERCA} mm debajo del agujero. No pases la cinta.`,
        porque: "Así la repisa se puede sacar y volver a poner sin gastar la madera.",
        piezas: nombres(q.repisa), usa: { "H-22": q.hRepisa.length },
        dibujos: [dib("La repisa sobre sus soportes", dibujo(q.marcoCorto.concat(q.repisa), { resaltar: nombres(q.repisa), etiqueta: "La parte corta con la repisa resaltada" }))],
      }));
    }

    /* ── Armar ── */
    const armar = [];
    armar.push(paso({
      id: "patas", titulo: "Enrosca las patas regulables", ayuda: true,
      agarra: [ag("Patas regulables (se enroscan y cambian de altura)", H["H-24"])],
      donde: "En la base de abajo de cada pata del marco.",
      como: [L ? "Pon los marcos boca abajo sobre la manta; alguien sostiene la parte corta." : "Pon el marco boca abajo sobre la manta.",
        "Enrosca una pata regulable en cada base con la mano.",
        `Déjalas todas igual: ${nivel} cm entre el tubo y lo que toca el piso.`,
        "Dalo vuelta entre dos."],
      queda: "Todas a la misma altura y firmes.",
      mal: [si("no enrosca", "limpia la pintura de la rosca; no la fuerces torcida.")],
      piezas: nombres(q.patas), usa: { "H-24": H["H-24"] },
      dibujos: [dib("Boca abajo: un número en cada pata", iso(sueltos, { lado, invertido: true, puntos: numerados(puntosPatas().map(sueltoPunto)), etiqueta: "El marco boca abajo con un número en cada pata" })),
        dib("La pata regulable", detallePata())],
    }));

    const barraBaja = q.tubos.filter(p => p.nombre === "Larguero inferior trasero");
    armar.push(paso({
      id: "en-su-lugar", titulo: "Lleva el marco del escritorio a su lugar", ayuda: true,
      agarra: [ag("El marco del escritorio"), ag("Metro")],
      donde: "Contra la pared que mediste.",
      como: ["Levántenlo entre dos, nunca lo arrastren.",
        conBandeja ? "La barra baja y la bandeja van hacia la pared." : "La barra baja va hacia la pared.",
        `Déjalo a ${cmTxt(vuelo)} cm de la pared` + (L ? `, con el lado ${ladoTxt} hacia la esquina.` : ".")],
      queda: `El marco parado sobre sus patas, derecho, a ${cmTxt(vuelo)} cm de la pared y con la barra baja atrás.`,
      mal: [si("quedó al revés (la barra baja del lado de la silla)", "dale la vuelta.")],
      porque: `La tapa sobresale ${cmTxt(vuelo)} cm del marco: por eso el tubo queda separado de la pared.`,
      piezas: nombres(q.marco.filter(p => q.tubos.includes(p))),
      dibujos: [dib("Qué lado va a la pared", dibujo(q.marco, { resaltar: nombres(barraBaja.concat(q.bandeja)),
        textos: [{ pos: [d.pared.larga / 2, tablaV.dim[1] + 60, zMarco + 200], texto: "pared" }], etiqueta: "El marco con la barra baja resaltada del lado de la pared" }))],
    }));

    if (L) armar.push(paso({
      id: "unir", titulo: "Une la parte corta", ayuda: true,
      agarra: [ag("El marco de la parte corta"), ag("Pernos largos", H["H-28"]), ag("Arandelas (dos por perno)", 2 * H["H-28"]), ag("Tuercas de los pernos", H["H-28"])],
      donde: `Contra la barra de arriba de adelante, del lado ${ladoTxt}.`,
      como: ["Una persona sostiene la parte corta pegada al escritorio.",
        "Pon una arandela en cada perno y pásalo por los dos tubos.",
        "Del otro lado pon la otra arandela y la tuerca.",
        "Aprieta solo con la mano: se termina de apretar en el paso siguiente."],
      queda: "Los dos marcos pegados, sin hueco, y a la misma altura arriba.",
      mal: [si("queda un hueco", "mira que no haya un tapón o pintura gruesa entre los tubos.")],
      piezas: nombres(q.marcoCorto.filter(p => q.tubos.includes(p))), usa: { "H-28": H["H-28"] },
      dibujos: [dib("Los dos puntos de unión", dibujo(marcos, { resaltar: nombres(q.marcoCorto), puntos: puntosUnion(), etiqueta: "La parte corta unida al escritorio" })),
        dib("El perno por dentro", detallePerno())],
    }));

    armar.push(paso({
      id: "nivelar", titulo: "Déjalo parejo para que no baile",
      agarra: [ag("Nivel (la regla con una burbuja)")].concat(L ? [ag(`Dos llaves de ${LLAVE} mm`)] : []),
      donde: "Sobre las barras de arriba del marco.",
      como: ["Apoya el nivel sobre las barras de arriba, a lo largo y a lo ancho.",
        "Si la burbuja se va a un lado, ese lado está más alto: gira las patas del otro lado para subirlo.",
        "Empuja cada esquina hacia abajo: ninguna pata queda en el aire.",
        L && "Ahora sí, aprieta los pernos: una llave sostiene la cabeza y la otra gira la tuerca, hasta que las arandelas no se muevan.",
        L && "Mira el nivel otra vez."],
      queda: "La burbuja al medio y ninguna pata en el aire.",
      mal: [si("baila", "busca la pata que no toca el piso y gírala hasta que toque.")],
      piezas: nombres(q.patas),
      dibujos: [dib("Las patas que se giran", dibujo(marcos, { puntos: numerados(puntosPatas()), etiqueta: "El marco con un número en cada pata" })),
        dib("La pata regulable", detallePata())],
    }));

    if (L) armar.push(paso({
      id: "repisa", titulo: "Pon la repisa",
      agarra: [ag("La repisa", 1), ag("Tornillos con arandela", q.hRepisa.length), ag("Llave")],
      donde: "Sobre los soportes bajos de la parte corta.",
      como: ["Apóyala con el color hacia arriba.",
        "Desde abajo, pasa cada tornillo con su arandela por la plaquita hasta la tuerca.",
        "Gíralos con la mano primero; cuando entraron todos, aprieta con la llave sin forzar."],
      queda: "La repisa firme, pareja con los costados y sin moverse.",
      mal: [si("un tornillo no entra", "afloja el otro, mueve un poco la repisa y prueba otra vez.")],
      piezas: nombres(q.repisa), usa: { "H-23": q.hRepisa.length },
      dibujos: [dib("Dónde va la repisa", dibujo(marcos.concat(q.repisa), { resaltar: nombres(q.repisa), etiqueta: "El marco con la repisa resaltada" }))],
    }));

    if (conBandeja) armar.push(paso({
      id: "regleta", titulo: "Pon la regleta en la bandeja",
      agarra: [ag("Regleta (la tira de enchufes)", H["H-31"])],
      donde: "Dentro de la bandeja, debajo de donde irá la tapa.",
      como: ["Métela ahora, que sin la tapa entra fácil.",
        "Pon los agujeros de los enchufes hacia arriba.",
        "Baja su cable por atrás, por la pata más cerca del enchufe de la pared.",
        "NO la enchufes todavía."],
      queda: "La regleta acostada dentro de la bandeja, con el cable bajando por atrás y sin enchufar.",
      mal: [si("se resbala", "sujétala con una de las bases adhesivas (cuadraditos que se pegan y sostienen el cable).")],
      piezas: nombres(q.bandeja), usa: { "H-31": H["H-31"] },
      dibujos: [dib("La bandeja", dibujo(marcos, { resaltar: nombres(q.bandeja), etiqueta: "El marco con la bandeja de cables resaltada" }))],
    }));

    const atornillar = ["Muévela hasta que cada tuerca quede justo sobre el agujero de su plaquita.",
      "Desde abajo, pasa cada tornillo con su arandela por la plaquita y gíralo con la mano unas vueltas.",
      "Cuando entraron TODOS, apriétalos con la llave hasta que no giren; no más."];
    const dedos = "La tapa pesa: saca los dedos de abajo antes de apoyarla.";
    armar.push(paso({
      id: "tapa", titulo: "Pon la tapa grande", ayuda: true,
      agarra: [ag("La tapa grande", 1), ag("Tornillos con arandela", q.hTapa.length), ag("Llave")],
      donde: "Sobre el marco del escritorio.",
      como: [conCables ? "Entre dos, apoya la tapa sobre el marco, con el color hacia arriba y los agujeros de los cables del lado de la pared."
        : "Entre dos, apoya la tapa sobre el marco, con el color hacia arriba y las tuercas hacia abajo.", ...atornillar],
      queda: `La tapa sobresale ${cmTxt(vuelo)} cm por cada lado y no se mueve.`,
      mal: [si("un tornillo no entra", "afloja los demás, mueve un poco la tapa y prueba otra vez.")],
      cuidado: dedos,
      porque: "Si aprietas el primero antes de poner los demás, los otros ya no entran.",
      piezas: nombres(q.tapa), usa: { "H-23": q.hTapa.length },
      dibujos: [dib("La tapa sobre el marco", dibujo(marcos.concat(q.repisa, q.tapa), { resaltar: nombres(q.tapa), etiqueta: "El escritorio con la tapa grande resaltada" })),
        dib("El tornillo por dentro", detalleTapa())],
    }));

    if (L) armar.push(paso({
      id: "tapa-corta", titulo: "Pon la tapa de la parte corta", ayuda: true,
      agarra: [ag("La tapa de la parte corta", 1), ag("Tornillos con arandela", q.hCorta.length), ag("Llave")],
      donde: "Sobre el marco de la parte corta, pegada al borde de la tapa grande.",
      como: ["Entre dos, apoya la tapa con el color hacia arriba, pegada al borde de la grande, sin escalón.", ...atornillar],
      queda: "Las dos tapas juntas y a la misma altura, sin escalón, y nada se mueve.",
      mal: [si("queda un escalón entre las dos tapas", "afloja sus tornillos, sube o baja las patas de la parte corta y aprieta de nuevo.")],
      cuidado: dedos,
      piezas: nombres(q.tapaCorta), usa: { "H-23": q.hCorta.length },
      dibujos: [dib("La tapa de la parte corta", dibujo(todo, { resaltar: nombres(q.tapaCorta), etiqueta: "El escritorio con la tapa de la parte corta resaltada" })),
        dib("El tornillo por dentro", detalleTapa())],
    }));

    if (H["H-06"] > 0) armar.push(paso({
      id: "aros", titulo: "Pon las tapas plásticas de los cables",
      agarra: [ag("Tapas plásticas para los cables", H["H-06"])],
      donde: "En cada agujero grande de la tapa.",
      como: ["Apoya cada una sobre su agujero.", "Empújala desde arriba hasta que el aro apoye."],
      queda: "Cada aro apoyado parejo sobre la madera, sin moverse.",
      mal: [si("no entra", "lija un poco el borde del agujero.")],
      piezas: nombres(q.tablas.filter(p => q.cables.some(h => h.pieza === p.nombre))), usa: { "H-06": H["H-06"] },
      dibujos: [dib("Un número en cada agujero", dibujo(todo, { puntos: puntosCables(), etiqueta: "El escritorio con un número en cada agujero de cables" }))],
    }));

    const completo = etiqueta => dib("El escritorio completo", dibujo(todo, { etiqueta }));
    armar.push(paso({
      id: "no-baila", titulo: "Comprueba que no baila",
      agarra: [ag("Tus manos"), ag("Llave")],
      donde: "Alrededor del escritorio ya armado.",
      como: ["Empuja suave desde adelante.", "Empuja suave desde un costado.", "Apoya las dos manos en cada esquina."],
      queda: "No se mueve ni suena.",
      mal: [si("baila", "busca la pata que no toca el piso y gírala."),
        si("suena", "aprieta los tornillos de la tapa" + (L ? " y los dos pernos." : "."))],
      cuidado: "No te sientes ni te pares sobre el escritorio.",
      dibujos: [completo("El escritorio armado")],
    }));

    armar.push(paso({
      id: "cables", titulo: "Ordena los cables",
      agarra: (H["H-32"] ? [ag("Bases adhesivas con precinto (la tirita de plástico que abraza el cable)", H["H-32"])] : []).concat([ag("Tus aparatos")]),
      donde: "Arriba de la tapa y por debajo de ella.",
      como: ["Pon cada aparato en su lugar" + (L ? ": el NAS y el router en la repisa." : "."),
        conCables ? "Baja los cables por los agujeros de la tapa." : "Baja los cables por el borde de atrás de la tapa.",
        conBandeja ? "Enchúfalos en la regleta (la tira de enchufes)." : "Junta los cables que van al enchufe.",
        H["H-32"] ? "Pega las bases debajo de la tapa, una cada 40 o 50 cm, y sujeta los cables." : "Átalos juntos para que no cuelguen.",
        conBandeja ? "Al final, enchufa la regleta a la pared." : "Al final, enchufa a la pared."],
      queda: "Ningún cable toca el piso ni tus pies, salvo el que va a la pared.",
      mal: [H["H-32"] ? si("una base se despega", "limpia con alcohol, deja secar y pega otra.") : si("un cable cuelga", "átalo junto a los demás.")],
      cuidado: conBandeja ? "No enchufes estufas ni otra regleta en esta." : "No enchufes estufas junto con tus aparatos.",
      piezas: nombres(q.bandeja), usa: H["H-32"] ? { "H-32": H["H-32"] } : {},
      dibujos: [dib("Por dónde bajan", dibujo(todo, { puntos: puntosCables(), etiqueta: "El escritorio y por dónde bajan los cables" }))],
    }));

    const rev = (id, texto) => ({ id, texto });
    const terminado = {
      frase: "Así tiene que verse.",
      dibujos: [completo("El escritorio terminado")],
      revision: [rev("firme", "No baila al empujarlo."), rev("nivel", "El nivel marca parejo."),
        rev("tornillos", `Todos los tornillos de la tapa están puestos (${H["H-23"]} en total` + (L ? ", contando los de la repisa)." : ")."))]
        .concat(L ? [rev("pernos", "Los dos pernos están apretados con las llaves.")] : [],
          [rev("cables", "Ningún cable cuelga."), rev("abren", "Las puertas y ventanas abren sin chocar.")]),
      dure: [`Al mes, aprieta otra vez los tornillos${L ? " y los pernos" : ""}: es normal que se aflojen un poco al principio.`,
        `Para moverlo, sácale lo de encima y levántenlo entre dos${L ? "; si va lejos, separa la parte corta sacando los pernos" : ""}.`,
        "Límpialo con un trapo apenas húmedo: el agua hincha la madera por los bordes.",
        "Si se salta la pintura, retócala para que no se oxide."],
    };
    return { preparar, armar, terminado };
  }

  return { pasos, iso, tapones, detalleTuerca, detalleTapa, detallePerno, detallePata, detalleDiagonales };
})();
if (typeof module !== "undefined") module.exports = Armado;
