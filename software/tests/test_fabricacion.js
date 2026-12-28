/* Fabricación completa de los dos estilos con todas las combinaciones de extras.
   Uso: node software/tests/test_fabricacion.js [--tabla]
   piezas dibujadas = compradas = en la hoja = en los pasos; nada choca ni flota; las barras de 6 m alcanzan;
   la melamina entra en una placa. */
"use strict";
const path = require("path");
const app = path.join(__dirname, "..", "app");
const MotorMetal = require(path.join(app, "motor_metal.js"));
const EstiloX = require(path.join(app, "estilo_x.js"));
const Fabricacion = require(path.join(app, "fabricacion.js"));
const Compras = require(path.join(app, "compras.js"));
const Armado = require(path.join(app, "armado.js"));
const Pasos3D = require(path.join(app, "pasos3d.js"));

let comprobaciones = 0;
const fallos = new Set(), avisos = new Set();
const ok = (c, m) => { comprobaciones++; if (!c) fallos.add(m); };

const receta = lado => ({
  dimensiones: { ancho: +process.env.MUEBLE_ANCHO || 2000, profundidad: +process.env.MUEBLE_FONDO || 800, alto: 750 }, tapa: { tipo: "doble_18" }, material: { color: "Roble" },
  pasacables: { cantidad: lado ? 3 : 2, diametro: 60 }, bandeja: true,
  brazo: lado ? { lado, largo: 1200, fondo: 600 } : null,
});
const EXTRAS = ["estante", "elevador", "led", "repisaPared"];
const combos = [];
for (const estiloX of [false, true]) {
  for (let m = 0; m < 16; m++) combos.push({ estiloX, ...Object.fromEntries(EXTRAS.map((k, i) => [k, Boolean(m & (1 << i))])) });
}
// En 100 cm la página no ofrece el estante de la CPU (no quedaría lugar para las rodillas)
if (+process.env.MUEBLE_ANCHO < 1200) combos.splice(0, combos.length, ...combos.filter(x => !x.estante));

const E = 0.5;
const seMeten = (a, b) => [0, 1, 2].every(i => a.pos[i] + E < b.pos[i] + b.dim[i] && b.pos[i] + E < a.pos[i] + a.dim[i]);
const seTocan = (a, b) => [0, 1, 2].every(i => a.pos[i] <= b.pos[i] + b.dim[i] + E && b.pos[i] <= a.pos[i] + a.dim[i] + E);
function diagonalEntra(g, c) {
  const [a, b] = g.puntos, r = g.grosor / 2;
  for (let k = 0; k <= 200; k++) {
    const q = a.map((v, i) => v + (b[i] - v) * k / 200);
    if ([0, 1, 2].every(i => q[i] + r > c.pos[i] + E && q[i] - r < c.pos[i] + c.dim[i] - E)) return true;
  }
  return false;
}
const PROHIBIDO = /undefined|\bNaN\b|\bnull\b|\[object|brazo|grommet/i, EN_PASOS = /oreja|larguero|inserto|allen|broca de 8 mm para madera|\bM6\b/i;
const VOSEO = /(^|[^a-záéíóúñ])(vos|llevá|poné|apretá|meté|sacá|mirá|medí|usá|dejá|pegá|cortá|tenés|podés|querés|necesitás)(?![a-záéíóúñ])/i;
function textos(v, out) {
  if (typeof v === "string") { if (!v.startsWith("<svg")) out.push(v); else ok(!/NaN|Infinity|undefined/.test(v), "SVG con coordenadas no válidas"); }
  else if (Array.isArray(v)) v.forEach(x => textos(x, out));
  else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => { if (!["piezas", "usa", "id", "codigo", "cubre", "tipo"].includes(k)) textos(x, out); });
  return out;
}
const suma = a => a.reduce((s, x) => s + x, 0);
const igual = (a, b) => a.slice().sort().join("|") === b.slice().sort().join("|");

function revisar(etq, r, ex) {
  const base = MotorMetal.despiece(r);
  const antes = JSON.stringify(base);
  const d = Fabricacion.despiece(r, ex);
  ok(JSON.stringify(MotorMetal.despiece(r)) === antes, `${etq}: cambió el motor`);
  const nada = !ex.estiloX && EXTRAS.every(k => !ex[k]);

  // 1. Dibujadas = compradas
  const elegido = ex.estiloX || EXTRAS.some(k => ex[k]);
  const lista = elegido ? EstiloX.piezas(r, base, ex) : base.piezas;
  const dibujadas = lista.filter(p => !p.cosa && p.material !== "goma").map(p => p.nombre);
  ok(igual(dibujadas, d.piezas.map(p => p.nombre)), `${etq}: lo dibujado no es lo que se compra`);
  ok(new Set(dibujadas).size === dibujadas.length, `${etq}: hay nombres de pieza repetidos`);
  if (nada) {
    ok(JSON.stringify(d.compras) === JSON.stringify(base.compras), `${etq}: cambiaron las cantidades del sencillo`);
    ok(JSON.stringify(d.piezas) === JSON.stringify(base.piezas), `${etq}: cambiaron las piezas del sencillo`);
  }

  // 1b. Entran la mano y la herramienta (revisión del 27-12)
  const seCruzan = (a, b, k) => a.pos[k] < b.pos[k] + b.dim[k] && b.pos[k] < a.pos[k] + a.dim[k];
  const bandeja = d.piezas.find(p => p.nombre === "Bandeja de cables");
  if (bandeja) d.piezas.filter(p => /^Oreja/.test(p.nombre)).forEach(o =>
    ok(!(seCruzan(o, bandeja, 0) && seCruzan(o, bandeja, 1)), `${etq}: ${o.nombre} queda sobre la bandeja y no entra el destornillador`));
  const esc = d.piezas.filter(p => /^Elevador: escuadra/.test(p.nombre));
  esc.forEach((a, i) => esc.slice(i + 1).forEach(b => ok(a.pos[1] !== b.pos[1] || a.pos[2] !== b.pos[2] || Math.abs(b.pos[0] - a.pos[0] - a.dim[0] - 18) > 1,
    `${etq}: ${a.nombre} y ${b.nombre} quedan frente a frente y sus tornillos chocan`)));
  // El taladro llega de frente a cada pestaña: 250 mm libres delante, con 25 mm alrededor del tornillo
  d.piezas.filter(p => /^Malla: pestaña/.test(p.nombre)).forEach(q => {
    const x = q.pos[0] + q.dim[0] / 2, z = q.pos[2] + (q.dim[2] > 100 ? q.dim[2] - 10 : 10);
    const paso = { pos: [x - 25, q.pos[1] - 250, z - 25], dim: [50, 250, 50] };
    ok(q.dim[1] === 3, `${etq}: ${q.nombre} no mira hacia adelante`);
    d.piezas.filter(p => p !== q && p.pos && !p.diagonal && !/^(Tapa|Brazo: tapa|Elevador|Oreja)/.test(p.nombre) && p.extra !== "malla").forEach(p =>
      ok(!([0, 1, 2].every(k => seCruzan(paso, p, k))), `${etq}: ${p.nombre} estorba al taladro en ${q.nombre}`));
  });

  // 2. Nada choca ni flota
  const cajas = lista.filter(p => p.pos), diagonales = lista.filter(p => p.puntos);
  const deSiempre = p => base.piezas.some(o => o.nombre === p.nombre && String(o.pos) === String(p.pos) && String(o.dim) === String(p.dim));
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    const a = cajas[i], b = cajas[j];
    if (a.cosa && b.cosa) continue;
    if (deSiempre(a) && deSiempre(b)) continue;
    ok(!seMeten(a, b), `${etq}: «${a.nombre}» se mete en «${b.nombre}»`);
  }
  diagonales.forEach(g => cajas.filter(c => c.marco !== g.marco).forEach(c => ok(!diagonalEntra(g, c), `${etq}: «${g.nombre}» se mete en «${c.nombre}»`)));
  diagonales.forEach((g, i) => diagonales.slice(i + 1).filter(h => h.marco === g.marco && !/X entera/.test(g.nombre + h.nombre))
    .forEach(h => ok(Math.hypot(...[0, 1, 2].map(k => g.puntos[1][k] - h.puntos[0][k])) > 15, `${etq}: las dos mitades de la X se pisan`)));
  const fisicas = cajas.filter(p => !p.cosa || p.nombre === "CPU");
  const apoyadas = new Set(fisicas.filter(p => p.pos[2] === 0 || /[Pp]ata/.test(p.nombre)));
  // La repisa de pared se apoya en la pared
  fisicas.filter(p => /^Repisa de pared/.test(p.nombre)).forEach(p => apoyadas.add(p));
  for (const p of apoyadas) fisicas.forEach(q => { if (!apoyadas.has(q) && (seTocan(p, q) || (q.material === "luz" && !ex.elevador))) apoyadas.add(q); });
  fisicas.forEach(p => ok(apoyadas.has(p), `${etq}: «${p.nombre}» flota`));
  // Cada punta de diagonal llega a su marco; las mitades, además, a la barra entera
  diagonales.forEach(g => g.puntos.forEach(q => {
    const alMarco = cajas.some(c => c.marco === g.marco && [0, 1, 2].every(i => q[i] >= c.pos[i] - E && q[i] <= c.pos[i] + c.dim[i] + E));
    const [u, v] = diagonales.find(h => h.marco === g.marco && /X entera/.test(h.nombre)).puntos;
    const w = [0, 1, 2].map(i => v[i] - u[i]), k = suma(w.map((x, i) => x * (q[i] - u[i]))) / suma(w.map(x => x * x));
    const aLaEntera = /X mitad/.test(g.nombre) && Math.hypot(...[0, 1, 2].map(i => u[i] + w[i] * k - q[i])) <= g.grosor / 2 + 0.5;
    ok(alMarco || aLaEntera, `${etq}: punta de «${g.nombre}» suelta`);
  }));
  if (ex.estante) {
    const tubos = d.piezas.filter(p => p.material.startsWith("Tubo"));
    const cortas = tubos.filter(p => /^Estante: pata corta/.test(p.nombre));
    ok(cortas.length === 2 && cortas.every(p => p.pos[2] === MotorMetal.BASE_TUBO), `${etq}: el estante no tiene 2 patas cortas al piso`);
    const soldadas = tubos.filter(p => /^Estante: barra de (adelante|atrás)/.test(p.nombre));
    ok(soldadas.every(b => tubos.some(p => /(Pata|pata de)/.test(p.nombre) && !/^Estante/.test(p.nombre) && seTocan(b, p))), `${etq}: el marco del estante no toca las patas`);
    const u = EstiloX.piezas(r, base, ex);
    ok(EstiloX.rodillas(r, u).ancho >= 700 && EstiloX.aireSobreCPU(u) >= 80, `${etq}: rodillas o aire de la CPU`);
  }
  // Todas las patas apoyan al mismo alto y el total sigue en 75 cm
  d.piezas.filter(p => !p.diagonal && p.material.startsWith("Tubo") && /[Pp]ata/.test(p.nombre))
    .forEach(p => ok(p.pos[2] === MotorMetal.BASE_TUBO, `${etq}: «${p.nombre}» empieza a ${p.pos[2]} mm del piso`));
  ok(MotorMetal.BASE_TUBO === 18 && MotorMetal.BASE_TUBO === MotorMetal.ALTO_NIVELADOR + MotorMetal.TAPA_PATA, `${etq}: la pata no suma 18 mm`);
  ok(Math.max(...d.piezas.filter(p => /^Melamina/.test(p.material) && !p.extra).map(p => p.pos[2] + p.dim[2])) === 750, `${etq}: la tapa no queda a 75 cm`);

  // 3. Compradas = en la hoja
  const H = Compras.hojas(r, "Negro", d);
  const renglones = [];
  ["maderera", "ferreteria", "soldador"].forEach(h => H[h].grupos.forEach(g => g.renglones.forEach(x => renglones.push(x))));
  Object.entries(d.compras).forEach(([c, n]) => {
    const rs = renglones.filter(x => x.codigo === c);
    if (c === "H-09") ok(Math.abs(suma(rs.map(x => x.cantidad)) - n) <= 0.2001, `${etq}: canto ${suma(rs.map(x => x.cantidad))} y van ${n}`);
    else ok(rs.length === 1 && rs[0].cantidad === n, `${etq}: ${c} no está una vez con ${n} en las hojas (${rs.map(x => x.cantidad)})`);
  });
  renglones.filter(x => x.codigo && /^[A-Z]-\d/.test(x.codigo)).forEach(x => ok(x.codigo in d.compras, `${etq}: ${x.codigo} en la hoja y no en la compra`));
  const cubiertas = new Set([].concat(H.cubre.cortes, H.cubre.tubos, H.cubre.soldador, H.cubre.ferreteria));
  d.piezas.forEach(p => ok(cubiertas.has(p.nombre), `${etq}: «${p.nombre}» no está en ninguna hoja`));

  // 4. Barras de 6 m: se vuelve a acomodar cada tipo de tubo
  const grupos = Compras.tubos(d);
  ok(grupos.length <= 26, `${etq}: faltan letras para los tubos`);
  ok(suma(grupos.map(g => g.cantidad)) === d.piezas.filter(p => p.material.startsWith("Tubo")).length, `${etq}: tabla de tubos incompleta`);
  for (const [tipo, t] of Object.entries(d.tubos)) {
    const cortes = [];
    grupos.filter(g => g.tipo === tipo).forEach(g => { for (let i = 0; i < g.cantidad; i++) cortes.push(g.largo); });
    const barras = [];
    cortes.sort((a, b) => b - a).forEach(l => {
      let b = barras.find(x => suma(x) + 3 * x.length + l + 3 <= 6000);
      if (!b) barras.push(b = []);
      b.push(l);
    });
    ok(barras.length === t.barras && d.compras[Fabricacion.TUBOS[tipo].codigo] === t.barras && cortes.every(l => l + 3 <= 6000),
      `${etq}: barras de ${tipo}: ${barras.length} contra ${t.barras}`);
  }

  // 5. Melamina en una placa (cada capa en la suya), sin encimarse ni girar
  for (const capa of ["visible", "oculta"]) {
    const rects = Compras.planoPlaca(d, capa);
    ok(rects.every(q => !q.fuera), `${etq}: no entra en una placa (${capa}): ${rects.filter(q => q.fuera).map(q => q.pieza)}`);
    rects.forEach((a, i) => rects.slice(i + 1).forEach(b =>
      ok(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${etq}: tablas encimadas`)));
  }
  ok(Compras.cortes(d, "x").length === d.piezas.filter(p => /^(Melamina|Aglomerado)/.test(p.material)).length, `${etq}: falta un corte de tabla`);

  // 6. Compradas = en los pasos
  const P = Armado.pasos(r, "Negro", d);
  const todos = P.preparar.concat(P.armar);
  const usadas = new Set(todos.flatMap(p => p.piezas));
  d.piezas.forEach(p => ok(usadas.has(p.nombre), `${etq}: «${p.nombre}» no está en ningún paso`));
  usadas.forEach(n => ok(d.piezas.some(p => p.nombre === n), `${etq}: un paso nombra «${n}», que no existe`));
  const usa = {};
  todos.forEach(p => Object.entries(p.usa).forEach(([c, n]) => { usa[c] = (usa[c] || 0) + n; }));
  Object.keys({ ...d.compras, ...usa }).forEach(c => ok(Math.abs((usa[c] || 0) - (d.compras[c] || 0)) < 1e-9, `${etq}: los pasos usan ${usa[c]} de ${c} y se compran ${d.compras[c]}`));
  ok(new Set(todos.map(p => p.id)).size === todos.length, `${etq}: pasos repetidos`);
  // Herrajes: ningún tornillo asoma (largo − 3 de plaquita − 1 de arandela < espesor de la tabla)
  const LARGOS = { "H-23": 30, "H-33": 16 };
  d.perforaciones.filter(h => h.diametro === 3).forEach(h => {
    const tabla = d.piezas.find(p => p.nombre === h.pieza);
    const espesor = /^Tapa/.test(h.pieza) || /^Brazo: tapa/.test(h.pieza) ? d.espesorTapa : tabla.dim[2];
    ok((espesor >= 36 ? LARGOS["H-23"] : LARGOS["H-33"]) - 3 - 1 < espesor, `${etq}: un tornillo asoma en ${h.pieza}`);
  });
  ok((d.compras["H-23"] || 0) + (d.compras["H-33"] || 0) === d.compras["H-21"] && d.compras["H-22"] === d.compras["H-21"], `${etq}: tornillos o arandelas no calzan con las plaquitas`);
  ok((d.compras["H-34"] || 0) === (r.brazo ? 4 : 0), `${etq}: casquillos ${d.compras["H-34"]}`);
  ok(d.compras["H-35"] === d.compras["H-24"], `${etq}: tapas de pata ${d.compras["H-35"]} y patas ${d.compras["H-24"]}`);
  // 28-12: toda broca que pide un paso está en la lista de compras, y todo tornillo a tabla tiene su guía
  const comprable = JSON.stringify(H);
  (JSON.stringify(todos).match(/Broca de [\d,]+ mm para (madera|pared)/g) || []).forEach(b => ok(comprable.includes(b), `${etq}: el paso pide «${b}» y no se compra`));
  todos.filter(p => p.usa["E-02"] || p.usa["R-02"]).forEach(p => ok(/broca de 2,5 mm/i.test(JSON.stringify(p)), `${etq}: ${p.id} atornilla sin decir la guía`));
  const ids = todos.map(p => p.id);
  [["estante", ["estante", "guias-estante"]], ["elevador", ["armar-elevador", "elevador"]], ["led", ["led"]], ["repisaPared", ["repisa-pared"]], ["estiloX", ["malla"]]]
    .forEach(([k, l]) => l.forEach(id => ok(ids.includes(id) === Boolean(ex[k]), `${etq}: paso ${id} mal puesto`)));
  const antesDe = (a, b) => !ids.includes(a) || !ids.includes(b) || ids.indexOf(a) < ids.indexOf(b);
  ok(antesDe("repisa-pared", "en-su-lugar"), `${etq}: la repisa de pared se cuelga con el escritorio estorbando`);
  ok(antesDe("led", ex.elevador ? "elevador" : "tapa"), `${etq}: la luz se pega cuando ya no se llega`);
  textos(P, []).forEach(t => ok(!EN_PASOS.test(t), `${etq}: en los pasos «${t.slice(0, 80)}»`));
  textos([P, H], []).forEach(t => {
    ok(!/inserto|allen|broca de 8 mm para madera|\bM6\b/i.test(t), `${etq}: herraje viejo «${t.slice(0, 80)}»`);
    ok(!PROHIBIDO.test(t), `${etq}: texto no permitido «${t.slice(0, 80)}»`);
    ok(!VOSEO.test(t), `${etq}: voseo «${t.slice(0, 80)}»`);
  });

  // 7. Pasos 3D: usan las mismas piezas
  const g = Pasos3D.guion(d, r);
  const o = g.marco.orden;
  const armados = o.costados.concat(o.largas, o.estante, o.equis, o.cortas);
  ok(igual(armados, d.piezas.filter(p => p.material.startsWith("Tubo") && p.extra !== "malla").map(p => p.nombre)), `${etq}: el 3D del marco no usa los mismos tubos`);
  ok(igual(g.marco.plaquitas.principal.concat(g.marco.plaquitas.corta), d.piezas.filter(p => /^Oreja/.test(p.nombre)).map(p => p.nombre)), `${etq}: plaquitas del 3D`);
  ok(g.marco.soldPlaquitas.length === d.compras["H-21"], `${etq}: hay plaquitas sin soldar en el 3D`);
  ok(g.tapones.puntas.length === d.compras["H-25"] + (d.compras["T-25"] || 0) + (d.compras["T-22"] || 0), `${etq}: tapones del 3D`);
  [["estante", ex.estante], ["elevador", ex.elevador], ["malla", ex.estiloX]].forEach(([id, si]) => {
    ok(Pasos3D.tiene(id, d) === Boolean(si), `${etq}: paso 3D ${id}`);
    if (si) ok(igual(g[id].piezas, d.piezas.filter(p => p.extra === id).map(p => p.nombre)), `${etq}: piezas del 3D ${id}`);
  });
  return d;
}

for (const lado of ["der", "izq", null]) {
  for (const ex of combos) {
    const etq = `${lado || "recto"} ${ex.estiloX ? "X" : "sencillo"}+${EXTRAS.filter(k => ex[k]).join(",") || "sin extras"}`;
    try { revisar(etq, receta(lado), ex); } catch (e) { fallos.add(`${etq}: ${e.stack.split("\n").slice(0, 3).join(" ")}`); }
  }
}

// La alternativa con 40×40: mismas piezas, sin 80×40, sin choques en los tubos
const alt = Fabricacion.despiece(receta("der"), { estiloX: true, estante: true }, 40);
ok(!alt.tubos["80x40"] && !alt.compras["T-80"] && !alt.compras["T-25"], "la alternativa 40×40 todavía pide 80×40");
const tubosAlt = alt.piezas.filter(p => p.material.startsWith("Tubo") && !p.diagonal);
tubosAlt.forEach((a, i) => tubosAlt.slice(i + 1).forEach(b => ok(!seMeten(a, b), `alternativa: «${a.nombre}» se mete en «${b.nombre}»`)));

// Dibujos de la hoja del soldador: ninguna letra encima de otra y ninguna letra de la tabla se queda sin dibujo
for (const lado of ["der", "izq", null]) {
  for (const ex of combos) {
    const etq = `hoja ${lado || "recto"} ${ex.estiloX ? "X" : "sencillo"}+${EXTRAS.filter(k => ex[k]).join(",")}`;
    const d = Fabricacion.despiece(receta(lado), ex);
    const sec = Compras.hojas(receta(lado), "Negro", d).soldador.secciones;
    const dibujadas = new Set();
    sec.find(s => s.id === "marcos").marcos.forEach(m => m.figuras.forEach(f => {
      const c = [...f.svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)].map(q => q.slice(1).map(Number));
      c.forEach((q, i) => c.slice(i + 1).forEach(z => ok(Math.hypot(q[0] - z[0], q[1] - z[1]) >= q[2] * 2, `${etq}: ${m.titulo}, ${f.titulo}: letras encimadas`)));
      [...f.svg.matchAll(/class="letra">([A-Z])</g)].forEach(q => dibujadas.add(q[1]));
    }));
    sec.find(s => s.id === "tubos").filas.forEach(x => ok(dibujadas.has(x[0][0]), `${etq}: la barra ${x[0]} no sale en ningún dibujo (${x[2]})`));
    const textosHoja = sec.find(s => s.id === "marcos").marcos.flatMap(m => m.medidas).join(" ");
    ok(!/(^| )0 mm/.test(textosHoja), `${etq}: medida de 0 mm en el texto`);
  }
}

// Tabla para el informe
if (process.argv.includes("--tabla")) {
  const todos = Object.fromEntries(EXTRAS.map(k => [k, true]));
  for (const [n, x] of [["Sin extras", {}], ["Con todos los extras", todos]]) {
    const c = Fabricacion.comparar(receta("der"), x);
    for (const [e, q] of Object.entries({ Sencillo: c.sencillo, X: c.x })) {
      const t = Object.entries(q.tubos).map(([k, v]) => `${k} ${v.metros} m/${v.barras} b`).join(", ");
      const placas = 1 + (Compras.planoPlaca(q.d, "oculta").length ? 1 : 0);
      console.log(`${n} | ${e} | ${t} | ${q.kg} kg | ${q.piezas} tubos, ${q.plaquitas} plaquitas, ${q.uniones} uniones, ${q.d.piezas.length} piezas | ${placas} placas`);
    }
  }
}

[...avisos].forEach(a => console.log("AVISO: " + a));
if (fallos.size) {
  console.log(`FALLA test_fabricacion.js: ${fallos.size}`);
  [...fallos].slice(0, 30).forEach(f => console.log("  - " + f));
  process.exit(1);
}
console.log(`OK test_fabricacion.js (${receta(null).dimensiones.ancho}×${receta(null).dimensiones.profundidad}): ${combos.length * 3} combinaciones, ${comprobaciones} comprobaciones pasan`);
