from pathlib import Path
B = Path(__file__).parent
f = B / "v2/software/app/cuarto_pantalla.js"
t = f.read_text(encoding="utf-8")
def c(v, n):
    global t
    assert t.count(v) == 1, (t.count(v), v); t = t.replace(v, n)
c("      placa.rotation.x = -Math.PI / 2;\n", "      placa.rotation.x = -Math.PI / 2;\n      placa.userData.letra = true;\n")
c("    camera.lookAt(camTarget);\n", "    camera.lookAt(camTarget);\n    grupoPiso.children.forEach(m => { if (m.userData.letra) m.rotation.z = camTheta; });  // las letras siempre se leen\n")
c("roughness: 0.46,\n      metalness: 0.02,", "roughness: 0.7,\n      metalness: 0,")
f.write_bytes(t.encode("utf-8"))
m = B / "mirar.py"; s = m.read_text(encoding="utf-8")
v = '            boton(g, "Me interesa");'
assert s.count(v) == 1
s = s.replace(v, '            g.locator("button.btn-marca.si:visible").first.click(); time.sleep(.5)')
m.write_bytes(s.encode("utf-8"))
