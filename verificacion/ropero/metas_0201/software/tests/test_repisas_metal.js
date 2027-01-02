"use strict";
// Prueba de RepisasMetal. Las medidas esperadas se escribieron a mano desde
// diseno/DISENO_REPISAS.md (con su CORRECCIÓN: 5 tacos por poste, fondo 295).
// Uso: node test_repisas_metal.js   (imprime OK o lista las fallas y sale con 1)
const RepisasMetal = require("../app/repisas_metal.js");

const FONDO = 295, ALTO = 710, TOL = 0.5;
const LARGO_POSTE = 702, LARGO_BRAZO = 230, PROF = 250, ESPESOR = 18;
const Z_BRAZOS = [10, 341, 672];
const Z_TABLAS = [30, 361, 692];            // Z_BRAZOS + 20 (cara de arriba del brazo)
const TACOS = [80, 300, 450, 570, 640];     // alturas de los agujeros de pared, desde abajo del poste
const Y_POSTE = 255, Y_PUNTA = 25;          // poste: 295 - 40; brazo: 255 - 230
const AGUJERO_ADELANTE = 14, AGUJERO_ATRAS = 7, ARANDELA = 12, ANCHO_BRAZO = 20;
const DESTORNILLADOR = 5, AGUJERO_OREJA = 6;
const SIERRA = 3, BARRA = 6000;
const LIMITE_TACO = 12.5, ALTURA_TACO_PRUEBA = [80, 300, 640];
// Valores a mano: centro del poste, postes por ancho, y el peso que da el diseño al poste más cargado (kg)
const CASOS = {
  1200: { postes: [100, 600, 1100], brazos: 9, pared: 15, tornillosTabla: 9, taponesPoste: 6, taponesBrazo: 9, carga: 45, canto: 8.7 },
  900:  { postes: [100, 450, 800], brazos: 9, pared: 15, tornillosTabla: 9, taponesPoste: 6, taponesBrazo: 9, carga: 34, canto: 6.9 },
  600:  { postes: [120, 480],       brazos: 6, pared: 10, tornillosTabla: 6, taponesPoste: 4, taponesBrazo: 6, carga: 43, canto: 5.1 },
};

const fallas = [];
let comprobaciones = 0;
const chequea = (cond, texto) => { comprobaciones++; if (!cond) fallas.push(texto); };

// ---------- peso solo entre dos postes (lo encontró PADRE el 27-12) ----------
{
  const hunde = (kg, L) => 5 * (kg / L + 0.00306) * 9.81 * L ** 4 / (384 * 1600 * 121500) * 3.25;
  chequea(hunde(25 / 900 * 560, 560) > 560 / 150, "la prueba no detecta los 2 postes a 56 cm de antes");
  for (const ancho of [1200, 900, 600]) {
    const d = require("../app/repisas_metal.js").despiece({ ancho, fondo: 295, alto: 710 });
    const c = CASOS[ancho].postes, L = Math.max(...c.slice(1).map((x, i) => x - c[i]));
    const kg = +/entre dos postes, no más de (\d+) kg/.exec(d.cargaTexto)[1];
    chequea(hunde(kg, L) <= L / 150, `${ancho}: ${kg} kg entre postes se hunden ${hunde(kg, L).toFixed(2)} mm`);
    chequea(hunde(25 / ancho * L, L) <= L / 150, `${ancho}: la misma carga por metro, solo entre postes, no pasa`);
    chequea(d.pasos.some(p => p.hacer.join(" ").includes(`no más de ${kg} kg`)), `${ancho}: el paso no avisa del tramo`);
    chequea(d.cuentas.some(x => x.que.includes("solo entre dos postes") && Math.abs(x.valor - hunde(kg, L)) < 0.02), `${ancho}: falta la cuenta del tramo`);
  }
}

// ---------- geometría ----------
const caja = p => ({ id: p.id, x0: p.pos[0], x1: p.pos[0] + p.dim[0], y0: p.pos[1], y1: p.pos[1] + p.dim[1], z0: p.pos[2], z1: p.pos[2] + p.dim[2] });
const solapes = (a, b) => [
  Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0),
  Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0),
  Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0)];
const choca = (a, b) => solapes(a, b).every(v => v > TOL);   // se mete más de 0,5 mm en los tres ejes
const toca = (a, b) => solapes(a, b).every(v => v >= -TOL);  // se tocan (hueco de 0,5 mm o menos)

// Excepciones a los choques: cada una nombra sus dos piezas por número de poste y dice por qué.
const EXCEPCIONES = [
  (a, b) => { const m = /^tornilloPared(\d+)-\d$/.exec(a); return m && b === `poste${m[1]}` ? "la cabeza y la arandela del tornillo de pared quedan dentro del tubo del poste, contra su cara de atrás" : null; },
  (a, b) => { const m = /^taponPoste(\d+)-\d$/.exec(a); return m && b === `poste${m[1]}` ? "el tapón a presión entra en la punta hueca del mismo poste" : null; },
  (a, b) => { const m = /^taponBrazo(\d+-\d)$/.exec(a); return m && b === `brazo${m[1]}` ? "el tapón a presión entra en la punta hueca del mismo brazo" : null; },
  (a, b) => { const m = /^tornilloTabla(\d+-\d)$/.exec(a); return m && b === `oreja${m[1]}` ? "el tornillo de la tabla entra dentro de su oreja (5 mm en un agujero de 6)" : null; },
  (a, b) => { const m = /^tornilloTabla(\d+)-(\d)$/.exec(a); return m && b === `tabla${m[2]}` ? "el tornillo de la tabla entra 13 mm dentro de esa misma tabla" : null; },
];
const motivo = (a, b) => EXCEPCIONES.some(f => f(a.id, b.id) || f(b.id, a.id));

function choques(piezas) {
  const out = [];
  for (let i = 0; i < piezas.length; i++) for (let j = i + 1; j < piezas.length; j++) {
    const a = caja(piezas[i]), b = caja(piezas[j]);
    if (choca(a, b) && !motivo(a, b)) out.push(`${a.id} y ${b.id}`);
  }
  return out;
}

// Flotando: cadena de piezas que se tocan hasta la pared (y = fondo). El piso no cuenta.
function flotando(piezas) {
  const cs = piezas.map(caja), ok = new Set(), cola = [];
  cs.forEach((c, i) => { if (c.y1 >= FONDO - TOL) { ok.add(i); cola.push(i); } });
  while (cola.length) {
    const i = cola.pop();
    cs.forEach((c, j) => { if (!ok.has(j) && toca(cs[i], c)) { ok.add(j); cola.push(j); } });
  }
  return piezas.filter((_, i) => !ok.has(i)).map(p => p.id);
}

// Tornillo de pared visto desde delante: la columna entre la cabeza y la cara de adelante no puede tener nada,
// salvo el propio poste (su cara de adelante tiene el agujero de 14 y la cabeza de 12 pasa por él).
function tapadoDelante(piezas, head, P) {
  const c = caja(head);
  const col = { x0: c.x0, x1: c.x1, y0: 0, y1: c.y0, z0: c.z0, z1: c.z1 };
  return piezas.filter(p => p.id !== head.id && p.id !== `poste${P}` &&
    solapes(col, caja(p)).every(v => v > 0)).map(p => p.id);
}

// Tornillo de tabla visto desde abajo: la columna bajo el tornillo. Las tablas que todavía no están puestas
// no tapan (orden del diseño: de arriba hacia abajo). Una oreja de abajo no tapa si su agujero de 6 está
// centrado en el tornillo y la punta de 5 entra (supuesto, ver el reporte).
function tapadoDebajo(piezas, tornillo, j) {
  const c = caja(tornillo);
  const col = { x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, z0: 0, z1: c.z0 };
  return piezas.filter(p => {
    const tm = /^tabla(\d)$/.exec(p.id);
    if (tm && Number(tm[1]) - 1 < j) return false;
    const tt = /^tornilloTabla\d+-(\d)$/.exec(p.id);
    if (tt && Number(tt[1]) - 1 < j) return false;   // los tornillos de tablas de abajo aún no están puestos
    if (/^oreja/.test(p.id)) {
      const cx = p.pos[0] + p.dim[0] / 2, cy = p.pos[1] + p.dim[1] / 2;
      const tx = c.x0 + tornillo.dim[0] / 2, ty = c.y0 + tornillo.dim[1] / 2;
      if (Math.abs(cx - tx) < TOL && Math.abs(cy - ty) < TOL && AGUJERO_OREJA >= DESTORNILLADOR) return false;
    }
    return solapes(col, caja(p)).every(v => v > 0);
  }).map(p => p.id);
}

// Cuenta del taco hecha aparte, con la fórmula del diseño: tira el taco de arriba y los que están a 100 o menos;
// el peso se reparte entre todos los tacos.
function tacoJuntos(P, tacos) {
  const hMax = Math.max(...tacos);
  const tiran = tacos.filter(h => hMax - h <= 100);
  const afuera = P * 170 * hMax / tiran.reduce((s, h) => s + h * h, 0);
  const abajo = P / tacos.length;
  return Math.hypot(afuera, abajo);
}

function textos(obj, out) {
  if (typeof obj === "string") out.strings.push(obj);
  else if (typeof obj === "number") { if (!Number.isFinite(obj)) out.nofinitos++; }
  else if (Array.isArray(obj)) obj.forEach(o => textos(o, out));
  else if (obj && typeof obj === "object") Object.values(obj).forEach(o => textos(o, out));
  return out;
}

const VOSEO = new RegExp("(?<!\\p{L})(poné|ponés|tenés|podés|querés|sabés|hacé|hacés|mirá|fijate|fijá|cortá|pegá|probá|usá|llevá|dejá|sacá|agarrá|buscá|andá|salí|vení|decí|sostené|vos)(?!\\p{L})", "iu");
const USTEDES = new RegExp("(?<!\\p{L})(cuelguen|pongan|marquen|tomen|usen|revisen|corten|peguen|atornillen|lleven|dejen)(?!\\p{L})", "iu");

// Pasos y compras: cada cosa que nombra un paso debe estar en las compras, y al revés.
const PARES = [
  [/\btabla\b/i, "tabla"], [/canto/i, "canto"], [/\btaco\b/i, "taco"], [/6×70/, "tornillo 6×70"],
  [/arandela/i, "arandela"], [/5×16/, "tornillo 5×16"], [/tapón 40×40/, "tapón 40×40"], [/tapón 20×20/, "tapón 20×20"],
  [/taladro/i, "taladro"], [/broca de 6/, "broca de 6"], [/broca de 8/, "broca de 8"], [/broca de 3/, "broca de 3"],
  [/punta con extensión/i, "punta con extensión"], [/destornillador/i, "destornillador"], [/\bnivel\b/i, "nivel"],
  [/\bmetro\b/i, "metro"], [/lápiz/i, "lápiz"], [/cinta de papel/i, "cinta de papel"], [/40×40×2/, "40×40×2"],
  [/20×20×1,6/, "20×20×1,6"], [/planchuela/i, "planchuela"], [/anticorrosivo/i, "anticorrosivo"],
  [/esmalte/i, "esmalte"], [/soldador/i, "soldador"],
];

for (const W of [1200, 900, 600]) {
  const T = `[${W}]`, caso = CASOS[W];
  let R;
  try { R = RepisasMetal.despiece({ ancho: W, fondo: FONDO, alto: ALTO }); }
  catch (e) { fallas.push(`${T} despiece lanzó error: ${e.message}`); continue; }
  const P = R.piezas;
  const de = re => P.filter(p => re.test(p.id));
  const dim = (p, d) => p.dim.join(",") === d.join(",");
  const pos = (p, q) => p.pos.join(",") === q.join(",");

  // Medidas esperadas (a mano)
  const postes = de(/^poste\d+$/);
  chequea(postes.length === caso.postes.length, `${T} postes: ${postes.length}, debían ser ${caso.postes.length}`);
  caso.postes.forEach((cx, i) => {
    const p = P.find(q => q.id === `poste${i + 1}`);
    chequea(p && pos(p, [cx - 20, Y_POSTE, 0]) && dim(p, [40, 40, LARGO_POSTE]),
      `${T} poste ${i + 1}: debía estar centrado en ${cx} (x de ${cx - 20}), de 40×40×702 a la pared`);
  });
  const brazos = de(/^brazo/);
  chequea(brazos.length === caso.brazos, `${T} brazos: ${brazos.length}, debían ser ${caso.brazos}`);
  brazos.forEach(b => {
    const z = b.pos[2];
    chequea(dim(b, [ANCHO_BRAZO, LARGO_BRAZO, ANCHO_BRAZO]) && b.pos[1] === Y_PUNTA && Z_BRAZOS.includes(z),
      `${T} ${b.nombre}: medida o altura mal (z=${z}, debían ser 10, 341 o 672; largo 230)`);
  });
  const tablas = de(/^tabla\d$/);
  chequea(tablas.length === 3, `${T} tablas: ${tablas.length}, debían ser 3`);
  tablas.forEach(t => {
    const k = Number(t.id.slice(-1)) - 1;
    chequea(dim(t, [W, PROF, ESPESOR]) && pos(t, [0, 0, Z_TABLAS[k]]),
      `${T} ${t.nombre}: debía ser ${W}×250×18 en z=${Z_TABLAS[k]}`);
  });
  const heads = de(/^tornilloPared/);
  chequea(heads.length === 5 * caso.postes.length && heads.length === caso.pared,
    `${T} tornillos de pared dibujados: ${heads.length}, debían ser ${caso.pared} (5 por poste)`);
  heads.forEach(h => {
    const P_ = Number(/^tornilloPared(\d+)/.exec(h.id)[1]), cx = caso.postes[P_ - 1];
    const centroZ = h.pos[2] + h.dim[2] / 2, centroX = h.pos[0] + h.dim[0] / 2;
    chequea(TACOS.includes(centroZ) && Math.abs(centroX - cx) < TOL,
      `${T} ${h.id}: centro en z=${centroZ}, x=${centroX}; debían ser 80, 300, 450, 570 o 640 y x=${cx}`);
  });
  chequea(de(/^oreja/).length === caso.brazos && de(/^oreja/).every(o => dim(o, [40, 40, 3])), `${T} orejas: cantidad o medida (40×40×3)`);
  const tornillosTabla = de(/^tornilloTabla/);
  chequea(tornillosTabla.length === caso.tornillosTabla && tornillosTabla.every(t => dim(t, [5, 5, 16])),
    `${T} tornillos de tabla dibujados: ${tornillosTabla.length}, debían ser ${caso.tornillosTabla} de 5×16`);

  // Compras contra lo dibujado
  const compras = [...R.compras.maderera, ...R.compras.ferreteria, ...R.compras.soldador];
  const compra = clave => compras.find(c => c.clave === clave);
  const cantidad = clave => (compra(clave) || {}).cantidad;
  chequea((compra("taco") || {}).van === heads.length && cantidad("taco") === heads.length + 2, `${T} compra de tacos: ${cantidad("taco")}, dibujados ${heads.length}`);
  chequea((compra("tornillo 6×70") || {}).van === heads.length && cantidad("tornillo 6×70") === heads.length + 2, `${T} compra de tornillos 6×70: ${cantidad("tornillo 6×70")}, dibujados ${heads.length}`);
  chequea((compra("arandela") || {}).van === heads.length && cantidad("arandela") === heads.length + 2, `${T} compra de arandelas: ${cantidad("arandela")}, dibujadas ${heads.length}`);
  chequea((compra("tornillo 5×16") || {}).van === tornillosTabla.length && cantidad("tornillo 5×16") === tornillosTabla.length + 2, `${T} compra de tornillos 5×16: ${cantidad("tornillo 5×16")}, dibujados ${tornillosTabla.length}`);
  chequea(cantidad("tapón 40×40") === caso.taponesPoste && de(/^taponPoste/).length === caso.taponesPoste,
    `${T} tapones 40×40: compra ${cantidad("tapón 40×40")}, dibujados ${de(/^taponPoste/).length}, debían ser ${caso.taponesPoste}`);
  chequea(cantidad("tapón 20×20") === caso.taponesBrazo && de(/^taponBrazo/).length === caso.taponesBrazo,
    `${T} tapones 20×20: compra ${cantidad("tapón 20×20")}, dibujados ${de(/^taponBrazo/).length}, debían ser ${caso.taponesBrazo}`);
  chequea(R.tablas.length === 1 && R.tablas[0].cantidad === 3 && R.tablas[0].largo === W && R.tablas[0].ancho === PROF && R.tablas[0].espesor === ESPESOR,
    `${T} tablas para cortar: debían ser 3 de ${W}×250×18`);
  chequea(compra("canto") && compra("canto").cantidad === caso.canto,
    `${T} canto PVC: ${compra("canto") && compra("canto").cantidad} m, debían ser ${caso.canto} m (2 × (${W}+250) × 3)`);
  const tubo40 = R.tubos.find(t => t.tubo === "40×40×2"), tubo20 = R.tubos.find(t => t.tubo === "20×20×1,6");
  chequea(tubo40 && tubo40.cantidad === caso.postes.length && tubo40.largo === LARGO_POSTE, `${T} tubo 40×40×2 para cortar: cantidad o largo`);
  chequea(tubo20 && tubo20.cantidad === caso.brazos && tubo20.largo === LARGO_BRAZO, `${T} tubo 20×20×1,6 para cortar: cantidad o largo`);
  const b40 = R.barras.find(b => b.tubo === "40×40×2"), b20 = R.barras.find(b => b.tubo === "20×20×1,6");
  // a mano: 3 postes de 702 + 3 de sierra caben en una barra de 6 m; 9 brazos de 233 también
  chequea(b40 && b40.barras === 1 && b40.metros === 6 && caso.postes.length * (LARGO_POSTE + SIERRA) <= BARRA,
    `${T} barras de 40×40×2: ${b40 && b40.barras}, debía ser 1 de 6 m`);
  chequea(b20 && b20.barras === 1 && b20.metros === 6 && caso.brazos * (LARGO_BRAZO + SIERRA) <= BARRA,
    `${T} barras de 20×20×1,6: ${b20 && b20.barras}, debía ser 1 de 6 m`);
  chequea(cantidad("40×40×2") === b40.barras && cantidad("20×20×1,6") === b20.barras, `${T} compra de tubo no coincide con las barras a cortar`);
  chequea(compra("planchuela") && compra("planchuela").cantidad >= caso.brazos * 0.040,
    `${T} planchuela: ${compra("planchuela") && compra("planchuela").cantidad} m, hacen falta ${caso.brazos * 0.040} m`);

  // Pasos contra compras, en los dos sentidos
  const textoPasos = R.pasos.map(p => [p.titulo, ...p.hacer, p.comprueba, p.cuidado].join(" ")).join(" ");
  PARES.forEach(([re, clave]) => {
    const enPasos = re.test(textoPasos), enCompras = !!compra(clave);
    chequea(enPasos === enCompras, enPasos ? `${T} un paso nombra «${clave}» y no está en las compras` : `${T} «${clave}» está en las compras y ningún paso lo nombra`);
  });
  compras.forEach(c => chequea(PARES.some(([, k]) => k === c.clave), `${T} compra «${c.clave}» sin prueba de paso`));

  // Choques, piezas flotando, medidas que suman
  const ch = choques(P);
  chequea(ch.length === 0, `${T} choques: ${ch.join("; ")}`);
  const fl = flotando(P);
  chequea(fl.length === 0, `${T} piezas flotando (no tocan la pared): ${fl.join(", ")}`);
  const cajas = P.map(caja);
  const bb = { x0: Math.min(...cajas.map(c => c.x0)), x1: Math.max(...cajas.map(c => c.x1)), y0: Math.min(...cajas.map(c => c.y0)), y1: Math.max(...cajas.map(c => c.y1)), z0: Math.min(...cajas.map(c => c.z0)), z1: Math.max(...cajas.map(c => c.z1)) };
  chequea(bb.x0 === 0 && bb.x1 === W && bb.y0 === 0 && bb.y1 === FONDO && bb.z0 === 0 && bb.z1 === ALTO,
    `${T} medidas que no suman: caja ${bb.x1 - bb.x0}×${bb.y1 - bb.y0}×${bb.z1 - bb.z0}, debía ser ${W}×295×710`);
  P.forEach(p => { chequea(p.dim.every(d => d > 0), `${T} ${p.id}: medida de 0 o menos`); });

  // Agujeros de pared: no caen sobre un brazo; el destornillador llega recto
  caso.postes.forEach((cx, i) => {
    const brazosDelPoste = brazos.filter(b => b.id.startsWith(`brazo${i + 1}-`));
    TACOS.forEach(h => brazosDelPoste.forEach(b => {
      const solapa = h + AGUJERO_ADELANTE / 2 > b.pos[2] && b.pos[2] + ANCHO_BRAZO > h - AGUJERO_ADELANTE / 2;
      chequea(!solapa, `${T} agujero de pared a z=${h} cae sobre ${b.nombre} (z ${b.pos[2]}–${b.pos[2] + 20})`);
    }));
  });
  heads.forEach(h => {
    const Pn = Number(/^tornilloPared(\d+)/.exec(h.id)[1]);
    chequea(h.dim[0] <= AGUJERO_ADELANTE, `${T} ${h.id}: la arandela de 12 no pasa por el agujero de 14`);
    const t = tapadoDelante(P, h, Pn);
    chequea(t.length === 0, `${T} ${h.id}: no llega el destornillador por delante, lo tapa ${t.join(", ")}`);
  });
  tornillosTabla.forEach(t => {
    const j = Number(t.id.split("-")[1]) - 1;
    const tapa = tapadoDebajo(P, t, j);
    chequea(tapa.length === 0, `${T} ${t.id}: no llega el destornillador desde abajo, lo tapa ${tapa.join(", ")}`);
  });

  // Cuentas: cada una dentro de su límite
  const cuentas = R.cuentas;
  cuentas.forEach(c => chequea(Number.isFinite(c.valor) && Number.isFinite(c.limite) && c.valor <= c.limite,
    `${T} cuenta «${c.que}»: ${c.valor} ${c.unidad}, límite ${c.limite}`));
  const taco5 = cuentas.find(c => c.que.startsWith("Taco de arriba: las dos fuerzas juntas"));
  chequea(taco5 && taco5.valor < LIMITE_TACO, `${T} taco con 5 tacos: ${taco5 && taco5.valor} kg, debe dar menos de 12,5`);
  chequea(tacoJuntos(caso.carga, TACOS) < LIMITE_TACO,
    `${T} taco con 5 tacos (cuenta a mano con ${caso.carga} kg): ${tacoJuntos(caso.carga, TACOS).toFixed(1)} kg, debe dar menos de 12,5`);
  chequea(tacoJuntos(caso.carga, ALTURA_TACO_PRUEBA) > LIMITE_TACO,
    `${T} taco con 3 tacos (80, 300, 640) a mano: ${tacoJuntos(caso.carga, ALTURA_TACO_PRUEBA).toFixed(1)} kg, debía dar más de 12,5`);
  const R3 = RepisasMetal.despiece({ ancho: W, fondo: FONDO, alto: ALTO, tacos: ALTURA_TACO_PRUEBA });
  const taco3 = R3.cuentas.find(c => c.que.startsWith("Taco de arriba: las dos fuerzas juntas"));
  chequea(taco3 && taco3.valor > LIMITE_TACO, `${T} con 3 tacos el módulo da ${taco3 && taco3.valor} kg: debía pasar de 12,5 y no pasa`);

  // Textos
  const t = textos(R, { strings: [], nofinitos: 0 });
  chequea(t.nofinitos === 0, `${T} hay números que no son finitos (NaN o infinito)`);
  t.strings.forEach(s => {
    chequea(!/undefined|NaN/.test(s), `${T} texto con undefined/NaN: «${s.slice(0, 60)}»`);
    const v = VOSEO.exec(s); chequea(!v, `${T} voseo «${v && v[0]}» en: «${s.slice(0, 70)}»`);
    const u = USTEDES.exec(s); chequea(!u, `${T} forma de ustedes «${u && u[0]}» (el pedido es de tú) en: «${s.slice(0, 70)}»`);
  });
  chequea(R.avisos.some(a => a.startsWith("Todavía no comprar")), `${T} falta el aviso que empieza «Todavía no comprar»`);
  const lim = (x, n) => x; // (no se usa: el límite de barras ya está en las cuentas de arriba)
  void lim;

  // La prueba tiene que fallar si algo se corre: se corre una tabla 100 mm
  const rota = P.map(p => p.id === "tabla1" ? { ...p, pos: [p.pos[0], p.pos[1] + 100, p.pos[2]] } : p);
  chequea(choques(rota).length > 0 || flotando(rota).length > 0,
    `${T} la prueba NO detecta una tabla corrida 100 mm: mal hecha`);
}

if (fallas.length) {
  console.log(`FALLAN ${fallas.length} de ${comprobaciones} comprobaciones:`);
  fallas.forEach(f => console.log(" - " + f));
  process.exit(1);
}
console.log(`OK: ${comprobaciones} comprobaciones de repisas de pared (1200, 900 y 600)`);
