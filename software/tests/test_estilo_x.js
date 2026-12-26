/* Pruebas de la vista previa «con X y malla» y los extras. Uso: node software/tests/test_estilo_x.js */
const path = require("path");
const app = path.join(__dirname, "..", "app");
const EstiloX = require(path.join(app, "estilo_x.js"));
const MotorMetal = require(path.join(app, "motor_metal.js"));

let comprobaciones = 0;
const fallas = [], avisos = [];
const ok = (cond, msg) => { comprobaciones++; if (!cond) fallas.push(msg); };

const receta = (A, P, H, lado) => ({
  dimensiones: { ancho: A, profundidad: P, alto: H }, tapa: { tipo: "doble_18" }, material: { color: "Roble" },
  pasacables: { cantidad: lado ? 3 : 2, diametro: 60 }, bandeja: true,
  brazo: lado ? { lado, largo: 1200, fondo: 600 } : null,
});
const TODO = { estiloX: true, estante: true, elevador: true, led: true, repisaPared: true };

const E = 0.5;
const seMeten = (a, b) => [0, 1, 2].every(i => a.pos[i] + E < b.pos[i] + b.dim[i] && b.pos[i] + E < a.pos[i] + a.dim[i]);
const seTocan = (a, b) => [0, 1, 2].every(i => a.pos[i] <= b.pos[i] + b.dim[i] + E && b.pos[i] <= a.pos[i] + a.dim[i] + E);
// Diagonal: se recorre su eje y se mira si la barra (20×20) entra en la caja.
function diagonalEntra(g, c) {
  const [a, b] = g.puntos, r = g.grosor / 2;
  for (let k = 0; k <= 400; k++) {
    const q = a.map((v, i) => v + (b[i] - v) * k / 400);
    if ([0, 1, 2].every(i => q[i] + r > c.pos[i] + E && q[i] - r < c.pos[i] + c.dim[i] - E)) return true;
  }
  return false;
}
const puntoToca = (q, c) => [0, 1, 2].every(i => q[i] >= c.pos[i] - E && q[i] <= c.pos[i] + c.dim[i] + E);

function revisar(etq, r, extras) {
  const d = MotorMetal.despiece(r);
  const antes = JSON.stringify(d);
  const lista = EstiloX.piezas(r, d, extras);
  ok(JSON.stringify(d) === antes, `${etq}: la función cambió «d»`);
  const cajas = lista.filter(p => p.pos), diagonales = lista.filter(p => p.puntos);
  cajas.forEach(p => ok(p.dim.every(v => v > 0), `${etq}: ${p.nombre} con medida negativa o cero`));

  // 1. Nada se mete en otra cosa (se compara todo par donde al menos una pieza es nueva o movida)
  const igualQueAntes = p => d.piezas.some(o => o.nombre === p.nombre && String(o.pos) === String(p.pos) && String(o.dim) === String(p.dim));
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    const a = cajas[i], b = cajas[j];
    if (igualQueAntes(a) && igualQueAntes(b)) continue;
    ok(!seMeten(a, b), `${etq}: «${a.nombre}» se mete en «${b.nombre}»`);
  }
  diagonales.forEach(g => cajas.filter(c => c.marco !== g.marco).forEach(c =>
    ok(!diagonalEntra(g, c), `${etq}: «${g.nombre}» se mete en «${c.nombre}»`)));

  // 2. Pasacables: nada debajo de la tapa en el agujero y nada encima que lo tape
  const H = r.dimensiones.alto;
  d.perforaciones.filter(h => h.diametro >= 20).forEach(h => {
    const hueco = { pos: [h.x - h.diametro / 2, h.y - h.diametro / 2, H - d.espesorTapa - 30], dim: [h.diametro, h.diametro, d.espesorTapa + 30 + 200] };
    cajas.filter(c => !/[Tt]apa/.test(c.nombre) && !/^Bandeja/.test(c.nombre) && !c.cosa).forEach(c => {
      if (!seMeten(hueco, c)) return comprobaciones++;
      const linea = `${etq}: «${c.nombre}» tapa un pasacables (x=${h.x})`;
      // Las piezas del motor de siempre no son de esta vista previa: se avisa, no se oculta.
      if (c.nuevo) ok(false, linea); else avisos.push("YA VENÍA DEL MOTOR: " + linea);
    });
  });

  // 3. Todo lo de metal queda unido a una pata (nada flota)
  const metal = cajas.filter(p => p.material === "metal" || p.material === MotorMetal.MATERIAL_TUBO || /^(Oreja|Bandeja)/.test(p.nombre));
  const unidas = new Set(metal.filter(p => /[Pp]ata/.test(p.nombre)));
  for (const p of unidas) metal.forEach(q => { if (!unidas.has(q) && seTocan(p, q)) unidas.add(q); });
  metal.forEach(p => ok(unidas.has(p), `${etq}: «${p.nombre}» flota`));
  // Una mitad de la X termina contra la barra entera de su mismo marco: se comprueba la distancia a su eje
  const enLaEntera = (g, q) => {
    if (!/X mitad/.test(g.nombre)) return false;
    const [u, v] = diagonales.find(h => h.marco === g.marco && /X entera/.test(h.nombre)).puntos;
    const w = v.map((x, i) => x - u[i]), k = w.reduce((s, x, i) => s + x * (q[i] - u[i]), 0) / w.reduce((s, x) => s + x * x, 0);
    return k > 0 && k < 1 && Math.hypot(...w.map((x, i) => u[i] + x * k - q[i])) <= g.grosor / 2 + E;
  };
  diagonales.forEach(g => g.puntos.forEach(q => ok(metal.some(c => c.marco === g.marco && puntoToca(q, c)) || enLaEntera(g, q), `${etq}: punta de «${g.nombre}» suelta`)));
  cajas.filter(p => ["melamina", "luz", "escuadra", "cpu", "nas", "planta"].includes(p.material) && p.nuevo).forEach(p =>
    ok(p.nombre === "Repisa de pared" || cajas.some(q => q !== p && seTocan(p, q)) || p.pos[2] === 0 ||
       (p.nombre === "Luz LED" && !extras.elevador), `${etq}: «${p.nombre}» no se apoya en nada`));
  return { d, lista, cajas };
}

// Aire de la CPU y rodillas
function holguras(etq, r, extras, estricto) {
  const { lista, cajas } = revisar(etq, r, extras);
  const c = cajas.find(p => p.nombre === "CPU");
  ok(String(c.dim) === "285,440,399", `${etq}: medidas de la CPU`);
  const arriba = EstiloX.aireSobreCPU(lista);
  let lado = Infinity;
  cajas.filter(p => p !== c && [1, 2].every(i => p.pos[i] < c.pos[i] + c.dim[i] && p.pos[i] + p.dim[i] > c.pos[i])).forEach(p => {
    lado = Math.min(lado, Math.max(c.pos[0] - (p.pos[0] + p.dim[0]), p.pos[0] - (c.pos[0] + c.dim[0])));
  });
  const k = EstiloX.rodillas(r, lista);
  const linea = `${etq}: CPU con ${Math.round(arriba)} mm arriba y ${lado === Infinity ? "todo libre" : Math.round(lado) + " mm"} al lado; rodillas ${Math.round(k.ancho)} de ancho × ${Math.round(k.alto)} de alto`;
  const bien = arriba >= 80 && lado >= 30 && k.ancho >= 700 && k.alto >= 600;
  if (estricto) ok(bien, linea);
  if (!bien && !estricto) avisos.push(linea);
  return linea;
}

// ¿Toda la melamina entra en una placa de 2600×1830 con 4 mm de sierra, sin girar las tablas?
function acomodar(tablas) {
  const PL = 2600, PA = 1830, S = 4;
  let libres = [{ x: 0, y: 0, w: PL + S, h: PA + S }];
  const fuera = [];
  for (const t of [...tablas].sort((a, b) => b.w * b.h - a.w * a.h)) {
    const w = t.w + S, h = t.h + S;
    const hueco = libres.filter(f => w <= f.w && h <= f.h).sort((a, b) => a.y - b.y || a.x - b.x)[0];
    if (!hueco) { fuera.push(t); continue; }
    const u = { x: hueco.x, y: hueco.y, w, h };
    const nuevos = [];
    libres.forEach(f => {
      if (u.x >= f.x + f.w || u.x + u.w <= f.x || u.y >= f.y + f.h || u.y + u.h <= f.y) return nuevos.push(f);
      if (u.x > f.x) nuevos.push({ x: f.x, y: f.y, w: u.x - f.x, h: f.h });
      if (u.x + u.w < f.x + f.w) nuevos.push({ x: u.x + u.w, y: f.y, w: f.x + f.w - u.x - u.w, h: f.h });
      if (u.y > f.y) nuevos.push({ x: f.x, y: f.y, w: f.w, h: u.y - f.y });
      if (u.y + u.h < f.y + f.h) nuevos.push({ x: f.x, y: u.y + u.h, w: f.w, h: f.y + f.h - u.y - u.h });
    });
    libres = nuevos.filter((a, i) => !nuevos.some((b, j) => j !== i && a.x >= b.x && a.y >= b.y &&
      a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.w !== b.w || a.h !== b.h || a.x !== b.x || a.y !== b.y)));
  }
  return fuera;
}

const BASE = receta(2000, 800, 750, "der");
const lineas = [];
lineas.push(holguras("200×80×75 en L derecha, todo puesto", BASE, TODO, true));
lineas.push(holguras("200×80×75 en L izquierda, todo puesto", receta(2000, 800, 750, "izq"), TODO, true));
holguras("200×80×75 sencillo con extras", BASE, { ...TODO, estiloX: false }, true);
holguras("200×80×75 con X sin extras", BASE, { estiloX: true }, true);
holguras("200×80×75 sencillo sin extras", BASE, {}, false);
holguras("200×80×75 recto, todo puesto", receta(2000, 800, 750, null), TODO, true);
for (const [A, P, H, lado] of [[1600, 800, 750, "der"], [1600, 800, 750, "izq"], [2000, 700, 750, "der"], [2000, 900, 800, "der"], [2000, 800, 700, "der"]]) {
  holguras(`${A / 10}×${P / 10}×${H / 10} ${lado}, todo puesto`, receta(A, P, H, lado), TODO, false);
}

// Sin nada puesto, las piezas del mueble son las mismas de siempre
const d0 = MotorMetal.despiece(BASE);
ok(JSON.stringify(EstiloX.piezas(BASE, d0, {}).filter(p => !p.nuevo)) === JSON.stringify(d0.piezas), "sencillo sin extras cambió piezas");

// Melamina en una placa
const { cajas } = revisar("melamina", BASE, TODO);
const tablas = cajas.filter(p => p.material === "melamina" || /^Melamina/.test(p.material)).map(p => {
  const m = [...p.dim].sort((a, b) => b - a);
  return { nombre: p.nombre, w: Math.round(m[0]), h: Math.round(m[1]) };
});
const fuera = acomodar(tablas);
ok(fuera.length === 0, `no entran en una placa: ${fuera.map(t => `${t.nombre} ${t.w}×${t.h}`).join(", ")}`);
const usada = tablas.reduce((s, t) => s + t.w * t.h, 0), placa = 2600 * 1830;

lineas.forEach(l => console.log(l));
console.log("Melamina: " + tablas.map(t => `${t.nombre} ${t.w}×${t.h}`).join("; "));
console.log(`Una placa: ${fuera.length ? "NO entra" : "entra"}. Usa ${(usada / 1e6).toFixed(2)} m² y sobran ${((placa - usada) / 1e6).toFixed(2)} m² (${Math.round(100 - usada * 100 / placa)} %), en retazos y sin contar la sierra.`);
[...new Set(avisos)].forEach(a => console.log("AVISO: " + a));
if (fallas.length) {
  console.log(`FALLA test_estilo_x.js: ${fallas.length}`);
  [...new Set(fallas)].slice(0, 40).forEach(f => console.log("  - " + f));
  process.exit(1);
}
console.log(`OK test_estilo_x.js: ${comprobaciones} comprobaciones pasan`);
