"""Lo que frenó a Carmen (01-01-2027). Solo rótulos: ninguna medida ni herraje cambia. Corre sobre la copia `diseno`."""
from pathlib import Path
N = Path(__file__).parent / "diseno"; q = N / "software/app/ropero_dibujos.js"; s = q.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in s else "\n"; s = s.replace("\r\n", "\n")
def c(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
i = s.index("function dibujoCostadosEspejo"); assert "H = 296, fs = 17" in s[i:i + 90]
s = s[:i] + s[i:].replace("H = 296", "H = 346", 1)
c('''"Caras de adentro hacia arriba: son reflejados", fs, "middle", "rd-txt-sub");''', '''"Caras de adentro hacia arriba: son reflejados", fs, "middle", "rd-txt-sub");
    body += txt(W / 2, 310, "Izquierdo: el que queda a tu izquierda", fs, "middle", "rd-txt-b");
    body += txt(W / 2, 334, "cuando miras el ropero de frente", fs, "middle", "rd-txt-b");''')
c('titulo: "Cómo revisar el nivel con las patas"', 'titulo: "Cómo revisar el nivel con las patas (4 por módulo, ya puestas bajo los postes)"')
i = s.index("function pasoColocarCostados"); s = s[:i] + s[i:].replace("H = 356", "H = 408", 1)
c('''"4 tornillos 4,8×32 por poste (8 por costado)", fs, "middle", "rd-txt-sub");''', '''"4 tornillos 4,8×32 por poste (8 por costado)", fs, "middle", "rd-txt-sub");
    const desdeTabla = a.zTornCostado.map(z => mmEnt(z - a.zCostado));
    body += txt(W / 2, yBot + 98, "¿Alargaste las patas? Desde abajo de la tabla:", fs, "middle", "rd-txt");
    body += txt(W / 2, yBot + 120, `${desdeTabla.slice(0, -1).join(", ")} y ${desdeTabla[desdeTabla.length - 1]} mm`, fs, "middle", "rd-txt-b");''')
c('titulo: "Dónde va la barra de colgar"', 'titulo: `Dónde va la barra de colgar (tubo ${mmEnt(barra.dim[1])}×${mmEnt(barra.dim[2])} de ${mmEnt(barra.dim[0])} mm)`')
c('{ titulo: "Repisas apoyadas en sus ángulos", svg: svgIso }', '{ titulo: `Repisas apoyadas en sus ángulos (${cuantas})`, svg: svgIso }')
c('    const retiro = rep.pos[1] - a.yMarco;\n\n    const svgIso = isoPaso(d, "repisas"', '''    const retiro = rep.pos[1] - a.yMarco;
    const porModulo = a.modulos.map((_, k) => d.piezas.filter(p => p.id.startsWith(`repisa_${k + 1}_`)).length);
    const cuantas = porModulo.length === 1 ? `${porModulo[0]}` : porModulo.map((n, k) => `${n} en el módulo ${k + 1}`).join(", ");

    const svgIso = isoPaso(d, "repisas"''')
c('titulo: "Puertas colgadas y sus espacios"', 'titulo: `Puertas colgadas y sus espacios (2 por módulo, ${d.piezas.filter(p => /^puerta_/.test(p.id)).length} en total)`')
c('Wd = 480, Hd = 316', 'Wd = 480, Hd = 344')
c('"Desde abajo de la puerta · 2 × 4×16 c/u", fsd, "middle", "rd-txt-sub");', '''"Desde abajo de la puerta · 2 × 4×16 c/u", fsd, "middle", "rd-txt-sub");
    bd += txt(Wd / 2, 322, "Es la puerta derecha. La izquierda va en espejo", fsd, "middle", "rd-txt-b");''')
c('`Quedan ${mmEnt(luz)} mm libres`, fs, "start", "rd-txt-b") + txt(218, 148, `desde el marco`, fs, "start", "rd-txt")', '`Por detrás: ${mmEnt(luz)} mm libres`, fs, "start", "rd-txt-b") + txt(218, 148, "desde el marco", fs, "start", "rd-txt")')
q.write_bytes(s.replace("\n", nl).encode("utf-8"))
t = N / "software/tests/test_ropero_dibujos.js"; x = t.read_bytes().decode("utf-8"); assert "01-01 (Carmen)" not in x
x += r'''
// 01-01 (Carmen): cuántas puertas y repisas, desde dónde se mira el espejo, y alturas que sirven aunque se alarguen las patas
{
  const R = require("../app/ropero_metal.js"), B = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 900]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), dib = t => B.paso(d, d.pasos.findIndex(p => p.titulo.startsWith(t)));
    const n = r => d.piezas.filter(p => r.test(p.id)).length, co = d.piezas.find(p => p.id === "costado_1_1");
    ok(dib("Colgar y ajustar").some(x => x.titulo.includes(`${n(/^puerta_/)} en total`)), `${ancho}: cuántas puertas`);
    const tr = dib("Colocar las repisas")[0].titulo.replace(/módulo \d/g, "").match(/\d+/g).map(Number);
    ok.strictEqual(tr.reduce((s, v) => s + v, 0), n(/^repisa_/), `${ancho}: cuántas repisas`);
    const al = dib("Colocar y atornillar").find(x => /^Alturas/.test(x.titulo)).svg, [arriba, abajo] = al.split("Alargaste");
    const piso = [...arriba.matchAll(/>(\d+) mm</g)].map(m => +m[1]).sort((a, b) => a - b), tabla = /(\d+(?:, \d+)*) y (\d+) mm/.exec(abajo);
    ok(piso.length === 4 || al.match(/>(\d+) mm</g).length >= 4, `${ancho}: alturas desde el piso`);
    const dePiso = [...new Set([...al.matchAll(/>(\d+) mm</g)].map(m => +m[1]))].sort((a, b) => a - b);
    ok.deepStrictEqual([...tabla[1].split(", "), tabla[2]].map(v => +v + co.pos[2]), dePiso, `${ancho}: alturas desde la tabla y desde el piso`);
    ok(/a tu izquierda/.test(dib("Preparar los costados").find(x => /espejo/.test(x.titulo)).svg));
    // la puerta vista por dentro con las bisagras a la izquierda es la derecha
    const pd = d.piezas.find(p => p.id === "puerta_1_2"), cz = d.piezas.filter(p => /^cazoleta/.test(p.id) && p.pos[0] >= pd.pos[0] && p.pos[0] < pd.pos[0] + pd.dim[0]);
    ok(cz.length >= 3 && cz.every(p => p.pos[0] > pd.pos[0] + pd.dim[0] / 2), `${ancho}: bisagras de la puerta derecha`);
  }
  console.log("OK cantidades, espejo y alturas desde la tabla");
}
'''
x = x.replace('''[arriba, abajo] = al.split("Alargaste");
    const piso = [...arriba.matchAll(/>(\\d+) mm</g)].map(m => +m[1]).sort((a, b) => a - b), tabla = /(\\d+(?:, \\d+)*) y (\\d+) mm/.exec(abajo);
    ok(piso.length === 4 || al.match(/>(\\d+) mm</g).length >= 4, `${ancho}: alturas desde el piso`);''', '''tabla = /(\\d+(?:, \\d+)*) y (\\d+) mm/.exec(al.split("Alargaste")[1]);''')
assert x.count('al.split("Alargaste")') == 1 and "piso.length" not in x[x.index("01-01 (Carmen)"):]
t.write_bytes(x.encode("utf-8")); print("puesto")
