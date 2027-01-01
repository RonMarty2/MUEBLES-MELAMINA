"""Último paso de la cadena: distancias al borde de la TABLA y retoques a los dibujos de agy. Corre p1p3 -> p1p3b -> p2 -> p2b."""
import shutil
from pathlib import Path
import p2
from p1p3 import cambia, N
E = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/_TRABAJO_AGY/20261228-095442_codigo/copia/ropero_paso")
shutil.copy2(E / "app/ropero_dibujos.js", N / "software/app/ropero_dibujos.js")
shutil.copy2(E / "tests/test_ropero_dibujos.js", N / "software/tests/test_ropero_dibujos.js")
cambia("app/ropero_metal.js", [
    ('    const marcas = [\n', '''    // En la mesa solo está la tabla: su borde de adelante queda detrás del frente del ropero (28-12)
    const costadoUno = piezas.find(p => p.id === "costado_1_1");
    const enTabla = id => { const p = piezas.find(q => q.id.startsWith(id)), a = p.pos[1] - costadoUno.pos[1]; return `de ${a} a ${a + p.dim[1]} mm`; };
    const saleCorredera = costadoUno.pos[1] - piezas.find(p => p.id.startsWith("correderaIzq_")).pos[1];
    const hayRepisa = piezas.some(p => p.id.startsWith("angRep_"));

    const marcas = [
'''),
    (' mm, y de 25 a 85 mm desde el frente.`,', ' mm. Desde el borde de adelante de la tabla: bases de bisagra ${enTabla("baseBisagraIzq_")}; ángulos del piso ${enTabla("angPiso_")}${hayRepisa ? `; ángulos de repisa ${enTabla("angRep_")}` : ""}${horq ? `; horquillas ${enTabla("horquilla_")}` : ""}; las correderas sobresalen ${saleCorredera} mm de ese borde.`,'),
    ('a 87 mm y 292 mm de eje, y las bases de bisagra, con 2 tornillos cada una (de 25 a 85 mm del frente), a " +',
     'a 87 mm y 292 mm de eje, " + `sobresaliendo ${saleCorredera} mm del borde de adelante de la tabla, y las bases de bisagra, con 2 tornillos cada una (${enTabla("baseBisagraIzq_")} desde ese borde), a ` +'),
    ('a 388 mm (de 60 a 560 mm del frente) y los de las repisas a ${repMarcas}.${notaRep}', 'a 388 mm (${enTabla("angPiso_")} desde el borde de adelante de la tabla) y los de las repisas a ${repMarcas}${hayRepisa ? ` (${enTabla("angRep_")} desde ese borde)` : ""}.${notaRep}'),
])
cambia("tests/test_ropero_metal.js", [
    ('    const refT = res.marcas.find(', '''    // 28-12: las distancias se miden desde el borde de la tabla, que es lo que hay en la mesa
    const co = res.piezas.find(p => p.id === "costado_1_1"), bb = res.piezas.find(p => p.id.startsWith("baseBisagraIzq_")), mc = mk("Costados");
    check(mc.includes(`bases de bisagra de ${bb.pos[1] - co.pos[1]} a ${bb.pos[1] - co.pos[1] + bb.dim[1]} mm`) && !/desde el frente/.test(mc), `${etiq}: bisagra medida desde el borde de la tabla`);
    check(res.pasos.some(p => p.hacer.some(t => t.includes(`(de ${bb.pos[1] - co.pos[1]} a ${bb.pos[1] - co.pos[1] + bb.dim[1]} mm desde ese borde)`))), `${etiq}: el paso dice lo mismo que la marca`);
    const refT = res.marcas.find('''),
])
cambia("app/ropero_dibujos.js", [
    ('txt(xC, 26, "FRENTE", fs, "start", "rd-txt-sub")', 'txt(xC + 18, 26, "FRENTE", fs, "end", "rd-txt-sub")'),
    ('txt(xC + wC, 26, "ATRÁS", fs, "end", "rd-txt-sub")', 'txt(xC + wC - 18, 26, "ATRÁS", fs, "start", "rd-txt-sub")'),
    ('"Desde el borde FRENTE (mm):"', '"Desde el borde de adelante de la tabla:"'),
    ('`Corredera: ${dCorr} mm`', 'dCorr < 0 ? `Corredera: sale ${-dCorr} mm` : `Corredera: ${dCorr} mm`'),
    ('`Repisa: ${dRep0} a ${dRep1} mm`', '`Ángulo repisa: ${dRep0} a ${dRep1}`'),
    ('body += txt(316, 586, "Izq y der: en espejo", fs, "start", "rd-txt-b");\n    body += txt(W / 2, 636, "Corredera: riel · Horquilla: soporte barra", fs, "middle", "rd-txt-sub");',
     'body += txt(W / 2, 618, "El costado izquierdo y el derecho: en espejo", fs, "middle", "rd-txt-b");\n    body += txt(W / 2, 648, "Corredera: riel del cajón · Horquilla: barra", fs, "middle", "rd-txt-sub");'),
    ('txt(xPared + 39, 174, "1 taco 8×40", fs, "middle", "rd-txt-b")', 'txt(xPared + 44, 174, "Taco 8×40", fs, "middle", "rd-txt-b")'),
])
print("cadena completa puesta")
