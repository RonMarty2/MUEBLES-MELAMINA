import runpy
from pathlib import Path
D = Path(__file__).parent
cambia = runpy.run_path(str(D / "hoja3.py"))["cambia"]
T = D / "diseno/software/tests"
cambia("plano_pantalla.js", [
    ('const FECHA_HOJA = "27-12-2026";', 'const FECHA_HOJA = { ropero: "28-12-2026", repisas: "27-12-2026" };'),
    ('ropero: 2, repisas: 2 };   // ropero 2: casquillos de los pernos;', 'ropero: 3, repisas: 2 };   // ropero 3: dibujo del marco, qué se suelda y tuercas de las patas;'),
    ('Hoja del ${FECHA_HOJA}, versión', 'Hoja del ${FECHA_HOJA[info.tipo]}, versión'),
])


def prueba(n, marca, ancla, nuevo):
    p = T / n
    s = p.read_bytes().decode("utf-8")
    if marca in s:
        return
    assert s.count(ancla) == 1, (n, s.count(ancla))
    p.write_bytes(s.replace(ancla, nuevo + ancla).encode("utf-8"))


prueba("test_ropero_metal.js", "sol_tuerca_pata", '    const refT = res.marcas.find(', '''    // 28-12: el soldador con la hoja sola soldaba lo que va atornillado, y faltaban las tuercas de las patas
    const tap = res.piezas.filter(p => p.id.startsWith("tapaPata_")).length, tue = res.compras.soldador.find(c => c.clave === "sol_tuerca_pata");
    check(tue && tue.cantidad === tap && tap > 0, `${etiq}: una tuerca M8 por tapa de poste`);
    if (nPer) check(!/1000 y|a 250,/.test(res.marcas.map(m => m.texto).join()) && /232, 982 y/.test(JSON.stringify(res.marcas)), `${etiq}: los agujeros del medio, con una sola medida (desde el tubo)`);
    check(/ángulos de apoyo/.test(res.taller.suelto.join()) && /refuerzo/.test(res.taller.suelto.join()) && !/apoyo|refuerzo/.test(res.taller.suelda.join()), `${etiq}: qué se suelda y qué va suelto`);
''')
prueba("test_plano_pantalla.js", "h.soldador.dibujo", '  // Cuentas como frases simples', '''  // El dibujo del marco lleva los mismos largos que la tabla de cortes
  if (info.tipo === "ropero") for (const tb of d.tubos.filter(x => x.tubo === "40×40×2"))
    comprobar(new RegExp(`(poste|riel) ${tb.largo}<`).test(h.soldador.dibujo), `El dibujo del marco no muestra ${tb.largo} (${tag})`);

''')
# hoja impresa desde la copia corregida
B = D.parent / "prueba_muebles_2812"
(B / "v3").mkdir(exist_ok=True)
s = (B / "hoja.py").read_text(encoding="utf-8")
s = s.replace('P=D/"pagina"', 'P=Path(r"%s")' % (D / "diseno")).replace("hoja_soldador.pdf", "v3/hoja.pdf")
(B / "hoja_v3.py").write_text(s, encoding="utf-8")
print("listo")
