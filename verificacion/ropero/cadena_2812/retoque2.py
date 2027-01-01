from pathlib import Path
import re
V = Path(__file__).parent / "v2/software"
def cambia(f, pares):
    t = (V / f).read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, n in pares:
        assert t.count(v) == 1, (f, t.count(v), v[:70]); t = t.replace(v, n)
    (V / f).write_bytes(t.encode("utf-8"))

cambia("app/cuarto_pantalla.js", [
    # su escritorio, con el color que tiene en MI_ESCRITORIO
    ('texTapa = crearTexturaTapa({ hex: "#c79a63", veta: true });',
     'texTapa = crearTexturaTapa({ hex: "#36302d", veta: true });   // Roble oscuro, el de «Tu escritorio»\n'
     '    texParada = crearTexturaTapa({ hex: "#36302d", veta: true });  // la misma con la veta parada: puertas y costados\n'
     '    texParada.center.set(0.5, 0.5);\n    texParada.rotation = Math.PI / 2;'),
    ("  let camDist = 6.2;", "  let camDist = 6.2;\n  let texParada = null, encuadre = \"\";"),
    ('color: resaltado ? colorLineal("#dfefe9") : 0xffffff,\n      roughness: 0.58,\n      metalness: 0.04,\n    });',
     'roughness: 0.46,\n      metalness: 0.02,\n    });\n    const matParada = matMelamina.clone();\n    matParada.map = texParada;'),
    ("roughness: 0.48,\n      metalness: 0.65,", "roughness: 0.34,\n      metalness: 0.4,"),
    ("(esMelamina ? matMelamina : matMetal)", "(esMelamina ? (dy > 0.5 ? matParada : matMelamina) : matMetal)"),
    # puerta: si su pared está oculta, la hoja se ve transparente
    ("    hoja.castShadow = true;\n    grupoAberturas.add(hoja);", "    hoja.castShadow = true;\n    matHoja.transparent = true;\n    hoja.userData.paredHoja = p.pared;\n    grupoAberturas.add(hoja);"),
    ("    grupoAberturas.add(marco);\n", "    grupoParedes[p.pared].add(marco);\n"),
    ("      grupoAberturas.add(vidrio, marco, marcoInf);", """      const lado1 = new THREE.Mesh(new THREE.BoxGeometry(esH ? 0.04 : 0.05, h, esH ? 0.05 : 0.04), matMarco);
      const lado2 = lado1.clone();
      lado1.position.set(px - (esH ? w / 2 : 0), y, pz - (esH ? 0 : w / 2));
      lado2.position.set(px + (esH ? w / 2 : 0), y, pz + (esH ? 0 : w / 2));
      grupoParedes[v.pared].add(vidrio, marco, marcoInf, lado1, lado2);"""),
    ('color: colorLineal("#cfe8ee"),\n      transparent: true,\n      opacity: 0.45,', 'color: colorLineal("#8fc3dc"),\n      transparent: true,\n      opacity: 0.9,'),
    ("      box.position.set(px, 0.35, pz);\n      grupoAberturas.add(box);", "      box.position.set(px, 0.35, pz);\n      grupoParedes[e.pared].add(box);"),
    ("    grupoParedes.este.visible = cx < A + 0.05;\n", """    grupoParedes.este.visible = cx < A + 0.05;
    grupoAberturas.children.forEach(m => {
      if (m.userData.paredHoja) {
        m.material.opacity = grupoParedes[m.userData.paredHoja].visible ? 1 : 0.28;
        m.castShadow = grupoParedes[m.userData.paredHoja].visible;
      }
    });
"""),
    # cámara: el cuarto entero siempre entra en la vista
    ("  function actualizarParedesVisibles() {", """  function encuadrar(theta, phi) {
    camTheta = theta;
    camPhi = phi;
    const c = estado.cuarto, A = c.ancho / 1000, L = c.largo / 1000, H = c.alto / 1000;
    const puntos = [];
    [0, A].forEach(x => [0, -L].forEach(z => [0, H].forEach(y => puntos.push(new THREE.Vector3(x, y, z)))));
    camTarget.set(A / 2, H * 0.36, -L / 2);
    for (camDist = 3; camDist < 30; camDist += 0.25) {
      actualizarCamara();
      camera.updateMatrixWorld(true);
      if (puntos.every(q => { const n = q.clone().project(camera); return n.z < 1 && Math.abs(n.x) < 0.96 && Math.abs(n.y) < 0.9; })) break;
    }
    solicitarDibujo();
  }

  // Se mira desde el lado opuesto a la pared del mueble, así se ve su frente.
  function mirarA(pared) {
    const angs = { norte: 0, este: -Math.PI / 2, sur: Math.PI, oeste: Math.PI / 2 };
    encuadrar(angs[pared] - 0.5, 0.95);
  }

  function actualizarParedesVisibles() {"""),
    ("    camTarget.set(A / 2, 0.65, -L / 2);\n    actualizarCamara();\n    solicitarDibujo();\n", """    // Solo se vuelve a encuadrar si cambió el cuarto o lo que se mira; si no, queda como él lo giró.
    const mira = propuestaExtra || puestoEscritorioActual();
    const clave = [A, L, H, mira.id, mira.pared].join();
    if (clave !== encuadre) {
      encuadre = clave;
      mirarA(mira.pared);
    }
    solicitarDibujo();
"""),
    ("      camTheta = 0;\n      camPhi = 0.16;\n      camDist = Math.max(estado.cuarto.ancho, estado.cuarto.largo) / 700;\n      solicitarDibujo();", "      encuadrar(0, 0.02);"),
    ("      camTheta = angs[p] || 0;\n      camPhi = 1.12;\n      camDist = 5.6;\n      solicitarDibujo();", "      encuadrar(angs[p] || 0, 1.12);"),
    ("Math.max(2.2, Math.min(14, camDist + e.deltaY * 0.004))", "Math.max(2.2, Math.min(30, camDist + e.deltaY * 0.004))"),
    ("Math.max(2.2, Math.min(14, camDist - (d - distPinch) * 0.015))", "Math.max(2.2, Math.min(30, camDist - (d - distPinch) * 0.015))"),
])
f = V / "app/cuarto_pantalla.js"; t = f.read_text(encoding="utf-8")
print("proponer:", re.findall(r".*proponer\(.*", t))
print("ajustar:", re.findall(r".*ajustarTamano3D\(\).*", t))
t, n = re.subn(r"(\w+)\.proponer\(([^;]*?)\);", r"conMarcaPropia(\1.proponer(\2));", t); print("cambiadas", n)
t = t.replace("  function clonar(obj) {", """  // La marca va con ESE mueble en ESE lugar: si cambia el cuarto, no pasa a otro.
  function conMarcaPropia(res) {
    return { ...res, propuestas: res.propuestas.map(p => ({ ...p, id: [p.tipo, p.ancho, p.fondo, p.alto, p.pared, p.desde].join("-") })) };
  }

  function clonar(obj) {""", 1)
f.write_bytes(t.encode("utf-8"))
cambia("app/cuarto.css", [(".paso-grupo {\n  display: flex;", ".paso-grupo {\n  margin-left: auto;\n  display: flex;")])
cambia("tests/test_cuarto_pantalla.js", [('const literalesJs = (js.match(', 'const literalesJs = (js.replace(/typeof \\w+ [!=]== "undefined"/g, "").match(')])
