// Mi cuenta aparte: huecos contra pernos y tornillos 4x16 sumados a mano desde las piezas.
const { RoperoMetal: X } = { RoperoMetal: require("./diseno/software/app/ropero_metal.js") };
for (const a of [2400, 1800, 1500, 1200, 900, 800]) {
  const d = X.despiece({ ancho: a, fondo: 600, alto: 2100 }), n = r => d.piezas.filter(p => r.test(p.id)).length;
  const refs = d.piezas.filter(p => /^ref/.test(p.id)).reduce((s, p) => s + Math.ceil((p.dim[0] - 80) / 250) + 1, 0);
  const ang = d.piezas.filter(p => /^ang/i.test(p.id) && !/Pared/.test(p.id)).length;
  const bis = n(/^cazoleta/), caj = d.compras.ferreteria.find(c => c.clave === "fer_corredera").cantidad, hor = n(/^horquilla_/);
  console.log(a, "4x16 en hoja", d.compras.ferreteria.find(c => c.clave === "fer_tornillo4x16").cantidad, "mi cuenta", ang * 5 + refs + bis * 4 + caj * 12 + hor * 2, { ang, refs, bis, caj, hor });
  if (a === 1800) console.log(d.compras.maderera.at(-1).detalle, d.piezas.filter(p => /^costado_1_2|^perno_a.*_1|^poste_1_[24]/.test(p.id)).map(p => p.id + " " + p.pos + " | " + p.dim));
}
const r = require("./diseno/software/app/repisas_metal.js").despiece({ ancho: 1200, fondo: 295, alto: 710 });
console.log(r.compras.soldador.map(c => c.nombre + " " + c.cantidad + c.unidad + " · " + c.detalle).join("\n"));
