/* Vista previa del estilo «con X y malla» y de los extras. Solo para dibujar: no toca motor_metal.js ni «d»,
   y las compras y los pasos siguen siendo del estilo sencillo.
   EstiloX.piezas(receta, d, extras) es pura. extras = {estiloX, estante, elevador, led, repisaPared}.
   Cada pieza: {nombre, material, pos, dim} en mm (x izquierda→derecha, y silla→pared, z piso→arriba),
   o {nombre, material, puntos:[a,b], grosor} para las diagonales.
   nuevo: true = la dibuja el dibujante aparte. cosa: true = objeto apoyado, no es parte del mueble. */
const EstiloX = (() => {
  "use strict";
  const CPU = { ancho: 285, fondo: 440, alto: 399 };
  const VUELO = 20, TUBO = 40, ANCHA = 80, FINA = 20, ALTO_PIE = 20;
  const ESTANTE = { ancho: 340, fondo: 500, z: 140, espesor: 18 };
  const ELEVADOR = { alto: 120, fondo: 250, largoMax: 1500, espesor: 18 };
  const REPISA = { largo: 1200, fondo: 200, sobreLaTapa: 720 };

  // Los mismos números que usa la guía para acomodar los tres monitores (en mm).
  function monitores(receta) {
    const A = receta.dimensiones.ancho, b = receta.brazo;
    const s = b ? (b.lado === "izq" ? -1 : 1) : 0;
    const ang = 24 * Math.PI / 180;
    const dx = 307 + 15 + 270 * Math.cos(ang);
    const lado = Math.min(dx, Math.max(320, A / 2 - 250));
    const xc = A / 2 + (b ? -s * Math.min(b.fondo / 2, Math.max(0, A / 2 - (lado + 247) - 20)) : 0);
    return { xc, separacion: lado * (A < 1900 ? 0.92 : 1), ang };
  }

  function piezas(receta, d, extras) {
    const ex = extras || {};
    const { ancho: A, profundidad: P, alto: H } = receta.dimensiones;
    const zMarco = H - d.espesorTapa, zSup = zMarco - TUBO;
    const brazo = receta.brazo || null;
    const ladoLibre = brazo && brazo.lado === "izq" ? "der" : "izq";
    let lista = d.piezas.map(p => ({ ...p, pos: [...p.pos], dim: [...p.dim] }));

    const nueva = (nombre, material, pos, dim, mas) => {
      const p = { nombre, material, pos, dim, nuevo: true, ...mas };
      lista.push(p);
      return p;
    };
    // Se piensa del lado izquierdo y, si toca a la derecha, se pone en espejo.
    const enLado = lado => (nombre, material, pos, dim, mas) =>
      nueva(nombre, material, [lado === "der" ? A - pos[0] - dim[0] : pos[0], pos[1], pos[2]], dim, mas);
    const quitar = re => { lista = lista.filter(p => !re.test(p.nombre)); };

    if (ex.estiloX) {
      // 1. Costados a la vista: marco cerrado de tubo 80×40 con la cara ancha hacia afuera, y una X fina.
      for (const lado of brazo ? [ladoLibre] : ["izq", "der"]) {
        quitar(new RegExp(`^(Pata (delantera|trasera)|Travesaño (superior|inferior)) \\(${lado}\\)$`));
        lista.filter(p => /^Larguero superior/.test(p.nombre)).forEach(p => {
          if (lado === "izq") p.pos[0] += TUBO;
          p.dim[0] -= TUBO;
          p.largo -= TUBO;
        });
        const n = enLado(lado), m = { marco: `costado-${lado}` };
        const yAdel = VUELO, yAtras = P - VUELO - ANCHA, entre = P - 2 * VUELO - 2 * ANCHA;
        n("Costado: pata de adelante", "metal", [VUELO, yAdel, ALTO_PIE], [TUBO, ANCHA, zMarco - ALTO_PIE], m);
        n("Costado: pata de atrás", "metal", [VUELO, yAtras, ALTO_PIE], [TUBO, ANCHA, zMarco - ALTO_PIE], m);
        n("Costado: barra de arriba", "metal", [VUELO, yAdel + ANCHA, zMarco - ANCHA], [TUBO, entre, ANCHA], m);
        n("Costado: barra de abajo", "metal", [VUELO, yAdel + ANCHA, ALTO_PIE], [TUBO, entre, ANCHA], m);
        n("Pata regulable (costado, adelante)", "goma", [VUELO + 4, yAdel + 24, 0], [32, 32, ALTO_PIE], m);
        n("Pata regulable (costado, atrás)", "goma", [VUELO + 4, yAtras + 24, 0], [32, 32, ALTO_PIE], m);
        const x = lado === "der" ? A - VUELO - FINA / 2 : VUELO + FINA / 2;
        const y0 = yAdel + ANCHA, y1 = yAtras, z0 = ALTO_PIE + ANCHA, z1 = zMarco - ANCHA;
        for (const [a, b] of [[z0, z1], [z1, z0]]) {
          lista.push({ nombre: "Costado: X", material: "metal", puntos: [[x, y0, a], [x, y1, b]], grosor: FINA, nuevo: true, ...m });
        }
      }

      // 2. Punta de la parte corta: el mismo marco, con la X por fuera de la repisa.
      if (brazo) {
        const patas = lista.filter(p => /^Brazo: pata/.test(p.nombre));
        const xa = Math.min(...patas.map(p => p.pos[0])), xb = Math.max(...patas.map(p => p.pos[0] + p.dim[0]));
        const yF = patas[0].pos[1], dentro = xb - xa - 2 * ANCHA, m = { marco: "punta" };
        quitar(/^Brazo: (pata|travesaño de la punta)/);
        lista.forEach(p => {
          if (/^Brazo: barra larga/.test(p.nombre)) { p.pos[1] += TUBO; p.dim[1] -= TUBO; p.largo -= TUBO; }
          if (p.nombre === "Brazo: barra baja de la punta") {
            p.pos[0] = xa + ANCHA; p.pos[1] = yF + FINA; p.dim[0] = dentro; p.largo = dentro;
          }
        });
        nueva("Punta: pata (izquierda)", "metal", [xa, yF, ALTO_PIE], [ANCHA, TUBO, zMarco - ALTO_PIE], m);
        nueva("Punta: pata (derecha)", "metal", [xb - ANCHA, yF, ALTO_PIE], [ANCHA, TUBO, zMarco - ALTO_PIE], m);
        nueva("Punta: barra de arriba", "metal", [xa + ANCHA, yF, zMarco - ANCHA], [dentro, TUBO, ANCHA], m);
        nueva("Punta: barra de abajo", "metal", [xa + ANCHA, yF, ALTO_PIE], [dentro, TUBO, ANCHA], m);
        nueva("Pata regulable (punta, izquierda)", "goma", [xa + 24, yF + 4, 0], [32, 32, ALTO_PIE], m);
        nueva("Pata regulable (punta, derecha)", "goma", [xb - ANCHA + 24, yF + 4, 0], [32, 32, ALTO_PIE], m);
        const y = yF + FINA / 2, z0 = ALTO_PIE + ANCHA, z1 = zMarco - ANCHA;
        for (const [a, b] of [[z0, z1], [z1, z0]]) {
          lista.push({ nombre: "Punta: X", material: "metal", puntos: [[xa + ANCHA, y, a], [xb - ANCHA, y, b]], grosor: FINA, nuevo: true, ...m });
        }
      }

      // 3. Malla atrás, en tres partes: entre la barra baja y la bandeja.
      const larguero = lista.find(p => p.nombre === "Larguero inferior trasero");
      const x0 = VUELO + TUBO, x1 = A - VUELO - TUBO, y = P - VUELO - TUBO;
      const z0 = larguero.pos[2] + larguero.dim[2], z1 = zSup - 84;
      const paso = (x1 - x0 - FINA) / 3;
      nueva("Malla: marco (abajo)", "metal", [x0, y, z0], [x1 - x0, FINA, FINA]);
      nueva("Malla: marco (arriba)", "metal", [x0, y, z1 - FINA], [x1 - x0, FINA, FINA]);
      for (let i = 0; i < 4; i++) {
        nueva("Malla: marco (parante)", "metal", [x0 + paso * i, y, z0 + FINA], [FINA, FINA, z1 - z0 - 2 * FINA]);
      }
      for (let i = 0; i < 3; i++) {
        nueva(`Malla de rombos (parte ${i + 1} de 3)`, "malla",
              [x0 + paso * i + FINA, y + 9, z0 + FINA], [paso - FINA, 2, z1 - z0 - 2 * FINA]);
      }
    }

    // 4. CPU: en el piso, o en su estante.
    let cpu;
    if (ex.estante) {
      const n = enLado(ladoLibre);
      const x0 = VUELO + TUBO, x1 = x0 + ESTANTE.ancho;
      const bandejaEncima = Boolean(d.bandeja) && d.bandeja.pos[0] < x1;
      const yFin = P - (bandejaEncima ? 220 : 160);
      const yIni = Math.max(VUELO, yFin - ESTANTE.fondo);
      const yDel = Math.max(yIni, VUELO + ANCHA), yTras = P - VUELO - TUBO;
      const z = ESTANTE.z - TUBO;
      // Con la X, la barra de adelante se apoya encima de la barra de abajo del costado; si no, va soldada a su lado.
      const xDel = ex.estiloX ? VUELO + FINA : x0;
      n("Soporte del estante: barra de adelante", "metal", [xDel, yDel, z], [x1 - xDel, TUBO, TUBO]);
      n("Soporte del estante: barra de atrás", "metal", [x0, yTras, z], [x1 - x0, TUBO, TUBO]);
      for (const x of [x0, x1 - TUBO]) {
        n("Soporte del estante: barra larga", "metal", [x, yDel + TUBO, z], [TUBO, yTras - yDel - TUBO, TUBO]);
      }
      n("Soporte del estante: parante de atrás", "metal", [x1 - TUBO, yTras, ESTANTE.z], [TUBO, TUBO, 250 - ESTANTE.z]);
      n("Estante de la CPU", "melamina", [x0, yIni, ESTANTE.z], [ESTANTE.ancho, yFin - yIni, ESTANTE.espesor]);
      cpu = enLado(ladoLibre)("CPU", "cpu", [x0 + 32, yFin - 10 - CPU.fondo, ESTANTE.z + ESTANTE.espesor],
                              [CPU.ancho, CPU.fondo, CPU.alto], { cosa: true });
    } else {
      const xc = brazo ? (ladoLibre === "izq" ? 235 : A - 235) : Math.max(A / 2 + 180, A - 235);
      const yc = Math.min(P - 320, P / 2 + 40);
      cpu = nueva("CPU", "cpu", [xc - CPU.ancho / 2, yc - CPU.fondo / 2, 0], [CPU.ancho, CPU.fondo, CPU.alto], { cosa: true });
    }

    const mon = monitores(receta);
    const entre = (v, a, b) => Math.max(a, Math.min(b, v));

    // 5. Elevador de monitores, delante de los agujeros de los cables.
    if (ex.elevador) {
      const largo = Math.min(ELEVADOR.largoMax, A - 100);
      const x0 = entre(mon.xc - largo / 2, 50, A - 50 - largo), y0 = P - 150 - ELEVADOR.fondo;
      const zTabla = H + ELEVADOR.alto - ELEVADOR.espesor;
      nueva("Elevador de monitores", "melamina", [x0, y0, zTabla], [largo, ELEVADOR.fondo, ELEVADOR.espesor]);
      for (let i = 0; i < 4; i++) {
        nueva("Elevador: apoyo", "melamina", [x0 + (largo - ELEVADOR.espesor) * i / 3, y0, H],
              [ELEVADOR.espesor, ELEVADOR.fondo, ELEVADOR.alto - ELEVADOR.espesor]);
      }
      const yc = y0 + ELEVADOR.fondo / 2, z = H + ELEVADOR.alto;
      [[0, 209, 165, 0], [-1, 235, 226, mon.ang], [1, 235, 226, -mon.ang]].forEach(([k, w, f, giro]) => {
        nueva("Monitor (base)", "monitor", [mon.xc + k * mon.separacion - w / 2, yc - f / 2, z], [w, f, 12], { cosa: true, giro });
      });
    }

    // 6. Luz LED: en el borde de atrás del elevador o, sin elevador, en el de la tapa.
    if (ex.led) {
      const e = lista.find(p => p.nombre === "Elevador de monitores");
      if (e) nueva("Luz LED", "luz", [e.pos[0] + 20, e.pos[1] + e.dim[1], e.pos[2] + 4], [e.dim[0] - 40, 8, 10]);
      else nueva("Luz LED", "luz", [100, P, H - 14], [A - 200, 8, 10]);
    }

    // 7. Repisa de pared (la pared está 15 mm detrás de la tapa).
    if (ex.repisaPared) {
      const largo = Math.min(REPISA.largo, A - 200), x0 = entre(mon.xc - largo / 2, 40, A - 40 - largo);
      const yPared = P + 15, z = H + REPISA.sobreLaTapa;
      nueva("Repisa de pared", "melamina", [x0, yPared - REPISA.fondo, z], [largo, REPISA.fondo, 18]);
      for (const x of [x0 + 100, x0 + largo / 2 - 15, x0 + largo - 130]) {
        nueva("Repisa de pared: escuadra", "escuadra", [x, yPared - 4, z - 150], [30, 4, 150]);
        nueva("Repisa de pared: escuadra", "escuadra", [x, yPared - 160, z - 4], [30, 156, 4]);
      }
      for (const x of [x0 + 70, x0 + largo - 160]) {
        nueva("Planta", "planta", [x, yPared - 150, z + 18], [90, 90, 90], { cosa: true });
      }
    }

    // NAS sobre la repisa de la parte corta (para comprobar que nada se le meta).
    const rep = lista.find(p => p.nombre === "Brazo: repisa");
    if (rep) {
      nueva("NAS", "nas", [rep.pos[0] + rep.dim[0] / 2 - 115, rep.pos[1] + rep.dim[1] / 2 - 85, rep.pos[2] + rep.dim[2]],
            [230, 170, 170], { cosa: true });
    }
    return lista;
  }

  // Lugar libre para las rodillas frente al teclado: ancho entre lo que estorba y alto hasta lo primero de arriba.
  function rodillas(receta, lista) {
    const x = monitores(receta).xc - 60;
    let izq = 0, der = receta.dimensiones.ancho;
    const bajas = lista.filter(p => p.pos && !p.cosa || p.nombre === "CPU")
      .filter(p => p.pos[2] < 600 && p.pos[1] < Math.min(450, receta.dimensiones.profundidad - 100) &&
        p.pos[1] + p.dim[1] > -300 && !/[Tt]apa|Bandeja/.test(p.nombre));
    bajas.forEach(p => {
      if (p.pos[0] + p.dim[0] / 2 < x) izq = Math.max(izq, p.pos[0] + p.dim[0]);
      else der = Math.min(der, p.pos[0]);
    });
    const encima = lista.filter(p => p.pos && !p.cosa && p.pos[0] < der && p.pos[0] + p.dim[0] > izq &&
      p.pos[1] < 450 && p.pos[1] + p.dim[1] > 0);
    return { ancho: der - izq, alto: Math.min(...encima.map(p => p.pos[2])), desde: izq, hasta: der };
  }

  // Aire libre encima de la CPU.
  function aireSobreCPU(lista) {
    const c = lista.find(p => p.nombre === "CPU"), tope = c.pos[2] + c.dim[2];
    const cruza = (p, i) => p.pos[i] < c.pos[i] + c.dim[i] && p.pos[i] + p.dim[i] > c.pos[i];
    return Math.min(...lista.filter(p => p.pos && p !== c && p.pos[2] + p.dim[2] > tope && cruza(p, 0) && cruza(p, 1))
      .map(p => p.pos[2] - tope));
  }

  return { piezas, monitores, rodillas, aireSobreCPU, CPU };
})();
if (typeof module !== "undefined") module.exports = EstiloX;
