const q = v => ({ F: require(`./${v}/software/app/fabricacion.js`), C: require(`./${v}/software/app/compras.js`), A: require(`./${v}/software/app/armado.js`) });
const a = q("v0"), b = q("v3"); let n = 0, mal = 0;
for (let ancho = 1400; ancho <= 2000; ancho += 50) for (const lado of ancho < 1600 ? [null] : [null, "der", "izq"]) for (const estiloX of [true, false]) for (const t of [true, false]) {
  const r = { dimensiones: { ancho, profundidad: 800, alto: 750 }, tapa: { tipo: "doble_18" }, material: { color: "Roble oscuro" }, pasacables: { cantidad: lado ? 3 : 2, diametro: 60 }, bandeja: true, brazo: lado ? { lado, largo: 1200, fondo: 600 } : null };
  const s = m => { const d = m.F.despiece(r, { estiloX, estante: t, elevador: t, led: t, repisaPared: false }); return JSON.stringify([d, m.C.hojas(r, "Negro", d), m.A.pasos(r, "Negro", d)]); };
  let x, y; try { x = s(a); y = s(b); } catch (e) { console.log("ERROR", e.message); process.exit(1); }
  n++; if (x !== y) mal++;
}
console.log(mal ? `CAMBIAN ${mal} de ${n}` : `IGUALES: ${n} escritorios de 140 a 200 cm, piezas, hojas y pasos`);
