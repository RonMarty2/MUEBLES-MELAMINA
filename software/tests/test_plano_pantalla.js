"use strict";

const assert = require("assert");
const RoperoMetal = require("../app/ropero_metal.js");
const RepisasMetal = require("../app/repisas_metal.js");
const PlanoPantalla = require("../app/plano_pantalla.js");

const { leerDireccion, hojas, fraseCuenta, clave } = PlanoPantalla;

const fallas = [];
function comprobar(condicion, mensaje) {
  if (!condicion) fallas.push(mensaje);
}

// Puertas abiertas: cada hoja sale entera hacia adelante, sin meterse en postes ni en la otra hoja.
{
  const { RoperoMetal: RM } = { RoperoMetal: require("../app/ropero_metal.js") };
  for (const ancho of [2400, 1800, 1500, 1200, 900, 800]) {
    const ps = RM.despiece({ ancho, fondo: 600, alto: 2100 }).piezas;
    const hojas3 = ps.filter(p => /^puerta_/.test(p.id));
    comprobar(hojas3.length === (ancho > 1200 ? 4 : 2), `puertas en ${ancho}: ${hojas3.length}`);
    for (const h of hojas3) {
      const g = PlanoPantalla.giroPuerta(h, ps);
      comprobar(!!g, `no gira ${h.id} en ${ancho}`);
      if (!g) continue;
      const x0 = g.x * 1000 - h.dim[1] / 2, x1 = x0 + h.dim[1], frente = -h.pos[1];
      comprobar(Math.abs(g.z * 1000 - h.dim[0] / 2 - frente) < 0.1, `${h.id} en ${ancho} no sale hacia adelante`);
      comprobar(x0 >= h.pos[0] - 0.1 && x1 <= h.pos[0] + h.dim[0] + 0.1, `${h.id} en ${ancho} invade el poste`);
      const tir = ps.find(p => p.id === h.id.replace("puerta", "tiradorPta"));
      const gt = tir && PlanoPantalla.giroPuerta(tir, ps);
      comprobar(!!gt && gt.z > g.z && Math.abs(gt.x - g.x) < 0.05, `tirador de ${h.id} en ${ancho} no acompaña`);
    }
    comprobar(ps.filter(p => /^cazoleta/.test(p.id)).every(p => PlanoPantalla.giroPuerta(p, ps)), `cazoletas en ${ancho}`);
  }
}

// 1. Clave de localStorage propia
comprobar(clave("ropero", "2400x600x2100") === "mi_plano_ropero_2400x600x2100", "clave ropero incorrecta");
comprobar(clave("repisas", "1200x295x710") === "mi_plano_repisas_1200x295x710", "clave repisas incorrecta");

// 2. Direcciones válidas e inválidas
const dirValidas = [
  "?t=ropero&m=2400x600x2100",
  "?t=ropero&m=1800x600x1800",
  "?t=ropero&m=1500x600x1950",
  "?t=ropero&m=1200x600x2000",
  "?t=ropero&m=900x600x2010",
  "?t=ropero&m=800x600x2100",
  "?t=repisas&m=1200x295x710",
  "?t=repisas&m=900x295x710",
  "?t=repisas&m=600x295x710",
];
for (const s of dirValidas) {
  const res = leerDireccion(s);
  comprobar(res !== null, `Debió aceptar dirección válida: ${s}`);
}

const dirInvalidas = [
  "",
  "?t=escritorio&m=1800x700x750",
  "?t=ropero&m=2400x500x2100",
  "?t=ropero&m=2400x600x2105",
  "?t=ropero&m=2400x600x1790",
  "?t=ropero&m=2400x600x2110",
  "?t=ropero&m=1000x600x2100",
  "?t=repisas&m=1200x300x710",
  "?t=repisas&m=1200x295x700",
  "?t=repisas&m=800x295x710",
  "?t=ropero&m=abc",
];
for (const s of dirInvalidas) {
  const res = leerDireccion(s);
  comprobar(res === null, `Debió rechazar dirección inválida: ${s}`);
}

// 3. Los 9 tamaños: cada tabla, tubo, barra, marca y compra aparece en su hoja y sin textos prohibidos
const casos = [
  ...[2400, 1800, 1500, 1200, 900, 800].map(ancho => ({ tipo: "ropero", ancho, fondo: 600, alto: 2100 })),
  ...[1200, 900, 600].map(ancho => ({ tipo: "repisas", ancho, fondo: 295, alto: 710 })),
];

const PROHIBIDOS = [
  /\bundefined\b/i,
  /\bNaN\b/i,
  /_/,
  /\b(fer|mad|sol)_/i,
  /\b(tenés|podés|querés|mirá|hacé|poné|medí|fijate|usá)\b/i,
];

function revisarTexto(txt, contexto) {
  for (const re of PROHIBIDOS) {
    comprobar(!re.test(txt), `Texto prohibido (${re}) en ${contexto}: ${txt}`);
  }
}

for (const info of casos) {
  const mod = info.tipo === "ropero" ? RoperoMetal : RepisasMetal;
  const d = mod.despiece({ ancho: info.ancho, fondo: info.fondo, alto: info.alto });
  const h = hojas(d, info);
  const tag = `${info.tipo} ${info.ancho}x${info.fondo}x${info.alto}`;

  // Encabezados
  for (const lugar of ["maderera", "ferreteria", "soldador"]) {
    comprobar(Boolean(h[lugar] && h[lugar].encabezado), `Falta encabezado en ${lugar} (${tag})`);
    revisarTexto(h[lugar].encabezado, `${lugar}.encabezado (${tag})`);
  }

  // Compras por lugar
  for (const [lugar, lista] of [
    ["maderera", d.compras.maderera],
    ["ferreteria", d.compras.ferreteria],
    ["soldador", d.compras.soldador],
  ]) {
    comprobar(h[lugar].items.length === lista.length, `Cantidad distinta de compras en ${lugar} (${tag})`);
    for (const item of h[lugar].items) {
      revisarTexto(item.nombre, `${lugar}.item.nombre (${tag})`);
      revisarTexto(item.detalle, `${lugar}.item.detalle (${tag})`);
    }
  }

  // Tablas en maderera
  for (const t of d.tablas) {
    const estaEnTablas = h.maderera.tablas.some(x => x.nombre === t.nombre && x.largo === t.largo && x.ancho === t.ancho && x.cantidad === t.cantidad);
    comprobar(estaEnTablas, `Falta tabla ${t.nombre} (${t.largo}x${t.ancho}) en maderera (${tag})`);
  }

  // Tubos, barras y marcas en soldador
  for (const tb of d.tubos) {
    const esta = h.soldador.tubos.some(x => x.tubo === tb.tubo && x.largo === tb.largo && x.cantidad === tb.cantidad);
    comprobar(esta, `Falta tubo ${tb.tubo} de ${tb.largo} mm en soldador (${tag})`);
  }
  for (const br of d.barras) {
    const esta = h.soldador.barras.some(x => x.tubo === br.tubo && x.barras === br.barras);
    comprobar(esta, `Falta barra ${br.tubo} en soldador (${tag})`);
  }
  for (const mk of d.marcas) {
    const esta = h.soldador.marcas.some(x => x.pieza === mk.pieza && x.texto === mk.texto);
    comprobar(esta, `Falta marca ${mk.pieza} en soldador (${tag})`);
  }

  // El dibujo del marco lleva los mismos largos que la tabla de cortes
  if (info.tipo === "ropero") for (const tb of d.tubos.filter(x => x.tubo === "40×40×2"))
    comprobar(new RegExp(`(poste|riel) ${tb.largo}<`).test(h.soldador.dibujo), `El dibujo del marco no muestra ${tb.largo} (${tag})`);

  comprobar(h.soldador.taller && h.soldador.taller.suelda.length >= 2 && /muestra/.test(h.soldador.taller.pregunta), `Falta qué se suelda (${tag})`);
  if (info.tipo === "repisas") {
    const alturas = [...d.piezas.filter(p => p.id.startsWith("tornilloPared1-")).map(p => p.pos[2] + p.dim[2] / 2), ...d.piezas.filter(p => p.id.startsWith("brazo1-")).map(p => `alto ${p.pos[2]}`)];
    for (const z of alturas) comprobar(h.soldador.dibujo.includes(`>${z}<`), `El dibujo del poste no muestra ${z} (${tag})`);
    comprobar(/>150</.test(h.soldador.dibujo) && /brazo 230</.test(h.soldador.dibujo) && /poste 702</.test(h.soldador.dibujo), `Cotas del poste (${tag})`);
  } else comprobar(/Horquilla de frente/.test(h.soldador.dibujo) && />20,5</.test(h.soldador.dibujo) && /Ángulo a la pared</.test(h.soldador.dibujo) && />60</.test(h.soldador.dibujo) && />43</.test(h.soldador.dibujo), `Falta el dibujo de la horquilla (${tag})`);
  for (const [, ancho, dentro] of h.soldador.dibujo.matchAll(/<svg viewBox="0 0 ([\d.]+) [^>]*>([\s\S]*?)<\/svg>/g)) {
    for (const [, x, resto, t] of dentro.matchAll(/<text x="([-\d.]+)"([^>]*)>([^<]*)</g)) {   // ningún rótulo cortado
      if (/rotate/.test(resto)) continue;
      const letra = +((/font-size="([\d.]+)"/.exec(resto) || [])[1] || 0), w = t.length * letra * 0.6;
      const a = /"middle"/.test(resto) ? +x - w / 2 : /"end"/.test(resto) ? +x - w : +x;
      comprobar(letra === 0 || (a >= -1 && a + w <= +ancho + 1), `Rótulo cortado «${t}» (${tag})`);
    }
  }
  comprobar(!/NaN|undefined/.test(h.soldador.dibujo), `Dibujo con datos rotos (${tag})`);

  // Cuentas como frases simples
  for (const c of d.cuentas) {
    const f = fraseCuenta(c);
    comprobar(typeof f === "string" && f.length > 10, `fraseCuenta vacía o muy corta en ${tag}`);
    revisarTexto(f, `fraseCuenta (${tag})`);
  }
}

if (fallas.length > 0) {
  console.error(`FALLARON ${fallas.length} comprobaciones:`);
  for (const f of fallas) console.error(" - " + f);
  process.exit(1);
}

console.log(`OK: todas las pruebas de plano_pantalla pasaron (${casos.length} tamaños).`);
