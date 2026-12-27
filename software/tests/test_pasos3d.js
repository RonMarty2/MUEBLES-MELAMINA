"use strict";
const path = require("path");
const app = path.join(__dirname, "..", "app");
const MotorMetal = require(path.join(app, "motor_metal.js"));
const Pasos3D = require(path.join(app, "pasos3d.js"));

const fallos = [];
const verifica = (cond, msg) => {
  if (!cond && !fallos.includes(msg)) fallos.push(msg);
};
const cerca = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 0.5 : tol);

const base = (ancho, prof, alto, tipo, color, pas, extra) => Object.assign({
  dimensiones: { ancho, profundidad: prof, alto },
  tapa: { tipo },
  material: { color },
  pasacables: pas,
  bandeja: true,
}, extra || {});

const RECETAS = {
  de_la_pagina: base(2000, 800, 750, "doble_18", "Roble", { cantidad: 3, diametro: 60 }, { brazo: { largo: 1200, fondo: 600, lado: "der" } }),
  recto_simple: base(1400, 700, 740, "simple_18", "Blanco", { cantidad: 1, diametro: 60 }, { bandeja: false }),
  L_izquierda: base(1800, 700, 740, "doble_18", "Nogal", { cantidad: 2, diametro: 60 }, { brazo: { largo: 1000, fondo: 600, lado: "izq" } }),
};

const FRASES_UNIR = [
  "Entre dos, acerquen la parte corta hasta que los tubos se toquen.",
  "Pon una arandela ancha en el perno y mételo por los dos casquillos.",
  "Del otro lado, pon la otra arandela ancha y la tuerca autofrenante.",
  "Gira la tuerca con los dedos hasta que se ponga dura. Todavía sin llave.",
  "Haz lo mismo con el otro perno.",
  "Así queda: los dos tubos pegados, sin hueco.",
];

const frasesTapa = n => [
  "Entre dos, levanten la tapa y apóyenla sobre el marco.",
  "Mírala desde abajo y muévela hasta ver la guía en el agujero de la plaquita.",
  "Desde abajo, mete un tornillo con su arandela y gíralo con el destornillador.",
  `Haz lo mismo con los otros ${n}, sin apretar ninguno todavía.`,
  "Cuando ya entraron todos, aprieta cada uno hasta que la arandela quede firme.",
  "Así queda: la tapa firme, con 2 cm de borde alrededor.",
];

let comprobaciones = 0;
const chk = (cond, msg) => { comprobaciones++; verifica(cond, msg); };

for (const [nombre, receta] of Object.entries(RECETAS)) {
  const d = MotorMetal.despiece(receta);
  const g = Pasos3D.guion(d, receta);
  const tieneBrazo = Boolean(receta.brazo);

  chk(Pasos3D.tiene("tapa", d) === true, `${nombre}: debe tener paso tapa`);
  chk(Pasos3D.tiene("unir", d) === tieneBrazo, `${nombre}: tiene("unir") inconsistente con brazo`);

  if (!tieneBrazo) {
    chk(g.unir === null, `${nombre}: sin parte corta no debe existir unir`);
  } else {
    chk(g.unir !== null, `${nombre}: con parte corta debe existir unir`);
    chk(g.unir.lado === receta.brazo.lado, `${nombre}: lado incorrecto`);
    chk(g.unir.uniones.length === 2, `${nombre}: debe haber 2 uniones`);
    chk(g.unir.pantallas.length === 6, `${nombre}: unir debe tener 6 pantallas`);

    g.unir.pantallas.forEach((p, i) => {
      chk(p.frase === FRASES_UNIR[i], `${nombre}/unir/${i}: frase no coincide «${p.frase}»`);
    });

    const trav = d.piezas.find(p => p.nombre === "Brazo: travesaño de unión");
    const larg = d.piezas.find(p => p.nombre === "Larguero superior delantero");
    g.unir.uniones.forEach((u, i) => {
      const ctx = `${nombre}/unir/u${i}`;
      chk(cerca(u.yBrazoExt, trav.pos[1], 0.1), `${ctx}: cara exterior del brazo no coincide`);
      chk(cerca(u.yContacto, trav.pos[1] + trav.dim[1], 0.1), `${ctx}: tubos no se tocan`);
      chk(cerca(u.yContacto, larg.pos[1], 0.1), `${ctx}: contacto no coincide con larguero`);
      chk(cerca(u.yEscritorioInt, larg.pos[1] + larg.dim[1], 0.1), `${ctx}: cara interior escritorio no coincide`);
      chk(cerca(u.arandela1.yFin, u.yBrazoExt, 0.5), `${ctx}: arandela 1 no toca el tubo del brazo`);
      chk(cerca(u.arandela2.yInicio, u.yEscritorioInt, 0.5), `${ctx}: arandela 2 no toca el tubo del escritorio`);
      chk(cerca(u.tuerca.yInicio, u.arandela2.yFin, 0.5), `${ctx}: tuerca no toca la arandela 2`);
      chk(cerca(u.perno.cabezaYFin, u.arandela1.yInicio, 0.5), `${ctx}: cabeza del perno no toca arandela 1`);
      chk(u.perno.yInicio < u.yBrazoExt && u.perno.yFin > u.tuerca.yFin, `${ctx}: perno no atraviesa los dos tubos y la tuerca`);
      chk(u.sobresale > 2 && u.sobresale <= 15, `${ctx}: sobresale raro (${u.sobresale} mm)`);
      chk(cerca(u.perno.yFin - u.perno.yInicio, 100, 0.1), `${ctx}: largo del perno no es 100 mm`);
    });
  }

  chk(g.tapa !== null, `${nombre}: debe existir paso tapa`);
  chk(g.tapa.pantallas.length === 6, `${nombre}: tapa debe tener 6 pantallas`);

  const baseTapa = receta.tapa.tipo === "doble_18" ? "Tapa capa inferior (oculta)" : "Tapa";
  const esperadas = d.perforaciones.filter(p => p.pieza === baseTapa && p.diametro === 3).length;
  chk(g.tapa.plaquitas.length === esperadas, `${nombre}/tapa: plaquitas ${g.tapa.plaquitas.length} != ${esperadas}`);
  chk(g.tapa.nOtros === esperadas - 1, `${nombre}/tapa: N=${g.tapa.nOtros} != ${esperadas - 1}`);

  const fEsp = frasesTapa(g.tapa.nOtros);
  g.tapa.pantallas.forEach((p, i) => {
    chk(p.frase === fEsp[i], `${nombre}/tapa/${i}: frase no coincide «${p.frase}»`);
  });

  g.tapa.plaquitas.forEach((pl, i) => {
    const ctx = `${nombre}/tapa/pl${i}`;
    chk(cerca(pl.guia.zInicio, pl.plaquita.zFin, 0.5), `${ctx}: la guía no empieza en la cara de abajo de la tapa`);
    chk(cerca(pl.guia.diametro, 3, 0.1), `${ctx}: la guía no es de 3 mm`);
    chk(cerca(pl.arandela.zFin, pl.plaquita.zInicio, 0.5), `${ctx}: arandela no toca la plaquita`);
    chk(cerca(pl.tornillo.cabezaZFin, pl.arandela.zInicio, 0.5), `${ctx}: cabeza del tornillo no toca la arandela`);
    const largo = d.espesorTapa === 36 ? 30 : 16;
    chk(cerca(pl.tornillo.vastagoZFin - pl.tornillo.vastagoZInicio, largo, 0.1), `${ctx}: largo del tornillo no es ${largo} mm`);
    chk(pl.tornillo.vastagoZFin > pl.guia.zInicio && pl.tornillo.vastagoZFin >= pl.guia.zFin, `${ctx}: tornillo no entra en toda la guía`);
    chk(pl.tornillo.vastagoZFin - pl.guia.zFin <= 1.5, `${ctx}: tornillo pasa demasiado de la guía`);
    chk(pl.tornillo.vastagoZFin < pl.plaquita.zFin + d.espesorTapa, `${ctx}: tornillo asoma arriba de la tapa`);
  });
}

// «Preparar»: marco soldado y tapones
const Armado = require(path.join(app, "armado.js"));
const FRASES_MARCO = [
  "Así llegan los tubos: cortados, todavía sueltos.",
  "Una forma de hacerlo: primero se arma cada costado.",
  "Después, las barras largas unen los dos costados.",
  "Dos tubos se tocan y el soldador derrite metal justo en la línea.",
  "Así se ve la unión: un cordón de metal alrededor, sin huecos.",
  "Luego se sueldan las plaquitas, donde se atornilla la tapa.",
  "Con la parte corta se hace lo mismo, aparte.",
  "Así queda el marco: revisa que no se vea ningún hueco en las uniones.",
];
const FRASES_TAPONES = [
  "Un tubo cortado queda abierto en la punta.",
  "El tapón es una tapita de plástico, del tamaño del hueco.",
  "Mételo con la mano y termina con golpes suaves de martillo.",
  "Así queda: a ras, sin borde que raspe.",
];
for (const [nombre, receta] of Object.entries(RECETAS)) {
  const d = MotorMetal.despiece(receta);
  const g = Pasos3D.guion(d, receta);
  const L = Boolean(receta.brazo);
  const tubos = d.piezas.filter(p => p.material === MotorMetal.MATERIAL_TUBO);
  chk(Pasos3D.tiene("marco", d) && Pasos3D.tiene("tapones", d), `${nombre}: faltan los pasos marco y tapones`);

  const frases = FRASES_MARCO.filter((_, i) => L || i !== 6);
  chk(g.marco.pantallas.map(p => p.frase).join("|") === frases.join("|"), `${nombre}/marco: frases o pantallas distintas`);
  chk(g.tapones.pantallas.map(p => p.frase).join("|") === FRASES_TAPONES.join("|"), `${nombre}/tapones: frases distintas`);

  // Ningún tubo aparece dos veces ni falta
  const o = g.marco.orden, armados = o.costados.concat(o.largas, o.cortas);
  chk(new Set(armados).size === armados.length, `${nombre}/marco: un tubo aparece dos veces`);
  chk(armados.slice().sort().join("|") === tubos.map(p => p.nombre).sort().join("|"), `${nombre}/marco: falta o sobra un tubo`);
  chk(o.costados.length === 6 && (o.cortas.length > 0) === L, `${nombre}/marco: orden de armado raro`);

  // Cada par de tubos del mismo marco que se toca por una cara tiene su cordón (y ningún otro par)
  const seApoyan = (a, b) => {
    const cruce = [0, 1, 2].map(k => Math.min(a.pos[k] + a.dim[k], b.pos[k] + b.dim[k]) - Math.max(a.pos[k], b.pos[k]));
    return cruce.filter(c => c > 1).length === 2 && cruce.filter(c => Math.abs(c) < 0.5).length === 1;
  };
  const clave = (a, b) => [a, b].sort().join(" + ");
  const esperadas = [];
  tubos.forEach((a, i) => tubos.slice(i + 1).forEach(b => {
    if (Pasos3D.esDeParteCorta(a) === Pasos3D.esDeParteCorta(b) && seApoyan(a, b)) esperadas.push(clave(a.nombre, b.nombre));
  }));
  chk(g.marco.uniones.map(u => clave(u.punta, u.base)).sort().join("|") === esperadas.sort().join("|"),
    `${nombre}/marco: uniones sin cordón o cordones de más`);
  g.marco.uniones.forEach(u => {
    const largo = u.lineas.reduce((s, l) => s + Math.hypot(...[0, 1, 2].map(k => l.p1[k] - l.p0[k])), 0);
    chk(u.lineas.length === 4 && cerca(largo, 160, 1), `${nombre}/marco: el cordón de ${u.punta} no da la vuelta completa`);
  });
  // Cada marco queda en una sola pieza (nada suelto)
  [false, true].filter(c => L || !c).forEach(corta => {
    const lista = tubos.filter(p => Pasos3D.esDeParteCorta(p) === corta).map(p => p.nombre);
    const unidos = new Set([lista[0]]);
    for (let i = 0; i < lista.length; i++) g.marco.uniones.forEach(u => {
      if (unidos.has(u.punta)) unidos.add(u.base);
      if (unidos.has(u.base)) unidos.add(u.punta);
    });
    chk(lista.every(n => unidos.has(n)), `${nombre}/marco: hay tubos sueltos (parte corta: ${corta})`);
  });

  // Nada de cordón levantado donde apoya la tapa ni donde apoya el otro marco
  const yAdelante = d.piezas.find(p => p.nombre === "Larguero superior delantero").pos[1];
  g.marco.uniones.concat(g.marco.soldPlaquitas).forEach(u => u.lineas.forEach(l => {
    const enTapa = cerca(l.p0[2], g.marco.zMarco) && cerca(l.p1[2], g.marco.zMarco);
    const enMarco = u.corta && cerca(l.p0[1], yAdelante) && cerca(l.p1[1], yAdelante);
    if (enTapa || enMarco) chk(l.tipo === "plano", `${nombre}/marco: cordón levantado donde algo apoya (${u.punta})`);
  }));

  const plaq = g.marco.plaquitas.principal.concat(g.marco.plaquitas.corta);
  chk(plaq.length === d.compras["H-21"] && g.marco.soldPlaquitas.length === plaq.length && new Set(plaq).size === plaq.length,
    `${nombre}/marco: las plaquitas no coinciden con la compra`);

  // Tapones: coinciden con la compra y con los que numera «Preparar»
  const puntas = g.tapones.puntas;
  const punto = p => p.map(v => Math.round(v)).join(",");
  chk(puntas.length === d.compras["H-25"], `${nombre}/tapones: ${puntas.length} puntas abiertas y la compra dice ${d.compras["H-25"]}`);
  chk(puntas.map(q => punto(q.pos)).sort().join("|") === Armado.tapones(d).map(punto).sort().join("|"),
    `${nombre}/tapones: las puntas no son las que dice armado.js`);
  chk(puntas[g.tapones.foco].tubo === "Larguero superior delantero", `${nombre}/tapones: el primer plano no está en la barra de adelante`);
}

// Sin herraje viejo en las frases ni en las etiquetas
for (const [nombre, receta] of Object.entries(RECETAS)) {
  const g = Pasos3D.guion(MotorMetal.despiece(receta), receta);
  [g.tapa, g.unir].filter(Boolean).forEach(x => x.pantallas.forEach(p =>
    chk(!/inserto|allen|broca de 8|\bM6\b|dorada/i.test([p.frase].concat(p.etiquetas).join(" ")), `${nombre}: herraje viejo en «${p.frase}»`)));
}

// Medidas que mandan las reglas del proyecto
chk(Pasos3D.MEDIDAS.paredTubo === 2, "la pared del tubo es de 2 mm (R-32)");
chk(Pasos3D.MEDIDAS.agujeroOreja === 7, "el agujero de la plaquita es de 7 mm (R-34)");

// Plaquitas: cada una pegada a un tubo de SU parte (así se mueven juntos y ninguna queda en el aire)
const seTocan = (a, b) => [0, 1, 2].every(k => a.pos[k] <= b.pos[k] + b.dim[k] + 0.5 && b.pos[k] <= a.pos[k] + a.dim[k] + 0.5);
for (const [nombre, receta] of Object.entries(RECETAS)) {
  const d = MotorMetal.despiece(receta);
  d.piezas.filter(p => p.nombre.startsWith("Oreja")).forEach(o => {
    const tubos = d.piezas.filter(p => p.material === MotorMetal.MATERIAL_TUBO && seTocan(o, p));
    chk(tubos.some(t => Pasos3D.esDeParteCorta(t) === Pasos3D.esDeParteCorta(o)), `${nombre}: ${o.nombre} suelta de su tubo`);
  });
}

// Sentido de giro, calculado. Rosca derecha: el vector de giro apunta hacia donde avanza la pieza,
// o sea «a la derecha» mirando la cabeza desde atrás de la pieza.
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotX = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];
const rotY = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
for (const [pieza, g] of Object.entries(Pasos3D.GIRO)) {
  const pts = Pasos3D.puntosFlecha(1).map(p => rotX(p, g.flechaRotX));
  chk(pts.slice(1).every((p, i) => punto(cruz(pts[i], p), g.avance) > 0), `flecha de ${pieza}: gira al revés`);
}
// El tornillo (y la llave) giran con rotation.y; la tuerca está volteada (rotation.y = PI) y gira con rotation.z
chk(punto([0, Pasos3D.GIRO.tornillo.signo, 0], Pasos3D.GIRO.tornillo.avance) > 0, "el tornillo y la llave giran al revés");
chk(punto(rotY([0, 0, Pasos3D.GIRO.tuerca.signo], Math.PI), Pasos3D.GIRO.tuerca.avance) > 0, "la tuerca gira al revés");

// Etiquetas: dentro del cuadro, sin encimarse, sin cruzar líneas y sin tapar el punto de la acción
const cruzan = (a, b, c, e) => {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, e) < 0 && o(c, e, a) * o(c, e, b) < 0;
};
for (const [w, h] of [[1052, 380], [1100, 560], [366, 420]]) {
  const items = ["perno", "arandela", "tubo de la parte corta", "tubo del escritorio"]
    .map((texto, i) => ({ texto, ax: w / 2 + (i - 1.5) * 22, ay: h / 2 + (i % 2) * 18 }));
  const zona = { x: w / 2, y: h / 2, r: 50 };
  const r = Pasos3D.colocarEtiquetas(items, w, h, [zona], []);
  chk(r.length === 4, `etiquetas ${w}x${h}: solo entran ${r.length}`);
  r.forEach((a, i) => {
    const c = a.caja;
    chk(c.x0 >= 0 && c.y0 >= 0 && c.x1 <= w && c.y1 <= h, `etiquetas ${w}x${h}: fuera del cuadro`);
    chk(Math.hypot(Math.max(c.x0, Math.min(c.x1, zona.x)) - zona.x, Math.max(c.y0, Math.min(c.y1, zona.y)) - zona.y) >= 20,
      `etiquetas ${w}x${h}: tapa la acción`);
    r.slice(i + 1).forEach(b => {
      chk(!(c.x0 < b.caja.x1 && b.caja.x0 < c.x1 && c.y0 < b.caja.y1 && b.caja.y0 < c.y1), `etiquetas ${w}x${h}: encimadas`);
      chk(!cruzan(a.desde, a.ancla, b.desde, b.ancla), `etiquetas ${w}x${h}: líneas cruzadas`);
    });
  });
}

if (fallos.length) {
  fallos.forEach(f => console.log("FALLO: " + f));
  console.log(`FALLAN ${fallos.length} comprobaciones de test_pasos3d.js`);
  process.exitCode = 1;
} else {
  console.log(`OK test_pasos3d.js: ${Object.keys(RECETAS).length} recetas, ${comprobaciones} comprobaciones pasan`);
}
