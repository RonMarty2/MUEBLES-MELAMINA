/* Los tamaños de escritorio que ofrecen «Fabricar» pasan la prueba completa de fabricación.
   Uso: node software/tests/test_mueble.js */
"use strict";
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const lee = f => fs.readFileSync(path.join(__dirname, "..", "app", f), "utf8");
const tallas = t => t.match(/\b\d{4}x\d{3}\b/g);
const { puro } = require("../app/cuarto_pantalla.js");
const js = tallas(lee("cuarto_pantalla.js").match(/TALLAS_FABRICAR = \[.*\]/)[0]);
const py = tallas(lee("construir_mueble.py").match(/^TALLAS = .*$/m)[0]);
let mal = 0;
const ok = (c, m) => { if (!c) { mal++; console.log("  - " + m); } };
ok(js.join() === py.join(), "las dos listas de tamaños no son iguales");
const p = (ancho, fondo, x) => puro.enlaceFabricar({ tipo: "escritorio", ancho, fondo, alto: 750, brazo: null, ...x });
js.forEach(t => ok(p(...t.split("x").map(Number)) === "MI_MUEBLE.html?m=" + t, t + " no abre"));
ok(!p(1300, 600) && !p(900, 600), "abre un tamaño sin comprobar");
ok(/k !== "estante" \|\| MUEBLE.ancho >= 1200/.test(lee("construir_mueble.py")), "en 100 cm se ofrece el estante de la CPU");
// Los 4 tornillos de la bandeja caen dentro de la bandeja
const F = require("../app/fabricacion.js"), C = require("../app/compras.js");
js.forEach(t => {
  const [ancho, profundidad] = t.split("x").map(Number);
  const r = { dimensiones: { ancho, profundidad, alto: 750 }, tapa: { tipo: "doble_18" }, material: { color: "Roble" }, pasacables: { cantidad: 2, diametro: 60 }, bandeja: true, brazo: null };
  const d = F.despiece(r, { estiloX: true }), b = d.piezas.find(x => x.nombre === "Bandeja de cables").dim[0];
  const n = JSON.stringify(C.hojas(r, "Negro", d)).match(/ferretería\), a (\d+), (\d+), (\d+) y (\d+) mm/).slice(1).map(Number);
  ok(n[0] === 100 && n[3] === b - 100 && n[1] > n[0] && n[2] > n[1], t + ": tornillos de la bandeja en " + n + " y mide " + b);
});
ok(!p(1400, 600, { tipo: "ropero" }) && !p(1400, 600, { tipo: "repisas" }) && !p(1400, 600, { alto: 800 }), "abre algo sin comprobar");
ok(p(2400, 600, { tipo: "ropero", alto: 2100 }) === "MI_PLANO.html?t=ropero&m=2400x600x2100" && p(900, 295, { tipo: "repisas", alto: 710 }) === "MI_PLANO.html?t=repisas&m=900x295x710", "ropero o repisas no abren");
ok(!p(1200, 250, { tipo: "repisas", alto: 700 }) && !p(2400, 600, { tipo: "ropero", alto: 1700 }), "abre un ropero o repisas sin comprobar");
let faltan = js.length;
js.forEach(t => {
  const [A, F] = t.split("x");
  const h = spawn(process.execPath, [path.join(__dirname, "test_fabricacion.js")], { env: { ...process.env, MUEBLE_ANCHO: A, MUEBLE_FONDO: F } });
  let s = ""; h.stdout.on("data", d => s += d); h.stderr.on("data", d => s += d);
  h.on("close", c => {
    ok(c === 0 && s.includes(A + "×" + F), t + ": " + s.slice(0, 600));
    if (--faltan === 0) { console.log(mal ? "FALLA test_mueble.js: " + mal : "OK test_mueble.js: " + js.join(", ") + " pasan la prueba de fabricación"); process.exit(mal ? 1 : 0); }
  });
});
