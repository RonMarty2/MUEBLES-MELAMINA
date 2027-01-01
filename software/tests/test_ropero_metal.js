const path = require("path");
const RoperoMetal = require(path.join(__dirname, "..", "app", "ropero_metal.js"));

const ANCHOS = [2400, 1800, 1500, 1200, 900, 800];
const FONDO = 600;
const ALTOS = [2100, 1980, 1870];
const TOL = 0.5;

const fallas = [];
let comprobaciones = 0;

function check(cond, msg) {
  comprobaciones++;
  if (!cond) fallas.push(msg);
}

function seSolapan(a, b, tol = TOL) {
  for (let i = 0; i < 3; i++) {
    const minA = a.pos[i], maxA = a.pos[i] + a.dim[i];
    const minB = b.pos[i], maxB = b.pos[i] + b.dim[i];
    if (Math.min(maxA, maxB) - Math.max(minA, minB) <= tol) return false;
  }
  return true;
}

function seTocan(a, b, tol = TOL) {
  for (let i = 0; i < 3; i++) {
    const minA = a.pos[i], maxA = a.pos[i] + a.dim[i];
    const minB = b.pos[i], maxB = b.pos[i] + b.dim[i];
    if (Math.max(minA, minB) - Math.min(maxA, maxB) > tol) return false;
  }
  return true;
}

function esSolapePermitido(a, b) {
  const [x, y] = [a.id, b.id].sort();
  // Cazoleta entra 13 mm dentro de su puerta
  let m;
  if ((m = x.match(/^cazoletaIzq_(\d+)_\d+$/)) && y === `puerta_${m[1]}_1`) return true;
  if ((m = x.match(/^cazoletaDer_(\d+)_\d+$/)) && y === `puerta_${m[1]}_2`) return true;

  // Pernos M8×90 atraviesan los dos postes pegados y el hueco Ø35 de los costados del medio
  const [perno, otra] = x.startsWith("perno_") ? [x, y] : [y, x];   // el orden alfabético cambia según la pieza
  if (perno.startsWith("perno_adelante_") && ["poste_1_2", "poste_2_1", "costado_1_2", "costado_2_1"].includes(otra)) return true;
  if (perno.startsWith("perno_atrás_") && ["poste_1_4", "poste_2_3", "costado_1_2", "costado_2_1"].includes(otra)) return true;

  // Tapón 40×40 entra en la punta superior de su poste
  if ((m = x.match(/^poste_(\d+_\d+)$/)) && y === `tapon40_${m[1]}`) return true;

  // Tapón 20×20 entra en las puntas de su barra
  if ((m = x.match(/^barra_(\d+)$/)) && (y === `tapon20_${m[1]}_1` || y === `tapon20_${m[1]}_2`)) return true;

  // Dos alas del mismo ángulo a la pared
  if ((m = x.match(/^anguloParedH_(\d+_\d+)$/)) && y === `anguloParedV_${m[1]}`) return true;

  return false;
}

function verificarColisiones(piezas) {
  const errores = [];
  for (let i = 0; i < piezas.length; i++) {
    for (let j = i + 1; j < piezas.length; j++) {
      const a = piezas[i], b = piezas[j];
      if (seSolapan(a, b) && !esSolapePermitido(a, b)) {
        errores.push(`Colisión entre ${a.id} y ${b.id}`);
      }
    }
  }
  return errores;
}

function verificarConectividad(piezas, fondo) {
  const n = piezas.length;
  const adj = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = piezas[i], b = piezas[j];
      const esBisagraPar =
        (a.id.startsWith("cazoleta") && b.id.startsWith("baseBisagra") && a.id.replace("cazoleta", "") === b.id.replace("baseBisagra", "")) ||
        (b.id.startsWith("cazoleta") && a.id.startsWith("baseBisagra") && b.id.replace("cazoleta", "") === a.id.replace("baseBisagra", ""));
      if (seTocan(a, b, TOL) || esBisagraPar) {
        adj[i].push(j);
        adj[j].push(i);
      }
    }
  }
  const visitado = new Array(n).fill(false);
  const cola = [];
  for (let i = 0; i < n; i++) {
    const p = piezas[i];
    if (p.pos[2] <= TOL || Math.abs(p.pos[1] + p.dim[1] - fondo) <= TOL) {
      visitado[i] = true;
      cola.push(i);
    }
  }
  while (cola.length > 0) {
    const u = cola.shift();
    for (const v of adj[u]) {
      if (!visitado[v]) {
        visitado[v] = true;
        cola.push(v);
      }
    }
  }
  return piezas.filter((_, i) => !visitado[i]).map(p => p.id);
}

function recolectarTextosVisibles(res) {
  const textos = [];
  const push = (ruta, v) => {
    if (typeof v === "string") textos.push([ruta, v]);
    else if (Array.isArray(v)) v.forEach((x, i) => push(`${ruta}[${i}]`, x));
    else if (v && typeof v === "object") {
      for (const [k, val] of Object.entries(v)) {
        if (k === "clave" || k === "usa" || k === "id") continue;
        push(`${ruta}.${k}`, val);
      }
    }
  };
  push("tubos", res.tubos);
  push("barras", res.barras);
  push("tablas", res.tablas);
  push("compras", res.compras);
  push("marcas", res.marcas);
  push("pasos", res.pasos);
  push("cuentas", res.cuentas);
  push("cargaTexto", res.cargaTexto);
  push("avisos", res.avisos);
  push("faltan", res.faltan);
  return textos;
}

function sinNaNiUndefined(obj, ruta = "") {
  if (obj === undefined) { check(false, `undefined en ${ruta}`); return; }
  if (typeof obj === "number" && Number.isNaN(obj)) { check(false, `NaN en ${ruta}`); return; }
  if (typeof obj === "string") {
    check(!/\bNaN\b|\bundefined\b/.test(obj), `Texto inválido en ${ruta}: ${obj}`);
    return;
  }
  if (Array.isArray(obj)) obj.forEach((v, i) => sinNaNiUndefined(v, `${ruta}[${i}]`));
  else if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) sinNaNiUndefined(v, `${ruta}.${k}`);
  }
}

function verificarBarras(tubos, barras, etiqueta) {
  const porTipo = new Map();
  for (const t of tubos) {
    if (!porTipo.has(t.tubo)) porTipo.set(t.tubo, []);
    for (let i = 0; i < t.cantidad; i++) porTipo.get(t.tubo).push(t.largo);
  }
  for (const b of barras) {
    const largos = (porTipo.get(b.tubo) || []).slice().sort((x, y) => y - x);
    const libres = [];
    for (const l of largos) {
      const idx = libres.findIndex(s => l + 3 <= s);
      if (idx >= 0) libres[idx] -= l + 3;
      else libres.push(6000 - l - 3);
    }
    check(libres.length === b.barras, `${etiqueta}: barras de ${b.tubo} no coinciden`);
    check(libres.every(s => s >= 0), `${etiqueta}: barra de ${b.tubo} excedida`);
  }
}

// 0. Verificar altoMaximo(techo)
check(RoperoMetal.altoMaximo(2400) === 2100, "altoMaximo(2400) debe ser 2100");
check(RoperoMetal.altoMaximo(2100) === 1980, "altoMaximo(2100) debe ser 1980");
check(RoperoMetal.altoMaximo(2000) === 1870, "altoMaximo(2000) debe ser 1870");
check(RoperoMetal.altoMaximo(1800) === 1800, "altoMaximo(1800) debe ser 1800");

// Casos del pedido: 6 anchos × 3 altos = 18 casos
for (const ancho of ANCHOS) {
  for (const alto of ALTOS) {
    const etiq = `${ancho}×${alto}`;
    const res = RoperoMetal.despiece({ ancho, fondo: FONDO, alto });
    sinNaNiUndefined(res, etiq);

    // 1. Sin colisiones y dentro de límites
    const cols = verificarColisiones(res.piezas);
    check(cols.length === 0, `${etiq}: colisiones -> ${cols.join(", ")}`);
    for (const p of res.piezas) {
      check(p.dim.every(d => d > 0), `${etiq}: dim <= 0 en ${p.id}`);
      check(p.pos[0] >= -TOL && p.pos[0] + p.dim[0] <= ancho + TOL, `${etiq}: ${p.id} fuera en X`);
      const yMin = p.id.startsWith("tirador") ? -40 : 0;
      check(p.pos[1] >= yMin - TOL && p.pos[1] + p.dim[1] <= FONDO + TOL, `${etiq}: ${p.id} fuera en Y`);
      const zMax = p.id.startsWith("anguloPared") ? alto + 60 : alto;
      check(p.pos[2] >= -TOL && p.pos[2] + p.dim[2] <= zMax + TOL, `${etiq}: ${p.id} fuera en Z`);
    }

    // 2. Conectividad: ninguna pieza flota
    const flotantes = verificarConectividad(res.piezas, FONDO);
    check(flotantes.length === 0, `${etiq}: piezas flotantes -> ${flotantes.join(", ")}`);

    // 3. Medidas suman exactamente ancho, fondo y alto
    const sinTirNiAng = res.piezas.filter(p => !p.id.startsWith("tirador") && !p.id.startsWith("anguloPared"));
    const minX = Math.min(...sinTirNiAng.map(p => p.pos[0]));
    const maxX = Math.max(...sinTirNiAng.map(p => p.pos[0] + p.dim[0]));
    const minY = Math.min(...sinTirNiAng.map(p => p.pos[1]));
    const maxY = Math.max(...sinTirNiAng.map(p => p.pos[1] + p.dim[1]));
    const minZ = Math.min(...sinTirNiAng.map(p => p.pos[2]));
    const maxZ = Math.max(...sinTirNiAng.map(p => p.pos[2] + p.dim[2]));
    check(Math.round(maxX - minX) === ancho, `${etiq}: suma X`);
    check(Math.round(maxY - minY) === FONDO, `${etiq}: suma Y`);
    check(Math.round(maxZ - minZ) === alto, `${etiq}: suma Z`);

    // 4. Lo dibujado = lo que se corta = lo que se compra (y maderera línea por tabla + planchuela en metros)
    const cntMelDib = res.piezas.filter(p => p.material === "melamina").length;
    const cntMelTab = res.tablas.filter(t => t.espesor === 18).reduce((s, t) => s + t.cantidad, 0);
    const cntFibDib = res.piezas.filter(p => p.material === "fibrofacil").length;
    const cntFibTab = res.tablas.filter(t => t.espesor === 3).reduce((s, t) => s + t.cantidad, 0);
    check(cntMelDib === cntMelTab, `${etiq}: melamina dibujada vs tablas`);
    check(cntFibDib === cntFibTab, `${etiq}: fibrofácil dibujado vs tablas`);

    const madTablas = res.compras.maderera.filter(x => x.clave.startsWith("mad_tabla_"));
    check(madTablas.length === res.tablas.length, `${etiq}: compras.maderera debe tener una línea por tabla`);
    const sumMad = madTablas.reduce((s, x) => s + x.cantidad, 0);
    check(sumMad === cntMelTab + cntFibTab, `${etiq}: suma de compras.maderera vs tablas`);

    const planch = res.compras.soldador.find(x => x.clave === "sol_planchuela");
    check(Boolean(planch && planch.unidad === "m" && planch.cantidad > 0), `${etiq}: planchuela en metros`);

    // Compras <-> Pasos mediante clave y usa, y sin nombres internos ni '_' en textos visibles
    const todasCompras = [...res.compras.maderera, ...res.compras.ferreteria, ...res.compras.soldador];
    const clavesCompra = new Set(todasCompras.map(x => x.clave));
    const clavesUsadas = new Set();
    check(res.pasos.length >= 12 && res.pasos.length <= 16, `${etiq}: cantidad de pasos (${res.pasos.length})`);
    // lo que encontró el revisor aparte del 27-12
    const orden = n => res.pasos.findIndex(p => p.titulo.startsWith(n));
    check(orden("Arrimar") > orden("Atornillar la tapa") && orden("Arrimar") < orden("Colocar y atornillar los costados"), `${etiq}: se ancla antes de los costados y el techo`);
    const cas = res.compras.soldador.find(c => c.clave === "sol_casquillo"), nPer = res.piezas.filter(p => p.id.startsWith("perno_")).length;
    check(cas ? cas.cantidad === nPer * 2 : nPer === 0, `${etiq}: casquillos (${cas && cas.cantidad}) para ${nPer} pernos`);
    check(nPer === 0 || /casquillo/.test(JSON.stringify(res.marcas)), `${etiq}: las marcas no nombran el casquillo`);
    // 28-12: el soldador con la hoja sola soldaba lo que va atornillado, y faltaban las tuercas de las patas
    const tap = res.piezas.filter(p => p.id.startsWith("tapaPata_")).length, tue = res.compras.soldador.find(c => c.clave === "sol_tuerca_pata");
    check(tue && tue.cantidad === tap && tap > 0, `${etiq}: una tuerca M8 por tapa de poste`);
    if (nPer) check(!/1000 y|a 250,/.test(res.marcas.map(m => m.texto).join()) && /232, 982 y/.test(JSON.stringify(res.marcas)), `${etiq}: los agujeros del medio, con una sola medida (desde el tubo)`);
    check(/ángulos de apoyo/.test(res.taller.suelto.join()) && /refuerzo/.test(res.taller.suelto.join()) && !/apoyo|refuerzo/.test(res.taller.suelda.join()), `${etiq}: qué se suelda y qué va suelto`);
    // 28-12: agujeros del soldador, comprobados contra las piezas y los tornillos que se compran
    const mk = t => (res.marcas.find(m => m.pieza.startsWith(t)) || { texto: "" }).texto;
    const nums = t => (t.match(/\d+/g) || []).map(Number);
    for (const l of [460, 500]) {
      const [a1, a2, a3, b1, b2] = nums(new RegExp(`El de ${l} mm: a ([^.]*)\\.`).exec(mk("Ángulos de apoyo"))[1]);
      check(a1 === l - a3 && a2 === l / 2 && b1 === l - b2 && a1 >= 6 && b1 - a1 >= 20 && a2 - b1 >= 20, `${etiq}: agujeros del ángulo de ${l}`);
    }
    const agR = nums(/a ([^:]*) mm de una punta/.exec(mk("Tubos de refuerzo"))[1]), lR = res.piezas.find(p => p.id.startsWith("refPiso_")).dim[0];
    check(agR[0] === 40 && agR[agR.length - 1] === lR - 40 && agR.every((x, i) => !i || x - agR[i - 1] <= 250), `${etiq}: agujeros del refuerzo ${agR}`);
    const nRefs = res.piezas.filter(p => /^ref(Piso|Rep)_/.test(p.id)).length, nAng = res.piezas.filter(p => /^ang(Piso|Rep)_/.test(p.id)).length;
    const n4 = nRefs * agR.length + nAng * 5 + res.piezas.filter(p => /^horquilla_/.test(p.id)).length * 2 + res.piezas.filter(p => /^cazoleta/.test(p.id)).length * 4 + res.piezas.filter(p => /^frenteCajon_/.test(p.id)).length * 12;
    check(res.compras.ferreteria.find(x => x.clave === "fer_tornillo4x16").cantidad === n4, `${etiq}: tornillos 4×16 comprados contra agujeros (${n4})`);
    const ba = res.piezas.find(p => p.id === "barra_1"), hq = res.piezas.find(p => p.id === "horquilla_1_1"), as = res.piezas.find(p => p.id === "horquillaAsiento_1_1"), ar = res.piezas.find(p => p.id === "angRep_1_1_1");
    const [, uMin, uMax, uPared] = /de ([\d,]+) a (\d+) mm por dentro y paredes de (\d+)/.exec(mk("Horquillas")).map(x => +String(x).replace(",", "."));
    check(uMin > ba.dim[1] && uMax + 6 < hq.dim[1] && ba.pos[2] + ba.dim[2] + uPared <= ar.pos[2], `${etiq}: la barra entra desde arriba en la U`);
    check(as.pos[2] + as.dim[2] + uPared < hq.pos[2] + hq.dim[2] - 10 - 4, `${etiq}: la U no tapa los tornillos de la horquilla`);
    // 28-12: las distancias se miden desde el borde de la tabla, que es lo que hay en la mesa
    const co = res.piezas.find(p => p.id === "costado_1_1"), bb = res.piezas.find(p => p.id.startsWith("baseBisagraIzq_")), mc = mk("Costados");
    check(mc.includes(`bases de bisagra de ${bb.pos[1] - co.pos[1]} a ${bb.pos[1] - co.pos[1] + bb.dim[1]} mm`) && !/desde el frente/.test(mc), `${etiq}: bisagra medida desde el borde de la tabla`);
    check(res.pasos.some(p => p.hacer.some(t => t.includes(`(de ${bb.pos[1] - co.pos[1]} a ${bb.pos[1] - co.pos[1] + bb.dim[1]} mm desde ese borde)`))), `${etiq}: el paso dice lo mismo que la marca`);
    // 28-12: cada bisagra tiene su hueco pedido a la maderera, donde está la pieza
    const mz = res.compras.maderera.find(x => x.clave === "mad_cazoleta"), pu = res.piezas.find(p => p.id === "puerta_1_1"), cz = res.piezas.filter(p => p.id.startsWith("cazoletaIzq_1_"));
    check(mz && mz.cantidad === res.piezas.filter(p => /^cazoleta/.test(p.id)).length, `${etiq}: huecos de bisagra pedidos`);
    check(mz && cz.every(p => mz.detalle.includes(String(Math.round(p.pos[2] + p.dim[2] / 2 - pu.pos[2])))), `${etiq}: alturas de los huecos de bisagra`);
    const refT = res.marcas.find(m => m.pieza.startsWith("Tubos de refuerzo")).texto;
    check(/10 mm en la cara de abajo/.test(refT) && /5 mm en la de arriba/.test(refT), `${etiq}: agujeros del tubo de refuerzo`);
    const todoTxt = JSON.stringify([res.pasos, res.compras, res.marcas]);
    check(!/según pared|dos alas de 60|55,6/.test(todoTxt), `${etiq}: texto que el revisor marcó`);
    if (ancho > 1200) check(res.compras.maderera.some(c => c.detalle.includes(`192, 942 y ${alto - 308}`)), `${etiq}: medidas de los huecos`);
    if (ancho > 1200) for (const p of res.piezas.filter(q => q.id.startsWith("perno_"))) {   // cada hueco de 35 rodea a su perno y queda entero
      const det = res.compras.maderera.find(c => c.clave === "mad_hueco").detalle, co = res.piezas.find(q => q.id === "costado_1_2");
      const a = +/a ([\d.]+) mm del borde de adelante/.exec(det)[1], b = +/a ([\d.]+) mm del borde de atrás/.exec(det)[1];
      const y = p.id.includes("adelante") ? co.pos[1] + a : co.pos[1] + co.dim[1] - b;
      check(Math.abs(y - p.pos[1] - p.dim[1] / 2) < 0.1 && a >= 17.5 && b >= 17.5, `${etiq}: el hueco no coincide con ${p.id} (${a}, ${b})`);
    }
    for (const p of res.pasos) {
      check(Array.isArray(p.hacer) && p.hacer.length >= 2 && p.hacer.length <= 5, `${etiq}: paso '${p.titulo}' hacer entre 2 y 5 frases`);
      check(Array.isArray(p.usa) && (p.usa.length > 0 || /^(Cargar|Colocar la barra)/.test(p.titulo)), `${etiq}: paso '${p.titulo}' sin usa`);
      for (const u of p.usa || []) {
        check(clavesCompra.has(u), `${etiq}: clave '${u}' en paso '${p.titulo}' no está en compras`);
        clavesUsadas.add(u);
      }
    }
    for (const cl of clavesCompra) {
      check(clavesUsadas.has(cl), `${etiq}: compra '${cl}' no usada en ningún paso`);
    }
    for (const [ruta, txt] of recolectarTextosVisibles(res)) {
      check(!txt.includes("_"), `${etiq}: '_' en texto visible (${ruta}): ${txt}`);
      for (const cl of clavesCompra) {
        check(!txt.includes(cl), `${etiq}: clave interna '${cl}' en texto visible (${ruta})`);
      }
    }

    // 5. Barras de 6 m y placas de 2600 × 1830
    verificarBarras(res.tubos, res.barras, etiq);
    for (const t of res.tablas) {
      check(t.largo > 0 && t.ancho > 0 && t.cantidad > 0, `${etiq}: tabla inválida`);
      const entra = (t.largo <= 2600 && t.ancho <= 1830) || (t.ancho <= 2600 && t.largo <= 1830);
      check(entra, `${etiq}: tabla ${t.nombre} no entra en placa`);
    }

    // 6. Cuentas dentro de límite, avisos y separación pernos vs bisagras >= 60 mm
    for (const c of res.cuentas) {
      check(c.valor <= c.limite, `${etiq}: cuenta excedida: ${c.que} (${c.valor} > ${c.limite})`);
    }
    check(res.avisos.some(a => a.startsWith("Todavía no comprar")), `${etiq}: falta aviso inicial`);

    const zPernos = [250, 1000, alto - 250];
    const zBisagras = [576, (456 + alto) / 2, alto - 120];
    for (const zp of zPernos) {
      for (const zb of zBisagras) {
        check(Math.abs(zp - zb) >= 60, `${etiq}: perno ${zp} a menos de 60 mm de bisagra ${zb}`);
      }
    }

    // 7. Puertas giran 90° y cajones salen enteros sin chocar
    const puertas = res.piezas.filter(p => p.id.startsWith("puerta_"));
    const postes = res.piezas.filter(p => p.id.startsWith("poste_"));
    for (const pta of puertas) {
      const cerca = postes.filter(po => Math.abs(po.pos[0] + po.dim[0] - pta.pos[0]) < 10 || Math.abs(pta.pos[0] + pta.dim[0] - po.pos[0]) < 10);
      check(cerca.length >= 1, `${etiq}: puerta ${pta.id} sin poste vecino`);
    }
    const fijosCajon = res.piezas.filter(p =>
      p.id.startsWith("poste_") || p.id.startsWith("riel") || p.id.startsWith("costado_") ||
      p.id.startsWith("pisoRopa_") || p.id.startsWith("angPiso_") || p.id.startsWith("refPiso_")
    );
    const cajas = res.piezas.filter(p => /Caja_/.test(p.id));
    for (const c of cajas) {
      const salida = { ...c, pos: [c.pos[0], c.pos[1] - 500, c.pos[2]] };
      for (const f of fijosCajon) {
        check(!seSolapan(salida, f, TOL), `${etiq}: cajón ${c.id} choca al salir con ${f.id}`);
      }
    }
  }
}

// 8. Caso ROTO a propósito: correr pisoRopa_1 hace fallar la comprobación 1 o 2
const roto = RoperoMetal.despiece({ ancho: 1200, fondo: 600, alto: 2100 });
const piso = roto.piezas.find(p => p.id === "pisoRopa_1");
piso.pos[2] += 10;
const flotRoto = verificarConectividad(roto.piezas, FONDO);
const colRoto = verificarColisiones(roto.piezas);
check(flotRoto.length > 0 || colRoto.length > 0, "El caso roto no falló");

if (fallas.length > 0) {
  console.error(`FALLAS (${fallas.length}):\n- ` + fallas.join("\n- "));
  process.exit(1);
}
console.log(`OK (${comprobaciones} comprobaciones)`);

// 01-01-2027 (Carmen y Darío): cada paso nombra sus piezas, con la cantidad del diseño, y no pide lo que ya está puesto
{
  const R = require("../app/ropero_metal.js"), ok = require("assert");
  for (const ancho of [900, 1200, 1800, 2400]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), n = re => d.piezas.filter(p => re.test(p.id)).length, de = t => d.pasos.find(p => p.titulo.startsWith(t));
    for (const [t, re] of [["Preparar los costados", /^costado_/], ["Atornillar la tapa", /^tapaTrasera_/], ["Arrimar", /^anguloParedH_/], ["Colocar y atornillar los costados", /^costado_/], ["Colocar el techo", /^techo_/], ["Armar el piso", /^pisoRopa_/], ["Colocar la barra", /^barra_/], ["Colocar las repisas", /^repisa_/], ["Armar las cajas", /^fondoCaja_/], ["Colgar y ajustar", /^puerta_/]]) {
      const p = de(t); if (!p) continue;
      ok(p.trae[0].startsWith(n(re) + " "), `${ancho} ${t}: ${p.trae[0]} y son ${n(re)}`);
    }
    const a = de("Arrimar"); ok(!a.usa.includes("fer_pata") && /patas/.test(a.puesto), `${ancho}: pide patas ya puestas`); ok(de("Entrar y parar").usa.includes("fer_pata"));
    ok(d.pasos.every(p => Array.isArray(p.trae) && !/undefined|NaN|^ /.test(p.trae.join("|") + p.puesto)));
    for (const t of ["Colocar cajones", "Colgar y ajustar"]) ok(/centro a centro/.test(de(t).hacer.join(" ")), `${ancho} ${t}: agujeros del tirador`);
  }
  console.log("OK piezas de cada paso");
}

// 01-01-2027 (Wilma; aprobado por Ronald): el paso 3 cuenta correderas, bases y tornillos; el 14 dice el tirador a lo ancho, igual que el diseño
{
  const R = require("../app/ropero_metal.js"), D = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [800, 900, 1200, 1500, 1800, 2400]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), n = re => d.piezas.filter(p => re.test(p.id)).length, t = d.pasos.find(p => p.titulo.startsWith("Preparar los costados")).trae.join(" · ");
    ok(t.includes(`${n(/^corredera(Izq|Der)_/)} correderas`) && t.includes(`${n(/^baseBisagra/)} bases de bisagra`), `${ancho}: ${t}`);
    ok(t.includes(`${3 * (n(/^corredera(Izq|Der)_/) + n(/^angPiso_/) + n(/^angRep_/)) + 2 * (n(/^baseBisagra/) + n(/^horquilla_/))} tornillos 4 × 16`), `${ancho}: ${t}`);
    const f = d.piezas.find(p => p.id === "frenteCajon_1_1"), c = d.piezas.filter(p => /^tiradorCaj_1_1(_|$)/.test(p.id)).map(p => p.pos[0] + p.dim[0] / 2 - f.pos[0]);
    ok(c.length === 1 ? c[0] === f.dim[0] / 2 : c[0] === f.dim[0] - c[1], `${ancho}: tirador ${c} en ${f.dim[0]}`);
    ok(/A lo ancho va/.test(d.pasos.find(p => p.titulo.startsWith("Colocar cajones")).hacer.join(" ")), `${ancho}: falta el tirador a lo ancho`);
  }
  console.log("OK cantidades del paso 3 y tirador a lo ancho");
}
