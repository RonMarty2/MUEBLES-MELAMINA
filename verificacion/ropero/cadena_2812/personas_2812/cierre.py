import os, shutil
from pathlib import Path
C = Path(r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL")


def pon(p, pares, resp):
    b = p.read_bytes(); s = b.decode("utf-8"); crlf = "\r\n" in s; s = s.replace("\r\n", "\n")
    for a, n in pares:
        assert s.count(a) == 1, (p.name, s.count(a), a[:60]); s = s.replace(a, n)
    resp.parent.mkdir(exist_ok=True); shutil.copy2(p, resp)
    t = p.with_name(p.name + ".tmp"); t.write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))
    assert p.read_bytes() == b; os.replace(t, p)


k = C / "skills/probar-como-usuario"; r = k / "_respaldo_2812"
pon(k / "usuario.py", [
    ('|pagar|comprar|', '|pagar|(?<!qu. )comprar|'),
    ('"--headless=new", "--disable-gpu",', '"--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",'),
    ('{"x": an / 2, "y": al / 2}\n', '{"x": an / 2, "y": al * 0.92}   # 28-12: al centro caia sobre un dibujo 3D fijo y hacia zoom en vez de bajar\n'),
], r / "usuario_antes_muebles.py")
s = (k / "SKILL.md").read_text(encoding="utf-8")
pon(k / "SKILL.md", [('## Límites\n', '''## Lo que parecía falla de la página y era de la herramienta (28-12, MUEBLES)
«Qué comprar» quedaba frenado por la palabra «comprar», el 3D salía apagado y en celular «bajar» hacía zoom sobre un dibujo fijo. Corregido. Antes de anotar un tropiezo de la página, la ventana lo repite con teclado o dedo de verdad: así se separó eso de una falla real (al pasar de un casillero a otro se perdía lo escrito). Si la persona recibe un papel, se le da la hoja impresa como foto, no la página. frase_control: «EL TROPIEZO SE REPITE A MANO ANTES DE CULPAR A LA PÁGINA».

## Límites
''')], r / "SKILL_antes_muebles.md")
pon(C / "skills/verificar-mueble/SKILL.md", [('- Las medidas que lee el taller salen calculadas', '''- 28-12 · La hoja del soldador dice qué se SUELDA y qué se entrega SUELTO, y trae el dibujo del marco. Con la hoja sola, un soldador simulado iba a soldar a los postes los ángulos que van atornillados a las tablas; además faltaban 8 tuercas de las patas. Cada agujero, con UNA sola medida y desde la pieza que el soldador tiene en la mano. frase_control: «LA HOJA DICE QUÉ SE SUELDA Y QUÉ VA SUELTO».
- Las medidas que lee el taller salen calculadas''')], C / "skills/verificar-mueble/SKILL.md.bak_2812")
p = Path(r"C:\Users\lmigu\SynologyDrive\OneDrive\UNIFRANZ\1.MATERIAS\_AGENTES\REGISTRO_MEJORAS_AGENTES.csv")
b = p.read_bytes(); nl = b"\r\n" if b.endswith(b"\r\n") else b"\n"
filas = [["2026-12-28", "verificar-mueble", "regla", "PADRE por pedido de Ronald: agentes que prueben también muebles", "Con la hoja sola, un soldador simulado iba a soldar piezas que van atornilladas y faltaban 8 tuercas de las patas", "LA HOJA DICE QUÉ SE SUELDA Y QUÉ VA SUELTO"],
         ["2026-12-28", "probar-como-usuario", "herramienta", "Prueba de MUEBLES con cinco personas simuladas", "Tres tropiezos eran de la herramienta (botón Qué comprar frenado, 3D apagado, bajar hacía zoom) y uno era falla real de la página", "EL TROPIEZO SE REPITE A MANO ANTES DE CULPAR A LA PÁGINA"]]
assert not any(";" in c for f in filas for c in f) and "QUÉ VA SUELTO" not in b.decode("utf-8-sig")
shutil.copy2(p, str(p) + ".bak_2812simulados")
t = Path(str(p) + ".tmp"); t.write_bytes(b + nl.join(";".join(f).encode("utf-8") for f in filas) + nl); assert p.read_bytes() == b; os.replace(t, p)
(Path(__file__).parent / "PARAR").write_text("fin")
print("herramienta, recetas y registro al día")
