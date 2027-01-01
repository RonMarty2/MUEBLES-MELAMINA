"""Dos errores de la vuelta 3: el espejo iba dibujado a ojo y los 70 mm parecían del tubo. Lo llama p2c.py al final."""
from p1p3 import cambia, N
q = N / "software/app/ropero_dibujos.js"; s = q.read_text(encoding="utf-8").replace("\r\n", "\n")
i = s.index("    const par = (yRel, w, h, dFront, cls) => {"); j = s.index('    body += txt(W / 2, 254, "Los bordes FRENTE', i)
s = s[:i] + '''    // Todo sale de las piezas del módulo 1, a escala
    const co = d.piezas.find(p => p.id === "costado_1_1"), sy = wC / co.dim[1], sz = hC / co.dim[2];
    for (const p of d.piezas.filter(x => /^(correderaIzq|angPiso|angRep|baseBisagraIzq|horquilla)_1_/.test(x.id) && Math.abs(x.pos[0] - co.pos[0] - co.dim[0]) < 1)) {
      const w = p.dim[1] * sy, h = Math.max(4, p.dim[2] * sz), dF = (p.pos[1] - co.pos[1]) * sy;
      const y = yTop + hC - (p.pos[2] - co.pos[2] + p.dim[2] / 2) * sz - h / 2;
      body += rect(xIzq + wC - dF - w, y, w, h, "rd-new", ` data-espejo="${esc(p.id)}"`);
      body += rect(xDer + dF, y, w, h, "rd-new", ` data-espejo="${esc(p.id)}"`);
    }

''' + s[j:]
q.write_text(s, encoding="utf-8")
cambia("app/ropero_dibujos.js", [
    ("function dibujoCostadosEspejo() {", "function dibujoCostadosEspejo(d) {"),
    ("out.push(dibujoCostadosEspejo());", "out.push(dibujoCostadosEspejo(d));"),
    ("`A ${mmEnt(retiro)} mm desde el frente`", "`Repisa: ${mmEnt(retiro)} mm desde el frente`"),
])
t = N / "software/tests/test_ropero_dibujos.js"; s = t.read_text(encoding="utf-8")
s += '''
// 28-12: el espejo va a escala y en el mismo orden de alturas que las piezas
{
  const R = require("../app/ropero_metal.js"), B = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 900]) for (const alto of [2100, 1870]) {
    const d = R.despiece({ ancho, fondo: 600, alto }), i = d.pasos.findIndex(p => p.titulo.startsWith("Preparar los costados"));
    const svg = B.paso(d, i).find(x => /espejo/.test(x.titulo)).svg;
    const cajas = [...svg.matchAll(/<rect ([^>]*data-espejo="([^"]+)"[^>]*)/g)].map(m => ({ id: m[2], y: +/ y="([-\\d.]+)"/.exec(" " + m[1])[1] + +/height="([-\\d.]+)"/.exec(m[1])[1] / 2 }));
    ok(cajas.length >= 14 && cajas.length % 2 === 0, `espejo ${ancho}: ${cajas.length} herrajes`);
    const z = id => { const p = d.piezas.find(q => q.id === id); return p.pos[2] + p.dim[2] / 2; };
    for (const a of cajas) for (const b of cajas) if (z(a.id) > z(b.id) + 25) ok(a.y < b.y, `espejo ${ancho}: ${a.id} debe ir más arriba que ${b.id}`);
  }
  console.log("OK espejo a escala");
}
'''
t.write_text(s, encoding="utf-8")
print("espejo puesto")
