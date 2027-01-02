/* Pantallas «Preparar», «Armar» y «Terminado»: datos de los pasos y dibujos.
   Armado.pasos(receta, metal, d) y Armado.iso(piezas, op) son puras (sin DOM).
   Armado.montar vive en armado_pantalla.js. Navegador (global) y node (module.exports), como compras.js.
   Los SVG no llevan colores: solo clases (iso-*, det-*) que pinta el CSS. */
const Armado = (() => {
  "use strict";
  const motor = () => (typeof MotorMetal !== "undefined" ? MotorMetal : require("./motor_metal.js"));

  const fab = () => (typeof Fabricacion !== "undefined" ? Fabricacion : require("./fabricacion.js"));

  // Datos de los herrajes y herramientas (no salen del despiece)
  const BROCA_AGRANDAR = 10, LARGO_PERNO = 100, LLAVE = 13, CABLE_M = 3, TOLERANCIA = 3;
  const PLAQUITA = 3, ARANDELA = 1;                        // mm que el tornillo atraviesa antes de la madera
  const hondoGuia = esp => (esp >= 36 ? 25 : 12);
  const largoTornillo = esp => (esp >= 36 ? 30 : 16);
  const codTornillo = esp => (esp >= 36 ? "H-23" : "H-33");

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
    return { nombre: p.nombre, x0: x, x1: x + dx, y0, y1: y0 + dy, z0, z1: z0 + dz, barra: p.diagonal ? p : null };
  };

  // Una diagonal no es su caja: se dibuja como una cinta del ancho del tubo, de punta a punta
  const cinta = (c, s, inv) => {
    const [a, b] = c.barra.puntos, u = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...u);
    const n = a[0] === b[0] ? [0, -u[2] / l, u[1] / l] : [-u[2] / l, 0, u[0] / l];
    const r = c.barra.grosor / 2;
    return [[a, 1], [b, 1], [b, -1], [a, -1]].map(([q, k]) => {
      const [x, y, z] = [0, 1, 2].map(i => q[i] + n[i] * r * k);
      return proyectar(x, inv ? -y : y, inv ? -z : z, s);
    });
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
    const poli = (clase, pts) => {
      pts.forEach(p => sumar(geo, p[0], p[1], p[0], p[1]));
      return `<polygon class="${clase}" points="${pts.map(p => `${num(p[0])},${num(p[1])}`).join(" ")}"/>`;
    };
    // Paredes detrás del mueble: la de atrás y, si hay parte corta, la del costado
    const w = op.paredes;
    const muros = !w ? "" : poli("iso-pared", [[w.x0, w.y, 0], [w.x1, w.y, 0], [w.x1, w.y, w.alto], [w.x0, w.y, w.alto]].map(pantalla)) +
      (w.costado === undefined ? "" : poli("iso-pared", [[w.costado, w.y, 0], [w.costado, w.frente, 0], [w.costado, w.frente, w.alto], [w.costado, w.y, w.alto]].map(pantalla)));
    // Agujeros en la cara de arriba de cada tabla: lo que se dibuja después los tapa si corresponde
    const huecos = c => (op.hoyos || []).filter(h => h.en.includes(c.nombre)).map(h => {
      const pts = Array.from({ length: 20 }, (_, i) => proyectar(h.x + h.r * Math.cos(i * Math.PI / 10),
        (inv ? -h.y : h.y) + h.r * Math.sin(i * Math.PI / 10), c.z1, s));
      return `<polygon class="iso-hoyo" points="${pts.map(p => `${num(p[0])},${num(p[1])}`).join(" ")}"/>`;
    }).join("");
    // Manta o cartones debajo, para que las partes sueltas no parezcan flotar
    const pisos = (op.pisos || []).map(f => poli("iso-pared", [[f.x0, f.y0, f.z], [f.x1, f.y0, f.z], [f.x1, f.y1, f.z], [f.x0, f.y1, f.z]].map(pantalla))).join("");
    const real = new Map(op.real ? piezas.filter(p => p.extra !== "led").map(p => [p.nombre, esTabla(p) ? " iso-tabla" : " iso-metal"]) : []);
    // Piezas que un tubo de adelante tapa: se marcan encima con rayitas
    const dentroDe = (pt, poligono) => {
      const g = poligono.map((a, i) => { const b = poligono[(i + 1) % poligono.length]; return (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]); });
      return g.every(v => v > 0) || g.every(v => v < 0);
    };
    const tapadas = orden.map((c, i) => {
      if (!(op.asoman || []).includes(c.nombre)) return "";
      const cara = caras(c, s)[0][1], centro = [0, 1].map(k => cara.reduce((t, p) => t + p[k], 0) / 4);
      if (!orden.slice(i + 1).some(o => !fantasma.has(o.nombre) && dentroDe(centro, contorno(o, s)))) return "";
      return `<polygon class="iso-tapada" points="${cara.map(p => `${num(p[0])},${num(p[1])}`).join(" ")}"/>`;
    }).join("");
    const grupos = muros + pisos + orden.map(c => {
      const extra = real.has(c.nombre) ? real.get(c.nombre) : fantasma.has(c.nombre) ? " iso-fantasma" : resaltar.has(c.nombre) ? " iso-resaltada" : "";
      const polis = (c.barra ? [["iso-frente", cinta(c, s, inv)]] : caras(c, s)).map(([clase, pts]) => {
        pts.forEach(p => sumar(geo, p[0], p[1], p[0], p[1]));
        return `<polygon class="${clase}${extra}" points="${pts.map(p => `${num(p[0])},${num(p[1])}`).join(" ")}"/>`;
      });
      return `<g data-pieza="${esc(c.nombre)}">${polis.join("")}${huecos(c)}</g>`;
    }).join("") + (op.trazos || []).map(t => {
      const pts = t.map(pantalla);
      pts.forEach(p => sumar(geo, p[0], p[1], p[0], p[1]));
      return `<polyline class="det-linea iso-cable" points="${pts.map(p => `${num(p[0])},${num(p[1])}`).join(" ")}"/>`;
    }).join("") + tapadas;

    const puntos = op.puntos || [], textos = op.textos || [];
    const pie = op.pie === undefined ? (inv ? "pared" : "adelante") : op.pie;
    // La letra depende del ancho final y el ancho depende de la letra: se ajusta en unas vueltas
    let fs = (geo[2] - geo[0]) * 12 / 310, marcas = "", total = geo;
    for (let vuelta = 0; vuelta < 8; vuelta++) {
      const r = fs * 0.85, ocupado = [];
      marcas = "";
      total = geo.slice();
      const chico = r * 0.32, medio = [(geo[0] + geo[2]) / 2, (geo[1] + geo[3]) / 2];
      if (op.guia) puntos.forEach(p => { const [x, y] = pantalla(p.pos); ocupado.push([x - chico, y - chico, x + chico, y + chico]); });
      for (const p of puntos) {
        const [x, y] = pantalla(p.pos);
        const marca = `<circle class="iso-marca" cx="${num(x)}" cy="${num(y)}" r="${num(chico)}"/>`;
        if (p.n === "") { marcas += marca; sumar(total, x - chico, y - chico, x + chico, y + chico); continue; }
        // Con guía, el número va al costado (hacia afuera) y una línea lleva al punto exacto
        const lejos = Math.hypot(x - medio[0], y - medio[1]) || 1, sale = op.guia ? r * 2.4 : 0;
        const [cx, cy] = sitioLibre(x + (x - medio[0]) / lejos * sale, y + (y - medio[1]) / lejos * sale, r, r, ocupado, r * (op.guia ? 0.7 : 2.1));
        if (op.guia) marcas += marca;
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
        return [cx, cy, w, h];
      };
      (op.cotas || []).forEach(c => {
        const a = pantalla(c.a), b = pantalla(c.b), largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
        let nx = (b[1] - a[1]) / largo, ny = -(b[0] - a[0]) / largo;       // hacia afuera del mueble
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (nx * (mx - medio[0]) + ny * (my - medio[1]) < 0) { nx = -nx; ny = -ny; }
        const k = fs * 0.4, tope = p => `<line class="det-linea" x1="${num(p[0] - nx * k)}" y1="${num(p[1] - ny * k)}" x2="${num(p[0] + nx * k)}" y2="${num(p[1] + ny * k)}"/>`;
        marcas += `<line class="det-linea" x1="${num(a[0])}" y1="${num(a[1])}" x2="${num(b[0])}" y2="${num(b[1])}"/>` + tope(a) + tope(b);
        for (const p of [a, b]) sumar(total, p[0] - k, p[1] - k, p[0] + k, p[1] + k);
        const sep = Math.abs(nx) * 0.3 * fs * c.texto.length + Math.abs(ny) * fs * 0.6 + fs * 0.4;
        letrero(c.texto, mx + nx * sep, my + ny * sep);
      });
      textos.forEach(t => {
        const [cx, cy, w, h] = letrero(t.texto, ...pantalla(t.pos));
        if (!t.hasta) return;
        const [x, y] = pantalla(t.hasta), largo = Math.hypot(x - cx, y - cy) || 1, ux = (x - cx) / largo, uy = (y - cy) / largo;
        const sale = Math.min(w / Math.max(Math.abs(ux), 1e-6), h / Math.max(Math.abs(uy), 1e-6)), k = fs * 0.6;
        const ala = g => `${num(x - (ux * 0.87 - g * uy * 0.5) * k)},${num(y - (uy * 0.87 + g * ux * 0.5) * k)}`;
        marcas += `<line class="det-linea" x1="${num(cx + ux * sale)}" y1="${num(cy + uy * sale)}" x2="${num(x)}" y2="${num(y)}"/>` +
          `<polyline class="det-linea" points="${ala(1)} ${num(x)},${num(y)} ${ala(-1)}"/>`;
      });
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

  function detalleGuia(espesor) {
    const hg = hondoGuia(espesor), queda = espesor - hg;
    const e = 4, t = espesor * e, y = 70, hondo = hg * e, ancho = 3 * e;
    const x = 110, bx = 245, punta = y + hondo;      // la broca se dibuja metida la misma medida
    return hoja(360, y + t + 56, "Corte de la tabla con la guía de 3 mm y la broca marcada con cinta",
      rect(20, y, 180, t, "iso-arriba") +
      rect(x - ancho / 2, y, ancho, hondo, "iso-costado") +
      linea(x, y - 2, x, y - 24) + txt(x, y - 30, "guía de 3 mm", "middle") +
      txt(x, y + t + 24, "tabla boca abajo", "middle") + txt(x, y + t + 44, `debajo quedan ${queda} mm`, "middle") +
      rect(bx - ancho / 2, 20, ancho, punta - 26, "iso-frente") +
      forma("iso-frente", bx - ancho / 2, punta - 6, bx + ancho / 2, punta - 6, bx, punta) +
      linea(bx - 6, 30, bx + 6, 42) + linea(bx - 6, 42, bx + 6, 54) +
      rect(bx - ancho / 2 - 6, y - 16, ancho + 12, 16, "iso-costado") +
      linea(x + ancho / 2 + 4, y, bx - ancho - 6, y) +
      txt(bx + 28, 34, "broca") + txt(bx + 28, y - 4, "cinta:") + txt(bx + 28, y + 13, "hasta aquí") +
      linea(bx + 24, y + 18, bx + 24, punta) + linea(bx + 18, punta, bx + 30, punta) + linea(bx + 4, punta, bx + 18, punta) +
      txt(bx + 30, punta - 8, `${cmTxt(hg)} cm`));
  }

  function detalleTapa(nombre = "tapa", espesor = 36) {
    const e = 4, y = 50, t = espesor * e, p = PLAQUITA * e, yP = y + t, tubo = 40 * e, xT = 30, xP = xT + tubo, x = xP + 20 * e;
    const entra = largoTornillo(espesor) - PLAQUITA - ARANDELA;
    const yArandela = yP + p, yCabeza = yArandela + ARANDELA * e, punta = yP - entra * e;
    let rosca = "";
    for (let k = punta + 14; k < yP - 3; k += 9) rosca += linea(x - 12, k + 4, x + 12, k - 4);
    return hoja(360, yP + tubo + 24, "Corte de la tabla, la plaquita, la arandela y el tornillo para aglomerado desde abajo",
      rect(20, y, 320, t, "iso-arriba") +
      rect(xT, yP, tubo, tubo, "iso-frente") + rect(xT + 8, yP + 8, tubo - 16, tubo - 16, "iso-arriba") +
      rect(xP, yP, x - 14 - xP, p, "iso-costado") + rect(x + 14, yP, xP + tubo - x - 14, p, "iso-costado") +
      forma("iso-frente", x, punta, x + 8, punta + 14, x + 8, yArandela, x - 8, yArandela, x - 8, punta + 14) + rosca +
      rect(x - 24, yArandela, 48, ARANDELA * e, "iso-frente") +
      rect(x - 20, yCabeza, 40, 16, "iso-costado") + linea(x - 6, yCabeza + 8, x + 6, yCabeza + 8) + linea(x, yCabeza + 3, x, yCabeza + 13) +
      linea(x - 30, punta, x - 30, yP) + linea(x - 36, punta, x - 24, punta) + linea(x - 36, yP, x - 24, yP) +
      txt(x - 40, yP - entra * e / 2 + 5, `entra ${entra} mm`, "end") +
      linea(x, yCabeza + 62, x, yCabeza + 24) + linea(x - 7, yCabeza + 34, x, yCabeza + 24, x + 7, yCabeza + 34) +
      txt(24, 30, nombre) +
      txt(xT + tubo / 2, yP + tubo / 2 + 5, "tubo", "middle") +
      txt(354, yP + 46, "plaquita", "end") + linea(332, yP + 32, xP + tubo - 8, yP + p) +
      txt(354, yP + 72, "arandela", "end") + linea(304, yP + 58, x + 24, yArandela + 3) +
      txt(354, yP + tubo - 42, "tornillo:", "end") + txt(354, yP + tubo - 22, "entra desde abajo", "end"));
  }

  function detallePerno() {
    const e = 2.6, t = 40 * e, y = 70, x1 = 180 - t, x2 = 180, yc = y + t / 2, inicio = x1 - 4;
    const tubo = x => rect(x, y, t, t, "iso-frente") + rect(x + 6, y + 6, t - 12, t - 12, "iso-arriba");
    // El casquillo cortado se raya, como en un plano, para no confundirlo con el perno
    const rayas = (x, yR) => Array.from({ length: Math.floor((t - 8) / 9) + 1 }, (_, i) => linea(x + i * 9, yR + 8, x + i * 9 + 8, yR)).join("");
    const casquillo = x => [yc - 16, yc + 8].map(yR => rect(x, yR, t, 8, "iso-costado") + rayas(x, yR)).join("");
    return hoja(360, y + t + 94, "Corte de los dos tubos unidos con el perno y un casquillo dentro de cada uno",
      tubo(x1) + tubo(x2) + casquillo(x1) + casquillo(x2) +
      rect(inicio, yc - 8, LARGO_PERNO * e, 16, "iso-frente") +
      rect(x1 - 6, yc - 22, 6, 44, "iso-frente") + rect(x1 - 20, yc - 18, 14, 36, "iso-costado") +
      rect(x2 + t, yc - 22, 6, 44, "iso-frente") + rect(x2 + t + 6, yc - 18, 18, 36, "iso-costado") +
      txt(8, 22, "tubo del escritorio") + linea(70, 28, x1 + 30, y) +
      txt(352, 46, "tubo de la parte corta", "end") + linea(300, 52, x2 + t - 30, y) +
      txt(180, y + t + 28, "perno", "middle") + linea(180, y + t + 14, 180, yc + 8) +
      txt(8, y + t + 54, "arandela ancha") + linea(46, y + t + 40, x1 - 3, yc + 22) +
      txt(352, y + t + 54, "tuerca autofrenante", "end") + linea(326, y + t + 40, x2 + t + 15, yc + 18) +
      txt(180, y + t + 82, "casquillo dentro del tubo", "middle") + linea(226, y + t + 68, x2 + t / 2 + 6, yc + 16));
  }

  function detallePata() {
    const alto = motor().ALTO_NIVELADOR * 6, t = 120, x = 90, cx = x + t / 2;
    const yB = 150, piso = yB + alto, yDisco = piso - 22, yTapa = yB - motor().TAPA_PATA * 4;
    let rosca = "";
    for (let y = yTapa - 4; y < yDisco - 4; y += 8) rosca += linea(cx - 12, y + 3, cx + 12, y - 3);
    return hoja(360, piso + 40, "Punta de abajo de la pata con su tapa, la tuerca soldada y la pata regulable",
      rect(x, 30, t, yTapa - 30, "iso-frente") + rect(x, yTapa, t, yB - yTapa, "iso-costado") +
      rect(cx - 12, yTapa - 14, 24, yDisco - yTapa + 14, "iso-arriba") + rosca +
      rect(cx - 30, yTapa - 14, 18, 14, "iso-costado") + rect(cx + 12, yTapa - 14, 18, 14, "iso-costado") +
      rect(cx - 36, yDisco, 72, 22, "iso-costado") +
      linea(20, piso, 340, piso) + txt(cx, piso + 28, "piso", "middle") +
      txt(cx, 20, "tubo de la pata", "middle") +
      txt(272, 92, "tuerca") + txt(272, 110, "soldada") + linea(268, 100, cx + 26, yTapa - 9) +
      txt(272, 140, "tapa 3 mm") + linea(268, 137, x + t - 8, yTapa + 6) +
      linea(x + t + 6, yB, 270, yB) + linea(258, yB, 258, piso) +
      linea(252, yB + 9, 258, yB, 264, yB + 9) + linea(252, piso - 9, 258, piso, 264, piso - 9) +
      txt(272, yB + alto / 2 + 5, `${cmTxt(motor().ALTO_NIVELADOR)} cm`) +
      linea(cx - 44, yDisco - 6, cx - 58, yDisco + 9, cx - 44, yDisco + 24) +
      linea(cx - 53, yDisco - 6, cx - 44, yDisco - 6, cx - 45, yDisco + 3) +
      txt(8, yB + 16, "gira para") + txt(8, yB + 34, "subir o bajar"));
  }

  function detalleNivel() {
    const nivel = (y, corre) => rect(30, y, 300, 40, "iso-frente") + rect(120, y + 7, 120, 26, "iso-arriba") +
      `<circle class="iso-punto" cx="${180 + corre}" cy="${y + 20}" r="11"/>` + linea(163, y + 7, 163, y + 33) + linea(197, y + 7, 197, y + 33);
    const flecha = (x, y) => linea(x, y + 26, x, y) + linea(x - 6, y + 9, x, y, x + 6, y + 9);
    return hoja(360, 262, "El nivel parejo y el nivel con la burbuja corrida a un lado",
      txt(180, 22, "Bien: la burbuja entre las dos rayas", "middle") + nivel(34, 0) +
      txt(180, 122, "Mal: la burbuja se fue a la derecha", "middle") + nivel(134, 40) +
      flecha(70, 184) + txt(20, 230, "alarga las patas") + txt(20, 250, "de este lado") +
      linea(290, 180, 290, 208) + txt(340, 230, "este lado está", "end") + txt(340, 250, "más alto", "end"));
  }

  // Medidas de afuera del marco del escritorio (sin la parte corta)
  function marcoDe(d) {
    const t = d.piezas.filter(p => /^Tubo/.test(p.material) && !/^Brazo: /.test(p.nombre) && p.extra !== "malla");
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
    const tubos = d.piezas.filter(p => /^Tubo/.test(p.material) && p.extra !== "malla");
    const plaquitas = d.piezas.filter(p => /^Oreja/.test(p.nombre));
    const deCorta = p => (/^Oreja/.test(p.nombre) ? p.pos[1] < -20.5 : /^Brazo: /.test(p.nombre));
    const tablas = d.piezas.filter(p => esTabla(p) && !p.extra);
    const de = k => d.piezas.filter(p => p.extra === k);
    const extra = { estante: de("estante"), elevador: de("elevador"), led: de("led"), repisaPared: de("repisaPared"), malla: de("malla") };
    const repisa = tablas.filter(p => /repisa/.test(p.nombre));
    const tapa = tablas.filter(p => !deCorta(p));
    const tapaCorta = tablas.filter(p => deCorta(p) && !/repisa/.test(p.nombre));
    const bandeja = d.piezas.filter(p => /^Bandeja/.test(p.nombre));
    const marco = tubos.concat(plaquitas, bandeja).filter(p => !deCorta(p));
    const marcoCorto = tubos.concat(plaquitas).filter(deCorta);
    const guias = d.perforaciones.filter(h => h.diametro === 3);
    const enTablas = l => guias.filter(h => l.some(p => p.nombre === h.pieza));
    return {
      corta, tubos, plaquitas, tablas, repisa, tapa, tapaCorta, bandeja, marco, marcoCorto,
      hTapa: enTablas(tapa), hCorta: enTablas(tapaCorta), hRepisa: enTablas(repisa),
      cables: d.perforaciones.filter(h => h.diametro >= 20),
      patas: tubos.filter(p => !p.diagonal && /[Pp]ata/.test(p.nombre)),
      extra, hEstante: enTablas(extra.estante), diagonales: tubos.filter(p => p.diagonal),
    };
  }

  // Dónde va cada tapón: en las puntas abiertas que no tocan otro tubo
  function tapones(d) {
    return fab().puntas(d).map(q => q.pos);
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
    const hondo = cmTxt(hondoGuia(d.espesorTapa)), nivel = cmTxt(motor().ALTO_NIVELADOR);
    const broca = q.hTapa[0].diametro;

    const hoyos = q.cables.map(h => ({ x: h.x, y: h.y, r: h.diametro / 2, en: nombres(q.tapa.concat(q.tapaCorta).filter(p => h.x > p.pos[0] && h.x < p.pos[0] + p.dim[0] && h.y > p.pos[1] && h.y < p.pos[1] + p.dim[1])) }));
    const dibujo = (piezas, op) => iso(piezas, Object.assign({ lado, hoyos }, op));
    // Las paredes tocan el borde de la tapa; el marco queda 2 cm más adentro
    const xLado = lado > 0 ? tablaV.pos[0] + tablaV.dim[0] : tablaV.pos[0], yFondo = tablaV.pos[1] + tablaV.dim[1], altoPared = Math.max(zMarco + 250, ...q.extra.repisaPared.map(p => p.pos[2] + p.dim[2] + 100));
    const conX = d.estilo === "x", conEstante = q.extra.estante.length > 0, conMalla = q.extra.malla.length > 0;
    const pestanas = q.extra.malla.filter(p => /pestaña/.test(p.nombre));
    const tablasExtra = d.piezas.filter(p => p.extra && esTabla(p));
    const medidasTabla = p => { const m = [...p.dim].sort((a, b) => b - a); return `${cmTxt(m[0])} × ${cmTxt(m[1])} cm`; };
    const paredes = Object.assign({ x0: tablaV.pos[0], x1: tablaV.pos[0] + tablaV.dim[0], y: yFondo, alto: altoPared },
      L ? { costado: xLado, frente: -d.brazo.largo } : {});
    const enPared = { pos: [d.pared.larga / 2, yFondo, altoPared - 90], texto: "pared" };
    const marcos = q.marco.concat(q.marcoCorto);
    const todo = d.piezas;
    // Los dos marcos todavía sueltos se dibujan separados
    const sueltos = marcos.map(p => (q.marcoCorto.includes(p) ? { ...p, pos: [p.pos[0], p.pos[1] - AIRE, p.pos[2]] } : p));
    const sueltoPunto = pos => (L && pos[1] < 0 ? [pos[0], pos[1] - AIRE, pos[2]] : pos);
    const sobreHoyos = hoyos => numerados(hoyos.map(h => [h.x, h.y, zMarco]));
    const pisosDe = () => [q.marco].concat(L ? [sueltos.filter(p => q.marcoCorto.some(c => c.nombre === p.nombre))] : []).map(l => ({
      x0: Math.min(...l.map(p => p.pos[0])) - 90, x1: Math.max(...l.map(p => p.pos[0] + p.dim[0])) + 90,
      y0: Math.min(...l.map(p => p.pos[1])) - 90, y1: Math.max(...l.map(p => p.pos[1] + p.dim[1])) + 90, z: zMarco }));
    const puntosPatas = () => q.patas.map(p => [p.pos[0] + p.dim[0] / 2, p.pos[1] + p.dim[1] / 2, p.pos[2]]);
    const puntosUnion = () => numerados(d.uniones.map(u => [u.x, 20, zMarco]));
    const puntosCables = () => numerados(q.cables.map(h => [h.x, h.y, tablaV.pos[2] + tablaV.dim[2]]));

    const paso = o => Object.assign({ ayuda: false, mal: [], cuidado: null, porque: null, piezas: [], usa: {}, dibujos: [] },
      o, { como: o.como.filter(Boolean).map((t, i) => `${i + 1}. ${t}`) });

    const preparar = [];

    // P1
    const xOtro = lado > 0 ? tablaV.pos[0] - 130 : tablaV.pos[0] + tablaV.dim[0] + 130;
    const cotas = [{ a: [paredes.x0, yFondo, altoPared + 60], b: [paredes.x1, yFondo, altoPared + 60], texto: `pared: ${cmTxt(d.pared.larga)} cm` },
      { a: [xOtro, tablaV.pos[1], 0], b: [xOtro, yFondo, 0], texto: `fondo: ${cmTxt(tablaV.dim[1])} cm` }];
    if (L) cotas.push({ a: [xLado, yFondo, altoPared + 60], b: [xLado, -d.brazo.largo, altoPared + 60], texto: `otra pared: ${cmTxt(d.pared.corta)} cm` });
    preparar.push(paso({
      id: "lugar", titulo: "Despeja el lugar y consigue ayuda",
      agarra: [ag("Metro"), ag("Lápiz"), ag("Una manta")],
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
      dibujos: [dib("Cuánto lugar ocupa", dibujo(todo, { cotas, paredes, etiqueta: "El escritorio completo con su largo y su fondo" }))],
    }));

    // P2
    const agujeros = H["H-06"] || 0;
    const usaTablas = { "H-09": H["H-09"] };
    if (H["H-04"]) usaTablas["H-04"] = H["H-04"];
    const tubosTodos = marcos.filter(p => q.tubos.includes(p));
    preparar.push(paso({
      id: "tablas", titulo: "Revisa las tablas de la maderera",
      agarra: q.tablas.filter(p => !(doble && /la de abajo/.test(nombreTabla(p.nombre)))).map(p => ag(`${nombreTabla(p.nombre).replace(/, la de arriba.*$/, " (dos capas ya pegadas)")}: ${cmTxt(Math.max(p.dim[0], p.dim[1]))} × ${cmTxt(Math.min(p.dim[0], p.dim[1]))} cm`, 1))
        .concat(tablasExtra.map(p => ag(`${p.nombre.replace(/ \d$/, "")}: ${medidasTabla(p)}`, 1)), [ag("Metro")]),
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
        resaltar: nombres(q.tablas), fantasma: nombres(tubosTodos), paredes, textos: [enPared], etiqueta: "Las tablas resaltadas sobre el marco punteado" }))],
    }));

    // P3
    const usaMarco = { "H-20": H["H-20"], "H-21": H["H-21"], "H-27": H["H-27"] };
    const tornillosBandeja = (H["H-30"] || 0) - pestanas.length;
    if (conBandeja) { usaMarco["H-29"] = H["H-29"]; usaMarco["H-30"] = tornillosBandeja; }
    ["T-80", "T-20", "M-01", "P-01"].forEach(c => { if (H[c]) usaMarco[c] = H[c]; });
    preparar.push(paso({
      id: "marco", titulo: "Revisa el marco antes de pagarle al soldador", ayuda: true,
      agarra: [ag("Marco del escritorio", 1)].concat(L ? [ag("Marco de la parte corta", 1)] : [],
        conMalla ? [ag("Marco de la malla", 1)] : [], [ag("Metro")]),
      donde: "En un piso parejo.",
      como: [
        "Para el marco del escritorio sobre sus patas y empújalo de una esquina: no debe bailar.",
        conEstante && "Mira las 2 patas cortas del estante: llegan al piso igual que las otras, ninguna queda en el aire.",
        conX && "Mira las X: cada una tiene una barra entera y la otra en dos mitades, bien pegadas en el medio.",
        conMalla && "Mira el marco de la malla: la malla está soldada en sus huecos, sin puntas sueltas, y tiene sus 6 pestañas.",
        "Mide de esquina a esquina, en cruz (las diagonales): las dos medidas deben ser iguales.",
        `Cuenta las plaquitas (cuadraditos de metal con un agujero): son ${H["H-21"]}.`,
        "Pasa la mano con cuidado por las soldaduras: deben estar lisas.",
        conBandeja && `La bandeja de los cables viene atornillada debajo de la barra de atrás con ${tornillosBandeja} tornillos.`,
        "Debajo de cada pata hay una tapa de metal con una tuerca soldada: ahí entra la pata regulable.",
        L && "La parte corta tiene solo 2 patas y no se para sola: que alguien la sostenga.",
      ],
      queda: `No baila, las dos diagonales iguales (hasta ${TOLERANCIA} mm), nada filoso.`,
      mal: [si("baila o las diagonales no son iguales", "que lo corrija el soldador antes de pintar; después ya no se puede enderezar."),
        si("falta una plaquita", "que la suelde ahora.")],
      piezas: nombres(marcos.concat(q.extra.malla)), usa: usaMarco,
      dibujos: [dib("Cada punto rojo es una plaquita", iso(sueltos, { lado, resaltar: nombres(q.plaquitas), puntos: sueltos.filter(p => q.plaquitas.some(o => o.nombre === p.nombre)).map(p => ({ n: "", pos: [p.pos[0] + p.dim[0] / 2, p.pos[1] + p.dim[1] / 2, p.pos[2] + p.dim[2]] })), etiqueta: "El marco de metal con las plaquitas resaltadas" })),
        dib("Cómo medir en cruz", detalleDiagonales(d))],
    }));

    // P4
    if (L) preparar.push(paso({
      id: "prueba-union", titulo: "Prueba que las dos partes se unan", ayuda: true,
      agarra: [ag("Los dos marcos"), ag("Pernos largos (tornillos que atraviesan los dos tubos)", H["H-28"]), ag("Sus arandelas anchas y tuercas autofrenantes")],
      donde: `La punta de la parte corta que no tiene patas se pega a la barra de adelante del escritorio, del lado ${ladoTxt}.`,
      como: ["Una persona sostiene la parte corta pegada al escritorio, a la misma altura.",
        "La otra pasa cada perno por los dos tubos, con la mano.",
        "Mira dentro de cada agujero: hay un casquillo (tubito soldado) que no deja que el tubo se aplaste al apretar.",
        "Mira que arriba los dos marcos queden a la misma altura.",
        "Saca los pernos y guárdalos."],
      queda: "Los pernos entran sin golpearlos.",
      mal: [si("un perno no entra", `que el soldador repase ese tubito con una broca de ${BROCA_AGRANDAR} mm; no lo fuerces a golpes.`)],
      piezas: nombres(marcos), usa: { "H-34": H["H-34"] },
      dibujos: [dib("Dónde van los pernos", dibujo(marcos, { resaltar: nombres(q.marcoCorto), guia: true, puntos: puntosUnion(), etiqueta: "Los dos marcos juntos, con la parte corta resaltada" })),
        dib("El perno por dentro", detallePerno())],
    }));

    // P5
    preparar.push(paso({
      id: "pintar", titulo: "Lija, limpia y pinta el marco", ayuda: true,
      agarra: [ag("Guantes"), ag("Lija"), ag("Trapo"), ag("Cinta de papel"), ag("Brocha"), ag("Diluyente (el líquido que lava la brocha)"), ag("Cartones o diarios viejos"), ag(`Pintura color ${color}: anticorrosiva y esmalte`, H["H-26"])],
      donde: "Afuera o con las ventanas abiertas, sobre cartones o diarios viejos. No uses la manta de la tapa: se mancha.",
      como: ["Tapa con cinta de papel la tuerca de abajo de cada pata, para que no le entre pintura.",
        "Pasa la lija por todo el metal hasta que se sienta parejo.",
        "Limpia el polvo con el trapo.",
        "Pon el marco boca abajo sobre los cartones. En cada mano (cada capa de pintura) pinta primero así; cuando seque, dalo vuelta entre dos y pinta lo que falta.",
        L && "La parte corta no se para sola: apoya la punta sin patas sobre algo firme tapado con cartón, como una silla.",
        conBandeja && "La bandeja de los cables se pinta puesta, no la saques.",
        conMalla && "Pinta también el marco de la malla, aparte, acostado sobre los cartones: la brocha con poca pintura para no tapar los rombos.",
        "Da 2 o 3 manos de pintura anticorrosiva (la que evita el óxido), esperando entre una y otra lo que dice la lata.",
        "Cuando seque, da 2 manos finas de esmalte sintético (la pintura del color), esperando entre una y otra.",
        "Mientras esperas, lava la brocha con el diluyente: si se seca con pintura, ya no sirve.",
        "Cuando esté seco, quita la cinta."],
      queda: "Color parejo, sin partes de metal a la vista, seco al tocarlo.",
      mal: [si("chorrea", "espera que seque, líjalo ahí y da otra mano fina."),
        si("la tuerca de abajo de una pata quedó con pintura", "ráspala con la punta de un clavo viejo o de un tornillo antes de enroscar.")],
      cuidado: "La pintura y el diluyente marean y se encienden con el fuego: ventila, ponte los guantes y no fumes cerca.",
      porque: "El acero sin pintura se oxida.",
      piezas: nombres(marcos), usa: { "H-26": H["H-26"] },
      dibujos: [dib("Primero boca abajo. Todo lo verde se pinta", iso(sueltos, { lado, invertido: true, pie: "", pisos: pisosDe(), resaltar: nombres(marcos), etiqueta: "El marco completo resaltado" }))],
    }));

    // P6
    const otrosTapones = [["T-25", "80 × 40"], ["T-22", "20 × 20"]].filter(([c]) => H[c]);
    const propios = conX || conEstante;
    preparar.push(paso({
      id: "tapones", titulo: "Tapa las puntas abiertas de los tubos",
      agarra: [ag(otrosTapones.length ? "Tapones de plástico de 40 × 40" : "Tapones de plástico", H["H-25"])]
        .concat(otrosTapones.map(([c, m]) => ag(`Tapones de plástico de ${m}`, H[c])), [ag("Un trapo"), ag("Un martillo (si es de goma, mejor)")]),
      donde: propios ? "En cada número del dibujo: es una punta de tubo que queda abierta." +
        (H["T-25"] ? " Los de 80 × 40 van en las dos puntas de la barra de arriba de cada costado." : "") +
        (L ? " En las puntas que se pegan al otro marco NO va tapón." : "") : "4 en las dos puntas de las barras de arriba de adelante y de atrás del escritorio" +
        (L ? "; 2 en la punta de la parte corta (las barras largas, en el lado de las patas); 2 en los soportes de la repisa, en la punta que no toca la pata. En las otras 2 puntas de las barras largas, las que se pegan al escritorio, NO va tapón: ahí los tubos se tocan y estorbaría." : "."),
      como: ["Apoya el tapón.", "Empújalo con la palma.", "Si cuesta, pon el trapo encima y dale golpes suaves con el martillo."],
      queda: "Tapón al ras, no se ve el hueco.",
      mal: [si("queda flojo", "un poco de cinta de papel alrededor de la parte que entra.")],
      piezas: [...new Set(fab().puntas(d).map(x => x.tubo))],
      usa: Object.fromEntries([["H-25", H["H-25"]]].concat(otrosTapones.map(([c]) => [c, H[c]]))),
      dibujos: [dib("Un número en cada punta", iso(sueltos, { lado, puntos: numerados(tapones(d).map(sueltoPunto)), etiqueta: "El marco con un número en cada punta que lleva tapón" }))],
    }));

    // P7, P8, P9
    const herramientas = [ag("Lentes de protección"), ag("Lápiz"), ag("Taladro"), ag(`Broca de ${broca} mm (la punta que hace el agujero)`), ag("Cinta de papel"), ag("Metro")];
    const malGuias = [si("la punta resbala sobre la madera", "marca primero un puntito con un clavo y empieza despacio."),
      si("una marca quedó corrida", "vuelve a poner el marco encima antes de agujerear.")];
    const porqueGuias = "La guía es un agujero fino: el tornillo entra derecho y la madera no se raja.";
    const ponerBroca = "Gira con la mano la punta del taladro (o con la llavecita que trae) hasta que se abra, mete la broca al fondo y gira al revés hasta que quede firme.";
    const girar = "Pon la perilla en el dibujo de la broca, no en el del martillo: el taladro va SIN martillo. Prueba en el aire: vista desde atrás, la broca gira como las agujas del reloj. Si gira al revés, mueve la palanquita que está junto al gatillo.";
    const agujerear = [ponerBroca, girar, `Pega cinta de papel en la broca a ${hondo} cm de la punta: es tu tope.`,
      "Apoya la punta en la marca, con el taladro bien parado, y aprieta el gatillo despacio. Para apenas la cinta toque la madera. Repite en cada marca."];
    const cuidadoTapa = `Ponte los lentes antes de encender el taladro. No atravieses la tapa: tiene ${cmTxt(d.espesorTapa)} cm y la guía es de ${hondo} cm.`;
    const quedaGuias = n => `${n} guías, todas en su marca, y la cara de arriba sin ningún agujero nuevo.`;

    preparar.push(paso({
      id: "guias-tapa", titulo: "Haz las guías en la tapa", ayuda: true,
      agarra: [ag("La tapa grande"), ag("El marco del escritorio")].concat(herramientas),
      donde: "En la cara de abajo de la tapa, donde cae el agujero de cada plaquita.",
      como: ["Pon la tapa boca abajo sobre la manta.",
        "Entre dos, pon el marco boca abajo encima. " + (conCables ? "La barra baja de atrás va del lado de los agujeros de los cables."
          : "La barra baja de atrás va del lado de la tapa que irá contra la pared."),
        `Mide: el borde de la tapa sobresale ${cmTxt(vuelo)} cm del marco por los cuatro lados.`,
        `Con el lápiz, marca la tapa por el agujero de cada plaquita: son ${q.hTapa.length} marcas. Después quita el marco.`, ...agujerear],
      queda: quedaGuias(q.hTapa.length), mal: malGuias, cuidado: cuidadoTapa, porque: porqueGuias,
      piezas: nombres(q.tapa),
      dibujos: [dib("Todo boca abajo: dónde va cada guía", dibujo(q.tapa.concat(q.marco), { asoman: nombres(q.plaquitas), invertido: true, guia: true, resaltar: nombres(q.plaquitas), fantasma: nombres(q.bandeja), puntos: sobreHoyos(q.hTapa), etiqueta: "La tapa boca abajo con el marco encima" })),
        dib("La guía y la broca", detalleGuia(d.espesorTapa))],
    }));

    if (L) {
      const xPared = lado > 0 ? d.pared.larga + 160 : -160;
      preparar.push(paso({
        id: "guias-corta", titulo: "Haz las guías en la tapa de la parte corta", ayuda: true,
        agarra: [ag("La tapa de la parte corta"), ag("El marco de la parte corta")].concat(herramientas),
        donde: "En la cara de abajo de la tapa de la parte corta, donde cae el agujero de cada plaquita.",
        como: ["Pon esa tapa boca abajo sobre la manta.",
          "Entre dos, pon su marco boca abajo encima." + (conCables ? " El agujero de los cables va del lado de la pared." : ""),
          `Mide: el borde de la tapa sobresale ${cmTxt(vuelo)} cm del marco en los dos costados y en la punta de las patas. En el lado que se une al escritorio es al revés: el marco sobresale ${cmTxt(vuelo)} cm de la tapa.`,
          `Con el lápiz, marca la tapa por el agujero de cada plaquita: son ${q.hCorta.length} marcas. Después quita el marco.`,
          `Prepara el taladro igual que en el paso anterior, con la cinta a ${hondo} cm de la punta.`, ...agujerear.slice(3)],
        queda: quedaGuias(q.hCorta.length), mal: malGuias, cuidado: cuidadoTapa, porque: porqueGuias,
        piezas: nombres(q.tapaCorta),
        dibujos: [dib("Boca abajo. Con rayitas: tapado por el tubo", dibujo(q.tapaCorta.concat(q.marcoCorto), { asoman: nombres(q.plaquitas), invertido: true, guia: true, resaltar: nombres(q.plaquitas), puntos: sobreHoyos(q.hCorta), pie: "se une al escritorio",
          textos: [{ pos: [xPared, -d.brazo.largo / 2, zMarco], texto: "pared" }], etiqueta: "La tapa de la parte corta boca abajo con su marco encima" })),
          dib("La guía y la broca", detalleGuia(d.espesorTapa))],
      }));

      const esp = q.repisa[0].dim[2];
      preparar.push(paso({
        id: "guias-repisa", titulo: "Haz las guías en la repisa", ayuda: true,
        agarra: [ag("La repisa"), ag("El marco de la parte corta")].concat(herramientas),
        donde: "En la cara de abajo de la repisa.",
        como: ["Pon la repisa en su lugar, sobre los dos soportes bajos de la parte corta, pegada a las patas y pareja con los costados.",
          `Alguien sostiene la parte corta. Marca desde abajo por el agujero de las ${q.hRepisa.length} plaquitas.`,
          "Quita la repisa y ponla boca abajo sobre la manta.",
          `Pega la cinta en la broca a ${cmTxt(hondoGuia(esp))} cm de la punta: es menos hondo que en la tapa.`,
          "Haz las guías despacio, con el taladro bien parado. Para apenas la cinta toque la madera."],
        queda: quedaGuias(q.hRepisa.length),
        mal: [malGuias[0], /* malRepisa */ si("una marca quedó corrida", "vuelve a poner la repisa en su lugar y marca otra vez antes de agujerear.")],
        cuidado: `Ponte los lentes. La repisa tiene solo ${cmTxt(esp)} cm y quedan ${esp - hondoGuia(esp)} mm debajo de la guía. No pases la cinta.`,
        porque: porqueGuias,
        piezas: nombres(q.repisa),
        dibujos: [dib("La repisa sobre sus soportes: se marca desde abajo", dibujo(q.marcoCorto.concat(q.repisa), { resaltar: nombres(q.repisa), guia: true, puntos: numerados(q.hRepisa.map(h => [h.x, h.y, q.repisa[0].pos[2]])), etiqueta: "La parte corta con la repisa resaltada" })),
          dib("La guía y la broca", detalleGuia(esp))],
      }));
    }

    if (conEstante) {
      const tabla = q.extra.estante[0], esp = tabla.dim[2];
      preparar.push(paso({
        id: "guias-estante", titulo: "Haz las guías en la tabla del estante", ayuda: true,
        agarra: [ag("La tabla del estante de la CPU"), ag("El marco del escritorio")].concat(herramientas),
        donde: "En la cara de abajo de la tabla del estante.",
        como: ["Pon la tabla en su lugar, sobre el marquito del estante, derecha y pareja.",
          `Alguien inclina el marco hacia atrás, sobre la manta, y sostiene la tabla para que no se corra. Marca desde abajo por el agujero de las ${q.hEstante.length} plaquitas.`,
          "Quita la tabla y ponla boca abajo sobre la manta.", ponerBroca, girar,
          `Pega cinta de papel en la broca a ${cmTxt(hondoGuia(esp))} cm de la punta: es tu tope.`, ...agujerear.slice(3)],
        queda: quedaGuias(q.hEstante.length),
        mal: [malGuias[0], si("una marca quedó corrida", "vuelve a poner la tabla en su lugar y marca otra vez antes de agujerear.")],
        cuidado: `Ponte los lentes. La tabla tiene solo ${cmTxt(esp)} cm: no pases la cinta.`,
        porque: porqueGuias,
        dibujos: [dib("La tabla del estante sobre su marquito", dibujo(q.marco.concat(q.extra.estante), { resaltar: nombres(q.extra.estante), etiqueta: "El marco con la tabla del estante resaltada" })),
          dib("La guía y la broca", detalleGuia(esp))],
      }));
    }

    if (q.extra.elevador.length) {
      const tablas = q.extra.elevador.filter(esTabla), escuadras = q.extra.elevador.filter(p => !esTabla(p));
      preparar.push(paso({
        id: "armar-elevador", titulo: "Arma el elevador de los monitores", ayuda: true,
        agarra: [ag("La tabla larga del elevador", 1), ag("Apoyos (las 4 tablas cortas)", 4), ag("La tira de atrás (travesaño)", 1),
          ag("Escuadras chicas", H["E-01"]), ag("Tornillos de 14 mm", H["E-02"]), ag("Topes de fieltro", H["E-03"]), ag("Broca de 2,5 mm para madera"),
          ag("Lentes de protección"), ag("Taladro o destornillador"), ag("Lápiz"), ag("Metro")],
        donde: "Sobre la manta, con la tabla larga boca abajo.",
        como: ["Pon la tabla larga boca abajo.",
          "Marca dónde va cada apoyo: uno al ras en cada punta y dos repartidos parejo en el medio.",
          "Pon cada apoyo de pie en su marca, con 2 escuadras. En los del medio va una de cada lado, pero nunca frente a frente: los tornillos chocarían. Atornilla primero a la tabla larga y después al apoyo. Antes de cada tornillo, haz la guía con la broca de 2,5 mm, 10 mm de hondo: marca el tope con cinta.",
          "Acuesta la tira de atrás detrás de los 4 apoyos, al ras del borde de la tabla larga. Sujétala con una escuadra a cada apoyo y 3 a la tabla larga.",
          "Todavía boca abajo, pega 2 topes de fieltro en la punta libre de cada apoyo, uno adelante y otro atrás. Después dalo vuelta entre dos."],
        queda: "Las 4 patas apoyan a la vez y no se mueve de costado.",
        mal: [si("se bambolea de costado", "afloja las escuadras de atrás, pon los apoyos derechos y aprieta otra vez."),
          si("un tornillo asoma del otro lado", "sácalo: es más largo de 14 mm.")],
        cuidado: "Ponte los lentes. Usa solo los tornillos de 14 mm: uno más largo atraviesa la cara que se ve.",
        porque: "La tira de atrás es la que no deja que se venza de costado.",
        piezas: nombres(q.extra.elevador), usa: { "E-01": H["E-01"], "E-02": H["E-02"], "E-03": H["E-03"] },
        dibujos: [dib("Boca abajo: las tablas y sus escuadras", iso(tablas.concat(escuadras), { invertido: true, pie: "", resaltar: nombres(escuadras), etiqueta: "El elevador boca abajo con sus escuadras resaltadas" })),
          dib("Ya armado", iso(tablas, { pie: "adelante", etiqueta: "El elevador armado" }))],
      }));
    }

    /* ── Armar ── */
    const armar = [];
    const tornillosAg = (n, esp) => [ag(`Tornillos para aglomerado de 5 × ${largoTornillo(esp)} mm`, n), ag("Arandelas (una por tornillo)", n), ag("Destornillador de estrella")];
    const usaTornillos = (n, esp) => ({ "H-22": n, [codTornillo(esp)]: n });
    armar.push(paso({
      id: "patas", titulo: "Enrosca las patas regulables", ayuda: true,
      agarra: [ag("Patas regulables (se enroscan y cambian de altura)", H["H-24"]), ag("Metro")],
      donde: "En la punta de abajo de cada pata del marco.",
      como: [L ? "Pon los marcos boca abajo sobre la manta; alguien sostiene la parte corta." : "Pon el marco boca abajo sobre la manta.",
        "Enrosca una pata regulable en la tuerca de cada pata, con la mano.",
        `Déjalas todas igual: ${nivel} cm entre la tapa de la pata y el piso.`,
        "Dalo vuelta entre dos."],
      queda: "Todas a la misma altura y firmes.",
      mal: [si("no enrosca", "limpia la pintura de la rosca; no la fuerces torcida.")],
      piezas: nombres(q.patas), usa: { "H-24": H["H-24"], "H-35": H["H-35"] },
      dibujos: [dib("Boca abajo: un número en cada pata", iso(sueltos, { lado, invertido: true, guia: true, pisos: pisosDe(), puntos: numerados(puntosPatas().map(sueltoPunto)), etiqueta: "El marco boca abajo con un número en cada pata" })),
        dib("La pata regulable, ya con el marco parado", detallePata())],
    }));

    const barraBaja = q.tubos.filter(p => p.nombre === "Larguero inferior trasero");
    if (conMalla) armar.push(paso({
      id: "malla", titulo: "Atornilla el marco de la malla", ayuda: true,
      agarra: [ag("Marco de la malla", 1), ag("Tornillos autoperforantes para metal", pestanas.length), ag("Taladro o destornillador"), ag("Lentes de protección")],
      donde: "Atrás, parado sobre la barra baja de atrás. Hazlo antes de arrimar el escritorio a la pared.",
      como: ["Apoya el marco de la malla sobre la barra baja, entre las patas. Todas sus pestañas quedan por delante: 4 abajo y 2 largas arriba.",
        "Una persona lo sostiene derecho.",
        "Atornilla las 4 pestañas de abajo a la barra, desde adelante.",
        "Atornilla las 2 pestañas largas de arriba a la barra larga de arriba, también desde adelante."],
      queda: "El marco derecho y firme: no vibra al golpearlo suave.",
      mal: [si("un tornillo no agujerea el metal", "marca el punto con un clavo y empieza despacio, apretando derecho.")],
      cuidado: "Ponte los lentes: salta viruta de metal.",
      porque: "Atornillado se puede sacar para limpiar o cambiar cables.",
      piezas: nombres(q.extra.malla), usa: { "H-30": pestanas.length },
      dibujos: [dib("Dónde va la malla", dibujo(q.marco.concat(q.extra.malla), { resaltar: nombres(q.extra.malla), etiqueta: "El marco del escritorio con la malla resaltada atrás" }))],
    }));
    if (conEstante) armar.push(paso({
      id: "estante", titulo: "Pon la tabla del estante de la CPU", ayuda: true,
      agarra: [ag("La tabla del estante", 1)].concat(tornillosAg(q.hEstante.length, q.extra.estante[0].dim[2])),
      donde: "Sobre el marquito del estante, al costado.",
      como: ["Apóyala con el color hacia arriba.",
        "Que alguien incline un poco el marco hacia atrás, sobre la manta, para que llegues por debajo del estante.",
        "Pon una arandela en cada tornillo y pásalo por la plaquita hasta su guía.",
        "Atorníllalos con el destornillador de estrella y para cuando la arandela quede firme."],
      queda: "La tabla firme y las 2 patas cortas apoyadas en el piso.",
      mal: [si("un tornillo no entra", "afloja los otros, mueve un poco la tabla y prueba otra vez."),
        si("una pata corta queda en el aire", "gira su pata regulable hasta que toque.")],
      piezas: nombres(q.extra.estante), usa: usaTornillos(q.hEstante.length, q.extra.estante[0].dim[2]),
      dibujos: [dib("La tabla del estante", dibujo(q.marco.concat(q.extra.estante, q.extra.malla), { resaltar: nombres(q.extra.estante), etiqueta: "El marco con la tabla del estante resaltada" })),
        dib("El tornillo por dentro", detalleTapa("estante", q.extra.estante[0].dim[2]))],
    }));
    if (q.extra.repisaPared.length) {
      const tabla = q.extra.repisaPared.find(esTabla), piso = tabla.pos[2];
      // En L se mide desde la pared de la esquina; el recto no tiene esquina y se centra donde irá
      const aEsquina = lado > 0 ? d.pared.larga - (tabla.pos[0] + tabla.dim[0]) : tabla.pos[0];
      const costado = L ? `a ${cmTxt(Math.round(aEsquina / 10) * 10)} cm de la pared de la esquina empieza la repisa` : "la repisa va centrada donde irá el escritorio";
      armar.push(paso({
        id: "repisa-pared", titulo: "Cuelga la repisa de pared", ayuda: true,
        agarra: [ag("La repisa de pared", 1), ag("Escuadras de repisa", H["R-01"]), ag("Tornillos de 16 mm", H["R-02"]), ag("Tarugos (tacos) de 8 × 40 mm con su tornillo", H["R-03"]),
          ag("Lentes de protección"), ag("Taladro"), ag("Broca de 8 mm para pared"), ag("Broca de 3 mm para pared"), ag("Broca de 2,5 mm para madera"), ag("Un alambre fino"), ag("Nivel"), ag("Lápiz"), ag("Metro")],
        donde: `En la pared de atrás, a ${cmTxt(piso)} cm del piso. Hazlo ahora, que el escritorio todavía no estorba.`,
        como: [`Marca en la pared a ${cmTxt(piso)} cm del piso: ahí queda la cara de abajo de la repisa. De costado, ${costado}.`,
          "Traza una raya pareja con el nivel.",
          "Presenta las 3 escuadras bajo la raya, una cerca de cada punta y otra al medio, y marca sus agujeros.",
          "Mira de qué es tu pared: en una marca haz un agujero fino de 3 mm y mete un alambre.",
          "Si sale polvo rojo, es ladrillo: usa el taco de 8 × 40. Polvo gris muy duro, es cemento: el mismo taco.",
          "Si sale polvo blanco y el alambre pasa a un hueco, es yeso en placa: cambia a un taco mariposa para placa.",
          "Si la tierra se desarma, es adobe: no cuelgues la repisa ahí.",
          "Agujerea la pared, mete los tarugos y atornilla las escuadras.",
          "Apoya la repisa encima, haz las guías desde abajo con la broca de 2,5 mm (10 mm de hondo, con cinta como tope) y atorníllala con los tornillos de 16 mm."],
        queda: "Pareja con el nivel y firme al empujarla hacia abajo con la mano. Carga máxima: 15 kg en total.",
        mal: [si("un tarugo gira o sale", "no la cargues: mira otra vez de qué es la pared y usa el taco que le toca.")],
        cuidado: "Antes de agujerear, pregunta por dónde pasan los cables y caños de esa pared. Ponte los lentes. No le pongas más de 15 kg en total.",
        porque: "Lo que aguanta depende de la pared: por eso se mira primero de qué es.",
        piezas: nombres(q.extra.repisaPared), usa: { "R-01": H["R-01"], "R-02": H["R-02"], "R-03": H["R-03"] },
        dibujos: [dib("La repisa en la pared", dibujo(todo, { resaltar: nombres(q.extra.repisaPared), paredes, etiqueta: "El escritorio con la repisa de pared resaltada" }))],
      }));
    }
    armar.push(paso({
      id: "en-su-lugar", titulo: "Lleva el marco del escritorio a su lugar", ayuda: true,
      agarra: [ag("El marco del escritorio"), ag("Metro")],
      donde: "Contra la pared que mediste.",
      como: ["Levántenlo entre dos, nunca lo arrastren.",
        conBandeja ? "La barra baja y la bandeja van hacia la pared." : "La barra baja va hacia la pared.",
        `Déjalo a ${cmTxt(vuelo)} cm de la pared` + (L ? ` de atrás y también a ${cmTxt(vuelo)} cm de la pared del lado ${ladoTxt}, la de la esquina.` : ".")],
      queda: `El marco parado sobre sus patas, derecho, a ${cmTxt(vuelo)} cm de la pared y con la barra baja atrás.`,
      mal: [si("quedó al revés (la barra baja del lado de la silla)", "dale la vuelta.")],
      porque: `La tapa sobresale ${cmTxt(vuelo)} cm del marco: por eso el tubo queda separado de la pared.`,
      piezas: nombres(q.marco.filter(p => q.tubos.includes(p))),
      dibujos: [dib("Qué lado va a la pared", dibujo(q.marco, { resaltar: nombres(barraBaja.concat(q.bandeja)), paredes: Object.assign({}, paredes, L ? { frente: -350 } : {}),
        textos: [Object.assign({}, enPared, { texto: `pared: a ${cmTxt(vuelo)} cm`, hasta: [d.pared.larga / 2, yFondo - vuelo / 2, zMarco] })].concat(L ? [{ pos: [xLado + lado * 200, 100, altoPared + 230], texto: `pared: a ${cmTxt(vuelo)} cm`, hasta: [xLado - lado * vuelo / 2, 200, zMarco] }] : []), etiqueta: "El marco con la barra baja resaltada del lado de la pared" }))],
    }));

    if (L) armar.push(paso({
      id: "unir", titulo: "Une la parte corta", ayuda: true,
      agarra: [ag("El marco de la parte corta"), ag("Pernos largos", H["H-28"]), ag("Arandelas anchas (dos por perno)", 2 * H["H-28"]), ag("Tuercas autofrenantes (con un anillo de plástico que no las deja aflojar)", H["H-28"])],
      donde: `Contra la barra de arriba de adelante, del lado ${ladoTxt}.`,
      como: ["Una persona sostiene la parte corta pegada al escritorio.",
        "Pon una arandela ancha en cada perno y pásalo por los dos tubos, por dentro de los casquillos.",
        "Del otro lado pon la otra arandela y la tuerca.",
        "Enrosca la tuerca con la mano hasta que se ponga dura: se termina de apretar en el paso siguiente."],
      queda: "Los dos marcos pegados, sin hueco, y a la misma altura arriba.",
      mal: [si("queda un hueco", "mira que no haya un tapón o pintura gruesa entre los tubos.")],
      piezas: nombres(q.marcoCorto.filter(p => q.tubos.includes(p))), usa: { "H-28": H["H-28"] },
      dibujos: [dib("Los dos puntos de unión", dibujo(marcos, { resaltar: nombres(q.marcoCorto), guia: true, puntos: puntosUnion(), etiqueta: "La parte corta unida al escritorio" })),
        dib("El perno por dentro", detallePerno())],
    }));

    // El nivel no es una pieza del despiece: se dibuja solo aquí, apoyado sobre las barras
    const yBarra = Math.min(...q.marco.map(p => p.pos[1])), xBarra = tablaV.pos[0] + tablaV.dim[0] / 2;
    const xAncho = lado > 0 ? tablaV.pos[0] + vuelo : tablaV.pos[0] + tablaV.dim[0] - vuelo - 40;
    const niveles = [{ nombre: "Nivel a lo largo", pos: [xBarra - 250, yBarra, zMarco], dim: [500, 40, 50] },
      { nombre: "Nivel a lo ancho", pos: [xAncho, tablaV.pos[1] + tablaV.dim[1] / 2 - 200, zMarco], dim: [40, 400, 50] }];
    armar.push(paso({
      id: "nivelar", titulo: "Déjalo parejo para que no baile", ayuda: true,
      agarra: [ag("Nivel (la regla con una burbuja)")].concat(L ? [ag(`Dos llaves de ${LLAVE} mm`)] : []),
      donde: "Sobre las barras de arriba del marco.",
      como: ["Apoya el nivel sobre las barras de arriba, a lo largo y a lo ancho.",
        "Si la burbuja se va a un lado, ese lado está más alto: desenrosca un poco las patas del otro lado, para que salgan más y lo suban. Si cuesta girarlas, que alguien levante apenas esa esquina.",
        "Empuja cada esquina hacia abajo: ninguna pata queda en el aire.",
        L && "Ahora sí, aprieta los pernos: una llave sostiene la cabeza y la otra gira la tuerca, hasta que las arandelas no se muevan.",
        L && "Mira el nivel otra vez."],
      queda: "La burbuja al medio y ninguna pata en el aire.",
      mal: [si("baila", "busca la pata que no toca el piso y gírala hasta que toque.")],
      piezas: nombres(q.patas),
      dibujos: [dib("El nivel sobre las barras: a lo largo y a lo ancho. Con número, las patas que se giran", dibujo(marcos.concat(niveles), { resaltar: nombres(niveles), guia: true, puntos: numerados(puntosPatas()), etiqueta: "El marco con un número en cada pata" })),
        dib("Qué dice la burbuja", detalleNivel())],
    }));

    if (L) armar.push(paso({
      id: "repisa", titulo: "Pon la repisa",
      agarra: [ag("La repisa", 1)].concat(tornillosAg(q.hRepisa.length, q.repisa[0].dim[2])),
      donde: "Sobre los soportes bajos de la parte corta.",
      como: ["Apóyala con el color hacia arriba.",
        "Desde abajo, pon una arandela en cada tornillo y pásalo por la plaquita hasta su guía.",
        "Cuando entraron todos, apriétalos con el destornillador de estrella y para cuando la arandela quede firme."],
      queda: "La repisa firme, pareja con los costados y sin moverse.",
      mal: [si("un tornillo no entra", "afloja el otro, mueve un poco la repisa y prueba otra vez.")],
      piezas: nombres(q.repisa), usa: usaTornillos(q.hRepisa.length, q.repisa[0].dim[2]),
      dibujos: [dib("Dónde va la repisa", dibujo(marcos.concat(q.repisa), { resaltar: nombres(q.repisa), etiqueta: "El marco con la repisa resaltada" })),
        dib("El tornillo por dentro", detalleTapa("repisa", q.repisa[0].dim[2]))],
    }));

    // La regleta no es una pieza del despiece: se dibuja solo aquí, acostada en la bandeja
    const b0 = q.bandeja[0], regleta = b0 && { nombre: "Regleta", pos: [b0.pos[0] + b0.dim[0] / 2 - 260, b0.pos[1] + b0.dim[1] / 2 - 35, b0.pos[2] + 5], dim: [520, 70, 45] };
    const enchufes = b0 ? Array.from({ length: 8 }, (_, i) => ({ x: regleta.pos[0] + 40 + i * 63, y: regleta.pos[1] + 35, r: 20, en: ["Regleta"] })) : [];
    const xCable = tablaV.pos[0] + (lado > 0 ? 45 : tablaV.dim[0] - 45), xSale = b0 && (lado > 0 ? regleta.pos[0] : regleta.pos[0] + 520);
    const cableRegleta = b0 && [[xSale, regleta.pos[1] + 35, regleta.pos[2] + 20], [xCable, regleta.pos[1] + 35, regleta.pos[2] + 20], [xCable, yFondo, regleta.pos[2] + 20], [xCable, yFondo, 0]];
    if (conBandeja) armar.push(paso({
      id: "regleta", titulo: "Pon la regleta en la bandeja",
      agarra: [ag("Regleta (la tira de enchufes)", H["H-31"])],
      donde: "Dentro de la bandeja, debajo de donde irá la tapa.",
      como: ["Métela ahora, que sin la tapa entra fácil.",
        "Pon los agujeros de los enchufes hacia arriba.",
        "Baja su cable por atrás, por la pata más cerca del enchufe de la pared.",
        "NO la enchufes todavía."],
      queda: "La regleta acostada dentro de la bandeja, con el cable bajando por atrás y sin enchufar.",
      mal: [si("se mueve un poco", "déjala así: los bordes de la bandeja no la dejan caer.")],
      piezas: nombres(q.bandeja), usa: { "H-31": H["H-31"] },
      dibujos: [dib("La regleta, dentro de la bandeja", dibujo(marcos.concat(q.repisa, regleta), { resaltar: [regleta.nombre], fantasma: nombres(q.bandeja), hoyos: enchufes, trazos: [cableRegleta], etiqueta: "La regleta resaltada dentro de la bandeja, con su cable hasta el piso" }))],
    }));

    const atornillar = ["Muévela hasta que cada guía quede justo sobre el agujero de su plaquita.",
      "Desde abajo, pon una arandela en cada tornillo, pásalo por la plaquita y gíralo en la guía unas vueltas con el destornillador de estrella.",
      "Cuando entraron TODOS, apriétalos y para cuando la arandela quede firme: si sigues, el agujero se barre."];
    const dedos = "La tapa pesa: saca los dedos de abajo antes de apoyarla.";
    // La luz se pega antes de subir la pieza que la lleva: después queda contra la pared y tras los monitores
    const pegarLuz = () => q.extra.led.length && armar.push(paso({
      id: "led", titulo: "Pega la luz LED", ayuda: false,
      agarra: [ag(`Tira de luz LED (${coma(H["L-01"])} metros)`), ag("Fuente de la luz", H["L-02"]), ag("Alcohol y trapo"), ag("Tijera")],
      donde: q.extra.elevador.length ? "En el canto de atrás del elevador, antes de subirlo a la tapa." : "En el borde de atrás de la tapa grande, antes de ponerla sobre el marco.",
      como: ["Con todo desenchufado, limpia con alcohol donde va la tira y deja secar.",
        "Mide y corta la tira solo en las marcas que trae.",
        "Quita el papel de atrás y pégala apretando de a poco, con las letras de la punta del lado de la fuente.",
        "Conecta la fuente a la tira. Se enchufa en la regleta al final, con los demás cables."],
      queda: "La tira derecha y bien pegada en todo su largo. Ya en su lugar, la luz da en la pared y no ves los puntos desde tu silla.",
      mal: [si("no enciende", "desenchufa y mira que el + de la fuente vaya con el + de la tira."),
        si("se despega", "limpia otra vez con alcohol y pon un poco de cinta doble faz.")],
      cuidado: "Nunca conectes la tira directo al enchufe de la pared: siempre con su fuente de 12 voltios.",
      piezas: nombres(q.extra.led), usa: { "L-01": H["L-01"], "L-02": H["L-02"] },
      dibujos: [dib("Dónde va la tira de luz", dibujo(todo, { resaltar: nombres(q.extra.led), etiqueta: "El escritorio con la tira de luz resaltada" }))],
    }));
    if (!q.extra.elevador.length) pegarLuz();
    armar.push(paso({
      id: "tapa", titulo: "Pon la tapa grande", ayuda: true,
      agarra: [ag("La tapa grande", 1)].concat(tornillosAg(q.hTapa.length, d.espesorTapa)),
      donde: "Sobre el marco del escritorio.",
      como: [conCables ? "Entre dos, apoya la tapa sobre el marco, con el color hacia arriba y los agujeros de los cables del lado de la pared."
        : "Entre dos, apoya la tapa sobre el marco, con el color hacia arriba y las guías hacia abajo.", ...atornillar],
      queda: `La tapa sobresale ${cmTxt(vuelo)} cm por cada lado y no se mueve.`,
      mal: [si("un tornillo no entra", "afloja los demás, mueve un poco la tapa y prueba otra vez.")],
      cuidado: dedos,
      porque: "Si aprietas el primero antes de poner los demás, los otros ya no entran.",
      piezas: nombres(q.tapa), usa: usaTornillos(q.hTapa.length, d.espesorTapa),
      dibujos: [dib("La tapa sobre el marco", dibujo(marcos.concat(q.repisa, q.tapa), { resaltar: nombres(q.tapa), paredes, textos: [enPared], etiqueta: "El escritorio con la tapa grande resaltada" })),
        dib("El tornillo por dentro", detalleTapa("tapa", d.espesorTapa))],
    }));

    if (L) armar.push(paso({
      id: "tapa-corta", titulo: "Pon la tapa de la parte corta", ayuda: true,
      agarra: [ag("La tapa de la parte corta", 1)].concat(tornillosAg(q.hCorta.length, d.espesorTapa)),
      donde: "Sobre el marco de la parte corta, pegada al borde de la tapa grande.",
      como: ["Entre dos, apoya la tapa con el color hacia arriba, pegada al borde de la grande, sin escalón.", ...atornillar],
      queda: "Las dos tapas juntas y a la misma altura, sin escalón, y nada se mueve.",
      mal: [si("queda un escalón entre las dos tapas", "afloja sus tornillos y los dos pernos largos, sube o baja las patas de la parte corta y aprieta todo de nuevo.")],
      cuidado: dedos,
      piezas: nombres(q.tapaCorta), usa: usaTornillos(q.hCorta.length, d.espesorTapa),
      dibujos: [dib("La tapa de la parte corta", dibujo(todo, { resaltar: nombres(q.tapaCorta), paredes, textos: [enPared], etiqueta: "El escritorio con la tapa de la parte corta resaltada" })),
        dib("El tornillo por dentro", detalleTapa("tapa", d.espesorTapa))],
    }));

    if (H["H-06"] > 0) armar.push(paso({
      id: "aros", titulo: "Pon las tapas plásticas de los cables",
      agarra: [ag("Tapas plásticas para los cables", H["H-06"])],
      donde: "En cada agujero grande de la tapa.",
      como: ["Apoya cada una sobre su agujero.", "Empújala desde arriba hasta que el aro apoye."],
      queda: "Cada aro apoyado parejo sobre la madera, sin moverse.",
      mal: [si("no entra", "lija un poco el borde del agujero con un pedazo limpio de la lija.")],
      piezas: nombres(q.tablas.filter(p => q.cables.some(h => h.pieza === p.nombre))), usa: { "H-06": H["H-06"] },
      dibujos: [dib("Un número en cada agujero", dibujo(todo, { guia: true, puntos: puntosCables(), etiqueta: "El escritorio con un número en cada agujero de cables" }))],
    }));

    if (q.extra.elevador.length) pegarLuz();
    if (q.extra.elevador.length) armar.push(paso({
      id: "elevador", titulo: "Pon el elevador y los monitores", ayuda: true,
      agarra: [ag("El elevador ya armado", 1), ag("Tus monitores"), ag("Metro")],
      donde: "Sobre la tapa, hacia atrás, delante de los agujeros de los cables.",
      como: ["Levántalo entre dos por la tabla larga y apóyalo sobre la tapa. No se atornilla al escritorio.",
        "Céntralo frente a tu silla, con la tira de atrás hacia la pared.",
        "Pon los monitores encima, repartiendo el peso, y pasa sus cables por detrás."],
      queda: "Firme, parejo y sin bambolear al empujarlo suave.",
      mal: [si("resbala", "mira que los 8 topes de fieltro estén puestos y apoyados.")],
      cuidado: "No te apoyes en el elevador ni pongas cosas muy pesadas: es solo para los monitores.",
      piezas: nombres(q.extra.elevador),
      dibujos: [dib("El elevador sobre la tapa", dibujo(todo, { resaltar: nombres(q.extra.elevador), paredes, textos: [enPared], etiqueta: "El escritorio con el elevador resaltado" }))],
    }));

    const completo = etiqueta => dib("El escritorio completo", dibujo(todo, { etiqueta, real: true }));
    armar.push(paso({
      id: "no-baila", titulo: "Comprueba que no baila",
      agarra: [ag("Tus manos"), ag("Destornillador de estrella")].concat(L ? [ag(`Dos llaves de ${LLAVE} mm`)] : []),
      donde: "Alrededor del escritorio ya armado.",
      como: ["Empuja suave desde adelante.", "Empuja suave desde un costado.", "Apoya las dos manos en cada esquina."],
      queda: "No se mueve ni suena.",
      mal: [si("baila", "busca la pata que no toca el piso y gírala."),
        si("suena", "aprieta los tornillos de la tapa hasta que la arandela quede firme" + (L ? ", y los dos pernos." : "."))],
      cuidado: "No te sientes ni te pares sobre el escritorio.",
      dibujos: [completo("El escritorio armado")],
    }));

    // Recorrido por debajo: de cada agujero (y de la repisa) hasta la regleta, con un punto en cada base
    const recorridos = [], bases = [];
    if (conBandeja) {
      const zC = zMarco - 60, yR = regleta.pos[1] + 35, zR = regleta.pos[2] + 45, x0 = regleta.pos[0] + 30, x1 = regleta.pos[0] + 490;
      const alRegleta = x => Math.max(x0, Math.min(x1, x));
      q.cables.forEach(h => {
        const x = alRegleta(h.x), y1 = h.y < 0 ? zC : zR + 30;
        recorridos.push([[h.x, h.y, zMarco], [h.x, h.y, y1], [h.x, yR, y1], [x, yR, y1], [x, yR, zR]]);
      });
      if (L) {
        const r = q.repisa[0], h = q.cables.find(c => c.y < 0), xN = h ? h.x : r.pos[0] + r.dim[0] / 2, yN = r.pos[1] + r.dim[1] / 2, x = alRegleta(xN);
        recorridos.push([[xN, yN, r.pos[2] + r.dim[2]], [xN, yN, zC], [xN, yR, zC], [x, yR, zC], [x, yR, zR]]);
        for (let y = yN + 100; y < yR - 100; y += 450) bases.push([xN, y, zC]);
        bases.push([(xN + x) / 2, yR, zC]);
      }
    }
    armar.push(paso({
      id: "cables", titulo: "Ordena los cables",
      agarra: (H["H-32"] ? [ag("Bases adhesivas con precinto (la tirita de plástico que abraza el cable)", H["H-32"])] : []).concat([...(H["H-32"] ? [ag("Alcohol y trapo")] : []), ag("Tus aparatos")]),
      donde: "Arriba de la tapa y por debajo de ella.",
      como: ["Pon cada aparato en su lugar" + (L ? ": el NAS (la caja con tus discos) en la repisa y el router encima de la parte corta." : "."),
        conEstante && "La CPU va en su estante, con el lado por donde toma aire sin nada pegado.",
        conCables ? "Baja los cables por los agujeros de la tapa." : "Baja los cables por el borde de atrás de la tapa.",
        conBandeja ? "Enchúfalos en la regleta (la tira de enchufes)." : "Junta los cables que van al enchufe.",
        H["H-32"] && "Limpia con alcohol donde va cada base y deja secar.",
        H["H-32"] ? "Pega las bases debajo de la tapa, una cada 40 o 50 cm, y sujeta los cables." : "Átalos juntos para que no cuelguen.",
        conBandeja ? "Al final, enchufa la regleta a la pared." : "Al final, enchufa a la pared."],
      queda: "Ningún cable toca el piso ni tus pies, salvo el que va a la pared.",
      mal: [H["H-32"] ? si("una base se despega", "limpia con alcohol, deja secar y pega otra.") : si("un cable cuelga", "átalo junto a los demás.")],
      cuidado: conBandeja ? "No enchufes en la regleta una estufa ni otra regleta." : "No enchufes estufas junto con tus aparatos.",
      piezas: nombres(q.bandeja), usa: H["H-32"] ? { "H-32": H["H-32"] } : {},
      dibujos: [dib("Por dónde bajan", dibujo(todo, { guia: true, paredes, puntos: puntosCables(), etiqueta: "El escritorio y por dónde bajan los cables" }))]
        .concat(conBandeja ? [dib("Por debajo de la tapa: los cables van a la regleta" + (bases.length ? ". Cada punto es una base que los sujeta" : ""), dibujo(marcos.concat(q.tapa.slice(-1), q.tapaCorta.slice(-1), q.repisa, regleta), {
          fantasma: nombres(q.tapa.concat(q.tapaCorta, q.bandeja)), resaltar: [regleta.nombre], hoyos: enchufes, trazos: recorridos.concat([cableRegleta]),
          puntos: bases.map(pos => ({ pos, n: "" })), etiqueta: "El recorrido de los cables por debajo de la tapa hasta la regleta" }))] : []),
    }));

    const rev = (id, texto) => ({ id, texto });
    const terminado = {
      frase: "Así tiene que verse.",
      dibujos: [completo("El escritorio terminado")],
      revision: [rev("firme", "No baila al empujarlo."), rev("nivel", "El nivel marca parejo."),
        rev("tornillos", `Todos los tornillos de la tapa están puestos (${H["H-22"]} en total, cada uno con su arandela` +
          (L || conEstante ? `, contando los ${[L && "de la repisa", conEstante && "del estante"].filter(Boolean).join(" y ")}).` : ")."))]
        .concat(L ? [rev("pernos", "Los dos pernos están apretados con las llaves.")] : [],
          [rev("cables", "Ningún cable cuelga."), rev("abren", "Las puertas y ventanas abren sin chocar.")]),
      dure: [`Al mes, aprieta otra vez los tornillos${L ? " y los pernos" : ""}: es normal que se aflojen un poco al principio. En los tornillos, para cuando la arandela quede firme.`,
        `Para moverlo, sácale lo de encima y levántenlo entre dos${L ? "; si va lejos, separa la parte corta sacando los pernos" : ""}.`,
        "Límpialo con un trapo apenas húmedo: el agua hincha la madera por los bordes.",
        "Si se salta la pintura, retócala para que no se oxide."],
    };
    return { preparar, armar, terminado };
  }

  return { pasos, iso, tapones, detalleGuia, detalleTapa, detallePerno, detallePata, detalleNivel, detalleDiagonales };
})();
if (typeof module !== "undefined") module.exports = Armado;
