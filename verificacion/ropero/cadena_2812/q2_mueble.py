"""MI_MUEBLE y el documento del ropero siguen a los cambios de la tarde."""
from p1p3 import cambia, N
cambia("app/construir_mueble.py", [('ferreteria: "27-12-2026, versión 2"', 'ferreteria: "28-12-2026, versión 3"'), ('HOJA_DE = "27-12-2026, versión 1,', 'HOJA_DE = "28-12-2026, versión 2,')])
p = N / "DISENO_ROPERO.md"; s = p.read_bytes().decode("utf-8")
assert "eje de la barra = H − 480" in s or "eje de la barra = H − 500 (28-12" in s
p.write_bytes(s.replace("eje de la barra = H − 480", "eje de la barra = H − 500 (28-12: bajó 20 mm para que pase la percha)").encode("utf-8"))
print("mueble y documento puestos")
