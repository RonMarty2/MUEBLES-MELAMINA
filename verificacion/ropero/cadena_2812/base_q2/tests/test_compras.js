"use strict";
/* Prueba de la pantalla «Qué comprar» (app/compras.js).
   Uso: cd software && node tests/test_compras.js
   Sale con código 1 si algo falla. Las medidas de comprobación salen de las posiciones
   reales de MotorMetal.despiece, no de las fórmulas de compras.js. */
const path = require("path");
const app = path.join(__dirname, "..", "app");
const Compras = require(path.join(app, "compras.js"));
const MotorMetal = require(path.join(app, "motor_metal.js"));

const fallos = [];
const verifica = (cond, msg) => { if (!cond) fallos.push(msg); };
const esTubo = p => p.material === MotorMetal.MATERIAL_TUBO;
const esPlaquita = p => /^Oreja/.test(p.nombre);
const BASE_TUBO = MotorMetal.BASE_TUBO;
const BANNED = /\b[HMR]-\d|brazo|grommet|inserto|allen|broca de 8 mm para madera|\bM6\b/i;

const base = (ancho, prof, alto, tipo, color, pas, extra) => Object.assign({
  dimensiones: { ancho, profundidad: prof, alto },
  tapa: { tipo },
  material: { color },
  pasacables: pas,
  bandeja: true,
}, extra || {});

const RECETAS = {
  recto_simple: base(1400, 700, 740, "simple_18", "Blanco", { cantidad: 1, diametro: 60 }, { bandeja: false }),
  L_derecha: base(1800, 700, 740, "doble_18", "Roble", { cantidad: 2, diametro: 60 },
    { brazo: { largo: 1000, fondo: 600, lado: "der" } }),
  L_izquierda: base(1800, 700, 740, "doble_18", "Nogal", { cantidad: 2, diametro: 60 },
    { brazo: { largo: 1000, fondo: 600, lado: "izq" } }),
  minimo: base(900, 500, 700, "simple_18", "Grafito", { cantidad: 1, diametro: 60 }, { bandeja: false }),
  maximo_L: base(2000, 900, 800, "doble_18", "Negro", { cantidad: 3, diametro: 80 },
    { brazo: { largo: 1400, fondo: 700, lado: "izq" } }),
};

// Todo texto visible de una hoja (sin dibujos, sin datos internos)
function textosDe(v, out) {
  if (typeof v === "string") { if (!v.startsWith("<svg")) out.push(v); return out; }
  if (Array.isArray(v)) { v.forEach(x => textosDe(x, out)); return out; }
  if (v && typeof v === "object") {
    Object.entries(v).forEach(([k, x]) => {
      if (["dibujo", "svg", "piezas", "codigo", "id", "cubre"].includes(k)) return;
      textosDe(x, out);
    });
  }
  return out;
}
function textosSvg(v, out) {
  if (typeof v === "string") {
    if (v.startsWith("<svg")) for (const m of v.matchAll(/<text[^>]*>([^<]*)<\/text>/g)) out.push(m[1]);
    return out;
  }
  if (Array.isArray(v)) { v.forEach(x => textosSvg(x, out)); return out; }
  if (v && typeof v === "object") Object.values(v).forEach(x => textosSvg(x, out));
  return out;
}

for (const [nombre, receta] of Object.entries(RECETAS)) {
  const d = MotorMetal.despiece(receta);
  const H = Compras.hojas(receta, "Negro", d);
  // Hoja del soldador (26-12): en cada vista las letras no se tapan, y la barra larga de la parte corta tiene la suya de costado
  const svgs = [], filas = [];
  (function junta(v) {
    if (typeof v === "string") { if (v.startsWith("<svg") && v.includes('class="marca"')) svgs.push(v); }
    else if (Array.isArray(v)) { if (v.length === 3 && v.every(x => typeof x === "string")) filas.push(v); v.forEach(junta); }
    else if (v && typeof v === "object") Object.values(v).forEach(junta);
  })(H);
  // Un dibujo por plano: cada marco trae arriba, los dos costados (o la punta y un lado) y atrás
  const titulo = v => v.match(/aria-label="([^"]*)"/)[1];
  const planos = ["Marco de arriba", "Costado izquierdo", "Costado derecho", "Lado de atrás"]
    .concat(receta.brazo ? ["La punta", "Un lado largo"] : []);
  planos.forEach(p => verifica(svgs.filter(v => titulo(v).startsWith(p)).length >= 1, `${nombre}: falta el dibujo «${p}»`));
  svgs.forEach(v => {
    const c = [...v.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)].map(m => m.slice(1).map(Number));
    c.forEach((q, i) => c.slice(i + 1).forEach(o => verifica(Math.hypot(q[0] - o[0], q[1] - o[1]) >= q[2] * 2, `${nombre}: ${titulo(v)}, dos letras encimadas`)));
  });
  const larga = filas.find(f => /Parte corta: barra larga/.test(f[2]));
  if (receta.brazo) verifica(larga && svgs.some(v => titulo(v).startsWith("Un lado largo") && v.includes(`>${larga[0][0]}</text>`)),
    `${nombre}: de costado falta la letra de la barra larga`);
  const ctx = nombre;

  // Herrajes (26-12): sin tuerca metida en la madera; casquillos solo con parte corta; una tapa por pata
  const ids = [];
  (function junta(v) {
    if (Array.isArray(v)) v.forEach(junta);
    else if (v && typeof v === "object") { if (typeof v.id === "string") ids.push(v.id); Object.values(v).forEach(junta); }
  })(H);
  ["her-llave-m6", "her-llave-inserto", "her-broca-8"].forEach(id => verifica(!ids.includes(id), `${ctx}: sigue la herramienta ${id}`));
  ["her-destornillador", "her-broca-3", "fer-arandela"].forEach(id => verifica(ids.includes(id), `${ctx}: falta ${id}`));
  verifica((d.compras["H-34"] || 0) === (receta.brazo ? 4 : 0), `${ctx}: casquillos ${d.compras["H-34"]}`);
  verifica(d.compras["H-35"] === d.compras["H-24"], `${ctx}: tapas de pata y patas no coinciden`);
  const como = H.soldador.secciones.find(s => s.id === "como");
  verifica(como && como.titulo === "Cómo hacerlo" && como.items[como.items.length - 1] === "Si harías algo distinto, dímelo antes de empezar.",
    `${ctx}: «Cómo hacerlo» no termina en la invitación a decir otra forma`);
  verifica(como && !como.items.some(t => /[?¿]/.test(t)), `${ctx}: «Cómo hacerlo» trae preguntas`);
  // 26-12: la hoja decía 13 mm en «Cómo hacerlo» y 9 mm en los pernos. Una sola medida de agujero
  const huecosPerno = JSON.stringify(H.soldador).match(/Agujero de \d+ mm, a media altura/g) || [];
  verifica(huecosPerno.length === (receta.brazo ? 2 : 0) && huecosPerno.every(t => t.startsWith("Agujero de 13 mm")), `${ctx}: huecosPerno de los pernos ${huecosPerno}`);

  // 1. Cantidades: cada clave de d.compras en exactamente una hoja, con la misma cantidad
  const renglones = [];
  for (const h of ["maderera", "ferreteria", "soldador"]) {
    H[h].grupos.forEach(g => g.renglones.forEach(r => renglones.push({ hoja: h, ...r })));
  }
  for (const codigo of Object.keys(d.compras)) {
    const rs = renglones.filter(r => r.codigo === codigo);
    if (codigo === "H-09") {
      const suma = rs.reduce((s, r) => s + r.cantidad, 0);
      verifica(rs.length >= 1 && rs.length <= 2, `${ctx}: H-09 en ${rs.length} renglones`);
      verifica(suma >= d.compras[codigo] - 1e-9 && suma <= d.compras[codigo] + 0.1 + 1e-9,
        `${ctx}: H-09 suma ${suma} y el total es ${d.compras[codigo]} (diferencia mayor a 0,1 m)`);
    } else {
      verifica(rs.length === 1, `${ctx}: ${codigo} aparece ${rs.length} veces (debe ser 1)`);
      if (rs.length === 1) verifica(rs[0].cantidad === d.compras[codigo],
        `${ctx}: ${codigo} dice ${rs[0].cantidad} y el motor ${d.compras[codigo]}`);
    }
  }
  renglones.filter(r => /^H-\d/.test(r.codigo || "") && !(r.codigo in d.compras)).forEach(r =>
    verifica(false, `${ctx}: ${r.codigo} no está en d.compras`));
  verifica(renglones.some(r => r.codigo === "H-27" && r.hoja === "soldador"), `${ctx}: falta H-27 en el soldador`);

  // 2. Cada pieza de d.piezas tiene su lugar (tabla de cortes, tabla de tubos o renglón del soldador)
  const cubiertas = new Set([...H.cubre.cortes, ...H.cubre.tubos, ...H.cubre.soldador]);
  d.piezas.forEach(p => verifica(cubiertas.has(p.nombre), `${ctx}: pieza sin lugar en las hojas: ${p.nombre}`));

  // 3. Las tablas entran en la placa, sin encimarse, y se dibujan todas
  const filasCortes = H.maderera.secciones.find(s => s.id === "cortes").filas.length;
  let dibujadas = 0;
  for (const capa of ["visible", "oculta"]) {
    const rects = Compras.planoPlaca(d, capa);
    dibujadas += rects.length;
    rects.forEach(r => verifica(!r.fuera && r.x >= 0 && r.y >= 0 && r.x + r.w <= 2600 && r.y + r.h <= 1830,
      `${ctx}: tabla ${r.pieza} fuera de la placa ${capa}`));
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      verifica(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h),
        `${ctx}: tablas ${a.pieza} y ${b.pieza} se enciman`);
    }
  }
  verifica(dibujadas === filasCortes, `${ctx}: ${filasCortes} tablas en la lista y ${dibujadas} en el dibujo`);

  // 4. Textos: sin códigos H/M/R, sin «brazo», sin «grommet»; en la maderera, sin «8 mm» suelto
  const textos = [];
  textosDe(H, textos);
  textosSvg(H, textos);
  textos.forEach(t => verifica(!BANNED.test(t), `${ctx}: texto prohibido: «${t.slice(0, 70)}»`));
  const txtMad = textosDe(H.maderera, []).concat(textosSvg(H.maderera, []));
  txtMad.forEach(t => verifica(!/(?<![0-9,.])8 mm/.test(t), `${ctx}: la maderera dice «8 mm»: «${t.slice(0, 70)}»`));
  const agujeros = H.maderera.secciones.find(s => s.id === "agujeros").lineas;
  agujeros.filter(t => /^Agujero/.test(t)).forEach(t => {
    verifica(/ cm/.test(t) && !/ mm/.test(t), `${ctx}: agujero de cables no está en cm: «${t}»`);
  });
  if (d.perforaciones.some(h => h.diametro < 20))
    verifica(agujeros.some(t => t.includes("se marcan después, con el marco puesto")),
      `${ctx}: falta la línea de los agujeros chicos («se marcan después»)`);
  verifica((d.espesorTapa === 36) === renglones.some(r => r.id === "mad-cola"),
    `${ctx}: la cola de carpintero debe estar solo con tapa doble`);

  // 5. Altura de las barras bajas: desde la punta de abajo de la pata (pos[2] menos BASE_TUBO)
  const marcos = H.soldador.secciones.find(s => s.id === "marcos").marcos;
  // Cada barra baja se dice con su letra y su altura
  const grupos = Compras.tubos(d);
  const revisaBajas = (marco, piezas, donde) => piezas.filter(p => esTubo(p) && /inferior|barra baja/i.test(p.nombre)).forEach(p => {
    const letra = grupos.find(g => g.piezas.includes(p.nombre)).letra, alto = Math.round(p.pos[2] - BASE_TUBO);
    const medida = alto === 0 ? "al ras" : `a ${alto} mm`;
    verifica(marco.medidas.some(t => t.startsWith(`Barra ${letra} (`) && t.includes(medida)), `${ctx}: ${donde} falta la barra ${letra} ${medida}`);
  });
  revisaBajas(marcos[0], d.piezas.filter(p => (esTubo(p) || esPlaquita(p)) && p.pos[1] >= 0), "parte larga:");
  if (receta.brazo) revisaBajas(marcos[1], d.piezas.filter(p => (esTubo(p) || esPlaquita(p)) && p.pos[1] < 0), "parte corta:");
  verifica(marcos.every(m => m.medidas.some(t => t.includes("sin la pata regulable"))), `${ctx}: falta «sin la pata regulable»`);

  // 6. Plaquitas: medidas contra las posiciones reales
  const pl = Compras.plaquitas(d);
  const orejas = d.piezas.filter(esPlaquita);
  const zTope = Math.max(...orejas.map(p => p.pos[2]));
  const topeTubos = Math.max(...d.piezas.filter(esTubo).map(p => p.pos[2] + p.dim[2]));
  orejas.filter(p => p.pos[2] === zTope).forEach(p =>
    verifica(p.pos[2] + p.dim[2] === topeTubos, `${ctx}: plaquita no está al ras de arriba`));
  const adel = d.piezas.find(p => p.nombre === "Larguero superior delantero");
  const atras = d.piezas.find(p => p.nombre === "Larguero superior trasero");
  const travPpal = d.piezas.filter(p => esTubo(p) && /^Travesaño (superior|intermedio)/.test(p.nombre));
  const ptsPpal = travPpal.map(t => orejas.filter(p => p.pos[2] === zTope && p.pos[1] >= 0 && (
    Math.abs(p.pos[0] - (t.pos[0] + t.dim[0])) < 0.5 || Math.abs(p.pos[0] + p.dim[0] - t.pos[0]) < 0.5))
    .sort((a, b) => a.pos[1] - b.pos[1]));
  verifica(ptsPpal.every(g => g.length === 2), `${ctx}: algún travesaño de arriba no tiene 2 plaquitas`);
  const itemsPpal = pl.filter(x => /^Travesaño/.test(x.texto));
  verifica(itemsPpal.length === travPpal.length, `${ctx}: ${itemsPpal.length} frases de travesaño y ${travPpal.length} travesaños`);
  ptsPpal.forEach((g, i) => {
    const esperado = g.map(p => [p.pos[1] + p.dim[1] / 2 - adel.pos[1], atras.pos[1] + atras.dim[1] - (p.pos[1] + p.dim[1] / 2)]).reduce((a, b) => a.concat(b), []);
    const it = itemsPpal[i];
    if (it) esperado.forEach((v, k) => verifica(Math.abs(it.medidas[k] - v) < 1e-6,
      `${ctx}: travesaño ${i + 1} medida ${k} dice ${it.medidas[k]} y la posición real es ${v}`));
  });
  const brazoLargas = d.piezas.filter(p => esTubo(p) && /^Brazo: barra larga/.test(p.nombre));
  if (brazoLargas.length === 2) {
    const izq = Math.min(...brazoLargas.map(p => p.pos[0])), der = Math.max(...brazoLargas.map(p => p.pos[0] + p.dim[0]));
    const travB = d.piezas.filter(p => esTubo(p) && /^Brazo: travesaño/.test(p.nombre));
    const ptsB = travB.map(t => orejas.filter(p => p.pos[2] === zTope && p.pos[1] < 0 && (
      Math.abs(p.pos[1] - (t.pos[1] + t.dim[1])) < 0.5 || Math.abs(p.pos[1] + p.dim[1] - t.pos[1]) < 0.5))
      .sort((a, b) => a.pos[0] - b.pos[0]));
    const itemsB = pl.filter(x => /^Parte corta: travesaño/.test(x.texto));
    verifica(itemsB.length === travB.length, `${ctx}: frases de parte corta ${itemsB.length} y travesaños ${travB.length}`);
    ptsB.forEach((g, i) => {
      verifica(g.length === 2, `${ctx}: travesaño de parte corta ${i + 1} sin 2 plaquitas`);
      const esperado = g.map(p => [p.pos[0] + p.dim[0] / 2 - izq, der - (p.pos[0] + p.dim[0] / 2)]).reduce((a, b) => a.concat(b), []);
      const it = itemsB[i];
      if (it) esperado.forEach((v, k) => verifica(Math.abs(it.medidas[k] - v) < 1e-6,
        `${ctx}: parte corta ${i + 1} medida ${k} dice ${it.medidas[k]} y la real es ${v}`));
    });
    // Repisa: en la cara de adentro de cada soporte, al ras de arriba, medida desde el extremo de adelante
    const sop = d.piezas.filter(p => esTubo(p) && /^Brazo: soporte de la repisa/.test(p.nombre));
    const rep = orejas.filter(p => p.pos[2] < zTope);
    verifica(rep.length === 2, `${ctx}: la repisa tiene ${rep.length} plaquitas (deben ser 2)`);
    const itemRep = pl.find(x => /^Repisa/.test(x.texto));
    verifica(!!itemRep, `${ctx}: falta la frase de la repisa`);
    sop.forEach((s, i) => {
      const p = rep.find(q => Math.abs(q.pos[0] - (s.pos[0] + s.dim[0])) < 0.5 || Math.abs(q.pos[0] + q.dim[0] - s.pos[0]) < 0.5);
      verifica(!!p, `${ctx}: soporte ${i + 1} sin plaquita`);
      if (!p) return;
      const centroSop = (Math.min(...sop.map(q => q.pos[0])) + Math.max(...sop.map(q => q.pos[0] + q.dim[0]))) / 2;
      const adentro = s.pos[0] < centroSop ? p.pos[0] === s.pos[0] + s.dim[0] : p.pos[0] + p.dim[0] === s.pos[0];
      verifica(adentro, `${ctx}: la plaquita de la repisa no está en la cara de adentro del soporte ${i + 1}`);
      verifica(p.pos[2] + p.dim[2] === s.pos[2] + s.dim[2], `${ctx}: la plaquita de la repisa no está al ras de arriba`);
      const dist = Math.round(p.pos[1] + p.dim[1] / 2 - s.pos[1]);
      verifica(itemRep && itemRep.texto.includes(`${dist} mm`), `${ctx}: falta la distancia ${dist} mm de la repisa`);
    });
  } else {
    verifica(!pl.some(x => /^Parte corta|^Repisa/.test(x.texto)), `${ctx}: sin parte corta no debe haber frases de parte corta`);
  }
  verifica(pl.length > 0, `${ctx}: no hay ninguna frase de plaquitas`);
  const total = orejas.length, esperadoTotal = d.compras["H-21"];
  verifica(total === esperadoTotal, `${ctx}: ${total} plaquitas y H-21 dice ${esperadoTotal}`);
}

// En el escritorio recto de 200 × 80 ninguna plaquita toca un pasacables
for (const cantidad of [1, 2, 3]) for (const diametro of [60, 80]) {
  const d = MotorMetal.despiece(base(2000, 800, 750, "doble_18", "Roble", { cantidad, diametro }));
  const huecos = d.perforaciones.filter(h => h.diametro >= 20);
  verifica(huecos.length === cantidad, `200×80: faltan pasacables (${huecos.length} de ${cantidad})`);
  huecos.forEach(h => d.piezas.filter(esPlaquita).forEach(p => {
    const cx = Math.max(p.pos[0], Math.min(h.x, p.pos[0] + p.dim[0])), cy = Math.max(p.pos[1], Math.min(h.y, p.pos[1] + p.dim[1]));
    verifica(Math.hypot(h.x - cx, h.y - cy) >= h.diametro / 2, `200×80 (${cantidad} de ${diametro}): ${p.nombre} toca un pasacables`);
  }));
}

// «Mi mueble» avisa que no se sienten
verifica(require("fs").readFileSync(path.join(app, "guia_fuente.html"), "utf8").includes("No te sientes"), "«Mi mueble» sin el aviso «No te sientes»");

// La hoja lleva fecha: si cambia lo que dice (el escritorio de la página, en sus dos estilos), se cambian la fecha y la huella
const HUELLAS = { maderera: "27-12-2026, versión 2 81d379d719b7", ferreteria: "27-12-2026, versión 2 21490f9bd924", soldador: "27-12-2026, versión 2 f5f5b6a265b5" };
const Fabricacion = require(path.join(app, "fabricacion.js"));
const escritorio = { dimensiones: { ancho: 2000, profundidad: 800, alto: 750 }, tapa: { tipo: "doble_18" }, material: { color: "Roble" },
  pasacables: { cantidad: 2, diametro: 60 }, bandeja: true, brazo: { lado: "der", largo: 1200, fondo: 600 } };
for (const id of Object.keys(HUELLAS)) {
  const dice = [true, false].map(x => Compras.hojas(escritorio, "Negro", Fabricacion.despiece(escritorio, { estiloX: x, estante: true, elevador: true, led: true })))
    .map(H => JSON.stringify((Array.isArray(H) ? H : Object.values(H)).find(h => h && h.id === id)));
  verifica(dice.every(Boolean), `no se encontró la hoja ${id}`);
  const huella = `${Compras.FECHA_HOJA[id]} ${require("crypto").createHash("sha256").update(dice.join()).digest("hex").slice(0, 12)}`;
  verifica(huella === HUELLAS[id], `cambió la hoja ${id}: pon la fecha de hoy en FECHA_HOJA (compras.js) y la huella «${huella}» aquí`);
}

if (fallos.length) {
  fallos.forEach(f => console.log("FALLO: " + f));
  console.log(`FALLAN ${fallos.length} comprobaciones de test_compras.js`);
  process.exitCode = 1;
} else {
  console.log(`OK test_compras.js: ${Object.keys(RECETAS).length} recetas, todas las comprobaciones pasan`);
}
