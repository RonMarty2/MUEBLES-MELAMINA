"use strict";

const assert = require("assert");
const RoperoMetal = require("../app/ropero_metal.js");
const RoperoDibujos = require("../app/ropero_dibujos.js");

const ANCHOS = [2400, 1800, 1500, 1200, 900, 800];
const ALTOS = [2100, 1870];

const mmEnt = x => String(Math.round(x));
const desesc = s => s
  .replace(/&amp;/g, "&")
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">")
  .replace(/&quot;/g, "\"");

// Comprueba si el segmento (x1,y1)-(x2,y2) cruza o entra en la caja [x0,y0,x1,y1]
function segCruzaCaja(ax, ay, bx, by, c) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  const clip = (p, q) => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, ax - c.x0) &&
    clip(dx, c.x1 - ax) &&
    clip(-dy, ay - c.y0) &&
    clip(dy, c.y1 - ay) &&
    t0 <= t1;
}

function parsearSvg(svg, ctx) {
  assert.strictEqual(typeof svg, "string", `${ctx}: svg no es string`);
  assert(svg.startsWith("<svg ") && svg.endsWith("</svg>"), `${ctx}: svg mal formado`);
  assert(!/\bNaN\b/.test(svg), `${ctx}: contiene NaN`);
  assert(!/\bundefined\b/.test(svg), `${ctx}: contiene undefined`);
  assert(!/\bInfinity\b/.test(svg), `${ctx}: contiene Infinity`);
  assert(!/\b(Bis|Corr|Rep)\.\d|\bHorq:/.test(svg), `${ctx}: contiene abreviatura prohibida`);

  const apertura = svg.match(/^<svg\b([^>]*)>/);
  assert(apertura, `${ctx}: falta etiqueta <svg>`);
  const attrs = apertura[1];
  assert(!/\bwidth=/.test(attrs), `${ctx}: <svg> no debe tener width fijo`);
  assert(!/\bheight=/.test(attrs), `${ctx}: <svg> no debe tener height fijo`);
  assert(/\brole="img"/.test(attrs), `${ctx}: falta role="img"`);
  assert(/\baria-label="[^"]+"/.test(attrs), `${ctx}: falta aria-label`);

  const mVb = attrs.match(/\bviewBox="([^"]+)"/);
  assert(mVb, `${ctx}: falta viewBox`);
  const vb = mVb[1].trim().split(/\s+/).map(Number);
  assert.strictEqual(vb.length, 4, `${ctx}: viewBox inválido`);
  assert(vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0, `${ctx}: viewBox con números inválidos`);

  const nAbreG = (svg.match(/<g\b/g) || []).length;
  const nCierraG = (svg.match(/<\/g>/g) || []).length;
  assert.strictEqual(nAbreG, nCierraG, `${ctx}: etiquetas <g> desbalanceadas`);

  const [vx, vy, vw, vh] = vb;
  const fsMin = (13 * vw) / 360;
  const textos = [];
  const reTxt = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
  let m;
  while ((m = reTxt.exec(svg)) !== null) {
    const tAttr = m[1];
    const contenido = desesc(m[2]).trim();
    if (!contenido) continue;
    const x = Number((tAttr.match(/\bx="([^"]+)"/) || [])[1]);
    const y = Number((tAttr.match(/\by="([^"]+)"/) || [])[1]);
    const fs = Number((tAttr.match(/\bfont-size="([^"]+)"/) || [])[1]);
    const ancla = ((tAttr.match(/\btext-anchor="([^"]+)"/) || [])[1]) || "start";
    assert(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(fs), `${ctx}: texto "${contenido}" sin x/y/font-size`);
    assert(fs + 1e-6 >= fsMin, `${ctx}: texto "${contenido}" con font-size ${fs} < mínimo ${fsMin.toFixed(2)} (W=${vw})`);

    const w = 0.56 * fs * contenido.length;
    const x0 = ancla === "middle" ? x - w / 2 : ancla === "end" ? x - w : x;
    const x1 = x0 + w;
    const y0 = y - fs * 0.8;
    const y1 = y + fs * 0.2;

    assert(x0 >= vx - 1, `${ctx}: texto "${contenido}" sale por la izquierda (${x0.toFixed(1)} < ${vx})`);
    assert(x1 <= vx + vw + 1, `${ctx}: texto "${contenido}" sale por la derecha (${x1.toFixed(1)} > ${(vx + vw).toFixed(1)})`);
    assert(y0 >= vy - 1, `${ctx}: texto "${contenido}" sale por arriba (${y0.toFixed(1)} < ${vy})`);
    assert(y1 <= vy + vh + 1, `${ctx}: texto "${contenido}" sale por abajo (${y1.toFixed(1)} > ${(vy + vh).toFixed(1)})`);
    textos.push({ contenido, x0, y0, x1, y1 });
  }

  for (let a = 0; a < textos.length; a++) {
    for (let b = a + 1; b < textos.length; b++) {
      const A = textos[a], B = textos[b];
      const choca = A.x0 < B.x1 - 0.5 && B.x0 < A.x1 - 0.5 && A.y0 < B.y1 - 0.5 && B.y0 < A.y1 - 0.5;
      assert(!choca, `${ctx}: textos encimados "${A.contenido}" y "${B.contenido}"`);
    }
  }

  // En vistas planas (no isométricas), ninguna línea ni flecha debe cruzar un texto
  const esPlana = !/class="iso-arriba/.test(svg);
  if (esPlana) {
    const segmentos = [];
    const reLin = /<line\b([^>]*)\/>/g;
    while ((m = reLin.exec(svg)) !== null) {
      const a = m[1];
      const x1 = Number((a.match(/\bx1="([^"]+)"/) || [])[1]);
      const y1 = Number((a.match(/\by1="([^"]+)"/) || [])[1]);
      const x2 = Number((a.match(/\bx2="([^"]+)"/) || [])[1]);
      const y2 = Number((a.match(/\by2="([^"]+)"/) || [])[1]);
      if ([x1, y1, x2, y2].every(Number.isFinite)) segmentos.push([x1, y1, x2, y2, "line"]);
    }
    const reFl = /<polygon\b[^>]*class="rd-flecha-p"[^>]*points="([^"]+)"[^>]*\/>/g;
    while ((m = reFl.exec(svg)) !== null) {
      const pts = m[1].trim().split(/\s+/).map(p => p.split(",").map(Number));
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k], q = pts[(k + 1) % pts.length];
        segmentos.push([p[0], p[1], q[0], q[1], "flecha"]);
      }
    }
    for (const [x1, y1, x2, y2, tipo] of segmentos) {
      for (const t of textos) {
        assert(!segCruzaCaja(x1, y1, x2, y2, t),
          `${ctx}: ${tipo} (${x1},${y1})-(${x2},${y2}) cruza el texto "${t.contenido}"`);
      }
    }
  }

  return { vb, textos };
}

function piezasEnSvg(svg) {
  const res = [];
  const re = /data-pieza="([^"]+)"/g;
  let m;
  while ((m = re.exec(svg)) !== null) res.push(m[1]);
  return res;
}

const ETAPA_POR_TITULO = [
  [/^Medir tu cuarto/i, 0],
  [/^Comprar las correderas/i, 0],
  [/^Preparar los costados/i, 1],
  [/^Entrar y parar/i, 2],
  [/^Atornillar la tapa trasera/i, 3],
  [/^Unir los dos módulos/i, 4],
  [/^Arrimar a la pared/i, 5],
  [/^Colocar y atornillar los costados/i, 6],
  [/^Colocar el techo/i, 7],
  [/^Armar el piso de la ropa/i, 8],
  [/^Colocar la barra/i, 9],
  [/^Colocar las repisas/i, 10],
  [/^Armar las cajas/i, 11],
  [/^Colocar cajones/i, 12],
  [/^Colgar y ajustar/i, 13],
  [/^Cargar de a poco/i, 14],
];

function etapaDePieza(id) {
  if (/^(poste_|tapaPata_|rielLargo_|rielCorto_|pata_|tapon40_)/.test(id)) return 2;
  if (/^tapaTrasera_/.test(id)) return 3;
  if (/^perno_/.test(id)) return 4;
  if (/^anguloPared/.test(id)) return 5;
  if (/^(costado_|corredera|angPiso_|angRep_|horquilla|baseBisagra)/.test(id)) return 1;
  if (/^techo_/.test(id)) return 7;
  if (/^(pisoRopa_|refPiso_)/.test(id)) return 8;
  if (/^(barra_|tapon20_)/.test(id)) return 9;
  if (/^(repisa_|refRep_)/.test(id)) return 10;
  if (/^(fondoCaja_|ladoCaja|frenteCaja_|atrasCaja_)/.test(id)) return 11;
  if (/^(frenteCajon_|tiradorCaj_)/.test(id)) return 12;
  if (/^(puerta_|cazoleta|tiradorPta_)/.test(id)) return 13;
  return 99;
}

let totalDibujos = 0;

for (const ancho of ANCHOS) {
  for (const alto of ALTOS) {
    const d = RoperoMetal.despiece({ ancho, fondo: 600, alto });
    const porId = id => d.piezas.find(p => p.id === id);
    const cost1 = porId("costado_1_1");
    const zCost = cost1.pos[2];
    const yCost = cost1.pos[1];

    for (let i = 0; i < d.pasos.length; i++) {
      const paso = d.pasos[i];
      const ctx = `${ancho}x${alto} paso ${i + 1} (${paso.titulo})`;
      const dibs = RoperoDibujos.paso(d, i);
      assert(Array.isArray(dibs) && dibs.length >= 1 && dibs.length <= 3, `${ctx}: debe devolver 1 a 3 dibujos`);

      const etapaPaso = ETAPA_POR_TITULO.find(([re]) => re.test(paso.titulo))[1];

      for (const dib of dibs) {
        assert(typeof dib.titulo === "string" && dib.titulo.length > 0, `${ctx}: falta titulo`);
        parsearSvg(dib.svg, `${ctx} / ${dib.titulo}`);
        totalDibujos++;

        const ids = piezasEnSvg(dib.svg);
        for (const id of ids) {
          const ep = etapaDePieza(id);
          assert(ep <= etapaPaso, `${ctx}: aparece pieza futura "${id}" (etapa ${ep} > ${etapaPaso})`);
        }
      }

      const todoTexto = dibs.map(x => x.svg).join("\n");

      if (/^Medir tu cuarto/i.test(paso.titulo)) {
        assert(/Techo mínimo:\s*\d+\s*mm/.test(todoTexto), `${ctx}: techo mínimo debe ir en mm`);
      }

      if (/^Preparar los costados/i.test(paso.titulo)) {
        assert(/espejo/i.test(todoTexto), `${ctx}: debe aclarar que izquierdo y derecho van en espejo`);
        for (const c of d.piezas.filter(p => p.id.startsWith("correderaIzq_1_"))) {
          const z = c.pos[2] + c.dim[2] / 2 - zCost;
          assert(todoTexto.includes(mmEnt(z)), `${ctx}: falta cota de corredera ${mmEnt(z)}`);
        }
        const angPiso = porId("angPiso_1_1");
        assert(todoTexto.includes(mmEnt(angPiso.pos[2] - zCost)), `${ctx}: falta cota ángulo piso`);
        assert(todoTexto.includes(mmEnt(angPiso.pos[1] - yCost)), `${ctx}: falta distancia al frente del ángulo piso`);
        for (const r of d.piezas.filter(p => /^angRep_\d+_\d+_1$/.test(p.id))) {
          const mNum = r.id.split("_")[1];
          const zc = porId(`costado_${mNum}_1`).pos[2];
          assert(todoTexto.includes(mmEnt(r.pos[2] - zc)), `${ctx}: falta cota ángulo repisa ${r.id}`);
          assert(todoTexto.includes(mmEnt(r.pos[1] - yCost)), `${ctx}: falta distancia al frente repisa`);
        }
        const horq = porId("horquilla_1_1");
        if (horq) {
          assert(todoTexto.includes(mmEnt(horq.pos[2] - zCost)), `${ctx}: falta cota horquilla abajo`);
          assert(todoTexto.includes(mmEnt(horq.pos[2] + horq.dim[2] - zCost)), `${ctx}: falta cota horquilla arriba`);
          assert(todoTexto.includes(mmEnt(horq.pos[1] - yCost)), `${ctx}: falta distancia al frente horquilla`);
        }
        for (const b of d.piezas.filter(p => p.id.startsWith("baseBisagraIzq_1_"))) {
          const z = b.pos[2] + b.dim[2] / 2 - zCost;
          assert(todoTexto.includes(mmEnt(z)), `${ctx}: falta cota bisagra ${mmEnt(z)}`);
          assert(todoTexto.includes(mmEnt(b.pos[1] - yCost)), `${ctx}: falta distancia al frente bisagra`);
        }
      }

      if (/^Atornillar la tapa trasera/i.test(paso.titulo) && d.piezas.some(p => p.id === "tapaTrasera_2")) {
        const rectsNew = (dibs[0].svg.match(/class="rd-new"/g) || []).length;
        assert.strictEqual(rectsNew, 2, `${ctx}: en ropero doble debe dibujar 2 tapas traseras`);
        const tornillos = (dibs[0].svg.match(/class="rd-tornillo"/g) || []).length;
        assert(tornillos >= 20, `${ctx}: faltan tornillos en los postes del medio`);
      }

      if (/^Unir los dos módulos/i.test(paso.titulo)) {
        for (const p of d.piezas.filter(x => x.id.startsWith("perno_adelante_"))) {
          const z = p.pos[2] + p.dim[2] / 2;
          assert(todoTexto.includes(mmEnt(z)), `${ctx}: falta cota perno ${mmEnt(z)}`);
        }
      }

      if (/^Arrimar a la pared/i.test(paso.titulo)) {
        assert(/2 tornillos 4,8/.test(todoTexto), `${ctx}: debe indicar 2 tornillos 4,8×32 al riel`);
        assert(/1 tornillo 6/.test(todoTexto), `${ctx}: debe indicar 1 tornillo 6×70 a la pared`);
      }

      if (/^Colocar y atornillar los costados/i.test(paso.titulo)) {
        const mCost = d.marcas.find(m => /Tornillos de los costados/i.test(m.pieza));
        const nums = mCost.texto.match(/a\s+([\d.,\s]+y\s+[\d.,]+)\s*mm/i)[1]
          .split(/[,y]+/).map(s => Number(s.trim().replace(",", ".")));
        for (const z of nums) {
          assert(todoTexto.includes(mmEnt(z)), `${ctx}: falta altura tornillo costado ${mmEnt(z)}`);
        }
      }

      if (/^Armar el piso de la ropa/i.test(paso.titulo)) {
        assert.strictEqual(dibs.length, 3, `${ctx}: debe traer 3 dibujos (iso, tubo y ángulo)`);
        const piso = porId("pisoRopa_1");
        assert(todoTexto.includes(mmEnt(piso.pos[2])), `${ctx}: falta altura abajo del piso`);
        assert(todoTexto.includes("80 y 420"), `${ctx}: falta distancia de tornillos del ángulo del piso`);
      }

      if (/^Colocar la barra/i.test(paso.titulo)) {
        assert(/20,5 a 22/.test(todoTexto) && /15 mm/.test(todoTexto), `${ctx}: faltan medidas de la U de la horquilla`);
      }

      if (/^Colocar las repisas/i.test(paso.titulo)) {
        assert.strictEqual(dibs.length, 3, `${ctx}: debe traer 3 dibujos (iso, tubo y ángulo)`);
        assert(todoTexto.includes("80 y 380"), `${ctx}: falta distancia de tornillos del ángulo de repisa`);
      }

      if (/^Armar las cajas/i.test(paso.titulo)) {
        assert.strictEqual(dibs.length, 2, `${ctx}: debe traer 2 dibujos (corte de frente y vista desde arriba)`);
        assert(/16 confirmat/.test(todoTexto) && /8 confirmat/.test(todoTexto), `${ctx}: falta cantidad de confirmat`);
      }

      if (/^Colocar cajones/i.test(paso.titulo)) {
        const f1 = porId("frenteCajon_1_1");
        const f2 = porId("frenteCajon_1_2");
        const pta = porId("puerta_1_1");
        const luzAbajo = f1.pos[2];
        const luzEntre = f2.pos[2] - (f1.pos[2] + f1.dim[2]);
        const luzArriba = pta.pos[2] - (f2.pos[2] + f2.dim[2]);
        assert(todoTexto.includes(mmEnt(luzAbajo)), `${ctx}: falta luz abajo ${mmEnt(luzAbajo)}`);
        assert(todoTexto.includes(mmEnt(luzEntre)), `${ctx}: falta luz entre frentes ${mmEnt(luzEntre)}`);
        assert(todoTexto.includes(mmEnt(luzArriba)), `${ctx}: falta luz sobre cajón ${mmEnt(luzArriba)}`);
      }

      if (/^Colgar y ajustar/i.test(paso.titulo)) {
        const p1 = porId("puerta_1_1");
        const p2 = porId("puerta_1_2");
        const poste = porId("poste_1_1");
        const f2 = porId("frenteCajon_1_2");
        assert(todoTexto.includes(mmEnt(p2.pos[0] - (p1.pos[0] + p1.dim[0]))), `${ctx}: falta luz entre puertas`);
        assert(todoTexto.includes(mmEnt(p1.pos[0] - (poste.pos[0] + poste.dim[0]))), `${ctx}: falta luz con poste`);
        assert(todoTexto.includes(mmEnt(p1.pos[2] - (f2.pos[2] + f2.dim[2]))), `${ctx}: falta luz puerta sobre cajón`);
        assert(dibs.some(x => /vista desde arriba/i.test(x.titulo)), `${ctx}: debe decir "vista desde arriba"`);
        assert(!/vista arriba/i.test(todoTexto), `${ctx}: no debe decir "vista arriba"`);
      }
    }
  }
}

// Prueba de título desconocido -> debe lanzar error
{
  const d = RoperoMetal.despiece({ ancho: 1200, fondo: 600, alto: 2100 });
  const dRoto = Object.assign({}, d, { pasos: [{ titulo: "Paso inventado sin dibujo" }] });
  let lanzo = false;
  try {
    RoperoDibujos.paso(dRoto, 0);
  } catch (e) {
    lanzo = true;
  }
  assert(lanzo, "Un título sin dibujo debe lanzar error");
}

// Caso roto a propósito: correr una pieza 50 mm cambia la cota del dibujo
{
  const dBase = RoperoMetal.despiece({ ancho: 2400, fondo: 600, alto: 2100 });
  const dMov = RoperoMetal.despiece({ ancho: 2400, fondo: 600, alto: 2100 });
  const iCost = dBase.pasos.findIndex(p => /^Preparar los costados/i.test(p.titulo));
  const corrBase = dBase.piezas.find(p => p.id === "correderaIzq_1_1");
  const corrMov = dMov.piezas.find(p => p.id === "correderaIzq_1_1");
  const zCost = dBase.piezas.find(p => p.id === "costado_1_1").pos[2];
  corrMov.pos[2] += 50;

  const svgBase = RoperoDibujos.paso(dBase, iCost)[0].svg;
  const svgMov = RoperoDibujos.paso(dMov, iCost)[0].svg;
  const cotaBase = mmEnt(corrBase.pos[2] + corrBase.dim[2] / 2 - zCost);
  const cotaMov = mmEnt(corrMov.pos[2] + corrMov.dim[2] / 2 - zCost);
  assert(svgBase.includes(`Corredera 1: ${cotaBase}`), "El dibujo base debe contener la cota original");
  assert(svgMov.includes(`Corredera 1: ${cotaMov}`) && !svgMov.includes(`Corredera 1: ${cotaBase}`),
    `Al correr la corredera 50 mm la cota debe cambiar de ${cotaBase} a ${cotaMov}`);
}

console.log(`OK: ${ANCHOS.length * ALTOS.length} combinaciones, ${totalDibujos} dibujos verificados sin solapes, cruces ni errores.`);
