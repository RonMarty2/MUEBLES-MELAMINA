"use strict";

const assert = require("assert");
const RoperoMetal = require("../app/ropero_metal.js");
const RoperoDibujos = require("../app/ropero_dibujos.js");

const ANCHOS = [2400, 1800, 1500, 1200, 900, 800];
const ALTOS = [2100, 1870];

const mmEnt = x => String(Math.round(x));
const mmTxt = x => String(Math.round(x * 10) / 10).replace(".", ",");
const desesc = s => s
  .replace(/&amp;/g, "&")
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">")
  .replace(/&quot;/g, "\"");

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
  assert(!/\bluz\b|\bluces\b/i.test(svg), `${ctx}: usar "espacio", no "luz"`);
  assert(!/\bala\s+(de\s+)?abajo\b/i.test(svg), `${ctx}: usar "parte acostada", no "ala abajo"`);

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

    // Todo dibujo plano con medidas en mm debe decir desde dónde se mide
    const textoPlano = textos.map(t => t.contenido).join(" ");
    if (/\d+\s*mm\b/.test(textoPlano)) {
      assert(/\bdesde\s+/i.test(textoPlano), `${ctx}: tiene medidas en mm pero no dice desde dónde se mide`);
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
      assert(Array.isArray(dibs) && dibs.length >= 1 && dibs.length <= 7, `${ctx}: debe devolver 1 a 7 dibujos`);

      const etapaPaso = ETAPA_POR_TITULO.find(([re]) => re.test(paso.titulo))[1];

      for (const dib of dibs) {
        assert(typeof dib.titulo === "string" && dib.titulo.length > 0, `${ctx}: falta titulo`);
        assert(!/\bluz\b|\bluces\b/i.test(dib.titulo), `${ctx}: titulo usa "luz" en vez de "espacio"`);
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

      if (/^Comprar las correderas/i.test(paso.titulo)) {
        const nPares = d.piezas.filter(p => p.id.startsWith("correderaIzq_")).length;
        const corr = porId("correderaIzq_1_1");
        assert.strictEqual(dibs.length, 2, `${ctx}: debe tener riel de lado y corte`);
        assert(todoTexto.includes(`${nPares} pares`), `${ctx}: falta cantidad de pares (${nPares})`);
        assert(todoTexto.includes(mmEnt(corr.dim[1])) && todoTexto.includes(mmEnt(corr.dim[2])), `${ctx}: faltan largo y alto del riel`);
      }

      if (/^Preparar los costados/i.test(paso.titulo)) {
        assert(dibs.some(x => /espejo/i.test(x.titulo)), `${ctx}: falta dibujo de costados en espejo`);
        assert(todoTexto.includes("Horquilla: sostiene la barra"), `${ctx}: falta explicación de horquilla`);
        for (const c of d.piezas.filter(p => p.id.startsWith("correderaIzq_1_"))) {
          const z = c.pos[2] + c.dim[2] / 2 - zCost;
          assert(todoTexto.includes(`centro: ${mmEnt(z)}`), `${ctx}: falta cota de corredera con punto ${mmEnt(z)}`);
        }
        const angPiso = porId("angPiso_1_1");
        assert(todoTexto.includes(`cara de abajo: ${mmEnt(angPiso.pos[2] - zCost)}`), `${ctx}: falta cota ángulo piso`);
        assert(todoTexto.includes(mmEnt(angPiso.pos[1] - yCost)), `${ctx}: falta distancia al frente del ángulo piso`);
        for (const r of d.piezas.filter(p => /^angRep_\d+_\d+_1$/.test(p.id))) {
          const mNum = r.id.split("_")[1];
          const zc = porId(`costado_${mNum}_1`).pos[2];
          assert(todoTexto.includes(mmEnt(r.pos[2] - zc)), `${ctx}: falta cota ángulo repisa ${r.id}`);
          assert(todoTexto.includes(mmEnt(r.pos[1] - yCost)), `${ctx}: falta distancia al frente repisa`);
        }
        const horq = porId("horquilla_1_1");
        if (horq) {
          assert(todoTexto.includes(`de ${mmEnt(horq.pos[2] - zCost)} a ${mmEnt(horq.pos[2] + horq.dim[2] - zCost)}`), `${ctx}: falta rango horquilla`);
          assert(todoTexto.includes(mmEnt(horq.pos[1] - yCost)), `${ctx}: falta distancia al frente horquilla`);
        }
        for (const b of d.piezas.filter(p => p.id.startsWith("baseBisagraIzq_1_"))) {
          const z = b.pos[2] + b.dim[2] / 2 - zCost;
          assert(todoTexto.includes(`centro: ${mmEnt(z)}`), `${ctx}: falta cota bisagra ${mmEnt(z)}`);
          assert(todoTexto.includes(mmEnt(b.pos[1] - yCost)), `${ctx}: falta distancia al frente bisagra`);
        }
      }

      if (/^Atornillar la tapa trasera/i.test(paso.titulo)) {
        const altoPata = porId("poste_1_1").pos[2];
        assert(todoTexto.includes(`${mmEnt(altoPata)} mm desde el piso`), `${ctx}: debe decir que empieza a 18 mm desde el piso`);
        if (d.piezas.some(p => p.id === "tapaTrasera_2")) {
          const rectsNew = (dibs[0].svg.match(/class="rd-new"/g) || []).length;
          assert.strictEqual(rectsNew, 2, `${ctx}: en ropero doble debe dibujar 2 tapas traseras`);
          const tornillos = (dibs[0].svg.match(/class="rd-tornillo"/g) || []).length;
          assert(tornillos >= 20, `${ctx}: faltan tornillos en los postes del medio`);
        }
      }

      if (/^Unir los dos módulos/i.test(paso.titulo)) {
        assert(/soldador/i.test(todoTexto), `${ctx}: debe indicar que los agujeros los hizo el soldador`);
        assert(todoTexto.includes("Arandela") && todoTexto.includes("Casquillo") && todoTexto.includes("Tuerca soldada"),
          `${ctx}: debe rotular arandela, casquillo y tuerca soldada`);
        for (const p of d.piezas.filter(x => x.id.startsWith("perno_adelante_"))) {
          const z = p.pos[2] + p.dim[2] / 2;
          assert(todoTexto.includes(mmEnt(z)), `${ctx}: falta cota perno ${mmEnt(z)}`);
        }
      }

      if (/^Arrimar a la pared/i.test(paso.titulo)) {
        assert(/2 tornillos 4,8/.test(todoTexto), `${ctx}: debe indicar 2 tornillos 4,8×32 al riel`);
        assert(/1 tornillo 6/.test(todoTexto), `${ctx}: debe indicar 1 tornillo 6×70 a la pared`);
        assert(/Parte acostada/i.test(todoTexto), `${ctx}: debe decir "parte acostada"`);
        assert(/Riel de atrás/i.test(todoTexto), `${ctx}: debe rotular "riel de atrás"`);
        assert(/Broca 8/i.test(todoTexto), `${ctx}: falta orden con broca de 8`);
      }

      if (/^Colocar y atornillar los costados/i.test(paso.titulo)) {
        const mCost = d.marcas.find(m => /Tornillos de los costados/i.test(m.pieza));
        const nums = mCost.texto.match(/a\s+([\d.,\s]+y\s+[\d.,]+)\s*mm/i)[1]
          .split(/[,y]+/).map(s => Number(s.trim().replace(",", ".")));
        for (const z of nums) {
          assert(todoTexto.includes(mmEnt(z)), `${ctx}: falta altura tornillo costado ${mmEnt(z)}`);
        }
        const pAdel = porId("poste_1_1");
        const pAtras = porId("poste_1_3");
        const distAdel = Math.round((pAdel.pos[1] + pAdel.dim[1] / 2) - cost1.pos[1]);
        const distAtras = Math.round((cost1.pos[1] + cost1.dim[1]) - (pAtras.pos[1] + pAtras.dim[1] / 2));
        assert(todoTexto.includes(`${distAdel} mm`) && todoTexto.includes(`${distAtras} mm`),
          `${ctx}: falta distancia del tornillo del costado al borde (${distAdel} / ${distAtras})`);
      }

      if (/^Colocar el techo/i.test(paso.titulo)) {
        assert.strictEqual(dibs.length, 4, `${ctx}: debe traer 4 dibujos (iso, frente y corte)`);
        assert(/3 adelante y 3 atrás/.test(todoTexto), `${ctx}: falta 3 adelante y 3 atrás`);
      }

      if (/^Armar el piso de la ropa/i.test(paso.titulo)) {
        assert.strictEqual(dibs.length, 4, `${ctx}: debe traer 4 dibujos (iso, vista abajo, tubo y ángulo)`);
        const piso = porId("pisoRopa_1");
        assert(todoTexto.includes(mmEnt(piso.pos[2])), `${ctx}: falta altura abajo del piso`);
        assert(todoTexto.includes("80 y 420"), `${ctx}: falta distancia de tornillos del ángulo del piso`);
        assert(/soldador/i.test(todoTexto), `${ctx}: debe aclarar que los agujeros los hizo el soldador`);
      }

      if (/^Colocar la barra/i.test(paso.titulo)) {
        const barra = porId("barra_1");
        const zEje = mmEnt(barra.pos[2] + barra.dim[2] / 2);
        assert(/20,5 a 22/.test(todoTexto) && /15 mm/.test(todoTexto), `${ctx}: faltan medidas de la U de la horquilla`);
        assert(todoTexto.includes(`${zEje} mm desde el piso, al centro de la barra`), `${ctx}: falta texto de altura al centro de la barra`);
      }

      if (/^Colocar las repisas/i.test(paso.titulo)) {
        assert.strictEqual(dibs.length, 4, `${ctx}: debe traer 4 dibujos (iso, vista abajo, tubo y ángulo)`);
        const rep = porId("repisa_1_1");
        const retiro = mmEnt(rep.pos[1] - yCost);
        assert(todoTexto.includes("80 y 380"), `${ctx}: falta distancia de tornillos del ángulo de repisa`);
        assert(todoTexto.includes(`La repisa queda ${retiro} mm detrás del frente`), `${ctx}: falta nota de retiro de repisa`);
      }

      if (/^Armar las cajas/i.test(paso.titulo)) {
        const lado = porId("ladoCajaIzq_1_1");
        assert.strictEqual(dibs.length, 4, `${ctx}: debe traer 4 dibujos`);
        assert(todoTexto.includes(`${mmEnt(lado.dim[1])} mm`), `${ctx}: falta largo de los lados`);
        assert(todoTexto.includes("2 en cada esquina, uno arriba del otro"), `${ctx}: falta aclaración de 2 en cada esquina`);
        assert(/Confirmat: tornillo grueso/.test(todoTexto), `${ctx}: falta explicación de confirmat`);
      }

      if (/^Colocar cajones/i.test(paso.titulo)) {
        assert.strictEqual(dibs.length, 7, `${ctx}: debe traer 7 dibujos (iso, costado, frente y corte)`);
        const f1 = porId("frenteCajon_1_1");
        const f2 = porId("frenteCajon_1_2");
        const caja1 = porId("fondoCaja_1_1");
        const caja2 = porId("fondoCaja_1_2");
        const lado1 = porId("ladoCajaIzq_1_1");
        const corr1 = porId("correderaIzq_1_1");
        const pta = porId("puerta_1_1");
        const tir1 = d.piezas.find(p => p.id.startsWith("tiradorCaj_1_1"));

        const zCorrCaja = (corr1.pos[2] + corr1.dim[2] / 2) - caja1.pos[2];
        const hCaja = caja1.dim[2] + lado1.dim[2];
        const baja1 = caja1.pos[2] - f1.pos[2];
        const sube1 = (f1.pos[2] + f1.dim[2]) - (caja1.pos[2] + hCaja);
        const baja2 = caja2.pos[2] - f2.pos[2];
        const sube2 = (f2.pos[2] + f2.dim[2]) - (caja2.pos[2] + hCaja);
        const sobresale = caja1.pos[0] - f1.pos[0];
        const zTir = (tir1.pos[2] + tir1.dim[2] / 2) - f1.pos[2];

        assert(todoTexto.includes(`centro a ${mmEnt(zCorrCaja)} mm`), `${ctx}: falta centro de corredera en caja (${mmEnt(zCorrCaja)})`);
        assert(todoTexto.includes(`baja ${mmEnt(baja1)}, sube ${mmEnt(sube1)}`), `${ctx}: falta frente sobre caja 1`);
        assert(todoTexto.includes(`baja ${mmEnt(baja2)}, sube ${mmEnt(sube2)}`), `${ctx}: falta frente sobre caja 2`);
        assert(todoTexto.includes(`Sobresale ${mmEnt(sobresale)} mm`), `${ctx}: falta cuánto sobresale a cada lado`);
        assert(todoTexto.includes(`a ${mmEnt(zTir)} mm desde abajo`), `${ctx}: falta altura del tirador`);
        assert(todoTexto.includes(mmEnt(f1.pos[2])), `${ctx}: falta espacio abajo`);
        assert(todoTexto.includes(mmEnt(f2.pos[2] - (f1.pos[2] + f1.dim[2]))), `${ctx}: falta espacio entre frentes`);
        assert(todoTexto.includes(mmEnt(pta.pos[2] - (f2.pos[2] + f2.dim[2]))), `${ctx}: falta espacio sobre cajón`);
      }

      if (/^Colgar y ajustar/i.test(paso.titulo)) {
        assert.strictEqual(dibs.length, 5, `${ctx}: debe traer 5 dibujos (frente, puerta por dentro y vista desde arriba)`);
        const p1 = porId("puerta_1_1");
        const p2 = porId("puerta_1_2");
        const poste = porId("poste_1_1");
        const f2 = porId("frenteCajon_1_2");
        const cazs = d.piezas.filter(p => p.id.startsWith("cazoletaIzq_1_"));
        const tir = porId("tiradorPta_1_1");

        assert(todoTexto.includes(mmEnt(p2.pos[0] - (p1.pos[0] + p1.dim[0]))), `${ctx}: falta espacio entre puertas`);
        assert(todoTexto.includes(mmEnt(p1.pos[0] - (poste.pos[0] + poste.dim[0]))), `${ctx}: falta espacio con poste`);
        assert(todoTexto.includes(mmEnt(p1.pos[2] - (f2.pos[2] + f2.dim[2]))), `${ctx}: falta espacio puerta sobre cajón`);
        assert(/Borde puerta/i.test(todoTexto), `${ctx}: falta rotular entre puerta y poste`);
        for (const c of cazs) {
          const z = (c.pos[2] + c.dim[2] / 2) - p1.pos[2];
          assert(todoTexto.includes(`centro: ${mmEnt(z)} mm`), `${ctx}: falta centro de cazoleta ${mmEnt(z)}`);
        }
        const xCaz = (cazs[0].pos[0] + cazs[0].dim[0] / 2) - p1.pos[0];
        assert(todoTexto.includes(mmTxt(xCaz)), `${ctx}: falta distancia de cazoleta al borde (${mmTxt(xCaz)})`);
        assert(todoTexto.includes(`Ø${mmEnt(cazs[0].dim[0])}`), `${ctx}: falta diámetro de cazoleta`);
        const zTir = (tir.pos[2] + tir.dim[2] / 2) - p1.pos[2];
        const xTir = (p1.pos[0] + p1.dim[0]) - (tir.pos[0] + tir.dim[0] / 2);
        assert(todoTexto.includes(mmEnt(zTir)) && todoTexto.includes(mmEnt(xTir)), `${ctx}: falta posición del tirador en puerta`);
        assert(dibs.some(x => /vista desde arriba/i.test(x.titulo)), `${ctx}: debe decir "vista desde arriba"`);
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
  assert(svgBase.includes(`Corredera 1, centro: ${cotaBase}`), "El dibujo base debe contener la cota original");
  assert(svgMov.includes(`Corredera 1, centro: ${cotaMov}`) && !svgMov.includes(`Corredera 1, centro: ${cotaBase}`),
    `Al correr la corredera 50 mm la cota debe cambiar de ${cotaBase} a ${cotaMov}`);
}

console.log(`OK: ${ANCHOS.length * ALTOS.length} combinaciones, ${totalDibujos} dibujos verificados sin solapes, cruces ni errores.`);

// 28-12: el espejo va a escala y en el mismo orden de alturas que las piezas
{
  const R = require("../app/ropero_metal.js"), B = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 900]) for (const alto of [2100, 1870]) {
    const d = R.despiece({ ancho, fondo: 600, alto }), i = d.pasos.findIndex(p => p.titulo.startsWith("Preparar los costados"));
    const svg = B.paso(d, i).find(x => /espejo/.test(x.titulo)).svg;
    const cajas = [...svg.matchAll(/<rect ([^>]*data-espejo="([^"]+)"[^>]*)/g)].map(m => ({ id: m[2], y: +/ y="([-\d.]+)"/.exec(" " + m[1])[1] + +/height="([-\d.]+)"/.exec(m[1])[1] / 2 }));
    ok(cajas.length >= 14 && cajas.length % 2 === 0, `espejo ${ancho}: ${cajas.length} herrajes`);
    const z = id => { const p = d.piezas.find(q => q.id === id); return p.pos[2] + p.dim[2] / 2; };
    for (const a of cajas) for (const b of cajas) if (z(a.id) > z(b.id) + 25) ok(a.y < b.y, `espejo ${ancho}: ${a.id} debe ir más arriba que ${b.id}`);
  }
  console.log("OK espejo a escala");
}

// 28-12 tarde: ningún paso sin broca, ningún tornillo choca con otro y la percha pasa
{
  const R = require("../app/ropero_metal.js"), B = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 1500, 900]) for (const alto of [2100, 1870]) {
    const d = R.despiece({ ancho, fondo: 600, alto }), t = d.tornillos, e = `${ancho}x${alto}`, P = id => d.piezas.find(p => p.id === id);
    for (const p of d.pasos) {
      ok(p.broca, `${e}: ${p.titulo} sin broca`);
      for (const k of p.usa.filter(x => /broca/.test(x))) ok(d.compras.ferreteria.some(c => c.clave === k), `${e}: ${k} no está en la compra`);
      if (/\b2,5 mm/.test(p.broca)) ok(p.usa.includes("fer_broca25"), `${e}: ${p.titulo} pide 2,5 y no la trae`);
      if (/\b5 mm (en|para)/.test(p.broca.replace(/2,5 mm/g, ""))) ok(p.usa.includes("fer_broca5"), `${e}: ${p.titulo} pide 5 y no la trae`);
    }
    // percha: 51 mm sobre la barra hasta lo primero que estorbe
    const ba = P("barra_1"), arriba = d.piezas.filter(p => /^(repisa|refRep)_1_/.test(p.id)).map(p => p.pos[2]);
    ok(Math.min(...arriba) - (ba.pos[2] + ba.dim[2]) >= 51, `${e}: la percha no pasa`);
    const hq = P("horquilla_1_1");
    for (const b of d.piezas.filter(p => /^baseBisagraIzq_1_/.test(p.id))) ok(b.pos[1] + b.dim[1] < hq.pos[1] || b.pos[2] > hq.pos[2] + hq.dim[2] || b.pos[2] + b.dim[2] < hq.pos[2], `${e}: horquilla y bisagra`);
    // caja: el confirmat del fondo sube 32 mm; no llega ni al de la esquina ni al del frente
    const lado = P("ladoCajaIzq_1_1"), fr = P("frenteCaja_1_1"), sube = 50 - 18;
    ok(t.fondoLado.length * 2 + 2 === 8 && t.esquina.length * 4 === 8 && t.frenteAlto.length * 3 === 6, `${e}: cantidades`);
    ok(18 + sube + 3.5 + 3.5 <= t.esquina[0], `${e}: confirmat del fondo contra el de la esquina`);
    ok(sube + 3.5 + 2 < t.frenteAlto[0], `${e}: confirmat del fondo contra el 4x30`);
    ok(t.esquina.every(v => v - 18 >= 40 && 18 + lado.dim[2] - v >= 40), `${e}: esquina a menos de 40 de la punta`);
    ok(t.frentePunta > sube + 3.5 + 2 && t.frenteAlto.every(v => v >= 25 && fr.dim[2] - v >= 25), `${e}: 4x30 y su borde`);
    // las cabezas del tirador (agujero de 12) no pisan los 4x30 aunque el tirador tenga los agujeros a 64
    for (const p of d.piezas.filter(p => /^tiradorCaj_1_/.test(p.id))) for (const k of [-64, -48, -32, 32, 48, 64]) {
      const x = p.pos[0] + 80 + k - fr.pos[0], caja = P(`frenteCaja_1_${p.id.split("_")[2]}`), z = p.pos[2] + 6 - caja.pos[2];
      for (const c of [t.frentePunta, fr.dim[0] / 2, fr.dim[0] - t.frentePunta]) for (const h of t.frenteAlto) ok(Math.hypot(x - c, z - h) > 6 + 4, `${e}: tirador contra 4x30`);
    }
    // techo: los tornillos no caen sobre los ángulos de la pared
    const te = P("techo_1"), xs = [t.techo.punta, te.dim[0] / 2, te.dim[0] - t.techo.punta].map(x => te.pos[0] + x);
    const an = d.piezas.filter(p => /pared/i.test(p.id) && p.dim[0] <= 60 && p.pos[0] < te.pos[0] + te.dim[0]);
    ok(an.length >= 2, `${e}: no hallo los ángulos de pared`);
    for (const g of an) for (const x of xs) ok(x < g.pos[0] - 5 || x > g.pos[0] + g.dim[0] + 5, `${e}: tornillo del techo sobre ${g.id}`);
    // corredera: al ras de la tabla y 1,6 a 3,2 mm detrás del frente de la caja (hoja CSH 1170)
    const co = P("correderaIzq_1_1"), dy = co.pos[1] - P("fondoCaja_1_1").pos[1];
    ok(co.pos[1] === P("costado_1_1").pos[1] && dy >= 1.6 && dy <= 3.2, `${e}: corredera`);
    const todo = d.pasos.map((_, i) => B.paso(d, i).map(x => x.svg).join("")).join("");
    for (const v of [...t.esquina, ...t.fondoLado, ...t.frenteAlto]) ok(todo.includes(`>${v}<`), `${e}: ${v} no está dibujado`);
  }
  console.log("OK brocas, percha y tornillos sin choques");
}

// 28-12: el corte dice la verdad: puertas y frentes por delante del marco; costado, techo y piso al ras
{
  const R = require("../app/ropero_metal.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 900]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), P = id => d.piezas.find(p => p.id === id), marco = P("poste_1_1").pos[1];
    for (const id of ["puerta_1_1", "frenteCajon_1_1", "frenteCajon_1_2"]) ok(P(id).pos[1] + P(id).dim[1] === marco - 2, `${id} no pasa por delante del marco`);
    for (const id of ["costado_1_1", "techo_1", "pisoRopa_1"]) ok(P(id).pos[1] === marco, `${id} no está al ras del marco`);
    const ta = P("tapaTrasera_1"), po = P("poste_1_1");
    ok(ta.pos[0] === po.pos[0] && ta.pos[2] === po.pos[2] && po.dim[0] === 40, "la tapa no empieza al ras del poste: 20 mm no es su centro");
  }
  console.log("OK corte de costado");
}

// 28-12 (Inés): parado adentro, el costado izquierdo tiene el frente a la izquierda. El espejo decía lo contrario
{
  const R = require("../app/ropero_metal.js"), B = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 900]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), i = d.pasos.findIndex(p => p.titulo.startsWith("Preparar los costados"));
    const svg = B.paso(d, i).find(x => /espejo/.test(x.titulo)).svg, X = n => +new RegExp(`<text [^>]*\\bx="([-\\d.]+)"[^>]*>${n}<`).exec(svg)[1];
    const bis = [...svg.matchAll(/<rect ([^>]*data-espejo="baseBisagraIzq[^>]*)/g)].map(m => +/ x="([-\d.]+)"/.exec(" " + m[1])[1]).sort((a, b) => a - b);
    ok(bis.length >= 4, "faltan bisagras en el espejo");
    ok(X("Derecho") < bis[0] && X("Izquierdo") > bis[bis.length - 1], `espejo ${ancho}: izquierdo y derecho cambiados`);
  }
  console.log("OK lados del espejo");
}

// 01-01 (Carmen): cuántas puertas y repisas, desde dónde se mira el espejo, y alturas que sirven aunque se alarguen las patas
{
  const R = require("../app/ropero_metal.js"), B = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 900]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), dib = t => B.paso(d, d.pasos.findIndex(p => p.titulo.startsWith(t)));
    const n = r => d.piezas.filter(p => r.test(p.id)).length, co = d.piezas.find(p => p.id === "costado_1_1");
    ok(dib("Colgar y ajustar").some(x => x.titulo.includes(`${n(/^puerta_/)} en total`)), `${ancho}: cuántas puertas`);
    const tr = dib("Colocar las repisas")[0].titulo.replace(/módulo \d/g, "").match(/\d+/g).map(Number);
    ok.strictEqual(tr.reduce((s, v) => s + v, 0), n(/^repisa_/), `${ancho}: cuántas repisas`);
    const al = dib("Colocar y atornillar").find(x => /^Alturas/.test(x.titulo)).svg, tabla = /(\d+(?:, \d+)*) y (\d+) mm/.exec(al.split("Alargaste")[1]);
    const dePiso = [...new Set([...al.matchAll(/>(\d+) mm</g)].map(m => +m[1]))].sort((a, b) => a - b);
    ok.deepStrictEqual([...tabla[1].split(", "), tabla[2]].map(v => +v + co.pos[2]), dePiso, `${ancho}: alturas desde la tabla y desde el piso`);
    ok(/a tu izquierda/.test(dib("Preparar los costados").find(x => /espejo/.test(x.titulo)).svg));
    // la puerta vista por dentro con las bisagras a la izquierda es la derecha
    const pd = d.piezas.find(p => p.id === "puerta_1_2"), cz = d.piezas.filter(p => /^cazoleta/.test(p.id) && p.pos[0] >= pd.pos[0] && p.pos[0] < pd.pos[0] + pd.dim[0]);
    ok(cz.length >= 3 && cz.every(p => p.pos[0] > pd.pos[0] + pd.dim[0] / 2), `${ancho}: bisagras de la puerta derecha`);
  }
  console.log("OK cantidades, espejo y alturas desde la tabla");
}

// 01-01-2027 (Teresa; aprobado por Ronald): en el paso 14 el tirador se mide en el frente y ninguna línea dice lo contrario
{
  const s = require("fs").readFileSync(require("path").join(__dirname, "../app/ropero_dibujos.js"), "utf8"), ok = require("assert");
  ok(s.includes("El tirador se mide en el frente, no en la caja") && !s.includes("Medidas desde abajo y frente de la caja"), "paso 14: el tirador se contradice");
  console.log("OK el tirador del paso 14 se mide en el frente");
}
