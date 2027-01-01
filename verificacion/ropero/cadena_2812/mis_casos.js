// Casos propios de revisión: agy no los vio
const C = require(process.argv[2]);
let mal = 0, n = 0;
const v = (ok, t, x) => { n++; if (!ok) { mal++; console.log("MAL:", t, x === undefined ? "" : JSON.stringify(x).slice(0, 400)); } };
const claves = r => r.problemas.map(p => p.clave).join();
const vacio = (a, l, o = {}) => ({ ancho: a, largo: l, alto: 2400, puerta: { pared: "sur", desde: 100, ancho: 800, abre: "afuera", bisagra: "inicio" }, ventanas: [], enchufes: [], muebles: [], ...o });
const m = o => ({ id: "x", tipo: "ropero", nombre: "Ropero", pared: "norte", desde: 0, ancho: 1200, fondo: 600, alto: 2100, desdePiso: 0, brazo: null, frenteLibre: 700, ...o });

const ej = C.ejemplo(), act = ej.muebles[0], q = C.rectangulos(ej, act);
v(C.evaluar(ej, act).entra, "el ejemplo entra", C.evaluar(ej, act));
v(JSON.stringify(q.cuerpo) === JSON.stringify([{ x0: 1600, y0: 3400, x1: 3600, y1: 4200 }, { x0: 3000, y0: 2200, x1: 3600, y1: 3400 }]), "cuerpo del ejemplo", q);
// el uso con brazo: de x 1600 a 3000, y de 2700 a 3400
v(q.uso.length === 1 && q.uso[0].x0 === 1600 && q.uso[0].x1 === 3000 && q.uso[0].y0 === 2700 && q.uso[0].y1 === 3400, "uso del ejemplo", q.uso);
// brazo derecho en la pared este: derecha = y menor. Mueble y 1000..3000 => brazo y 1000..1600
const e1 = C.rectangulos(vacio(5000, 5000), m({ tipo: "escritorio", pared: "este", desde: 1000, ancho: 2000, fondo: 800, alto: 750, brazo: { lado: "der", largo: 1200, fondo: 600 } })).cuerpo[1];
v(e1.x0 === 3000 && e1.x1 === 4200 && e1.y0 === 1000 && e1.y1 === 1600, "brazo derecho en el este", e1);
// giro completo: los dos roperos enfrentados
v(C.evaluar(vacio(4000, 4000, { muebles: [m({ id: "y", pared: "norte", ancho: 4000 })] }), m({ pared: "sur", desde: 1500 })).entra, "enfrentados con 2,8 m libres", C.evaluar(vacio(4000, 4000, { muebles: [m({ id: "y", ancho: 4000 })] }), m({ pared: "sur", desde: 1500 })));
// tapa el hueco de la puerta aunque abra afuera
v(claves(C.evaluar(vacio(4000, 4000), m({ pared: "sur", desde: 300 }))).includes("puerta"), "tapa el hueco con puerta afuera", C.evaluar(vacio(4000, 4000), m({ pared: "sur", desde: 300 })));
// mueble en la pared vecina que tapa el hueco: oeste, y 0..1200, x 0..600; puerta en x 100..900
v(claves(C.evaluar(vacio(4000, 4000), m({ pared: "oeste", desde: 0 }))).includes("puerta"), "vecino tapa el hueco", C.evaluar(vacio(4000, 4000), m({ pared: "oeste", desde: 0 })));
// barrido en la pared oeste, bisagra fin: centro (0, 1800), radio 800, barre y 1000..1800
const b = C.barridoPuerta(vacio(4000, 4000, { puerta: { pared: "oeste", desde: 1000, ancho: 800, abre: "adentro", bisagra: "fin" } }));
v(b && b.cx === 0 && b.cy === 1800 && b.x1 === 800 && b.y0 === 1000 && b.y1 === 1800, "barrido oeste", b);
// repisa sobre el escritorio del ejemplo
v(C.evaluar(ej, m({ tipo: "repisas", nombre: "Repisas", desde: 2500, ancho: 900, fondo: 250, alto: 700, desdePiso: 1400, frenteLibre: 300 })).entra, "repisa sobre su escritorio", C.evaluar(ej, m({ tipo: "repisas", desde: 2500, ancho: 900, fondo: 250, alto: 700, desdePiso: 1400, frenteLibre: 300 })));
// repisa tapa la ventana (1200..2400, alto 1000..2100)
v(claves(C.evaluar(ej, m({ tipo: "repisas", desde: 1500, ancho: 900, fondo: 250, alto: 700, desdePiso: 1400, frenteLibre: 300 }))).includes("ventana"), "repisa tapa ventana");
// pasillo entre dos muebles de 1,7 m: cuarto 3000 de ancho, dos roperos este y oeste dejan 1800
for (const [hueco, espera] of [[590, false], [610, true], [595, false], [605, true], [640, true]]) {
  // muro formado por un mueble que deja `hueco` libre contra la pared este, y el ropero atrás
  const c = vacio(3000, 5000, { muebles: [m({ id: "muro", nombre: "Muro", pared: "oeste", desde: 2000, ancho: 400, fondo: 3000 - hueco, alto: 1500, frenteLibre: 0 })] });
  const r = C.evaluar(c, m({ desde: 200 }));
  v(r.entra === espera && (espera || claves(r).includes("paso")), `pasillo de ${hueco}`, r);
}
const antes = JSON.stringify(ej);
for (const [nom, c] of [["ejemplo", ej], ["3x3", vacio(3000, 3000)], ["2,4x2,4", vacio(2400, 2400, { puerta: { pared: "este", desde: 100, ancho: 700, abre: "adentro", bisagra: "inicio" } })], ["techo bajo", vacio(3500, 3500, { alto: 2050 })], ["6x6", vacio(6000, 6000, { muebles: ej.muebles.map(x => ({ ...x })) })]])
  for (const t of ["escritorio", "ropero", "repisas"]) {
    const t0 = Date.now(), r = C.proponer(c, t), ms = Date.now() - t0;
    console.log(nom, t, ms + " ms", r.propuestas.map(p => `${p.titulo} ${p.ancho}x${p.fondo}x${p.alto} ${p.pared}@${p.desde}${p.revision.avisos.map(a => " !" + a.clave).join("")}`).join(" | "), r.motivo);
    v(r.propuestas.every(p => C.evaluar(c, p).entra), "propuesta que no entra");
    v(r.propuestas.length === 3 || r.motivo, "sin motivo"); v(ms < 1500, "lento", ms);
  }
v(JSON.stringify(ej) === antes, "cambió el cuarto");
const ro = C.proponer(ej, "ropero").propuestas[0]; if (ro) console.log(ro.porque, "|", ro.estructura);
console.log(C.evaluar(ej, m({ desde: 3000, alto: 2500 })).problemas.map(p => p.texto));
for (const x of [undefined, null, {}, { ancho: "a" }, { ...ej, ventanas: null, muebles: "z" }, { ...ej, puerta: null }]) try { C.revisarCuarto(x); C.evaluar(x, x); C.proponer(x, "ropero"); } catch (e) { v(false, "excepción " + e.message, x); }
console.log(mal ? `${mal} MAL de ${n}` : `OK ${n} casos propios`);
