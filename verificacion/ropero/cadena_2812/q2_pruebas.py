"""Pruebas fijas del barrido del 28-12. Las llama q2_otros.py."""
from p1p3 import cambia, N
cambia("app/armado.js", [('ag("Broca para pared de 8 mm"), ag("Broca para pared de 3 mm")', 'ag("Broca de 8 mm para pared"), ag("Broca de 3 mm para pared")')])
cambia("tests/test_fabricacion.js", [('  const ids = todos.map(p => p.id);\n', '''  // 28-12: toda broca que pide un paso está en la lista de compras, y todo tornillo a tabla tiene su guía
  const comprable = JSON.stringify(H);
  (JSON.stringify(todos).match(/Broca de [\\d,]+ mm para (madera|pared)/g) || []).forEach(b => ok(comprable.includes(b), `${etq}: el paso pide «${b}» y no se compra`));
  todos.filter(p => p.usa["E-02"] || p.usa["R-02"]).forEach(p => ok(/broca de 2,5 mm/i.test(JSON.stringify(p)), `${etq}: ${p.id} atornilla sin decir la guía`));
  const ids = todos.map(p => p.id);
''')])
cambia("tests/test_sistema.py", [('# ---------------------------------------------------------------- resultado\n', '''# 28-12: cada marca cae DENTRO de su pieza, medida desde la pieza (no desde el mueble armado)
print("Marcas medidas desde la pieza…")
from nucleo.despiece_escritorio_metal import despiece_escritorio_metal as _metal
_casos = []
for _lado in (None, "der", "izq"):
    for _a in (1600, 1800, 2000):
        for _t in ("simple_18", "doble_18"):
            _r = {"version": "1.0", "tipo_mueble": "escritorio_metal", "dimensiones": {"ancho": _a}, "tapa": {"tipo": _t}, "pasacables": {"cantidad": 2}}
            if _lado:
                _r["brazo"] = {"lado": _lado, "largo": 1200, "fondo": 600}
            _casos.append((f"metal {_a} {_lado} {_t}", _metal(normalizar_y_validar(_r)[0]), True))
for _lado in ("derecha", "izquierda"):
    for _a in (1400, 1600, 2000):
        _casos.append((f"melamina {_a} {_lado}", despiece_escritorio(normalizar_y_validar(receta(dimensiones={"ancho": _a}, cajonera={"posicion": _lado}))[0]), False))
_casos.append(("ropero antiguo", m_rop, False))
with tempfile.TemporaryDirectory() as _tmp:
    for _nombre, _m, _esmetal in _casos:
        _ruta = Path(_tmp) / "p.md"
        generar_perforaciones(_m, _ruta)
        _txt = _ruta.read_text(encoding="utf-8")
        prueba(f"{_nombre}: aviso de no perforar", ("NO PERFORAR TODAVÍA" in _txt) != _esmetal)
        _mal, _vistas = [], 0
        for _l in _txt.splitlines():
            _c = [x.strip() for x in _l.strip("|").split("|")]
            if len(_c) != 7 or not _c[2].lstrip("-").replace(".", "").isdigit():
                continue
            _p = next((p for p in _m.piezas if p.nombre == _c[0]), None) or next((p for p in _m.piezas if p.nombre.startswith(_c[0] + " capa")), None)
            if _p is None:
                if _esmetal:
                    _mal.append(("no existe", _c[0]))
                continue
            _vistas += 1
            _x, _y = float(_c[2]), float(_c[3])
            if _esmetal:
                _dy = _p.dim[2 if _c[1].startswith("frente") else 1]
                if not (0 < _x < _p.dim[0] and 0 < _y < _dy):
                    _mal.append((_c[0], _x, _y, _p.dim))
            elif not (0 <= _x <= max(_p.dim) and 0 <= _y <= max(_p.dim)):
                _mal.append((_c[0], _x, _y, _p.dim))
        prueba(f"{_nombre}: marcas dentro de su pieza", _vistas and not _mal, f"({_vistas} vistas, {_mal[:3]})")
_esp = despiece_escritorio(normalizar_y_validar(receta(dimensiones={"ancho": 1600}, cajonera={"posicion": "izquierda"}))[0])
_fin = max(p.pos[0] + p.dim[0] for p in _esp.piezas if p.nombre.startswith("Lateral cajonera"))
prueba("melamina espejado: el pasacables no cae sobre la cajonera", all(pf.x > _fin for pf in _esp.perforaciones if "pasacables" in pf.para_que))

# ---------------------------------------------------------------- resultado
''')])
print("pruebas fijas puestas")
