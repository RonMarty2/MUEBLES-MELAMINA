p = "q2_otros.py"; s = open(p, encoding="utf-8").read()
i = s.index("# ---------- pruebas fijas ----------")
s = s[:i] + "# ---------- pruebas fijas ----------\nimport q2_pruebas\n"
s = s.replace('"tests/test_sistema.py"]', '"tests/test_sistema.py", "tests/test_fabricacion.js"]')
open(p, "w", encoding="utf-8").write(s)
p = "q1_ropero.py"; s = open(p, encoding="utf-8").read()
k = 't.write_text(s, encoding="utf-8")\n\nwith open'
assert s.count(k) == 1
s = s.replace(k, '''lineas = s.split("\\n")   # paso 13 pasa de 2 a 4 dibujos y el 14 de 4 a 6
for a, b in ((2, 4), (4, 6)):
    k = [n for n, l in enumerate(lineas) if f"dibs.length, {a}," in l and ("debe traer 2 dibujos`" in l or "costado, frente y corte" in l)]
    assert len(k) == 1, (a, k); lineas[k[0]] = lineas[k[0]].replace(f"dibs.length, {a},", f"dibs.length, {b},").replace(f"traer {a} dibujos", f"traer {b} dibujos")
s = "\\n".join(lineas)
''' + k)
open(p, "w", encoding="utf-8").write(s)
print("listo")
