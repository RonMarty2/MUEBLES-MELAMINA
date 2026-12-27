"use strict";
/* Prueba de app/armado.js (datos y dibujos de «Preparar», «Armar» y «Terminado»).
   Uso: cd software && node tests/test_armado.js   (sale con código 1 si algo falla) */
const path = require("path");
const app = path.join(__dirname, "..", "app");
const Armado = require(path.join(app, "armado.js"));
const MotorMetal = require(path.join(app, "motor_metal.js"));

const fallos = [];
const verifica = (cond, msg) => { if (!cond && !fallos.includes(msg)) fallos.push(msg); };

const base = (ancho, prof, alto, tipo, color, pas, extra) => Object.assign({
  dimensiones: { ancho, profundidad: prof, alto }, tapa: { tipo }, material: { color }, pasacables: pas, bandeja: true,
}, extra || {});
const RECETAS = {
  // El de Ronald tal como abre la página: en L la guía pone 3 agujeros en la tapa grande y 1 en la corta
  de_la_pagina: base(2000, 800, 750, "doble_18", "Roble", { cantidad: 3, diametro: 60 }, { brazo: { largo: 1200, fondo: 600, lado: "der" } }),
  recto_simple: base(1400, 700, 740, "simple_18", "Blanco", { cantidad: 1, diametro: 60 }, { bandeja: false }),
  L_derecha: base(1800, 700, 740, "doble_18", "Roble", { cantidad: 2, diametro: 60 }, { brazo: { largo: 1000, fondo: 600, lado: "der" } }),
  L_izquierda: base(1800, 700, 740, "doble_18", "Nogal", { cantidad: 2, diametro: 60 }, { brazo: { largo: 1000, fondo: 600, lado: "izq" } }),
  minimo: base(900, 500, 700, "simple_18", "Grafito", { cantidad: 1, diametro: 60 }, { bandeja: false }),
  maximo_L: base(2000, 900, 800, "doble_18", "Negro", { cantidad: 3, diametro: 80 }, { brazo: { largo: 1400, fondo: 700, lado: "izq" } }),
  sin_pasacables: base(1800, 700, 740, "simple_18", "Blanco", { cantidad: 0, diametro: 60 }, { brazo: { largo: 1200, fondo: 600, lado: "der" } }),
};

const PROHIBIDO = /undefined|\bNaN\b|\bnull\b|\[object|\b[HMR]-\d|brazo|oreja|larguero|grommet|inserto|biselar|prensar/i;
// Voseo: "vos" y los imperativos o presentes acentuados al final ("llevá", "poné", "apretá", "tenés")
const VOSEO = /(^|[^a-záéíóúñ])(vos|llevá|poné|apretá|meté|sacá|mirá|medí|usá|dejá|pasá|agarrá|apoyá|empujá|girá|tapá|limpiá|pintá|enroscá|marcá|hacé|quitá|pegá|cortá|probá|revisá|contá|levantá|bajá|subí|pedí|decí|vení|tenés|podés|querés|necesitás|sabés|fijate|asegurate)(?![a-záéíóúñ])/i;

function textos(v, out) {
  if (typeof v === "string") {
    if (v.startsWith("<svg")) for (const m of v.matchAll(/<text[^>]*>([^<]*)<\/text>|aria-label="([^"]*)"/g)) out.push(m[1] || m[2] || "");
    else out.push(v);
  } else if (Array.isArray(v)) v.forEach(x => textos(x, out));
  else if (v && typeof v === "object") {
    Object.entries(v).forEach(([k, x]) => { if (!["piezas", "usa", "id"].includes(k)) textos(x, out); });
  }
  return out;
}

// Coordenadas finitas y dentro del viewBox; letreros legibles que no se salen ni se enciman
function revisaSvg(svg, ctx) {
  verifica(svg.startsWith("<svg") && svg.endsWith("</svg>"), `${ctx}: no es un SVG`);
  verifica(!/(fill|stroke|style)=|#[0-9a-f]{3}|rgb\(/i.test(svg), `${ctx}: trae colores escritos`);
  verifica(!/NaN|Infinity|undefined/.test(svg), `${ctx}: coordenadas no válidas`);
  const [vx, vy, vw, vh] = svg.match(/viewBox="([^"]*)"/)[1].split(" ").map(Number);
  const dentro = (x, y) => verifica(Number.isFinite(x) && Number.isFinite(y) && x >= vx - 0.2 && x <= vx + vw + 0.2 && y >= vy - 0.2 && y <= vy + vh + 0.2,
    `${ctx}: punto ${x},${y} fuera del viewBox ${vx} ${vy} ${vw} ${vh}`);
  const at = (s, n) => Number(s.match(new RegExp(`\\s${n}="([^"]*)"`))[1]);
  for (const m of svg.matchAll(/points="([^"]*)"/g)) {
    const n = m[1].trim().split(/[ ,]+/).map(Number);
    for (let i = 0; i < n.length; i += 2) dentro(n[i], n[i + 1]);
  }
  for (const [m] of svg.matchAll(/<line [^>]*>/g)) { dentro(at(m, "x1"), at(m, "y1")); dentro(at(m, "x2"), at(m, "y2")); }
  for (const [m] of svg.matchAll(/<circle [^>]*>/g)) { const r = at(m, "r"); dentro(at(m, "cx") - r, at(m, "cy") - r); dentro(at(m, "cx") + r, at(m, "cy") + r); }
  for (const [m] of svg.matchAll(/<rect [^>]*>/g)) { dentro(at(m, "x"), at(m, "y")); dentro(at(m, "x") + at(m, "width"), at(m, "y") + at(m, "height")); }
  const cajas = [];
  for (const m of svg.matchAll(/(<text [^>]*>)([^<]*)<\/text>/g)) {
    const x = at(m[1], "x"), y = at(m[1], "y"), fs = at(m[1], "font-size"), w = 0.6 * fs * m[2].length;
    const ancla = (m[1].match(/text-anchor="(\w+)"/) || [0, "start"])[1];
    const x0 = ancla === "middle" ? x - w / 2 : ancla === "end" ? x - w : x;
    dentro(x0, y - 0.8 * fs); dentro(x0 + w, y + 0.2 * fs);
    verifica(fs * 320 / vw >= 11.95, `${ctx}: la letra de «${m[2]}» mide ${(fs * 320 / vw).toFixed(1)} px en el celular`);
    const c = { t: m[2], x0, x1: x0 + w, y0: y - 0.75 * fs, y1: y + 0.15 * fs };
    cajas.forEach(o => verifica(!(c.x0 < o.x1 - 0.5 && o.x0 < c.x1 - 0.5 && c.y0 < o.y1 - 0.5 && o.y0 < c.y1 - 0.5),
      `${ctx}: se enciman «${c.t}» y «${o.t}»`));
    cajas.push(c);
  }
}

// ¿El punto está dentro del cuadrilátero (convexo)?
function dentroDe(p, q) {
  let signo = 0;
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    const v = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.abs(v) < 50) return false;          // en el borde no cuenta
    if (signo && Math.sign(v) !== signo) return false;
    signo = Math.sign(v);
  }
  return true;
}

// Orden de dibujo: comprobado con la cuenta del encargo, no con la de armado.js
function revisaOrden(piezas, s, inv, ctx) {
  const svg = Armado.iso(piezas, { lado: s, invertido: inv });
  const orden = [...svg.matchAll(/data-pieza="([^"]*)"/g)].map(m => m[1]);
  verifica(orden.length === piezas.length, `${ctx}: dibuja ${orden.length} de ${piezas.length} cajas`);
  const a = Math.PI / 6, b = 25 * Math.PI / 180;
  const ver = (x, y, z) => [x * Math.cos(a) - s * y * Math.sin(a), -(z * Math.cos(b) + (s * x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b))];
  const cajas = piezas.map(p => {
    const [x, y, z] = p.pos, [dx, dy, dz] = p.dim;
    const y0 = inv ? -y - dy : y, z0 = inv ? -z - dz : z, y1 = y0 + dy, z1 = z0 + dz, x1 = x + dx, xc = s > 0 ? x : x1;
    const c = { n: p.nombre, x0: x, x1, y0, y1, z0, z1, pts: [] };
    c.caras = [[ver(x, y0, z1), ver(x1, y0, z1), ver(x1, y1, z1), ver(x, y1, z1)],
      [ver(x, y0, z0), ver(x1, y0, z0), ver(x1, y0, z1), ver(x, y0, z1)],
      [ver(xc, y0, z0), ver(xc, y1, z0), ver(xc, y1, z1), ver(xc, y0, z1)]];
    const pasos = [0.02, 0.15, 0.3, 0.5, 0.7, 0.85, 0.98];
    pasos.forEach(i => pasos.forEach(j => c.pts.push(ver(x + dx * i, y0 + dy * j, z1), ver(x + dx * i, y0, z0 + dz * j), ver(xc, y0 + dy * i, z0 + dz * j))));
    return c;
  });
  const atras = (p, q) => p.y0 >= q.y1 - 0.6 || p.z1 <= q.z0 + 0.6 || (s > 0 ? p.x0 >= q.x1 - 0.6 : p.x1 <= q.x0 + 0.6);
  let pares = 0;
  cajas.forEach(p => cajas.forEach(q => {
    if (p === q || !atras(p, q) || atras(q, p)) return;
    if (!p.pts.some(m => q.caras.some(cara => dentroDe(m, cara)))) return;
    pares++;
    verifica(orden.indexOf(p.n) < orden.indexOf(q.n), `${ctx}: «${p.n}» está detrás de «${q.n}» y se dibuja después`);
  }));
  return pares;
}

let pares = 0, dibujos = 0;
for (const [nombre, receta] of Object.entries(RECETAS)) {
  const d = MotorMetal.despiece(receta);
  const P = Armado.pasos(receta, "Negro", d);
  const todos = P.preparar.concat(P.armar);
  const L = Boolean(receta.brazo);

  // 1. Piezas
  const usadas = new Set(todos.flatMap(p => p.piezas));
  d.piezas.forEach(p => verifica(usadas.has(p.nombre), `${nombre}: la pieza «${p.nombre}» no está en ningún paso`));
  usadas.forEach(n => verifica(d.piezas.some(p => p.nombre === n), `${nombre}: un paso nombra «${n}», que no existe`));

  // 2. Cantidades
  const suma = {};
  todos.forEach(p => Object.entries(p.usa).forEach(([c, n]) => { suma[c] = (suma[c] || 0) + n; }));
  Object.keys(Object.assign({}, d.compras, suma)).forEach(c =>
    verifica(Math.abs((suma[c] || 0) - (d.compras[c] || 0)) < 1e-9, `${nombre}: ${c} usa ${suma[c]} y se compra ${d.compras[c]}`));

  // 3. Contenido y textos
  todos.forEach(p => {
    ["id", "titulo", "donde", "queda"].forEach(k => verifica(typeof p[k] === "string" && p[k].length > 2, `${nombre}/${p.id}: falta ${k}`));
    ["agarra", "como", "mal", "dibujos"].forEach(k => verifica(Array.isArray(p[k]) && p[k].length > 0, `${nombre}/${p.id}: ${k} vacío`));
    verifica(typeof p.ayuda === "boolean", `${nombre}/${p.id}: ayuda no es sí o no`);
  });
  // Lector que no sabe del tema (26-12): se protege antes de empezar, y nada se usa sin tenerlo en «Qué agarras»
  todos.forEach(p => {
    const tiene = t => p.agarra.some(a => t.test(a.texto)), dice = t => p.como.concat(p.cuidado || "").some(x => t.test(x));
    [[/taladro/i, /lentes/i], [/taladro/i, /taladro/i], [/brocha/i, /diluyente/i], [/guantes/i, /guantes/i]].forEach(([si, pide]) =>
      verifica(!dice(si) || tiene(pide), `${nombre}/${p.id}: habla de ${si} y no hace agarrar ${pide}`));
  });
  verifica(new Set(todos.map(p => p.id)).size === todos.length, `${nombre}: hay id repetidos`);
  textos(P, []).forEach(t => {
    verifica(!PROHIBIDO.test(t), `${nombre}: texto no permitido «${t}»`);
    verifica(!VOSEO.test(t), `${nombre}: voseo en «${t}»`);
    // 4. Sin parte corta
    if (!L) verifica(!/parte corta|repisa|perno/i.test(t), `${nombre}: sin parte corta y dice «${t}»`);
  });

  // 5. Orden
  const esperado = ["patas", "en-su-lugar", L && "unir", "nivelar", L && "repisa", receta.bandeja && "regleta", "tapa",
    L && "tapa-corta", receta.pasacables.cantidad && "aros", "no-baila", "cables"].filter(Boolean);
  verifica(P.armar.map(p => p.id).join() === esperado.join(), `${nombre}: orden de armar ${P.armar.map(p => p.id)}`);
  const prep = ["lugar", "tablas", "marco", L && "prueba-union", "pintar", "tapones", "guias-tapa", L && "guias-corta", L && "guias-repisa"].filter(Boolean);
  verifica(P.preparar.map(p => p.id).join() === prep.join(), `${nombre}: orden de preparar ${P.preparar.map(p => p.id)}`);

  // Los agujeros de los cables se ven en todo dibujo que muestre las tapas, y cada número lleva a su punto (crítico, 26-12)
  const huecos = id => (todos.find(p => p.id === id).dibujos[0].svg.match(/class="iso-hoyo"/g) || []).length;
  const enTapa = d.perforaciones.filter(h => h.diametro >= 20 && d.piezas.some(p => p.nombre === h.pieza && !/^Brazo/.test(p.nombre))).length;
  if (receta.pasacables.cantidad) ["tablas", "guias-tapa", "tapa", "aros"].forEach(id =>
    verifica(huecos(id) >= enTapa, `${nombre}/${id}: dibuja ${huecos(id)} agujeros de cables y la tapa tiene ${enTapa}`));
  [["guias-tapa", "tapa"], L && ["guias-corta", "tapa-corta"]].filter(Boolean).forEach(([id, donde]) => {
    const p = todos.find(x => x.id === id), n = (p.dibujos[0].svg.match(/class="iso-marca"/g) || []).length;
    const van = todos.find(x => x.id === donde).usa["H-22"];
    verifica(n === van, `${nombre}/${id}: marca ${n} puntos y van ${van} tornillos`);
  });

  // Herrajes (26-12): sin tuerca metida en la madera; cada tornillo lleva su arandela y ninguno asoma
  textos(P, []).forEach(t => verifica(!/inserto|allen|broca de 8 mm para madera|\bM6\b/i.test(t), `${nombre}: herraje viejo en «${t}»`));
  const LARGOS = { "H-23": 30, "H-33": 16 };
  todos.filter(p => p.usa["H-23"] || p.usa["H-33"]).forEach(p => {
    const espesor = /^tapa/.test(p.id) ? d.espesorTapa : 18;
    Object.keys(LARGOS).filter(c => p.usa[c]).forEach(c => {
      verifica(LARGOS[c] - 3 - 1 < espesor, `${nombre}/${p.id}: el tornillo de ${LARGOS[c]} mm asoma en ${espesor} mm`);
      verifica(p.usa[c] === p.usa["H-22"], `${nombre}/${p.id}: no hay una arandela por tornillo`);
      verifica(p.agarra.some(a => a.texto.includes(`5 × ${LARGOS[c]} mm`)), `${nombre}/${p.id}: no hace agarrar el tornillo de ${LARGOS[c]}`);
    });
    verifica(p.como.some(t => /arandela quede firme/.test(t)), `${nombre}/${p.id}: no dice cuándo parar de atornillar`);
  });
  verifica((d.compras["H-34"] || 0) === (L ? 4 : 0), `${nombre}: casquillos ${d.compras["H-34"]}`);
  verifica(d.compras["H-35"] === d.compras["H-24"], `${nombre}: tapas de pata y patas no coinciden`);
  verifica((todos.find(p => p.id === "marco").dibujos[0].svg.match(/class="iso-marca"/g) || []).length === d.compras["H-21"], `${nombre}: puntos de plaquitas`);

  // Dibujos que pidió el crítico (26-12): la burbuja, los cables hasta la regleta, las plaquitas tapadas y los colores elegidos
  const svgs = id => (id === "terminado" ? P.terminado : todos.find(p => p.id === id)).dibujos.map(x => x.svg).join("");
  verifica(/burbuja/.test(svgs("nivelar")), `${nombre}: falta el dibujo de la burbuja`);
  if (receta.bandeja) verifica((svgs("cables").match(/iso-cable/g) || []).length === 1 + receta.pasacables.cantidad + (L ? 1 : 0) + (L && receta.pasacables.cantidad ? d.perforaciones.filter(h => h.diametro >= 20).length - receta.pasacables.cantidad : 0),
    `${nombre}: no están todos los cables hasta la regleta`);
  if (L) verifica(/iso-tapada/.test(svgs("guias-corta")), `${nombre}: no se marcan las plaquitas tapadas`);
  verifica(/iso-tabla/.test(svgs("terminado")) && /iso-metal/.test(svgs("terminado")), `${nombre}: Terminado sin los colores elegidos`);

  // 6. Tapones
  const dibujoTap = P.preparar.find(p => p.id === "tapones").dibujos[0].svg;
  const circulos = (dibujoTap.match(/<circle /g) || []).length;
  verifica(circulos === d.compras["H-25"], `${nombre}: ${circulos} puntos de tapón y se compran ${d.compras["H-25"]}`);
  Armado.tapones(d).forEach(p => verifica(Math.abs(p[1] - 20) > 0.5, `${nombre}: un tapón en el lado de la unión`));

  // 7. Dibujos y orden de las cajas
  todos.concat([Object.assign({ id: "terminado" }, P.terminado)]).forEach(p => p.dibujos.forEach((x, i) => {
    dibujos++;
    revisaSvg(x.svg, `${nombre}/${p.id}/${i}`);
  }));
  verifica(P.terminado.frase && P.terminado.revision.length >= 5 && P.terminado.dure.length === 4, `${nombre}: terminado incompleto`);
  const sinCorta = d.piezas.filter(p => !/^Brazo/.test(p.nombre));
  for (const s of [1, -1]) for (const inv of [false, true]) {
    pares += revisaOrden(d.piezas, s, inv, `${nombre} s=${s}${inv ? " invertido" : ""}`);
    pares += revisaOrden(sinCorta, s, inv, `${nombre} sin parte corta s=${s}${inv ? " invertido" : ""}`);
  }

  // Sin espejar: más x queda más a la derecha, con los dos lados y boca abajo
  for (const s of [1, -1]) for (const inv of [false, true]) {
    const svg = Armado.iso(d.piezas, { lado: s, invertido: inv, puntos: [{ pos: [0, 0, 0], n: "1" }, { pos: [900, 0, 0], n: "2" }] });
    const xs = [...svg.matchAll(/<circle [^>]*cx="([^"]*)"/g)].map(m => Number(m[1]));
    verifica(xs.length === 2 && xs[1] > xs[0], `${nombre}: el dibujo sale espejado (s=${s}, invertido=${inv})`);
  }
}

const pantalla = require("fs").readFileSync(path.join(app, "armado_pantalla.js"), "utf8");
verifica(pantalla.indexOf("armado-cuidado") > 0 && pantalla.indexOf("armado-cuidado") < pantalla.indexOf('seccion("Cómo se hace"'),
  "el aviso de cuidado sale después de «Cómo se hace»: se lee tarde");

if (fallos.length) {
  fallos.slice(0, 40).forEach(f => console.log("FALLO: " + f));
  console.log(`FALLAN ${fallos.length} comprobaciones de test_armado.js`);
  process.exitCode = 1;
} else {
  console.log(`OK test_armado.js: ${Object.keys(RECETAS).length} recetas, ${dibujos} dibujos, ${pares} pares de orden, todas las comprobaciones pasan`);
}
