const Cuarto = require("../app/cuarto.js");

let total = 0;
let fallos = 0;

function verifica(condicion, texto) {
  total++;
  if (!condicion) {
    fallos++;
    console.error("FALLO:", texto);
  }
}

function mismoRect(a, b) {
  return a && b && a.x0 === b.x0 && a.y0 === b.y0 && a.x1 === b.x1 && a.y1 === b.y1;
}

function tieneClave(lista, clave) {
  return lista.some(x => x.clave === clave);
}

function cuartoBase(ancho, largo, alto) {
  return {
    ancho: ancho || 4000,
    largo: largo || 3000,
    alto: alto || 2400,
    puerta: { pared: "sur", desde: 200, ancho: 800, abre: "adentro", bisagra: "inicio" },
    ventanas: [],
    enchufes: [{ pared: "norte", desde: 1500 }],
    muebles: [],
  };
}

// 1. Ejemplo sin errores; "Tu escritorio" entra; cuerpo (1600,3400)-(3600,4200) y brazo (3000,2200)-(3600,3400).
// Cuenta: pared norte y=4200, desde=1600, ancho=2000 -> x=1600..3600, fondo=800 -> y=3400..4200.
// Brazo der en norte = x mayor (x1=3600), fondo=600 -> x=3000..3600, largo=1200 -> y=2200..3400.
{
  const ej = Cuarto.ejemplo();
  const rev = Cuarto.revisarCuarto(ej);
  verifica(rev.errores.length === 0, "ejemplo no tiene errores");
  const ev = Cuarto.evaluar(ej, ej.muebles[0]);
  verifica(ev.entra === true, "Tu escritorio entra en ejemplo");
  const r = Cuarto.rectangulos(ej, ej.muebles[0]);
  verifica(mismoRect(r.cuerpo[0], { x0: 1600, y0: 3400, x1: 3600, y1: 4200 }), "cuerpo ejemplo");
  verifica(mismoRect(r.cuerpo[1], { x0: 3000, y0: 2200, x1: 3600, y1: 3400 }), "brazo ejemplo");
}

// 2. Brazo izquierdo y derecho en las 4 paredes (cuarto 4000x3000, desde=1000, ancho=1500, fondo=600, brazo largo=800 fondo=500, frenteLibre=700).
{
  const c = cuartoBase(4000, 3000, 2400);
  const casos = [
    // norte (y=3000): cuerpo (1000,2400)-(2500,3000). der=+x=(2000,1600)-(2500,2400); izq=-x=(1000,1600)-(1500,2400).
    ["norte", "der", { x0: 1000, y0: 2400, x1: 2500, y1: 3000 }, { x0: 2000, y0: 1600, x1: 2500, y1: 2400 }, { x0: 1000, y0: 1700, x1: 2000, y1: 2400 }],
    ["norte", "izq", { x0: 1000, y0: 2400, x1: 2500, y1: 3000 }, { x0: 1000, y0: 1600, x1: 1500, y1: 2400 }, { x0: 1500, y0: 1700, x1: 2500, y1: 2400 }],
    // sur (y=0): cuerpo (1000,0)-(2500,600). der=-x=(1000,600)-(1500,1400); izq=+x=(2000,600)-(2500,1400).
    ["sur", "der", { x0: 1000, y0: 0, x1: 2500, y1: 600 }, { x0: 1000, y0: 600, x1: 1500, y1: 1400 }, { x0: 1500, y0: 600, x1: 2500, y1: 1300 }],
    ["sur", "izq", { x0: 1000, y0: 0, x1: 2500, y1: 600 }, { x0: 2000, y0: 600, x1: 2500, y1: 1400 }, { x0: 1000, y0: 600, x1: 2000, y1: 1300 }],
    // este (x=4000): cuerpo (3400,1000)-(4000,2500). der=-y=(2600,1000)-(3400,1500); izq=+y=(2600,2000)-(3400,2500).
    ["este", "der", { x0: 3400, y0: 1000, x1: 4000, y1: 2500 }, { x0: 2600, y0: 1000, x1: 3400, y1: 1500 }, { x0: 2700, y0: 1500, x1: 3400, y1: 2500 }],
    ["este", "izq", { x0: 3400, y0: 1000, x1: 4000, y1: 2500 }, { x0: 2600, y0: 2000, x1: 3400, y1: 2500 }, { x0: 2700, y0: 1000, x1: 3400, y1: 2000 }],
    // oeste (x=0): cuerpo (0,1000)-(600,2500). der=+y=(600,2000)-(1400,2500); izq=-y=(600,1000)-(1400,1500).
    ["oeste", "der", { x0: 0, y0: 1000, x1: 600, y1: 2500 }, { x0: 600, y0: 2000, x1: 1400, y1: 2500 }, { x0: 600, y0: 1000, x1: 1300, y1: 2000 }],
    ["oeste", "izq", { x0: 0, y0: 1000, x1: 600, y1: 2500 }, { x0: 600, y0: 1000, x1: 1400, y1: 1500 }, { x0: 600, y0: 1500, x1: 1300, y1: 2500 }],
  ];
  for (const [pared, lado, espC, espB, espU] of casos) {
    const m = {
      id: "b", tipo: "escritorio", nombre: "L", pared, desde: 1000, ancho: 1500, fondo: 600, alto: 750, desdePiso: 0,
      brazo: { lado, largo: 800, fondo: 500 }, frenteLibre: 700,
    };
    const r = Cuarto.rectangulos(c, m);
    verifica(mismoRect(r.cuerpo[0], espC), `cuerpo ${pared} ${lado}`);
    verifica(mismoRect(r.cuerpo[1], espB), `brazo ${pared} ${lado}`);
    verifica(mismoRect(r.uso[0], espU), `uso ${pared} ${lado}`);
  }
}

{
  // 3. Ropero 2100 en cuarto de 2000: "fuera"; mueble que se pasa 10 cm (100 mm) de la pared: "fuera" y texto dice 10.
  const c = cuartoBase(4000, 3000, 2000);
  const rAlto = { id: "r1", tipo: "ropero", nombre: "R", pared: "norte", desde: 0, ancho: 1000, fondo: 600, alto: 2100, desdePiso: 0, brazo: null, frenteLibre: 700 };
  const evAlto = Cuarto.evaluar(c, rAlto);
  verifica(!evAlto.entra && tieneClave(evAlto.problemas, "fuera"), "ropero 2100 en cuarto 2000 da fuera");

  // 4000 - (3100 + 1000) = -100 mm = 10 cm fuera
  const rPared = { id: "r2", tipo: "ropero", nombre: "R", pared: "norte", desde: 3100, ancho: 1000, fondo: 600, alto: 1900, desdePiso: 0, brazo: null, frenteLibre: 700 };
  const evPared = Cuarto.evaluar(c, rPared);
  const probFuera = evPared.problemas.find(p => p.clave === "fuera");
  verifica(probFuera && probFuera.texto.indexOf("10") !== -1, "se pasa 10 cm dice 10 en el texto");
}

{
  // 4. Borde con borde no choca; 1 mm adentro si choca; repisa a 1400 sobre escritorio de 750 no choca.
  const c = cuartoBase(4000, 3000, 2400);
  const esc = { id: "e1", tipo: "escritorio", nombre: "E", pared: "norte", desde: 0, ancho: 1500, fondo: 700, alto: 750, desdePiso: 0, brazo: null, frenteLibre: 700 };
  c.muebles.push(esc);
  const alLado = { id: "e2", tipo: "ropero", nombre: "R", pared: "norte", desde: 1500, ancho: 1000, fondo: 600, alto: 2000, desdePiso: 0, brazo: null, frenteLibre: 700 };
  verifica(!tieneClave(Cuarto.evaluar(c, alLado).problemas, "choca"), "borde con borde no choca");
  const pisa1mm = { ...alLado, id: "e3", desde: 1499 };
  verifica(tieneClave(Cuarto.evaluar(c, pisa1mm).problemas, "choca"), "1 mm adentro si choca");
  const repisa = { id: "rep", tipo: "repisas", nombre: "Rep", pared: "norte", desde: 100, ancho: 900, fondo: 250, alto: 700, desdePiso: 1400, brazo: null, frenteLibre: 300 };
  verifica(!tieneClave(Cuarto.evaluar(c, repisa).problemas, "choca"), "repisa a 1400 sobre escritorio 750 no choca");
}

{
  // 5. Puerta: cuarto 2000x2000, puerta sur desde=0 ancho=1000 bisagra="inicio" -> centro (0,0), r=1000, caja [0,1000]x[0,1000].
  // Mueble en este desde=800 ancho=200 fondo=1200 -> x=[800,2000], y=[800,1000]. Esquina cercana (800,800): dist=1131 > 1000.
  // Con desde=500 -> y=[500,700], esquina cercana (800,500): dist=sqrt(640000+250000)=943 < 1000.
  const c = cuartoBase(2000, 2000, 2400);
  c.puerta = { pared: "sur", desde: 0, ancho: 1000, abre: "adentro", bisagra: "inicio" };
  const fueraCirc = { id: "m1", tipo: "escritorio", nombre: "M", pared: "este", desde: 800, ancho: 200, fondo: 1200, alto: 750, desdePiso: 0, brazo: null, frenteLibre: 0 };
  verifica(!tieneClave(Cuarto.evaluar(c, fueraCirc).problemas, "puerta"), "esquina de caja fuera del cuarto de circulo no da puerta");
  const dentroCirc = { ...fueraCirc, id: "m2", desde: 500 };
  verifica(tieneClave(Cuarto.evaluar(c, dentroCirc).problemas, "puerta"), "un poco mas adentro si da puerta");
  const cAfuera = { ...c, puerta: { ...c.puerta, abre: "afuera" } };
  verifica(!tieneClave(Cuarto.evaluar(cAfuera, dentroCirc).problemas, "puerta"), "puerta abre afuera no da puerta");
}

{
  // 6. Ventana: ropero tapa ventana -> "ventana"; escritorio 750 bajo antepecho 1000 -> no.
  const c = cuartoBase(4000, 3000, 2400);
  c.ventanas = [{ pared: "norte", desde: 1000, ancho: 1200, antepecho: 1000, alto: 1000 }];
  const rop = { id: "r", tipo: "ropero", nombre: "R", pared: "norte", desde: 1200, ancho: 800, fondo: 600, alto: 2000, desdePiso: 0, brazo: null, frenteLibre: 700 };
  verifica(tieneClave(Cuarto.evaluar(c, rop).problemas, "ventana"), "ropero tapa ventana");
  const esc = { id: "e", tipo: "escritorio", nombre: "E", pared: "norte", desde: 1200, ancho: 800, fondo: 600, alto: 750, desdePiso: 0, brazo: null, frenteLibre: 700 };
  verifica(!tieneClave(Cuarto.evaluar(c, esc).problemas, "ventana"), "escritorio 750 bajo antepecho 1000 no tapa ventana");
}

{
  // 7. Uso: ropero en norte (y=2400..3000, uso y=1700..2400). Otro en sur fondo=1750 (650 delante) -> "uso"; fondo=1700 (700 delante) -> no.
  const c = cuartoBase(4000, 3000, 2400);
  c.muebles.push({ id: "otro", tipo: "escritorio", nombre: "O", pared: "sur", desde: 1500, ancho: 1000, fondo: 1750, alto: 750, desdePiso: 0, brazo: null, frenteLibre: 0 });
  const rop = { id: "r", tipo: "ropero", nombre: "R", pared: "norte", desde: 1500, ancho: 1000, fondo: 600, alto: 2000, desdePiso: 0, brazo: null, frenteLibre: 700 };
  verifica(tieneClave(Cuarto.evaluar(c, rop).problemas, "uso"), "650 mm delante da uso");
  c.muebles[0].fondo = 1700;
  verifica(!tieneClave(Cuarto.evaluar(c, rop).problemas, "uso"), "700 mm delante no da uso");
}

{
  // 8. Pasillo de 590: "paso"; 610: entra con aviso "justo"; 800: sin aviso.
  // Cuarto 4000x3000, puerta sur 200..1000 abre afuera. Mueble en sur x=1400..2000 con fondo=2410 deja 590 mm hasta y=3000.
  const c = cuartoBase(4000, 3000, 2400);
  c.puerta.abre = "afuera";
  c.muebles.push({ id: "muro", tipo: "ropero", nombre: "M", pared: "sur", desde: 1400, ancho: 600, fondo: 2410, alto: 2000, desdePiso: 0, brazo: null, frenteLibre: 0 });
  const dest = { id: "d", tipo: "ropero", nombre: "D", pared: "norte", desde: 3000, ancho: 1000, fondo: 600, alto: 2000, desdePiso: 0, brazo: null, frenteLibre: 700 };

  // desde 3000: con 2600 las esquinas (2000,2200) y (2600,2400) quedaban a 632 mm y el paso SÍ era justo
  const ev590 = Cuarto.evaluar(c, dest);
  verifica(!ev590.entra && tieneClave(ev590.problemas, "paso"), "pasillo de 590 da paso");

  c.muebles[0].fondo = 2390; // 3000 - 2390 = 610
  const ev610 = Cuarto.evaluar(c, dest);
  verifica(ev610.entra && tieneClave(ev610.avisos, "justo"), "pasillo de 610 entra con aviso justo");

  c.muebles[0].fondo = 2200; // 3000 - 2200 = 800
  const ev800 = Cuarto.evaluar(c, dest);
  verifica(ev800.entra && !tieneClave(ev800.avisos, "justo"), "pasillo de 800 entra sin aviso justo");
}

{
  // 9. Mueble nuevo que encierra a uno que ya estaba: "paso".
  const c = cuartoBase(4000, 3000, 2400);
  c.muebles.push({ id: "fondo", tipo: "ropero", nombre: "F", pared: "norte", desde: 3000, ancho: 800, fondo: 600, alto: 2000, desdePiso: 0, brazo: null, frenteLibre: 700 });
  const barrera = { id: "bar", tipo: "ropero", nombre: "B", pared: "norte", desde: 1500, ancho: 500, fondo: 2600, alto: 2000, desdePiso: 0, brazo: null, frenteLibre: 0 };
  verifica(tieneClave(Cuarto.evaluar(c, barrera).problemas, "paso"), "mueble que encierra a otro da paso");
}

{
  // 10. Propuestas para los 3 tipos en ejemplo y cuartos de 3000x3000, 5000x4000 y 2000x2000.
  const cuartos = [
    Cuarto.ejemplo(),
    cuartoBase(3000, 3000, 2400),
    cuartoBase(5000, 4000, 2400),
    cuartoBase(2000, 2000, 2400),
  ];
  const tipos = ["escritorio", "ropero", "repisas"];
  for (let i = 0; i < cuartos.length; i++) {
    for (let j = 0; j < tipos.length; j++) {
      const res = Cuarto.proponer(cuartos[i], tipos[j]);
      const tamanos = new Set();
      for (const p of res.propuestas) {
        const ev = Cuarto.evaluar(cuartos[i], p);
        verifica(ev.entra === true, `propuesta ${p.id} (cuarto ${i}) vuelve a dar entra true`);
        tamanos.add(`${p.ancho}x${p.fondo}x${p.alto}`);
      }
      verifica(tamanos.size === res.propuestas.length, `tamanos distintos cuarto ${i} ${tipos[j]}`);
      if (res.propuestas.length < 3) {
        verifica(typeof res.motivo === "string" && res.motivo.length > 0, `motivo no vacio si < 3 (cuarto ${i} ${tipos[j]})`);
      } else {
        verifica(res.motivo === "", `motivo vacio si 3 (cuarto ${i} ${tipos[j]})`);
      }
    }
  }
}

{
  // 11. Datos vacios, textos o numeros negativos no lanzan excepcion.
  const malos = [null, undefined, {}, "hola", { ancho: "3000", largo: -100, alto: 0 }];
  for (const m of malos) {
    const r = Cuarto.revisarCuarto(m);
    verifica(Array.isArray(r.errores) && r.errores.length > 0, "revisarCuarto con dato malo no lanza");
    const e = Cuarto.evaluar(m, m);
    verifica(e.entra === false && Array.isArray(e.problemas), "evaluar con dato malo no lanza");
  }
}

{
  // 12. cuarto no cambia despues de llamar a ninguna funcion.
  const c = Cuarto.ejemplo();
  const antes = JSON.stringify(c);
  Cuarto.revisarCuarto(c);
  Cuarto.rectangulos(c, c.muebles[0]);
  Cuarto.barridoPuerta(c);
  Cuarto.evaluar(c, c.muebles[0]);
  Cuarto.proponer(c, "escritorio");
  Cuarto.proponer(c, "ropero");
  Cuarto.proponer(c, "repisas");
  verifica(JSON.stringify(c) === antes, "cuarto no muta");
}

{
  // 13. Rapidez: proponer en 6000x6000 con 3 muebles < 1000 ms.
  const c = cuartoBase(6000, 6000, 2400);
  c.muebles.push(
    { id: "m1", tipo: "escritorio", nombre: "E1", pared: "norte", desde: 200, ancho: 1600, fondo: 700, alto: 750, desdePiso: 0, brazo: null, frenteLibre: 700 },
    { id: "m2", tipo: "ropero", nombre: "R1", pared: "este", desde: 1000, ancho: 1500, fondo: 600, alto: 2100, desdePiso: 0, brazo: null, frenteLibre: 700 },
    { id: "m3", tipo: "repisas", nombre: "Rep1", pared: "oeste", desde: 2000, ancho: 1200, fondo: 250, alto: 700, desdePiso: 1400, brazo: null, frenteLibre: 300 }
  );
  const t0 = process.cpuUsage();   // trabajo del procesador, no reloj: con la PC cargada el reloj daba falsas fallas
  Cuarto.proponer(c, "escritorio");
  const uso = process.cpuUsage(t0), dt = Math.round((uso.user + uso.system) / 1000);
  verifica(dt < 1000, `proponer tardo ${dt} ms (< 1000 ms)`);
}

if (fallos > 0) {
  console.error(`FALLARON ${fallos} de ${total} comprobaciones`);
  process.exit(1);
} else {
  console.log(`OK test_cuarto.js: ${total} comprobaciones pasan`);
}
