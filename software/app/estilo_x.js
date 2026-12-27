/* Geometría del estilo «con X y malla» y de los extras. Es la ÚNICA fuente de esas piezas:
   la vista 3D las dibuja y Fabricacion.despiece las convierte en lista de compra, hoja del soldador y pasos.
   No toca motor_metal.js ni «d».
   EstiloX.piezas(receta, d, extras, opciones) es pura. extras = {estiloX, estante, elevador, led, repisaPared};
   opciones.ancha = lado mayor del tubo de los marcos de los costados (80; con 40 sale la alternativa).
   Cada pieza: {nombre, material, pos, dim} en mm (x izquierda→derecha, y silla→pared, z piso→arriba),
   o {nombre, material, puntos:[a,b], grosor} para las diagonales.
   nuevo: true = la dibuja el dibujante aparte. cosa: true = objeto apoyado, no es parte del mueble.
   extra: parte que se agrega al escritorio («estante», «elevador», «led», «repisaPared», «malla»). */
const EstiloX = (() => {
  "use strict";
  const CPU = { ancho: 285, fondo: 440, alto: 399 };
  const VUELO = 20, TUBO = 40, ANCHA = 80, FINA = 20, ALTO_PIE = 18, ALTO_REGULABLE = 15, PLANCHA = 3;
  const ESTANTE = { fondo: 500, z: 140, espesor: 18, hasta: 400 };
  const ELEVADOR = { alto: 120, fondo: 250, largoMax: 1500, espesor: 18, travesano: 60, escuadra: 25 };
  const REPISA = { largo: 1200, fondo: 200, sobreLaTapa: 720 };
  const M_OREJA = "Planchuela de acero 3 mm";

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

  // Dos barras cruzadas de esquina a esquina: una entera y la otra en dos mitades que llegan a ella.
  // a0..a1 = hueco a lo largo (eje «u»), z0..z1 = hueco en alto. punto(u, z) da [x, y, z].
  function cruz(punto, u0, u1, z0, z1) {
    const du = u1 - u0, dz = z1 - z0, largo = Math.hypot(du, dz);
    const t = Math.atan2(dz, du), entre = Math.min(2 * t, Math.PI - 2 * t);
    const corte = FINA / Math.sin(entre) / 2 / largo;               // medio hueco que ocupa la barra entera
    const en = (a, b, k) => punto(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
    const s = [u0, z0], e = [u1, z1], s2 = [u0, z1], e2 = [u1, z0];
    return [
      ["X entera", [en(s, e, 0), en(s, e, 1)]],
      ["X mitad de arriba", [en(s2, e2, 0), en(s2, e2, 0.5 - corte)]],
      ["X mitad de abajo", [en(s2, e2, 0.5 + corte), en(s2, e2, 1)]],
    ];
  }

  function piezas(receta, d, extras, opciones) {
    const ex = extras || {};
    const ancha = (opciones && opciones.ancha) || ANCHA;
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
    const diagonales = (prefijo, punto, u0, u1, z0, z1, mas) => cruz(punto, u0, u1, z0, z1).forEach(([n, puntos]) =>
      lista.push({ nombre: `${prefijo}${n}`, material: "metal", puntos, grosor: FINA, nuevo: true, ...mas }));

    if (ex.estiloX) {
      // 1. Costados a la vista: marco de tubo 80×40 con la cara ancha hacia afuera, y una X fina.
      //    La barra de arriba va entera SOBRE las patas: así ninguna pata queda abierta bajo la tapa.
      for (const lado of brazo ? [ladoLibre] : ["izq", "der"]) {
        quitar(new RegExp(`^(Pata (delantera|trasera)|Travesaño (superior|inferior)) \\(${lado}\\)$`));
        lista.filter(p => /^Larguero superior/.test(p.nombre)).forEach(p => {
          if (lado === "izq") p.pos[0] += TUBO;
          p.dim[0] -= TUBO;
          p.largo -= TUBO;
        });
        const n = enLado(lado), m = { marco: `costado-${lado}` }, pre = `Costado (${lado}): `;
        const yAdel = VUELO, yAtras = P - VUELO - ancha, entre = P - 2 * VUELO - 2 * ancha;
        const altoPata = zMarco - ancha - ALTO_PIE;
        n(pre + "pata de adelante", "metal", [VUELO, yAdel, ALTO_PIE], [TUBO, ancha, altoPata], m);
        n(pre + "pata de atrás", "metal", [VUELO, yAtras, ALTO_PIE], [TUBO, ancha, altoPata], m);
        n(pre + "barra de arriba", "metal", [VUELO, yAdel, zMarco - ancha], [TUBO, P - 2 * VUELO, ancha], m);
        n(pre + "barra baja", "metal", [VUELO, yAdel + ancha, ALTO_PIE], [TUBO, entre, ancha], m);
        n(`Pata regulable (costado ${lado}, adelante)`, "goma", [VUELO + 4, yAdel + 4, 0], [32, 32, ALTO_REGULABLE], m);
        n(`Pata regulable (costado ${lado}, atrás)`, "goma", [VUELO + 4, yAtras + 4, 0], [32, 32, ALTO_REGULABLE], m);
        const x = lado === "der" ? A - VUELO - FINA / 2 : VUELO + FINA / 2;
        diagonales(pre, (u, z) => [x, u, z], yAdel + ancha, yAtras, ALTO_PIE + ancha, zMarco - ancha, m);
      }

      // 2. Punta de la parte corta: el mismo marco, con la X por fuera de la repisa.
      if (brazo) {
        const patas = lista.filter(p => /^Brazo: pata/.test(p.nombre));
        const xa = Math.min(...patas.map(p => p.pos[0])), xb = Math.max(...patas.map(p => p.pos[0] + p.dim[0]));
        const yF = patas[0].pos[1], dentro = xb - xa - 2 * ancha, m = { marco: "punta" };
        quitar(/^Brazo: (pata|travesaño de la punta)/);
        lista.forEach(p => {
          if (/^Brazo: barra larga/.test(p.nombre)) { p.pos[1] += TUBO; p.dim[1] -= TUBO; p.largo -= TUBO; }
          if (p.nombre === "Brazo: barra baja de la punta") {
            p.pos[0] = xa + ancha; p.pos[1] = yF + FINA; p.dim[0] = dentro; p.largo = dentro;
          }
        });
        const altoPata = zMarco - ancha - ALTO_PIE;
        nueva("Brazo: pata de la punta (izq)", "metal", [xa, yF, ALTO_PIE], [ancha, TUBO, altoPata], m);
        nueva("Brazo: pata de la punta (der)", "metal", [xb - ancha, yF, ALTO_PIE], [ancha, TUBO, altoPata], m);
        nueva("Brazo: barra ancha de arriba", "metal", [xa, yF, zMarco - ancha], [xb - xa, TUBO, ancha], m);
        nueva("Brazo: barra ancha baja", "metal", [xa + ancha, yF, ALTO_PIE], [dentro, TUBO, ancha], m);
        nueva("Pata regulable (punta, izquierda)", "goma", [xa + 4, yF + 4, 0], [32, 32, ALTO_REGULABLE], m);
        nueva("Pata regulable (punta, derecha)", "goma", [xb - 36, yF + 4, 0], [32, 32, ALTO_REGULABLE], m);
        const y = yF + FINA / 2;
        diagonales("Brazo: ", (u, z) => [u, y, z], xa + ancha, xb - ancha, ALTO_PIE + ancha, zMarco - ancha, m);
      }

      // 3. Malla atrás: marco aparte de 20×20, atornillado al escritorio por pestañas.
      const larguero = lista.find(p => p.nombre === "Larguero inferior trasero");
      const x0 = VUELO + TUBO, x1 = A - VUELO - TUBO, y = P - VUELO - TUBO;
      const z0 = larguero.pos[2] + larguero.dim[2], z1 = zSup - 84;
      const paso = (x1 - x0 - FINA) / 3, m = { extra: "malla" };
      nueva("Malla: marco (abajo)", "metal", [x0, y, z0], [x1 - x0, FINA, FINA], m);
      nueva("Malla: marco (arriba)", "metal", [x0, y, z1 - FINA], [x1 - x0, FINA, FINA], m);
      for (let i = 0; i < 4; i++) {
        nueva(`Malla: marco (parante ${i + 1})`, "metal", [x0 + paso * i, y, z0 + FINA], [FINA, FINA, z1 - z0 - 2 * FINA], m);
      }
      for (let i = 0; i < 3; i++) {
        nueva(`Malla de rombos (parte ${i + 1} de 3)`, "malla",
              [x0 + paso * i + FINA, y + 9, z0 + FINA], [paso - FINA, 2, z1 - z0 - 2 * FINA], m);
      }
      // Pestañas: 4 abajo (a la barra baja de atrás) y 2 largas arriba (a la barra de arriba de atrás), fuera de la bandeja.
      // Todas en la cara de adelante: el taladro entra derecho.
      const hueco = (d.bandeja ? d.bandeja.pos[0] : x0 + 340) - (x0 + 40), xLarga = x0 + 40 + Math.max(0, (hueco - 40) / 2);
      [0.08, 0.36, 0.64, 0.92].forEach((k, i) => nueva(`Malla: pestaña ${i + 1}`, "planchuela",
        [x0 + (x1 - x0) * k - 20, y - PLANCHA, z0 - 20], [40, PLANCHA, 40], m));
      [xLarga, A - xLarga - 40].forEach((x, i) => nueva(`Malla: pestaña ${i + 5}`, "planchuela",
        [x, y - PLANCHA, z1 - FINA], [40, PLANCHA, zSup + 30 - (z1 - FINA)], m));
    }

    // 4. CPU: en el piso, o en su estante.
    let cpu;
    if (ex.estante) {
      // Marco propio soldado a las dos patas del costado libre; el lado de adentro apoya en 2 patas cortas.
      const n = enLado(ladoLibre);
      const x0 = VUELO + TUBO, x1 = ESTANTE.hasta;
      const bandejaEncima = Boolean(d.bandeja) && d.bandeja.pos[0] < x1;
      const yFin = P - (bandejaEncima ? 220 : 160);
      const yIni = Math.max(VUELO + ancha, yFin - ESTANTE.fondo);
      const yDel = VUELO, yTras = P - VUELO - TUBO;
      const z = ESTANTE.z - TUBO, largoY = yTras - yDel - TUBO;
      n("Estante: barra de adelante", "metal", [x0, yDel, z], [x1 - x0, TUBO, TUBO]);
      n("Estante: barra de atrás", "metal", [x0, yTras, z], [x1 - x0, TUBO, TUBO]);
      n("Estante: barra de adentro", "metal", [x1 - TUBO, yDel + TUBO, z], [TUBO, largoY, TUBO]);
      // Con la X, la barra de afuera es propia; en el sencillo es la barra baja del costado, que está a la misma altura.
      const xAfuera = ex.estiloX ? x0 : VUELO;
      if (ex.estiloX) n("Estante: barra de afuera", "metal", [x0, yDel + TUBO, z], [TUBO, largoY, TUBO]);
      for (const [sitio, y] of [["adelante", yIni], ["atrás", yFin - TUBO]]) {
        n(`Estante: pata corta de ${sitio}`, "metal", [x1 - TUBO, y, ALTO_PIE], [TUBO, TUBO, z - ALTO_PIE]);
        n(`Pata regulable (estante, ${sitio})`, "goma", [x1 - TUBO + 4, y + 4, 0], [32, 32, ALTO_REGULABLE]);
      }
      // 4 plaquitas como las de la tapa: la tabla se atornilla desde abajo.
      let num = d.piezas.filter(p => /^Oreja/.test(p.nombre)).length;
      for (const x of [xAfuera + TUBO, x1 - 2 * TUBO]) {
        for (const y of [yIni + 60, yFin - 100]) {
          n(`Oreja de fijación ${++num}`, M_OREJA, [x, y, ESTANTE.z - PLANCHA], [40, 40, PLANCHA], { estante: true, largo: 40 });
        }
      }
      const xTabla = ex.estiloX ? x0 : VUELO + 20;
      n("Estante de la CPU", "melamina", [xTabla, yIni, ESTANTE.z], [x1 - xTabla, yFin - yIni, ESTANTE.espesor], { extra: "estante" });
      cpu = n("CPU", "cpu", [x0 + 28, yFin - 10 - CPU.fondo, ESTANTE.z + ESTANTE.espesor],
              [CPU.ancho, CPU.fondo, CPU.alto], { cosa: true });
    } else {
      const xc = brazo ? (ladoLibre === "izq" ? 235 : A - 235) : Math.max(A / 2 + 180, A - 235);
      const yc = Math.min(P - 320, P / 2 + 40);
      cpu = nueva("CPU", "cpu", [xc - CPU.ancho / 2, yc - CPU.fondo / 2, 0], [CPU.ancho, CPU.fondo, CPU.alto], { cosa: true });
    }

    const mon = monitores(receta);
    const entre = (v, a, b) => Math.max(a, Math.min(b, v));

    // 5. Elevador de monitores: una sola pieza que se apoya en el escritorio (no lo agujerea).
    if (ex.elevador) {
      const E = ELEVADOR.espesor, c = ELEVADOR.escuadra, m = { extra: "elevador" };
      const largo = Math.min(ELEVADOR.largoMax, A - 100);
      const x0 = entre(mon.xc - largo / 2, 50, A - 50 - largo), y0 = P - 150 - ELEVADOR.fondo;
      const zTabla = H + ELEVADOR.alto - E, yT = y0 + ELEVADOR.fondo - E;
      nueva("Elevador de monitores", "melamina", [x0, y0, zTabla], [largo, ELEVADOR.fondo, E], m);
      const xs = [0, 1, 2, 3].map(i => x0 + (largo - E) * i / 3);
      xs.forEach((x, i) => nueva(`Elevador: apoyo ${i + 1}`, "melamina", [x, y0, H], [E, yT - y0, ELEVADOR.alto - E], m));
      nueva("Elevador: travesaño de atrás", "melamina", [x0, yT, zTabla - ELEVADOR.travesano], [largo, E, ELEVADOR.travesano], m);
      let k = 0;
      const escuadra = (x, y, z) => nueva(`Elevador: escuadra ${++k}`, "escuadrita", [x, y, z], [c, c, c], m);
      // apoyo ↔ tabla de arriba: dos por apoyo, nunca enfrentadas (dos tornillos de 14 chocan en una tabla de 18)
      escuadra(xs[0] + E, y0 + 30, zTabla - c); escuadra(xs[0] + E, y0 + 150, zTabla - c);
      escuadra(xs[3] - c, y0 + 30, zTabla - c); escuadra(xs[3] - c, y0 + 150, zTabla - c);
      for (const i of [1, 2]) { escuadra(xs[i] - c, y0 + 30, zTabla - c); escuadra(xs[i] + E, y0 + 150, zTabla - c); }
      // travesaño ↔ apoyos (4) y travesaño ↔ tabla de arriba (3)
      xs.forEach((x, i) => escuadra(i === 3 ? x - c : x + E, yT - c, zTabla - ELEVADOR.travesano));
      for (const i of [0, 1, 2]) escuadra((xs[i] + xs[i + 1] + E - c) / 2, yT - c, zTabla - c);
      const yc = y0 + ELEVADOR.fondo / 2, z = H + ELEVADOR.alto;
      [[0, 209, 165, 0], [-1, 235, 226, mon.ang], [1, 235, 226, -mon.ang]].forEach(([q, w, f, giro]) => {
        nueva("Monitor (base)", "monitor", [mon.xc + q * mon.separacion - w / 2, yc - f / 2, z], [w, f, 12], { cosa: true, giro });
      });
    }

    // 6. Luz LED: en el borde de atrás del elevador o, sin elevador, en el de la tapa.
    if (ex.led) {
      const e = lista.find(p => p.nombre === "Elevador de monitores");
      if (e) nueva("Luz LED", "luz", [e.pos[0] + 20, e.pos[1] + e.dim[1], e.pos[2] + 4], [e.dim[0] - 40, 8, 10], { extra: "led" });
      else nueva("Luz LED", "luz", [100, P, H - 14], [A - 200, 8, 10], { extra: "led" });
    }

    // 7. Repisa de pared (la pared está 15 mm detrás de la tapa).
    if (ex.repisaPared) {
      const m = { extra: "repisaPared" };
      const largo = Math.min(REPISA.largo, A - 200), x0 = entre(mon.xc - largo / 2, 40, A - 40 - largo);
      const yPared = P + 15, z = H + REPISA.sobreLaTapa;
      nueva("Repisa de pared", "melamina", [x0, yPared - REPISA.fondo, z], [largo, REPISA.fondo, 18], m);
      [x0 + 100, x0 + largo / 2 - 15, x0 + largo - 130].forEach((x, i) =>
        nueva(`Repisa de pared: escuadra ${i + 1}`, "escuadra", [x, yPared - 160, z - 150], [30, 160, 150], m));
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
