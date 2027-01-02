const fs = require("fs");
const path = require("path");
const Cuarto = require("../app/cuarto.js");
const CuartoPantalla = require("../app/cuarto_pantalla.js");

const puro = CuartoPantalla.puro;
let total = 0;
let fallos = 0;

function verifica(condicion, texto) {
  total++;
  if (!condicion) {
    fallos++;
    console.error("FALLO:", texto);
  }
}

function cajaDeRects(rects) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  rects.cuerpo.forEach(r => {
    if (r.x0 < x0) x0 = r.x0;
    if (r.y0 < y0) y0 = r.y0;
    if (r.x1 > x1) x1 = r.x1;
    if (r.y1 > y1) y1 = r.y1;
  });
  return { x0, y0, x1, y1 };
}

const cuartoBase = {
  ancho: 4000,
  largo: 4200,
  alto: 2400,
  puerta: { pared: "sur", desde: 200, ancho: 800, abre: "adentro", bisagra: "inicio" },
  ventanas: [],
  enchufes: [{ pared: "norte", desde: 1500 }],
};

// 1. La caja de las piezas coincide con Cuarto.rectangulos en las 4 paredes, con brazo y sin brazo (< 60 mm).
["norte", "este", "sur", "oeste"].forEach(pared => {
  ["der", "izq", null].forEach(lado => {
    const puesto = {
      id: lado ? "actual" : "escritorio-1",
      tipo: "escritorio",
      nombre: "Escritorio",
      pared,
      desde: 1000,
      ancho: 2000,
      fondo: 800,
      alto: 750,
      desdePiso: 0,
      brazo: lado ? { lado, largo: 1200, fondo: 600 } : null,
      frenteLibre: 700,
    };
    const r = Cuarto.rectangulos(cuartoBase, puesto);
    const esp = cajaDeRects(r);
    const col = puro.colocar(puesto, cuartoBase);
    const dif = Math.max(
      Math.abs(col.caja.x0 - esp.x0),
      Math.abs(col.caja.y0 - esp.y0),
      Math.abs(col.caja.x1 - esp.x1),
      Math.abs(col.caja.y1 - esp.y1)
    );
    verifica(dif < 60, `caja escritorio ${pared} brazo=${lado} dif=${dif} < 60`);
  });

  const ropero = {
    id: "ropero-1",
    tipo: "ropero",
    nombre: "Ropero",
    pared,
    desde: 500,
    ancho: 1200,
    fondo: 600,
    alto: 2000,
    desdePiso: 0,
    brazo: null,
  };
  const rRop = cajaDeRects(Cuarto.rectangulos(cuartoBase, ropero));
  const cRop = puro.colocar(ropero, cuartoBase).caja;
  const difRop = Math.max(
    Math.abs(cRop.x0 - rRop.x0),
    Math.abs(cRop.y0 - rRop.y0),
    Math.abs(cRop.x1 - rRop.x1),
    Math.abs(cRop.y1 - rRop.y1)
  );
  verifica(difRop < 60, `caja ropero ${pared} dif=${difRop} < 60`);

  const repisas = {
    id: "repisas-1",
    tipo: "repisas",
    nombre: "Repisas",
    pared,
    desde: 500,
    ancho: 900,
    fondo: 250,
    alto: 700,
    desdePiso: 1400,
    brazo: null,
  };
  const rRep = cajaDeRects(Cuarto.rectangulos(cuartoBase, repisas));
  const cRep = puro.colocar(repisas, cuartoBase).caja;
  const difRep = Math.max(
    Math.abs(cRep.x0 - rRep.x0),
    Math.abs(cRep.y0 - rRep.y0),
    Math.abs(cRep.x1 - rRep.x1),
    Math.abs(cRep.y1 - rRep.y1)
  );
  verifica(difRep < 60, `caja repisas ${pared} dif=${difRep} < 60`);
});

// 2. Guardado roto o vacío vuelve al ejemplo; un guardado bueno vuelve igual.
const ej = Cuarto.ejemplo();
[null, "", "no es json", "{}", "{\"cuarto\":{\"ancho\":100}}"].forEach((txt, i) => {
  const g = puro.leerGuardado(txt);
  verifica(g.esEjemplo === true && g.cuarto.ancho === ej.ancho && g.cuarto.largo === ej.largo, `guardado invalido ${i} vuelve al ejemplo`);
});

const bueno = {
  cuarto: {
    ancho: 4500,
    largo: 3800,
    alto: 2500,
    puerta: { pared: "oeste", desde: 300, ancho: 850, abre: "adentro", bisagra: "inicio" },
    ventanas: [],
    enchufes: [{ pared: "norte", desde: 1200 }],
  },
  escritorio: { pared: "norte", desde: 1400 },
  marcas: {
    "ropero-1": { estado: "si", puesto: { id: "ropero-1", tipo: "ropero", pared: "este", desde: 200, ancho: 1200, fondo: 600, alto: 2000 } },
  },
  esEjemplo: false,
};
const leido = puro.leerGuardado(JSON.stringify(bueno));
verifica(
  leido.esEjemplo === false &&
  leido.cuarto.ancho === 4500 &&
  leido.escritorio.pared === "norte" &&
  leido.escritorio.desde === 1400 &&
  leido.marcas["ropero-1"].estado === "si",
  "guardado bueno vuelve igual"
);

// 3. Las frases de Fabricar apagado están en los tres tipos; comprobaciones funciona.
verifica(
  puro.fraseFabricar("escritorio") === "En este tamaño todavía no se puede: sus planos no están comprobados.",
  "frase fabricar escritorio"
);
verifica(
  puro.fraseFabricar("ropero") === "Esta propuesta es de antes y ya no vale. Quítala y elige otra en Propuestas.",
  "frase fabricar ropero"
);
verifica(
  puro.fraseFabricar("repisas") === "Esta propuesta es de antes y ya no vale. Quítala y elige otra en Propuestas.",
  "frase fabricar repisas"
);

const comp = puro.comprobaciones({ entra: true, problemas: [], avisos: [{ clave: "justo", texto: "justo" }] }, "ropero");
verifica(comp.checks.includes("Sus puertas y cajones abren"), "comprobacion ropero");
verifica(comp.avisos[0].includes("75 cm"), "aviso paso justo menciona 75 cm");

// 4. Ningún texto visible de la página contiene "undefined", "mm" ni voseo.
const html = fs.readFileSync(path.join(__dirname, "../app/cuarto_fuente.html"), "utf8");
const js = fs.readFileSync(path.join(__dirname, "../app/cuarto_pantalla.js"), "utf8");
const cuerpoHtml = html.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ");
const literalesJs = (js.replace(/typeof \w+ [!=]== "undefined"/g, "").match(/(["'`])(?:\\.|(?!\1).)*\1/g) || []).join(" ");
const textoRevisar = `${cuerpoHtml} ${literalesJs}`;

["undefined", "elegí", "poné", "tocá", "querés"].forEach(prohibida => {
  verifica(!textoRevisar.toLowerCase().includes(prohibida), `no contiene "${prohibida}"`);
});
verifica(!/\bmm\b/.test(cuerpoHtml), "HTML visible no contiene unidad mm");

console.log(`test_cuarto_pantalla: ${total - fallos}/${total} pruebas pasaron.`);
if (fallos > 0) process.exit(1);
