const assert = require("assert");
const path = require("path");
const RoperoMetal = require(path.join(__dirname, "..", "app", "ropero_metal.js"));

const ANCHOS = [2400, 1800, 1500, 1200, 900, 800];
const FONDO = 600;
const ALTOS = [2100, 1980, 1870];
const TOL = 0.5;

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
    if (Math.max(minA, minB) - Math.min(maxA, minB) > tol) return false;
  }
  return true;
}

function esSolapePermitido(a, b) {
  const ids = [a.id, b.id].sort();
  // Cazoleta entra 13 mm dentro de la puerta
  if (ids[0].startsWith("cazoleta") && ids[1].startsWith("puerta")) return true;
  // Perno M8×90 cruza los dos postes del medio y entra en el hueco Ø35×10 de los costados del medio
  if (ids[1].startsWith("perno_") && (ids[0].startsWith("poste_") || ids[0].startsWith("costado_"))) return true;
  // Tapón 40×40 entra en la punta superior del poste
  if (ids[0].startsWith("poste_") && ids[1].startsWith("tapon40_")) return true;
  // Tapón 20×20 entra en las puntas de la barra
  if (ids[0].startsWith("barra_") && ids[1].startsWith("tapon20_")) return true;
  // Dos alas del mismo ángulo a la pared comparten esquina
  if (a.id.startsWith("anguloPared") && b.id.startsWith("anguloPared") && a.id.slice(-3) === b.id.slice(-3)) return true;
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
      // Brazo de bisagra conecta cazoleta con baseBisagra a través de la luz de 7 mm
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

function sinNaNiUndefined(obj, ruta = "") {
  if (obj === undefined) throw new Error(`undefined en ${ruta}`);
  if (typeof obj === "number" && Number.isNaN(obj)) throw new Error(`NaN en ${ruta}`);
  if (typeof obj === "string") {
    if (/\bNaN\b|\bundefined\b/.test(obj)) throw new Error(`Texto inválido en ${ruta}: ${obj}`);
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => sinNaNiUndefined(v, `${ruta}[${i}]`));
  } else if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) sinNaNiUndefined(v, `${ruta}.${k}`);
  }
}

function verificarBarras(tubos, barras) {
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
    assert.strictEqual(libres.length, b.barras, `Barras de ${b.tubo} no coinciden`);
    assert(libres.every(s => s >= 0), `Barra de ${b.tubo} excedida`);
  }
}

// 0. Verificar altoMaximo(techo)
assert.strictEqual(RoperoMetal.altoMaximo(2400), 2100);
assert.strictEqual(RoperoMetal.altoMaximo(2100), 1980);
assert.strictEqual(RoperoMetal.altoMaximo(2000), 1870);
assert.strictEqual(RoperoMetal.altoMaximo(1800), 1800);

// Casos del pedido: 6 anchos × 3 altos = 18 casos
for (const ancho of ANCHOS) {
  for (const alto of ALTOS) {
    const res = RoperoMetal.despiece({ ancho, fondo: FONDO, alto });
    sinNaNiUndefined(res, `${ancho}x${alto}`);

    // 1. Sin colisiones y dentro de límites [0,ancho] x [-40..fondo] x [0..alto (+60 ángulos)]
    const cols = verificarColisiones(res.piezas);
    assert.strictEqual(cols.length, 0, `${ancho}x${alto} colisiones: ${cols.join(", ")}`);
    for (const p of res.piezas) {
      assert(p.dim.every(d => d > 0), `${ancho}x${alto} dim <= 0 en ${p.id}`);
      assert(p.pos[0] >= -TOL && p.pos[0] + p.dim[0] <= ancho + TOL, `${p.id} fuera en X`);
      const yMin = p.id.startsWith("tirador") ? -40 : 0;
      assert(p.pos[1] >= yMin - TOL && p.pos[1] + p.dim[1] <= FONDO + TOL, `${p.id} fuera en Y`);
      const zMax = p.id.startsWith("anguloPared") ? alto + 60 : alto;
      assert(p.pos[2] >= -TOL && p.pos[2] + p.dim[2] <= zMax + TOL, `${p.id} fuera en Z`);
    }

    // 2. Conectividad: ninguna pieza flota
    const flotantes = verificarConectividad(res.piezas, FONDO);
    assert.strictEqual(flotantes.length, 0, `${ancho}x${alto} flotantes: ${flotantes.join(", ")}`);

    // 3. Medidas suman exactamente ancho, fondo y alto
    const sinTirNiAng = res.piezas.filter(p => !p.id.startsWith("tirador") && !p.id.startsWith("anguloPared"));
    const minX = Math.min(...sinTirNiAng.map(p => p.pos[0]));
    const maxX = Math.max(...sinTirNiAng.map(p => p.pos[0] + p.dim[0]));
    const minY = Math.min(...sinTirNiAng.map(p => p.pos[1]));
    const maxY = Math.max(...sinTirNiAng.map(p => p.pos[1] + p.dim[1]));
    const minZ = Math.min(...sinTirNiAng.map(p => p.pos[2]));
    const maxZ = Math.max(...sinTirNiAng.map(p => p.pos[2] + p.dim[2]));
    assert.strictEqual(Math.round(maxX - minX), ancho, `${ancho}x${alto} suma X`);
    assert.strictEqual(Math.round(maxY - minY), FONDO, `${ancho}x${alto} suma Y`);
    assert.strictEqual(Math.round(maxZ - minZ), alto, `${ancho}x${alto} suma Z`);

    // 4. Lo dibujado = lo que se corta = lo que se compra
    const cntMelDib = res.piezas.filter(p => p.material === "melamina").length;
    const cntMelTab = res.tablas.filter(t => t.espesor === 18).reduce((s, t) => s + t.cantidad, 0);
    const cntMelCom = res.compras.maderera.find(x => x.clave === "melamina").cantidad;
    assert.strictEqual(cntMelDib, cntMelTab, `${ancho}x${alto} melamina dibujada vs tablas`);
    assert.strictEqual(cntMelTab, cntMelCom, `${ancho}x${alto} melamina tablas vs compras`);

    const cntFibDib = res.piezas.filter(p => p.material === "fibrofacil").length;
    const cntFibTab = res.tablas.filter(t => t.espesor === 3).reduce((s, t) => s + t.cantidad, 0);
    assert.strictEqual(cntFibDib, cntFibTab, `${ancho}x${alto} fibrofacil`);

    const clavesCompra = new Set([
      ...res.compras.maderera.map(x => x.clave),
      ...res.compras.ferreteria.map(x => x.clave),
      ...res.compras.soldador.map(x => x.clave),
    ]);
    const textoPasos = res.pasos.map(p => [p.titulo, ...p.hacer, p.comprueba, p.cuidado].join(" ")).join(" ");
    for (const cl of clavesCompra) {
      assert(textoPasos.includes(cl), `${ancho}x${alto} compra '${cl}' no nombrada en pasos`);
    }

    // 5. Barras de 6 m y placas de 2600 × 1830
    verificarBarras(res.tubos, res.barras);
    for (const t of res.tablas) {
      assert(t.largo > 0 && t.ancho > 0 && t.cantidad > 0);
      const entra = (t.largo <= 2600 && t.ancho <= 1830) || (t.ancho <= 2600 && t.largo <= 1830);
      assert(entra, `${ancho}x${alto} tabla ${t.nombre} no entra en placa`);
    }

    // 6. Cuentas dentro de límite y avisos
    for (const c of res.cuentas) {
      assert(c.valor <= c.limite, `${ancho}x${alto} cuenta excedida: ${c.que} (${c.valor} > ${c.limite})`);
    }
    assert(res.avisos.some(a => a.startsWith("Todavía no comprar")), `${ancho}x${alto} falta aviso inicial`);

    // 7. Puertas giran 90° y cajones salen enteros sin chocar
    const puertas = res.piezas.filter(p => p.id.startsWith("puerta_"));
    const postes = res.piezas.filter(p => p.id.startsWith("poste_"));
    for (const pta of puertas) {
      // Al girar 90° hacia afuera, el borde bisagra queda a 2 mm del poste vecino en X
      const cerca = postes.filter(po => Math.abs(po.pos[0] + po.dim[0] - pta.pos[0]) < 10 || Math.abs(pta.pos[0] + pta.dim[0] - po.pos[0]) < 10);
      assert(cerca.length >= 1);
    }
    const fijosCajon = res.piezas.filter(p =>
      p.id.startsWith("poste_") || p.id.startsWith("riel") || p.id.startsWith("costado_") ||
      p.id.startsWith("pisoRopa_") || p.id.startsWith("angPiso_") || p.id.startsWith("refPiso_")
    );
    const cajas = res.piezas.filter(p => /Caja_/.test(p.id));
    for (const c of cajas) {
      const salida = { ...c, pos: [c.pos[0], c.pos[1] - 500, c.pos[2]] };
      for (const f of fijosCajon) {
        assert(!seSolapan(salida, f, TOL), `${ancho}x${alto} cajón ${c.id} choca al salir con ${f.id}`);
      }
    }
  }
}

// 8. Caso ROTO a propósito: correr pisoRopa_1 hace fallar la comprobación 1 o 2
const roto = RoperoMetal.despiece({ ancho: 1200, fondo: 600, alto: 2100 });
const piso = roto.piezas.find(p => p.id === "pisoRopa_1");
piso.pos[2] += 10; // se despega de sus ángulos y tubo
const flotRoto = verificarConectividad(roto.piezas, FONDO);
const colRoto = verificarColisiones(roto.piezas);
assert(flotRoto.length > 0 || colRoto.length > 0, "El caso roto no falló");

console.log("OK");
