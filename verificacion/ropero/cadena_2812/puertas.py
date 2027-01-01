import re, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
S = Path(__file__).parent / "diseno/software"
def lee(n): return (S / n).read_bytes().decode("utf-8").replace("\r\n", "\n")
def pon(n, t): (S / n).write_bytes(t.encode("utf-8"))
def uno(t, v, n):
    assert t.count(v) == 1, (t.count(v), v[:80]); return t.replace(v, n)

t = lee("app/plano_pantalla.js")
if "function giroPuerta" not in t:
    a = t.index('        } else if (/^Puerta (\\d+)/i.test(nom)) {'); b = t.index("      let mat;\n", a)
    t = t[:a] + """        } else {
          const g = giroPuerta(p, piezas);
          if (g) { px = g.x; pz = g.z; rotY = g.rotY; }
        }
      }

""" + t[b:]
    t = uno(t, "  function fraseCuenta(cuenta) {", """  // Puerta abierta a 90 grados: la hoja, su tirador y sus cazoletas giran juntos sobre
  // la esquina de adelante, del lado de la bisagra. Devuelve el centro nuevo en metros.
  function giroPuerta(p, piezas) {
    const m = /^(puerta|tiradorPta|cazoletaIzq|cazoletaDer)_(\\d+)_(\\d+)$/.exec(p.id || "");
    if (!m) return null;
    const izquierda = m[1] === "cazoletaIzq" || (m[1] !== "cazoletaDer" && m[3] === "1");
    const hoja = piezas.find(q => q.id === `puerta_${m[2]}_${izquierda ? 1 : 2}`);
    if (!hoja) return null;
    const bx = (izquierda ? hoja.pos[0] : hoja.pos[0] + hoja.dim[0]) / 1000;
    const bz = -hoja.pos[1] / 1000;
    const dx = (p.pos[0] + p.dim[0] / 2) / 1000 - bx;
    const dz = -(p.pos[1] + p.dim[1] / 2) / 1000 - bz;
    return izquierda ? { x: bx - dz, z: bz + dx, rotY: -Math.PI / 2 } : { x: bx + dz, z: bz - dx, rotY: Math.PI / 2 };
  }

  function fraseCuenta(cuenta) {""")
    t = t.replace("return { leerDireccion, hojas, fraseCuenta, clave, puro };", "return { leerDireccion, hojas, fraseCuenta, clave, giroPuerta, puro };")
    t = uno(t, "[0, A].forEach(x => [0, -F].forEach(", "[0, A].forEach(x => [abierto ? 0.6 : 0, -F].forEach(")
    t = uno(t, '"Abrir puertas y cajones";\n        reconstruirMueble3D();', '"Abrir puertas y cajones";\n        reconstruirMueble3D();\n        encuadrar(camTheta, camPhi);')
    t = uno(t, '"el piso")} ${val}${uTxt} (se dobla);', '"el piso")}, se dobla ${val}${uTxt};')
    pon("app/plano_pantalla.js", t)

    q = lee("tests/test_plano_pantalla.js")
    i = q.index("const fallas = [];"); j = q.index("\n}\n", q.index("function comprobar(")) + 3
    q = q[:j] + """
// Puertas abiertas: cada hoja sale entera hacia adelante, sin meterse en postes ni en la otra hoja.
{
  const { RoperoMetal: RM } = { RoperoMetal: require("../app/ropero_metal.js") };
  for (const ancho of [2400, 1800, 1500, 1200, 900, 800]) {
    const ps = RM.despiece({ ancho, fondo: 600, alto: 2100 }).piezas;
    const hojas3 = ps.filter(p => /^puerta_/.test(p.id));
    comprobar(hojas3.length === (ancho > 1200 ? 4 : 2), `puertas en ${ancho}: ${hojas3.length}`);
    for (const h of hojas3) {
      const g = PlanoPantalla.giroPuerta(h, ps);
      comprobar(!!g, `no gira ${h.id} en ${ancho}`);
      if (!g) continue;
      const x0 = g.x * 1000 - h.dim[1] / 2, x1 = x0 + h.dim[1], frente = -h.pos[1];
      comprobar(Math.abs(g.z * 1000 - h.dim[0] / 2 - frente) < 0.1, `${h.id} en ${ancho} no sale hacia adelante`);
      comprobar(x0 >= h.pos[0] - 0.1 && x1 <= h.pos[0] + h.dim[0] + 0.1, `${h.id} en ${ancho} invade el poste`);
      const tir = ps.find(p => p.id === h.id.replace("puerta", "tiradorPta"));
      const gt = tir && PlanoPantalla.giroPuerta(tir, ps);
      comprobar(!!gt && gt.z > g.z && Math.abs(gt.x - g.x) < 0.05, `tirador de ${h.id} en ${ancho} no acompaña`);
    }
    comprobar(ps.filter(p => /^cazoleta/.test(p.id)).every(p => PlanoPantalla.giroPuerta(p, ps)), `cazoletas en ${ancho}`);
  }
}
""" + q[j:]
    pon("tests/test_plano_pantalla.js", q)

# frases del motor que se leen mal
r = lee("app/ropero_metal.js")
r = r.replace("Hasta 25 kg/m en barra, 20 kg/m en repisas, 40 kg en piso de ropa y 15 kg por cajón.", "Por cada metro: 25 kg en la barra y 20 kg en cada repisa. Además, 40 kg en el piso de la ropa y 15 kg por cajón.")
r = r.replace("25 kg/m en la barra, 20 kg/m en repisas, 40 kg", "25 kg por metro en la barra, 20 kg por metro en cada repisa, 40 kg")
pon("app/ropero_metal.js", r)
k = lee("app/cuarto.js"); k = k.replace("Escuadras de acero a la pared y tablas de melamina", "Postes de acero a la pared y tablas de melamina"); pon("app/cuarto.js", k)

for s in ("cuarto", "plano"): print(subprocess.run([sys.executable, str(S / f"app/construir_{s}.py")], capture_output=True, text=True, encoding="utf-8", errors="replace").stdout.strip())
for s in ("plano_pantalla", "ropero_metal", "repisas_metal", "cuarto_pantalla", "mueble"):
    x = subprocess.run(["node", str(S / f"tests/test_{s}.js")], capture_output=True, text=True, encoding="utf-8"); print(s, x.returncode, (x.stdout + x.stderr).strip()[-300:])
js = "const P=require('./app/plano_pantalla.js');for(const [M,o] of [['ropero',{ancho:1500,fondo:600,alto:2100}],['repisas',{ancho:900,fondo:295,alto:710}]]){const d=require('./app/'+M+'_metal.js').despiece(o);console.log(d.cuentas.map(c=>P.fraseCuenta(c)).filter(f=>!/^M.dulo 2/.test(f)).join('\\n'))}"
print(subprocess.run(["node", "-e", js], cwd=S, capture_output=True, text=True, encoding="utf-8").stdout)
