const Pasos3D = (() => {
  "use strict";

  // Medidas reales en mm
  const MEDIDAS = {
    tubo: 40,
    paredTubo: 2,          // R-32
    agujeroOreja: 7,       // R-34
    orejaEsp: 3,
    pernoDia: 8,
    pernoLargo: 100,
    pernoCabezaAF: 13,
    pernoCabezaAlt: 5.3,
    arandelaM8Ext: 24,
    arandelaM8Int: 8.4,
    arandelaM8Esp: 2,
    tuercaM8AF: 13,
    tuercaM8Alt: 6.5,
    casquilloInt: 9.7,
    casquilloExt: 12.7,
    tornilloDia: 5,           // para aglomerado
    tornilloLargo: 30,        // tapa de 36 mm
    tornilloLargoDelgado: 16, // tablas de 18 mm
    tornilloCabezaDia: 10,
    tornilloCabezaAlt: 3.5,
    arandelaTornilloExt: 15,
    arandelaTornilloInt: 5.3,
    arandelaTornilloEsp: 1,
    guiaDia: 3,
    tapaPata: 3,
    corrimientoTapa: 30,
    vueloTapa: 20,
    acercamientoBrazo: 450,
    bajadaTapa: 400,
  };

  const ease = t => {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = t => Math.max(0, Math.min(1, t));

  /* ---------- Cuentas PURAS (también las usa tests/test_pasos3d.js) ---------- */

  // Las plaquitas no se llaman «Brazo: …»: las de la parte corta son las que están del lado de adelante del escritorio.
  function esDeParteCorta(p) {
    return p.nombre.startsWith("Brazo:") || (p.nombre.startsWith("Oreja") && p.pos[1] < -20.5);
  }

  // Arco antihorario alrededor de +Z (regla de la mano derecha).
  function puntosFlecha(radio) {
    const ini = Math.PI * 0.15, fin = Math.PI * 1.45;
    return Array.from({ length: 25 }, (_, i) => {
      const a = lerp(ini, fin, i / 24);
      return [Math.cos(a) * radio, Math.sin(a) * radio, 0];
    });
  }

  /* Apretar rosca derecha = girar «a la derecha» mirando la cabeza: el vector de giro apunta
     hacia donde avanza la pieza. Ejes 3D: el tornillo sube (+Y); la tuerca va hacia el tubo (+Z). */
  const GIRO = {
    tornillo: { avance: [0, 1, 0], flechaRotX: -Math.PI / 2, signo: 1 },   // rotation.y
    tuerca: { avance: [0, 0, 1], flechaRotX: 0, signo: -1 },               // rotation.y = PI, rotation.z
  };

  const cajaDeEtiqueta = (texto, x, y) => {
    const hw = Math.round(texto.length * 4.3 + 11), hh = 14;
    return { x0: x - hw, x1: x + hw, y0: y - hh, y1: y + hh };
  };
  const puntoEnCaja = (c, x, y) => [Math.max(c.x0, Math.min(c.x1, x)), Math.max(c.y0, Math.min(c.y1, y))];
  const cajasChocan = (a, b, m) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
  function segmentosSeCruzan(a, b, c, d) {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }
  function segmentoCortaCaja(a, b, c) {
    const e = [[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1]];
    return e.some((p, i) => segmentosSeCruzan(a, b, p, e[(i + 1) % 4]));
  }

  /* Coloca etiquetas apartadas de la pieza, con una línea hasta ella.
     items: [{texto, ax, ay, antes?:{x,y}}]; zonas: círculos {x,y,r} que no se tapan;
     bloques: rectángulos ocupados. Devuelve [{texto, caja, ancla, desde}]. */
  function colocarEtiquetas(items, w, h, zonas, bloques) {
    const anclas = items.map(it => [Math.max(3, Math.min(w - 3, it.ax)), Math.max(3, Math.min(h - 3, it.ay))]);
    const intentar = (orden, factor, apartado) => {
      const puestas = [];
      for (const i of orden) {
        const it = items[i], a = anclas[i];
        const medida = cajaDeEtiqueta(it.texto, 0, 0), hw = medida.x1, hh = medida.y1;
        const libre = (x, y) => {
          const c = { x0: x - hw, x1: x + hw, y0: y - hh, y1: y + hh };
          if (c.x0 < 4 || c.x1 > w - 4 || c.y0 < 4 || c.y1 > h - 4) return null;
          if ((bloques || []).some(b => cajasChocan(c, b, 4))) return null;
          if (puestas.some(o => cajasChocan(c, o.caja, 6))) return null;
          if ((zonas || []).some(z => {
            const q = puntoEnCaja(c, z.x, z.y);
            return Math.hypot(q[0] - z.x, q[1] - z.y) < z.r * factor;
          })) return null;
          if (anclas.some(p => p[0] > c.x0 - 6 && p[0] < c.x1 + 6 && p[1] > c.y0 - 6 && p[1] < c.y1 + 6)) return null;
          const desde = puntoEnCaja(c, a[0], a[1]);
          if (puestas.some(o => segmentosSeCruzan(desde, a, o.desde, o.ancla) ||
              segmentoCortaCaja(desde, a, o.caja) || segmentoCortaCaja(o.desde, o.ancla, c))) return null;
          return { i, texto: it.texto, caja: c, desde, ancla: a };
        };
        const costo = (r, x, y) => {
          const largo = Math.hypot(r.desde[0] - a[0], r.desde[1] - a[1]);
          return largo + (largo < apartado ? (apartado - largo) * 8 : 0) +
            (it.antes ? Math.hypot(x - it.antes.x, y - it.antes.y) * 0.6 : 0);
        };
        let mejor = null, val = Infinity;
        for (let y = hh + 5; y <= h - hh - 4; y += 11) {
          for (let x = hw + 5; x <= w - hw - 4; x += 13) {
            const r = libre(x, y);
            if (!r) continue;
            const v = costo(r, x, y);
            if (v < val) { val = v; mejor = r; }
          }
        }
        if (it.antes) {
          const r = libre(it.antes.x, it.antes.y);
          if (r && costo(r, it.antes.x, it.antes.y) <= val + 45) mejor = r;
        }
        if (!mejor) return null;
        puestas.push(mejor);
      }
      return puestas.sort((p, q) => p.i - q.i);
    };
    const n = items.length;
    const base = items.map((_, i) => i);
    const ordenes = [base, base.slice().reverse()];
    for (let k = 1; k < n; k++) ordenes.push(base.slice(k).concat(base.slice(0, k)));
    for (const [factor, apartado] of [[1, 45], [1, 16], [0.7, 16], [0.45, 8]]) {
      for (const orden of ordenes) {
        const r = intentar(orden, factor, apartado);
        if (r) return r;
      }
    }
    return [];
  }

  /* ---------- «Preparar»: marco soldado y tapones (cuentas PURAS) ---------- */

  const AIRE_MARCOS = 300;   // mm entre los dos marcos sueltos (igual que en armado.js)
  const esTuboDe = p => p.material.startsWith("Tubo");
  const fab = () => (typeof Fabricacion !== "undefined" ? Fabricacion : require("./fabricacion.js"));
  const ejeLargo = p => p.dim.indexOf(Math.max(...p.dim));
  const finDe = (p, k) => p.pos[k] + p.dim[k];

  // Tramo común de dos piezas en el eje k (negativo o cero = no se cruzan)
  const comun = (a, b, k) => Math.min(finDe(a, k), finDe(b, k)) - Math.max(a.pos[k], b.pos[k]);

  // ¿Se apoya una cara de s contra una de b? Devuelve {eje, sentido (de b hacia s), plano, lo, hi}
  function contacto(s, b) {
    for (let k = 0; k < 3; k++) {
      const sentido = Math.abs(s.pos[k] - finDe(b, k)) < 0.5 ? 1 : Math.abs(finDe(s, k) - b.pos[k]) < 0.5 ? -1 : 0;
      if (!sentido) continue;
      const [i, j] = [0, 1, 2].filter(n => n !== k);
      if (comun(s, b, i) < 1 || comun(s, b, j) < 1) continue;
      const lo = [0, 0, 0], hi = [0, 0, 0];
      [i, j].forEach(n => { lo[n] = Math.max(s.pos[n], b.pos[n]); hi[n] = Math.min(finDe(s, n), finDe(b, n)); });
      const plano = sentido > 0 ? s.pos[k] : finDe(s, k);
      lo[k] = hi[k] = plano;
      return { eje: k, sentido, plano, lo, hi };
    }
    return null;
  }

  const eje3 = (k, v) => { const r = [0, 0, 0]; r[k] = v; return r; };

  /* Una línea de soldadura por cada borde de la cara que se toca.
     tipo «rincon»: queda una esquina; «ras»: las dos caras quedan parejas;
     «plano»: parejas, pero ahí se apoya algo (tapa, tapón u otro marco) y el cordón se lija.
     u y v: hacia dónde se abre el cordón desde la línea (ejes de los datos). */
  function lineasDeSoldadura(s, b, c, planos) {
    const lineas = [];
    const [i, j] = [0, 1, 2].filter(n => n !== c.eje);
    [[i, j], [j, i]].forEach(([n, m]) => {
      [-1, 1].forEach(dir => {
        const borde = dir > 0 ? c.hi[n] : c.lo[n];
        const sigueB = dir > 0 ? finDe(b, n) > borde + 0.5 : b.pos[n] < borde - 0.5;
        const sigueS = dir > 0 ? finDe(s, n) > borde + 0.5 : s.pos[n] < borde - 0.5;
        const p0 = c.lo.slice(), p1 = c.lo.slice();
        p0[n] = p1[n] = borde;
        p1[m] = c.hi[m];
        let tipo = "rincon", u = eje3(n, dir), v = eje3(c.eje, c.sentido);
        if (!sigueB && !sigueS) {
          tipo = planos.some(q => q.eje === n && q.dir === dir && Math.abs(q.en - borde) < 0.5) ? "plano" : "ras";
          u = eje3(c.eje, 1);
          v = eje3(n, dir);
        } else if (sigueS && !sigueB) {
          v = eje3(c.eje, -c.sentido);
        }
        lineas.push({ tipo, p0, p1, u, v });
      });
    });
    return lineas;
  }

  // Extras que tienen su propio paso 3D: las piezas entran de a una sobre el escritorio armado
  const EXTRAS_3D = {
    estante: { extra: "estante", desde: [0, 0.3, 0], frases: ["Así queda el marquito del estante, con sus 2 patas cortas.", "La tabla baja sobre el marquito y se atornilla desde abajo.", "Así queda el estante: nada queda en el aire."] },
    elevador: { extra: "elevador", desde: [0, 0.35, 0], frases: ["Este es el escritorio con la tapa puesta.", "El elevador ya armado se apoya encima, sin agujerear la tapa.", "Así queda: la tira de atrás mira a la pared."] },
    malla: { extra: "malla", desde: [0, 0.35, 0], frases: ["Este es el marco del escritorio, sin la malla.", "El marco de la malla se apoya en la barra baja de atrás y se atornilla.", "Así queda la malla, tapando los cables."] },
  };

  function guionPreparar(d, receta) {
    const tubos = d.piezas.filter(p => esTuboDe(p) && !p.diagonal && p.extra !== "malla");
    const diagonales = d.piezas.filter(p => p.diagonal);
    const plaquitas = d.piezas.filter(p => p.nombre.startsWith("Oreja"));
    const corta = p => esDeParteCorta(p);
    const zMarco = receta.dimensiones.alto - d.espesorTapa;
    const larguero = tubos.find(p => p.nombre === "Larguero superior delantero");
    // Puntas que quedan abiertas (misma cuenta que la compra de tapones). El marco de la malla va aparte.
    const puntas = fab().puntas(d).filter(q => tubos.some(t => t.nombre === q.tubo));

    // Caras donde se apoya algo: arriba la tapa, el tapón en la punta abierta y, en la parte corta, la barra de adelante
    const planosDe = (p, otro) => {
      const q = [{ eje: 2, dir: 1, en: zMarco }];
      puntas.filter(u => u.tubo === p.nombre || (otro && u.tubo === otro.nombre))
        .forEach(u => q.push({ eje: u.eje, dir: u.dir, en: u.pos[u.eje] }));
      if (corta(p)) q.push({ eje: 1, dir: 1, en: larguero.pos[1] });
      return q;
    };

    // Uniones entre tubos: solo dentro de cada marco (entre los dos van pernos)
    const uniones = [];
    for (let x = 0; x < tubos.length; x++) {
      for (let y = x + 1; y < tubos.length; y++) {
        const a = tubos[x], b = tubos[y];
        if (corta(a) !== corta(b)) continue;
        let c = contacto(a, b);
        if (!c) continue;
        // s = el que llega de punta (su largo cruza la cara que se toca)
        const aLlega = ejeLargo(a) === c.eje;
        const s = aLlega ? a : b, base = aLlega ? b : a;
        if (!aLlega) c = contacto(s, base);
        uniones.push({ punta: s.nombre, base: base.nombre, corta: corta(a), contacto: c,
          lineas: lineasDeSoldadura(s, base, c, planosDe(a, b)) });
      }
    }

    // Cada plaquita contra su tubo: cordón por abajo y, arriba, plano (ahí apoya la tapa)
    const soldPlaquitas = plaquitas.map(o => {
      for (const t of tubos) {
        if (corta(t) !== corta(o)) continue;
        const c = contacto(o, t);
        if (!c || c.eje === 2) continue;
        const m = c.eje === 0 ? 1 : 0;
        const abajo0 = c.lo.slice(), abajo1 = c.lo.slice(), arriba0 = c.lo.slice(), arriba1 = c.lo.slice();
        abajo1[m] = arriba1[m] = c.hi[m];
        arriba0[2] = arriba1[2] = c.hi[2];
        return { punta: o.nombre, base: t.nombre, corta: corta(o), contacto: c, lineas: [
          { tipo: "rincon", p0: abajo0, p1: abajo1, u: [0, 0, -1], v: eje3(c.eje, c.sentido) },
          { tipo: "plano", p0: arriba0, p1: arriba1, u: eje3(c.eje, 1), v: [0, 0, 1] },
        ] };
      }
      return null;
    }).filter(Boolean);

    // Orden de armado: los dos costados, las barras largas, las del medio; después la parte corta
    const nombresDe = l => l.map(p => p.nombre);
    const principales = tubos.filter(p => !corta(p));
    const costados = [];
    ["izq", "der"].forEach(l => ["Pata delantera", "Pata trasera", "Travesaño inferior", `Costado (${l}): pata de adelante`,
      `Costado (${l}): pata de atrás`, `Costado (${l}): barra baja`, `Costado (${l}): barra de arriba`].forEach(n => {
      const nombre = n.startsWith("Costado") ? n : `${n} (${l})`;
      if (principales.some(p => p.nombre === nombre)) costados.push(nombre);
    }));
    const largas = nombresDe(principales.filter(p => p.nombre.startsWith("Larguero")));
    const medio = nombresDe(principales.filter(p => /^Travesaño (superior|intermedio)/.test(p.nombre)));
    const estante = nombresDe(principales.filter(p => p.nombre.startsWith("Estante")));
    const parte = tubos.filter(corta);
    const grado = p => [/: pata/, /barra baja|soporte|ancha baja/, /frente/, /barra larga/, /travesaño|ancha de arriba/].findIndex(r => r.test(p.nombre));
    const cortas = nombresDe(parte.slice().sort((a, b) => grado(a) - grado(b)));
    const equis = { principal: nombresDe(diagonales.filter(p => !corta(p))), corta: nombresDe(diagonales.filter(corta)) };
    const orden = { costados, largas: largas.concat(medio), estante, equis: equis.principal, cortas: cortas.concat(equis.corta) };
    const plaq = { principal: nombresDe(plaquitas.filter(p => !corta(p))), corta: nombresDe(plaquitas.filter(corta)) };

    const pantalla = (id, frase, duracion, primerPlano, etiquetas) =>
      ({ id, frase, duracion, primerPlano, vueltas: 0, etiquetas: etiquetas || [] });
    const nPlaq = plaq.principal.length;
    const marco = {
      paso: "marco", zMarco, uniones, soldPlaquitas, orden, plaquitas: plaq,
      pantallas: [
        pantalla("sueltos", "Así llegan los tubos: cortados, todavía sueltos.", 4.5, false),
        pantalla("costados", "Una forma de hacerlo: primero se arma cada costado.", Math.max(6, costados.length * 1.3), false),
        pantalla("largas", "Después, las barras largas unen los dos costados.", Math.max(6, orden.largas.length * 1.2), false),
        pantalla("soldar", "Dos tubos se tocan y el soldador derrite metal justo en la línea.", 9, true, ["pata", "barra", "cordón", "aquí derrite"]),
        pantalla("union", "Así se ve la unión: un cordón de metal alrededor, sin huecos.", 4, true, ["cordón", "tubo"]),
      ].concat(estante.length ? [pantalla("estante", "Se suelda el marquito del estante de la CPU, con sus 2 patas cortas.", Math.max(6, estante.length * 1.1), false)] : [],
        equis.principal.length ? [pantalla("equis", "Las X: una barra entera y la otra en dos mitades.", 7, false)] : [], [
        pantalla("plaquitas", "Luego se sueldan las plaquitas, donde se atornilla la tapa.", nPlaq * 0.9 + 4, true, ["plaquita", "tubo", "cordón"]),
      ], orden.cortas.length ? [pantalla("corta", "Con la parte corta se hace lo mismo, aparte.", (orden.cortas.length + plaq.corta.length) * 0.6 + 2, false)] : [])
        .concat([pantalla("listo", "Así queda el marco: revisa que no se vea ningún hueco en las uniones.", 12, false, ["cordón"])]),
    };

    // La punta de los primeros planos: la barra de adelante, del lado libre
    const libre = d.brazo && d.brazo.lado === "izq" ? 1 : -1;
    const foco = puntas.findIndex(q => q.tubo === "Larguero superior delantero" && q.dir === libre);
    const tapones = {
      paso: "tapones", puntas, foco: Math.max(0, foco),
      pantallas: [
        pantalla("abierta", "Un tubo cortado queda abierto en la punta.", 4, true, ["punta abierta", "tubo"]),
        pantalla("tapon", "El tapón es una tapita de plástico, del tamaño del hueco.", 5, true, ["tapón", "hueco del tubo"]),
        pantalla("golpes", "Mételo con la mano y termina con golpes suaves de martillo.", 8, true, ["tapón", "martillo", "tubo"]),
        pantalla("ras", "Así queda: a ras, sin borde que raspe.", 9, true, ["tapón", "tubo"]),
      ],
    };
    return { marco, tapones };
  }

  // Función PURA: sin DOM ni THREE. Sirve en Node (tests/test_pasos3d.js) y en el navegador.
  function guion(d, receta) {
    const res = { unir: null, tapa: null, marco: null, tapones: null };
    if (!d || !receta || !receta.dimensiones) return res;
    Object.assign(res, guionPreparar(d, receta));
    for (const [id, e] of Object.entries(EXTRAS_3D)) {
      const lista = d.piezas.filter(p => p.extra === e.extra).map(p => p.nombre);
      if (!lista.length) continue;
      // En el estante, las barras ya soldadas se ven primero; la tabla es lo que se mueve
      const marco = id === "estante" ? d.piezas.filter(p => /^Estante: /.test(p.nombre)).map(p => p.nombre) : [];
      res[id] = { paso: id, desde: e.desde, piezas: lista, marco, pantallas: e.frases.map((frase, i) =>
        ({ id: ["antes", "entra", "listo"][i], frase, duracion: i === 1 ? 5 : 4, primerPlano: false, vueltas: 0, etiquetas: [] })) };
    }

    const espTapa = d.espesorTapa || (receta.tapa && receta.tapa.tipo === "doble_18" ? 36 : 18);
    const H = receta.dimensiones.alto;
    const zMarco = H - espTapa;

    // --- Paso UNIR (solo si hay parte corta) ---
    if (d.brazo && Array.isArray(d.uniones) && d.uniones.length > 0) {
      const travUnion = d.piezas.find(p => p.nombre === "Brazo: travesaño de unión");
      const largDel = d.piezas.find(p => p.nombre === "Larguero superior delantero");
      const yBrazoExt = travUnion ? travUnion.pos[1] : -MEDIDAS.tubo + 20;
      const yContacto = largDel ? largDel.pos[1] : 20;
      const yEscritorioInt = largDel ? largDel.pos[1] + largDel.dim[1] : yContacto + MEDIDAS.tubo;

      const uniones = d.uniones.map((u, idx) => {
        const a1Ini = yBrazoExt - MEDIDAS.arandelaM8Esp;
        const a1Fin = yBrazoExt;
        const pIni = a1Ini;
        const pFin = pIni + MEDIDAS.pernoLargo;
        const cabIni = pIni - MEDIDAS.pernoCabezaAlt;
        const cabFin = pIni;
        const a2Ini = yEscritorioInt;
        const a2Fin = yEscritorioInt + MEDIDAS.arandelaM8Esp;
        const tIni = a2Fin;
        const tFin = tIni + MEDIDAS.tuercaM8Alt;
        return {
          indice: idx,
          x: u.x,
          z: u.z,
          yBrazoExt,
          yContacto,
          yEscritorioInt,
          perno: {
            yInicio: pIni,
            yFin: pFin,
            largo: MEDIDAS.pernoLargo,
            diametro: MEDIDAS.pernoDia,
            cabezaYInicio: cabIni,
            cabezaYFin: cabFin,
            cabezaAF: MEDIDAS.pernoCabezaAF,
          },
          arandela1: {
            yInicio: a1Ini,
            yFin: a1Fin,
            espesor: MEDIDAS.arandelaM8Esp,
            diametro: MEDIDAS.arandelaM8Ext,
          },
          arandela2: {
            yInicio: a2Ini,
            yFin: a2Fin,
            espesor: MEDIDAS.arandelaM8Esp,
            diametro: MEDIDAS.arandelaM8Ext,
          },
          tuerca: {
            yInicio: tIni,
            yFin: tFin,
            alto: MEDIDAS.tuercaM8Alt,
            af: MEDIDAS.tuercaM8AF,
          },
          sobresale: Math.round((pFin - tFin) * 100) / 100,
        };
      });

      res.unir = {
        paso: "unir",
        lado: d.brazo.lado,
        uniones,
        pantallas: [
          {
            id: "acercar",
            frase: "Entre dos, acerquen la parte corta hasta que los tubos se toquen.",
            duracion: 5.5,
            primerPlano: false,
            vueltas: 0,
            etiquetas: [],
          },
          {
            id: "perno",
            frase: "Pon una arandela ancha en el perno y mételo por los dos casquillos.",
            duracion: 6.0,
            primerPlano: true,
            vueltas: 0,
            etiquetas: ["perno", "arandela", "casquillo", "tubo de la parte corta", "tubo del escritorio"],
          },
          {
            id: "tuerca-poner",
            frase: "Del otro lado, pon la otra arandela ancha y la tuerca autofrenante.",
            duracion: 5.0,
            primerPlano: true,
            vueltas: 0,
            etiquetas: ["perno", "arandela", "tuerca", "tubo del escritorio"],
          },
          {
            id: "tuerca-girar",
            frase: "Gira la tuerca con los dedos hasta que se ponga dura. Todavía sin llave.",
            duracion: 6.5,
            primerPlano: true,
            vueltas: 5,
            etiquetas: ["tuerca", "arandela", "perno", "tubo del escritorio"],
          },
          {
            id: "segundo-perno",
            frase: "Haz lo mismo con el otro perno.",
            duracion: 7.0,
            primerPlano: true,
            vueltas: 0,
            etiquetas: ["perno", "arandela", "tuerca"],
          },
          {
            id: "listo",
            frase: "Así queda: los dos tubos pegados, sin hueco.",
            duracion: 6.0,
            primerPlano: false,
            vueltas: 0,
            etiquetas: [],
          },
        ],
      };
    }

    // --- Paso TAPA ---
    const baseTapa = receta.tapa && receta.tapa.tipo === "doble_18" ? "Tapa capa inferior (oculta)" : "Tapa";
    const perfsPlaquitas = (d.perforaciones || []).filter(p => p.pieza === baseTapa && p.diametro === 3);
    const largoT = espTapa >= 36 ? MEDIDAS.tornilloLargo : MEDIDAS.tornilloLargoDelgado;
    const plaquitas = perfsPlaquitas.map((p, idx) => {
      const zPlaqTop = zMarco;
      const zPlaqBot = zMarco - MEDIDAS.orejaEsp;
      const zArandelaTop = zPlaqBot;
      const zArandelaBot = zArandelaTop - MEDIDAS.arandelaTornilloEsp;
      const zCabTop = zArandelaBot;
      const zCabBot = zCabTop - MEDIDAS.tornilloCabezaAlt;
      const zPunta = zCabTop + largoT;
      const tuboIzq = d.piezas.some(t => esTuboDe(t) && !t.diagonal && /^(Travesaño|Costado|Brazo: (travesaño|barra ancha))/.test(t.nombre) &&
        Math.abs(t.pos[0] + t.dim[0] - (p.x - 20)) < 0.6 && t.pos[2] + t.dim[2] > zMarco - 1);
      return {
        indice: idx,
        lejos: tuboIzq ? 1 : -1,
        x: p.x,
        y: p.y,
        zMarco,
        plaquita: { zInicio: zPlaqBot, zFin: zPlaqTop, espesor: MEDIDAS.orejaEsp },
        guia: {
          zInicio: zMarco,
          zFin: zMarco + (espTapa >= 36 ? 25 : 12),
          diametro: MEDIDAS.guiaDia,
        },
        arandela: {
          zInicio: zArandelaBot,
          zFin: zArandelaTop,
          espesor: MEDIDAS.arandelaTornilloEsp,
          diametro: MEDIDAS.arandelaTornilloExt,
        },
        tornillo: {
          cabezaZInicio: zCabBot,
          cabezaZFin: zCabTop,
          cabezaDia: MEDIDAS.tornilloCabezaDia,
          cabezaAlt: MEDIDAS.tornilloCabezaAlt,
          vastagoZInicio: zCabTop,
          vastagoZFin: zPunta,
          largo: largoT,
          diametro: MEDIDAS.tornilloDia,
        },
      };
    });
    const nOtros = Math.max(0, plaquitas.length - 1);

    res.tapa = {
      paso: "tapa",
      zMarco,
      espesorTapa: espTapa,
      vueloTapa: MEDIDAS.vueloTapa,
      nOtros,
      plaquitas,
      pantallas: [
        {
          id: "apoyar",
          frase: "Entre dos, levanten la tapa y apóyenla sobre el marco.",
          duracion: 5.0,
          primerPlano: false,
          vueltas: 0,
          etiquetas: [],
        },
        {
          id: "alinear",
          frase: "Mírala desde abajo y muévela hasta ver la guía en el agujero de la plaquita.",
          duracion: 5.5,
          primerPlano: true,
          vueltas: 0,
          etiquetas: ["guía", "plaquita", "tapa"],
        },
        {
          id: "primer-tornillo",
          frase: "Desde abajo, mete un tornillo con su arandela y gíralo con el destornillador.",
          duracion: 6.0,
          primerPlano: true,
          vueltas: 3,
          etiquetas: ["tornillo", "arandela", "plaquita"],
        },
        {
          id: "otros-tornillos",
          frase: `Haz lo mismo con los otros ${nOtros}, sin apretar ninguno todavía.`,
          duracion: Math.max(5.5, nOtros * 1.6),
          primerPlano: false,
          vueltas: 0,
          etiquetas: [],
        },
        {
          id: "apretar",
          frase: "Cuando ya entraron todos, aprieta cada uno hasta que la arandela quede firme.",
          duracion: 6.5,
          primerPlano: true,
          vueltas: 4,
          etiquetas: ["destornillador", "tornillo", "arandela", "plaquita"],
        },
        {
          id: "listo",
          frase: "Así queda: la tapa firme, con 2 cm de borde alrededor.",
          duracion: 5.5,
          primerPlano: false,
          vueltas: 0,
          etiquetas: [],
        },
      ],
    };
    return res;
  }

  function tiene(id, d) {
    if (id === "tapa" || id === "marco" || id === "tapones") return true;
    if (id === "unir") return d === undefined ? true : Boolean(d && d.brazo && d.uniones && d.uniones.length);
    if (EXTRAS_3D[id]) return Boolean(d && d.piezas.some(p => p.extra === EXTRAS_3D[id].extra));
    return false;
  }

  let activo = null;

  function destruir() {
    if (!activo) return;
    const s = activo;
    activo = null;
    if (s.rafId !== null) cancelAnimationFrame(s.rafId);
    s.limpiarEventos.forEach(fn => fn());
    if (s.ro) s.ro.disconnect();
    s.recursos.forEach(r => {
      if (r && typeof r.dispose === "function") r.dispose();
    });
    if (s.scene) {
      s.scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    if (s.renderer) {
      s.renderer.dispose();
      if (typeof s.renderer.forceContextLoss === "function") {
        try { s.renderer.forceContextLoss(); } catch (_) {}
      }
    }
    if (typeof window !== "undefined" && window.__pasos3d) {
      delete window.__pasos3d;
    }
  }

  function crearTexturaRosca(vueltas, recursos) {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 512;
    const ctx = c.getContext("2d");
    const n = Math.max(8, vueltas);
    const paso = c.height / n;
    for (let i = 0; i < n; i++) {
      const y = i * paso;
      const grad = ctx.createLinearGradient(0, y, 0, y + paso);
      grad.addColorStop(0.0, "#dce3e7");
      grad.addColorStop(0.25, "#9aa5ac");
      grad.addColorStop(0.52, "#394248");
      grad.addColorStop(0.75, "#8f9ba2");
      grad.addColorStop(1.0, "#dce3e7");
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, c.width, paso + 0.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    recursos.push(tex);
    return tex;
  }

  function crearHexShape(afM, agujeroRadioM) {
    const r = (afM / 2) / Math.cos(Math.PI / 6);
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    shape.closePath();
    if (agujeroRadioM > 0) {
      const hole = new THREE.Path();
      hole.absarc(0, 0, agujeroRadioM, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    return shape;
  }

  function crearArandelaGeom(rExt, rInt, esp) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, rExt, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rInt, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: esp, bevelEnabled: false, curveSegments: 24 });
    g.computeVertexNormals();
    return g;
  }

  function crearPernoM8(matCabeza, matRosca) {
    const grupo = new THREE.Group();
    const af = MEDIDAS.pernoCabezaAF / 1000;
    const hCab = MEDIDAS.pernoCabezaAlt / 1000;
    const rVast = MEDIDAS.pernoDia / 2000;
    const largo = MEDIDAS.pernoLargo / 1000;

    const gCab = new THREE.ExtrudeGeometry(crearHexShape(af, 0), { depth: hCab, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0005, bevelSegments: 1 });
    gCab.translate(0, 0, -hCab);
    gCab.computeVertexNormals();
    const mCab = new THREE.Mesh(gCab, matCabeza);
    mCab.castShadow = true;
    mCab.receiveShadow = true;
    grupo.add(mCab);

    const gVast = new THREE.CylinderGeometry(rVast, rVast, largo, 20);
    gVast.rotateX(Math.PI / 2);
    gVast.translate(0, 0, largo / 2);
    const mVast = new THREE.Mesh(gVast, matRosca);
    mVast.castShadow = true;
    mVast.receiveShadow = true;
    grupo.add(mVast);

    const gPunta = new THREE.CylinderGeometry(rVast * 0.72, rVast, 0.0016, 20);
    gPunta.rotateX(Math.PI / 2);
    gPunta.translate(0, 0, largo + 0.0008);
    grupo.add(new THREE.Mesh(gPunta, matCabeza));
    return grupo;
  }

  function crearTuercaM8(mat) {
    const af = MEDIDAS.tuercaM8AF / 1000;
    const h = MEDIDAS.tuercaM8Alt / 1000;
    const rInt = MEDIDAS.pernoDia / 2000;
    const g = new THREE.ExtrudeGeometry(crearHexShape(af, rInt), { depth: h, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 1 });
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Tornillo para aglomerado: cabeza de estrella en y ≤ 0, rosca marcada y punta hacia +Y
  function crearTornilloAglomerado(largoMm, mat, matHueco) {
    const grupo = new THREE.Group();
    const rCab = MEDIDAS.tornilloCabezaDia / 2000;
    const hCab = MEDIDAS.tornilloCabezaAlt / 1000;
    const rVast = MEDIDAS.tornilloDia / 2000;
    const largo = largoMm / 1000, punta = 0.005;
    const poner = geom => {
      const m = new THREE.Mesh(geom, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      grupo.add(m);
    };

    const gCab = new THREE.CylinderGeometry(rCab, rCab * 0.85, hCab, 24);
    gCab.translate(0, -hCab / 2, 0);
    poner(gCab);
    const gAlma = new THREE.CylinderGeometry(rVast * 0.65, rVast * 0.65, largo - punta, 14);
    gAlma.translate(0, (largo - punta) / 2, 0);
    poner(gAlma);
    const gPunta = new THREE.ConeGeometry(rVast * 0.65, punta, 14);
    gPunta.translate(0, largo - punta / 2, 0);
    poner(gPunta);
    // Rosca: un hilo en espiral que se afina en la punta
    const paso = 0.0022, desde = 0.001, hasta = largo - 0.0015, n = Math.ceil((hasta - desde) / paso * 12);
    const hilo = Array.from({ length: n + 1 }, (_, i) => {
      const y = lerp(desde, hasta, i / n), a = -(y / paso) * Math.PI * 2;
      const r = rVast * 0.9 * Math.min(1, (largo - y) / punta);
      return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    });
    poner(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hilo), n, 0.00038, 5, false));

    [0, Math.PI / 2].forEach(giro => {
      const ranura = new THREE.Mesh(new THREE.BoxGeometry(rCab * 1.3, 0.0006, rCab * 0.3), matHueco);
      ranura.position.y = -hCab - 0.0001;
      ranura.rotation.y = giro;
      grupo.add(ranura);
    });
    return grupo;
  }

  // Destornillador de estrella: la punta en y = 0 y el mango hacia abajo
  function crearDestornillador(matMetalHerr, matMango, matRaya) {
    const grupo = new THREE.Group();
    const vara = 0.045, mango = 0.07;
    const poner = (geom, mat, y) => {
      const m = new THREE.Mesh(geom, mat);
      m.position.y = y;
      m.castShadow = true;
      grupo.add(m);
      return m;
    };
    poner(new THREE.CylinderGeometry(0.0028, 0.0028, vara, 14), matMetalHerr, -vara / 2);
    poner(new THREE.CylinderGeometry(0.0105, 0.0105, mango, 8), matMango, -vara - mango / 2);
    poner(new THREE.CylinderGeometry(0.006, 0.0105, 0.007, 8), matMango, -vara + 0.0035);
    // Una raya en el mango para que se vea que gira
    poner(new THREE.BoxGeometry(0.0025, mango * 0.8, 0.0025), matRaya, -vara - mango / 2).position.x = 0.0098;
    return grupo;
  }

  // Casquillo dentro del tubo, abierto por la mitad como el tubo: queda su media caña, a lo largo de Z
  function crearCasquillo(largoM, mat, matCanto) {
    const grupo = new THREE.Group();
    const rExt = MEDIDAS.casquilloExt / 2000, rInt = MEDIDAS.casquilloInt / 2000;
    [rExt, rInt].forEach(r => {
      const g = new THREE.CylinderGeometry(r, r, largoM, 24, 1, true, -Math.PI / 2, Math.PI);
      g.rotateX(Math.PI / 2);
      grupo.add(new THREE.Mesh(g, mat));
    });
    [-1, 1].forEach(lado => {
      const canto = new THREE.Mesh(new THREE.BoxGeometry(rExt - rInt, 0.0004, largoM), matCanto);
      canto.position.x = lado * (rExt + rInt) / 2;
      grupo.add(canto);
    });
    [-1, 1].forEach(punta => {
      const aro = new THREE.Mesh(new THREE.RingGeometry(rInt, rExt, 24, 1, Math.PI, Math.PI), matCanto);
      aro.position.z = punta * largoM / 2;
      grupo.add(aro);
    });
    grupo.traverse(o => { if (o.isMesh) o.material.side = THREE.DoubleSide; });
    return grupo;
  }

  function crearFlechaCurva(radioM, mat) {
    const grupo = new THREE.Group();
    const puntos = puntosFlecha(radioM).map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curva = new THREE.CatmullRomCurve3(puntos);
    grupo.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 24, 0.0014, 8, false), mat));

    const pFin = puntos[puntos.length - 1];
    const pPrev = puntos[puntos.length - 2];
    const dir = new THREE.Vector3().subVectors(pFin, pPrev).normalize();
    const mCono = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.009, 10), mat);
    mCono.position.copy(pFin);
    mCono.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    grupo.add(mCono);
    return grupo;
  }

  // Tubo abierto a media altura: queda la mitad de abajo, con las dos paredes mordidas por el agujero.
  // El canto del corte se pinta claro, como metal recién cortado.
  function crearTuboCortado(largoX, espesorZ, altoY, pared, radioAgujero, xAgujero, matExt, matInt, matCorte) {
    const grupo = new THREE.Group();
    const halfX = largoX / 2, halfY = altoY / 2, halfZ = espesorZ / 2, t = pared, r = radioAgujero, bx = xAgujero;
    const poner = (geom, mat, x, y, z) => {
      const m = new THREE.Mesh(geom, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      grupo.add(m);
      return m;
    };
    poner(new THREE.BoxGeometry(largoX, t, espesorZ), matExt, 0, -halfY + t / 2, 0);
    poner(new THREE.BoxGeometry(largoX, 0.0004, espesorZ - t * 2), matInt, 0, -halfY + t + 0.0003, 0);
    const s = new THREE.Shape();
    s.moveTo(-halfX, -halfY + t);
    s.lineTo(halfX, -halfY + t);
    s.lineTo(halfX, 0);
    s.lineTo(bx + r, 0);
    s.absarc(bx, 0, r, 0, Math.PI, true);
    s.lineTo(-halfX, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 20 });
    g.translate(0, 0, -t / 2);
    g.computeVertexNormals();
    [halfZ - t / 2, -halfZ + t / 2].forEach(z => {
      poner(g, matExt, 0, 0, z);
      [[-halfX, bx - r], [bx + r, halfX]].forEach(([a, c]) => {
        if (c - a > 0.0005) poner(new THREE.BoxGeometry(c - a, 0.0003, t), matCorte, (a + c) / 2, 0.00015, z);
      });
      poner(new THREE.TorusGeometry(r, 0.0004, 6, 20, Math.PI), matCorte, bx, 0, z).rotation.z = Math.PI;
    });
    return grupo;
  }

  /* ---------- «Preparar»: dibujo 3D del marco soldado y de los tapones ---------- */

  const RADIO_CORDON = 0.0045;

  // Rectángulo de puntas redondas; con hueco = tubo de verdad
  function formaTubo(lado, radio, hueco, radioHueco) {
    const trazar = (camino, l, r) => {
      const h = l / 2;
      camino.moveTo(-h + r, -h);
      camino.lineTo(h - r, -h);
      camino.quadraticCurveTo(h, -h, h, -h + r);
      camino.lineTo(h, h - r);
      camino.quadraticCurveTo(h, h, h - r, h);
      camino.lineTo(-h + r, h);
      camino.quadraticCurveTo(-h, h, -h, h - r);
      camino.lineTo(-h, -h + r);
      camino.quadraticCurveTo(-h, -h, -h + r, -h);
      return camino;
    };
    const s = trazar(new THREE.Shape(), lado, radio);
    if (hueco) s.holes.push(trazar(new THREE.Path(), hueco, radioHueco));
    return s;
  }

  function extruirCentrado(forma, largo) {
    const g = new THREE.ExtrudeGeometry(forma, { depth: largo, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -largo / 2);
    g.computeVertexNormals();
    return g;
  }

  /* Cordón de soldadura: a lo largo de p0→p1, se abre entre las direcciones u y v.
     Las «escamas» son ondas suaves en el grosor. */
  function crearCordon(p0, p1, u, v, anchoU, altoV, barrido, mat) {
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const largo = dir.length();
    dir.normalize();
    const nL = Math.max(8, Math.round(largo / 0.0006)), nA = 10;
    const pos = [], idx = [];
    for (let i = 0; i <= nL; i++) {
      const s = largo * i / nL;
      const punta = Math.min(1, 0.45 + Math.min(s, largo - s) / 0.004);
      const onda = 1 + 0.2 * Math.pow(Math.abs(Math.sin(Math.PI * s / 0.0034)), 0.6) - 0.1;
      for (let k = 0; k <= nA; k++) {
        const a = barrido * k / nA;
        const r = punta * (k === 0 || k === nA ? 1 : onda);
        const q = p0.clone().addScaledVector(dir, s)
          .addScaledVector(u, Math.cos(a) * anchoU * r)
          .addScaledVector(v, Math.sin(a) * altoV * r);
        pos.push(q.x, q.y, q.z);
      }
    }
    for (let i = 0; i < nL; i++) {
      for (let k = 0; k < nA; k++) {
        const a = i * (nA + 1) + k, b = a + nA + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.userData.indices = idx.length;
    m.userData.porTramo = nA * 6;
    m.userData.tramos = nL;
    return m;
  }
  const crecerCordon = (m, f) => m.geometry.setDrawRange(0, Math.round(m.userData.tramos * clamp01(f)) * m.userData.porTramo);

  // Tapón: tapita de 40×40 y la parte que entra, con aletas. Eje +Z = hacia afuera; z=0 es la punta del tubo.
  function crearTapon(mat) {
    const g = new THREE.Group();
    const poner = (geom, x, y, z) => {
      const m = new THREE.Mesh(geom, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    };
    poner(extruirCentrado(formaTubo(0.04, 0.005), 0.004), 0, 0, 0.002);
    poner(extruirCentrado(formaTubo(0.0345, 0.003, 0.03, 0.002), 0.016), 0, 0, -0.008);
    [-0.004, -0.0085, -0.013].forEach(z => {
      [-1, 1].forEach(s => {
        poner(new THREE.BoxGeometry(0.027, 0.0022, 0.0012), 0, s * 0.0179, z);
        poner(new THREE.BoxGeometry(0.0022, 0.027, 0.0012), s * 0.0179, 0, z);
      });
    });
    return g;
  }

  // Martillo: la cabeza golpea hacia -Z; el mango sale hacia +Y
  function crearMartillo(matCabeza, matMango) {
    const g = new THREE.Group();
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.07), matCabeza);
    cab.position.z = 0.035;
    const mango = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.0095, 0.19, 14), matMango);
    mango.position.set(0, 0.105, 0.035);
    cab.castShadow = mango.castShadow = true;
    g.add(cab, mango);
    g.scale.setScalar(0.8);
    return g;
  }

  /* ctx: lo que presta montar() (escena, cámaras, materiales, contador, contorno) */
  function crearPreparar(ctx) {
    const { id, d, A, P, info, scene, matMetal, colorLineal, recursos, V, encuadrar, camPosBase, camLookBase,
      puntoAccion, contar, marcarPiezas, camera } = ctx;
    const BAJA = 15;   // las patas apoyan en el piso (la pata regulable se pone después)
    const L = Boolean(d.brazo);
    const aire = L ? AIRE_MARCOS : 0;
    const a3 = (x, y, z, esCorta) => V((x - A / 2) / 1000, (z - BAJA) / 1000, (P / 2 - y + (esCorta ? aire : 0)) / 1000);
    const dir3 = u => V(u[0], u[2], -u[1]);
    const grupo = new THREE.Group();
    scene.add(grupo);

    const pintado = id === "tapones";
    const material = o => { const m = new THREE.MeshStandardMaterial(o); recursos.push(m); return m; };
    const matTubo = pintado ? matMetal : material({ color: colorLineal("#6a737a"), roughness: 0.5, metalness: 0.55 });
    const matCordon = pintado ? matMetal : material({ color: colorLineal("#c2c6c8"), roughness: 0.36, metalness: 0.65, side: THREE.DoubleSide });
    const matCordonPintado = pintado ? material({ color: matMetal.color.clone(), roughness: matMetal.roughness, metalness: matMetal.metalness, side: THREE.DoubleSide }) : matCordon;
    const matDentro = material({ color: colorLineal("#23282c"), roughness: 0.85, metalness: 0.2, side: THREE.DoubleSide });

    const piezas = {};
    d.piezas.filter(p => (esTuboDe(p) && p.extra !== "malla") || p.nombre.startsWith("Oreja")).forEach(p => {
      const esCorta = esDeParteCorta(p);
      const centro = a3(p.pos[0] + p.dim[0] / 2, p.pos[1] + p.dim[1] / 2, p.pos[2] + p.dim[2] / 2, esCorta);
      const obj = new THREE.Group();
      let mesh;
      if (p.diagonal) {
        const [q0, q1] = p.puntos.map(q => a3(q[0], q[1], q[2], esCorta));
        mesh = new THREE.Mesh(extruirCentrado(formaTubo(p.grosor / 1000, 0.003, p.grosor / 1000 - 0.003, 0.002), q0.distanceTo(q1)), matTubo);
        obj.quaternion.setFromUnitVectors(V(0, 0, 1), q1.clone().sub(q0).normalize());
      } else if (esTuboDe(p)) {
        const k = ejeLargo(p), largo = p.dim[k] / 1000;
        mesh = new THREE.Mesh(extruirCentrado(formaTubo(0.04, 0.005, 0.036, 0.003), largo), matTubo);
        const dentro = new THREE.Mesh(extruirCentrado(formaTubo(0.0359, 0.003, 0.035, 0.0028), largo - 0.004), matDentro);
        obj.add(dentro);
        [-1, 1].forEach(s => {
          const fondo = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.035), matDentro);
          fondo.position.z = s * (largo / 2 - 0.05);
          obj.add(fondo);
        });
        if (k === 0) obj.rotation.y = Math.PI / 2;
        if (k === 2) obj.rotation.x = Math.PI / 2;
        // La sección real de cada tubo (40×40, 80×40 o 20×20)
        const [sx, sy] = k === 0 ? [p.dim[1], p.dim[2]] : k === 2 ? [p.dim[0], p.dim[1]] : [p.dim[0], p.dim[2]];
        obj.children.concat(mesh).forEach(m => { if (m.geometry.type !== "PlaneGeometry") m.scale.set(sx / 40, sy / 40, 1); });
      } else {
        const s = formaTubo(0.04, 0.003);
        const agujero = new THREE.Path();
        agujero.absarc(0, 0, MEDIDAS.agujeroOreja / 2000, 0, Math.PI * 2, true);
        s.holes.push(agujero);
        mesh = new THREE.Mesh(extruirCentrado(s, MEDIDAS.orejaEsp / 1000), matTubo);
        obj.rotation.x = -Math.PI / 2;
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      obj.add(mesh);
      obj.position.copy(centro);
      grupo.add(obj);
      piezas[p.nombre] = { p, obj, centro, corta: esCorta };
    });

    const marco = info.marco;
    const soldaduras = marco.uniones.concat(marco.soldPlaquitas).map(u => {
      const mallas = u.lineas.map(l => {
        const p0 = a3(l.p0[0], l.p0[1], l.p0[2], u.corta), p1 = a3(l.p1[0], l.p1[1], l.p1[2], u.corta);
        const rincon = l.tipo === "rincon";
        const medio = RADIO_CORDON * 0.6;
        const m = crearCordon(p0, p1, dir3(l.u), dir3(l.v),
          rincon ? RADIO_CORDON : medio, rincon ? RADIO_CORDON : l.tipo === "plano" ? 0.0006 : 0.0016,
          rincon ? Math.PI / 2 : Math.PI, matCordonPintado);
        m.userData.p0 = p0;
        m.userData.p1 = p1;
        m.userData.afuera = dir3(l.u).add(dir3(l.v)).normalize();
        grupo.add(m);
        return m;
      });
      return { u, mallas };
    });

    const verSoldaduras = filtro => soldaduras.forEach(s => {
      const si = filtro ? filtro(s.u) : piezas[s.u.punta].obj.visible && piezas[s.u.base].obj.visible &&
        piezas[s.u.punta].listo && piezas[s.u.base].listo;
      s.mallas.forEach(m => { m.visible = si; crecerCordon(m, 1); });
    });

    /* Cuánto se aparta cada tubo antes de armarse (unos 25 cm) */
    const apartado = o => {
      const n = o.p.nombre, c = o.centro;
      if (o.p.nombre.startsWith("Oreja")) return V(0, 0.16, 0);
      if (o.p.diagonal) return o.corta ? V(0, 0, 0.25) : V(Math.sign(c.x) * 0.25, 0, 0);
      if (n.startsWith("Estante")) return V(0, 0.3, 0);
      if (/^Costado .*barra de arriba/.test(n)) return V(0, 0.28, 0);
      if (n.startsWith("Costado")) return V(Math.sign(c.x) * 0.25, 0, /pata/.test(n) ? Math.sign(c.z) * 0.12 : 0);
      if (o.corta) {
        if (/pata|barra larga|soporte/.test(n)) return V(Math.sign((o.p.pos[0] + o.p.dim[0] / 2) - (d.brazo.x + d.brazo.ancho / 2)) * 0.22, /barra larga/.test(n) ? 0.25 : 0, 0);
        return V(0, 0.25, 0.08);
      }
      if (/^Pata/.test(n)) return V(Math.sign(c.x) * 0.25, 0, Math.sign(c.z) * 0.12);
      if (/inferior \(/.test(n)) return V(Math.sign(c.x) * 0.25, 0, 0);
      if (/^Larguero superior/.test(n)) return V(0, 0.25, Math.sign(c.z) * 0.2);
      if (/^Larguero inferior/.test(n)) return V(0, 0, -0.28);
      return V(Math.sign(Math.round(c.x * 10)) * 0.06, 0.3, 0);
    };
    Object.values(piezas).forEach(o => { o.aparte = apartado(o); });

    // falta: 1 = apartado, 0 = en su lugar
    const situar = (nombre, falta, visible) => {
      const o = piezas[nombre];
      o.obj.visible = visible !== false;
      o.obj.position.copy(o.centro).addScaledVector(o.aparte, falta);
      o.listo = falta === 0 && o.obj.visible;
    };
    // Las piezas de la lista entran una por una; devuelve cuál va en este instante
    const entran = (lista, t, primera, total, oculto) => {
      const slot = t * lista.length, k = Math.min(lista.length - 1, Math.floor(slot));
      lista.forEach((n, i) => {
        const f = ease(clamp01((slot - i) / 0.8));
        situar(n, 1 - f, !(oculto && slot < i));
      });
      if (t < 1) {
        contar(`${primera + k + 1} de ${total}`);
        marcarPiezas(piezas[lista[k]].obj);
      } else contar(`${primera + lista.length} de ${total}`);
      puntoAccion.copy(piezas[lista[k]].obj.position);
      return k;
    };

    const caja = (incluirCorta, aparta) => {
      const min = [1e9, 0, 1e9], max = [-1e9, 0, -1e9];
      Object.values(piezas).forEach(o => {
        if (o.corta && !incluirCorta) return;
        const c = o.centro.clone().addScaledVector(o.aparte, aparta || 0);
        const half = o.p.dim.map(v => v / 2000);
        [half[1], half[2]] = [half[2], half[1]];
        [c.x, c.y, c.z].forEach((v, i) => { min[i] = Math.min(min[i], v - half[i]); max[i] = Math.max(max[i], v + half[i]); });
      });
      return { min, max };
    };
    const general = (cajaX, ang, alto, margen) => {
      // En pantalla angosta no se acerca de más: se cortarían las puntas
      const g = encuadrar(cajaX, [Math.sin(ang), alto, Math.cos(ang)], camera.aspect < 1 ? Math.min(margen, 0.94) : margen);
      camPosBase.copy(g.pos);
      camLookBase.copy(g.mira);
    };
    const lado = L && d.brazo.lado === "izq" ? -1 : 1;

    /* ----- pieza y unión de los primeros planos del soldador ----- */
    // Con X, el costado a la vista lleva tubo ancho y a ras: de cerca no se entiende. Se muestra la unión del otro costado.
    const ladoF = piezas[`Costado (${lado > 0 ? "izq" : "der"}): barra baja`] ? -lado : lado;
    const lf = ladoF > 0 ? "izq" : "der";
    const barraFoco = `Travesaño inferior (${lf})`, pataFoco = `Pata delantera (${lf})`;
    const unionFoco = soldaduras.find(s => s.u.punta === barraFoco && s.u.base === pataFoco);
    const yFoco = unionFoco.u.contacto.plano, cFoco = unionFoco.u.contacto;
    const esquina = a3((cFoco.lo[0] + cFoco.hi[0]) / 2, yFoco, (cFoco.lo[2] + cFoco.hi[2]) / 2);
    // Recorrido del soldador: arriba, costado de adentro, abajo, costado de afuera
    const orientada = (n, signo) => unionFoco.mallas.find(m => m.userData.afuera.getComponent(n) * signo > 0.5);
    const recorrido = [orientada(1, 1), orientada(0, ladoF), orientada(1, -1), orientada(0, -ladoF)];

    const brillo = document.createElement("canvas");
    brillo.width = brillo.height = 64;
    const b2d = brillo.getContext("2d");
    const gr = b2d.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,221,140,0.95)");
    gr.addColorStop(1, "rgba(255,150,40,0)");
    b2d.fillStyle = gr;
    b2d.fillRect(0, 0, 64, 64);
    const texBrillo = new THREE.CanvasTexture(brillo);
    const matBrillo = new THREE.SpriteMaterial({ map: texBrillo, depthWrite: false, depthTest: false, transparent: true, toneMapped: false });
    recursos.push(texBrillo, matBrillo);
    const punto = new THREE.Sprite(matBrillo);
    punto.scale.set(0.022, 0.022, 1);
    const luz = new THREE.PointLight(0xffb45a, 0, 0.16, 2);
    grupo.add(punto, luz);

    /* ----- tapones ----- */
    const puntas = info.tapones.puntas;
    const matTapon = material({ color: colorLineal("#3d4449"), roughness: 0.6, metalness: 0.05 });
    const tapones = id === "tapones" ? puntas.map(q => {
      const t = crearTapon(matTapon);
      if (q.tipo === "80x40") t.scale.set(1, 2, 1);
      if (q.tipo === "20x20") t.scale.set(0.5, 0.5, 1);
      const esCorta = esDeParteCorta(piezas[q.tubo].p);
      const cara = a3(q.pos[0], q.pos[1], q.pos[2], esCorta);
      const n = V(0, 0, 0);
      const u = [0, 0, 0];
      u[q.eje] = q.dir;
      n.copy(dir3(u));
      t.quaternion.setFromUnitVectors(V(0, 0, 1), n);
      grupo.add(t);
      return { t, cara, n };
    }) : [];
    let martillo = null;
    if (id === "tapones") {
      martillo = crearMartillo(material({ color: colorLineal("#4f585f"), roughness: 0.35, metalness: 0.8 }),
        material({ color: colorLineal("#a8743f"), roughness: 0.6, metalness: 0 }));
      grupo.add(martillo);
    }

    function marcoEn(pIdx, t) {
      const scr = info.marco.pantallas[pIdx];
      const o = marco.orden, todos = o.costados.concat(o.largas, o.estante, o.equis, o.cortas, marco.plaquitas.principal, marco.plaquitas.corta);
      const poner = (lista, falta, visible) => lista.forEach(n => situar(n, falta, visible));
      poner(todos, 0, false);
      punto.visible = false;
      luz.intensity = 0;
      const etiquetas = [], zonas = [];
      const base = o.costados.concat(o.largas);
      // Lo que ya está armado del marco grande cuando llegan las plaquitas y la parte corta
      const principal = base.concat(o.estante, o.equis);
      const nPrin = base.length;
      if (scr.id === "estante" || scr.id === "equis") {
        const lista = scr.id === "estante" ? o.estante : o.equis;
        poner(scr.id === "estante" ? base : base.concat(o.estante), 0);
        entran(lista, clamp01(t / 0.9), 0, lista.length, false);
        verSoldaduras();
        general(caja(false, 0.5), -lado * 0.9, 0.55, 1.05);
      } else if (scr.id === "sueltos") {
        poner(principal, 1);
        verSoldaduras(() => false);
        general(caja(false, 1), -lado * lerp(0.62, 0.42, ease(t)), 0.75, 1.1);
        puntoAccion.set(0, 0.4, 0);
      } else if (scr.id === "costados") {
        poner(o.largas, 1);
        entran(o.costados, t, 0, nPrin);
        verSoldaduras(() => false);
        general(caja(false, 1), -lado * 0.62, 0.65, 1.16);
      } else if (scr.id === "largas") {
        poner(o.costados, 0);
        poner(o.estante.concat(o.equis), 0, false);
        entran(o.largas, t, o.costados.length, nPrin);
        verSoldaduras(() => false);
        general(caja(false, 0.8), -lado * 0.55, 0.7, 1.14);
      } else if (scr.id === "soldar" || scr.id === "union") {
        poner(principal, 0);
        const soldando = scr.id === "soldar";
        const avance = soldando ? clamp01((t - 0.12) / 0.8) * recorrido.length : recorrido.length;
        verSoldaduras(u => u === unionFoco.u && avance > 0);
        recorrido.forEach((m, i) => { m.visible = avance > i; crecerCordon(m, avance - i); });
        const k = Math.min(recorrido.length - 1, Math.floor(avance));
        const m = recorrido[k];
        const cabeza = m.userData.p0.clone().lerp(m.userData.p1, clamp01(avance - k)).addScaledVector(m.userData.afuera, 0.004);
        if (soldando && avance < recorrido.length) {
          punto.visible = true;
          punto.position.copy(cabeza);
          luz.position.copy(cabeza).addScaledVector(m.userData.afuera, 0.012);
          luz.intensity = 0.9;
        }
        puntoAccion.copy(esquina);
        camLookBase.copy(esquina);
        if (soldando) camPosBase.set(esquina.x + 0.14 * ladoF, esquina.y + 0.11, esquina.z - 0.115);
        else camPosBase.set(esquina.x + 0.12 * ladoF, esquina.y + 0.075, esquina.z - 0.09);
        const sobre = V(esquina.x + 0.004 * ladoF, esquina.y + 0.022, esquina.z);
        if (soldando) {
          etiquetas.push({ texto: "pata", pos: V(esquina.x + 0.012 * ladoF, esquina.y + 0.05, esquina.z + 0.02) },
            { texto: "barra", pos: V(esquina.x + 0.012 * ladoF, esquina.y - 0.012, esquina.z - 0.055) });
          if (avance > 0.6) etiquetas.push({ texto: "cordón", pos: V(esquina.x + 0.022 * ladoF, esquina.y + 0.021, esquina.z - 0.001) });
          if (punto.visible) etiquetas.push({ texto: "aquí derrite", pos: cabeza });
          if (punto.visible) zonas.push({ pos: cabeza, r: 0.012 });
        } else {
          etiquetas.push({ texto: "cordón", pos: V(esquina.x + 0.021 * ladoF, esquina.y + 0.021, esquina.z - 0.002) },
            { texto: "tubo", pos: V(esquina.x + 0.02 * ladoF, esquina.y + 0.052, esquina.z + 0.02) },
            { texto: "tubo", pos: V(esquina.x + 0.02 * ladoF, esquina.y - 0.01, esquina.z - 0.05) });
        }
        zonas.push({ pos: sobre, r: 0.018 }, { pos: esquina, r: 0.02 });
      } else if (scr.id === "plaquitas") {
        poner(principal, 0);
        const lista = marco.plaquitas.principal;
        const tEntra = clamp01(t / 0.66);
        entran(lista, tEntra, 0, lista.length, true);
        verSoldaduras();
        const foco = piezas[lista[0]];
        const f = ease(clamp01((t - 0.68) / 0.18));
        const g = encuadrar(caja(false), [-lado * 0.3, 1.25, 0.85]);
        const signo = Math.sign(foco.centro.x - piezas[marco.soldPlaquitas.find(s => s.punta === lista[0]).base].centro.x);
        const mira = foco.centro.clone();
        const cerca = V(mira.x + 0.085 * signo, mira.y + 0.085, mira.z + 0.09);
        camPosBase.lerpVectors(g.pos, cerca, f);
        camLookBase.lerpVectors(g.mira, mira, f);
        if (t > 0.68) {
          elContadorOculto();
          marcarPiezas(t < 0.93 ? foco.obj : null);
          puntoAccion.copy(mira);
        }
        if (f >= 1) {
          etiquetas.push({ texto: "plaquita", pos: V(mira.x + 0.01 * signo, mira.y + 0.0015, mira.z + 0.008) },
            { texto: "tubo", pos: V(mira.x - 0.04 * signo, mira.y + 0.002, mira.z + 0.035) },
            { texto: "cordón", pos: V(mira.x - 0.02 * signo, mira.y - 0.003, mira.z + 0.014) },
            { texto: "al ras, arriba", pos: V(mira.x - 0.02 * signo, mira.y + 0.002, mira.z - 0.014) });
          zonas.push({ pos: mira, r: 0.016 });
        }
      } else if (scr.id === "corta") {
        poner(principal.concat(marco.plaquitas.principal), 0);
        const lista = o.cortas.concat(marco.plaquitas.corta);
        entran(lista, clamp01(t / 0.9), 0, lista.length, false);
        marco.plaquitas.corta.forEach(n => {
          if (clamp01(t / 0.9) * lista.length < lista.indexOf(n)) piezas[n].obj.visible = false;
        });
        verSoldaduras();
        general(caja(true, 0.6), lado * 1.05, 0.9, 0.96);
      } else {
        poner(todos, 0);
        verSoldaduras();
        const ang = lerp(-1.1, 1.1, ease(t)) * lado;
        general(caja(true), ang, 0.85, 0.9);
        const visibles = [unionFoco.u.punta];
        const c = piezas[visibles[0]].centro;
        etiquetas.push({ texto: "cordón", pos: V(c.x, c.y + 0.022, esquina.z) });
        const arriba = marco.uniones.find(u => u.punta === "Travesaño intermedio 1") || marco.uniones.find(u => u.punta.startsWith("Travesaño superior"));
        const q = arriba.contacto;
        etiquetas.push({ texto: "arriba: lijado plano", pos: a3((q.lo[0] + q.hi[0]) / 2, q.plano, q.hi[2], false) });
        puntoAccion.set(0, 0.4, 0);
      }
      return { etiquetas, zonas };
    }

    function taponesEn(pIdx, t) {
      const scr = info.tapones.pantallas[pIdx];
      const o = marco.orden;
      o.costados.concat(o.largas, o.estante, o.equis, o.cortas, marco.plaquitas.principal, marco.plaquitas.corta).forEach(n => situar(n, 0));
      verSoldaduras();
      punto.visible = false;
      martillo.visible = false;
      tapones[info.tapones.foco].t.quaternion.setFromUnitVectors(V(0, 0, 1), tapones[info.tapones.foco].n);
      const etiquetas = [], zonas = [];
      const i0 = info.tapones.foco, f = tapones[i0];
      const cara = f.cara, n = f.n;
      const frente = V(0, 0, 1);
      const en = (a, arriba, delante) => cara.clone().addScaledVector(n, a).addScaledVector(V(0, 1, 0), arriba).addScaledVector(frente, delante);
      tapones.forEach((x, i) => {
        x.t.visible = i !== i0 && scr.id === "ras";
        x.t.position.copy(x.cara);
      });
      puntoAccion.copy(cara);
      camLookBase.copy(cara);
      if (scr.id === "abierta") {
        camPosBase.copy(en(0.13, 0.075, lerp(0.11, 0.08, ease(t))));
        etiquetas.push({ texto: "punta abierta", pos: en(0, 0.012, 0.004) }, { texto: "tubo", pos: en(-0.055, 0.02, 0.012) });
        zonas.push({ pos: cara, r: 0.022 });
      } else if (scr.id === "tapon") {
        const sale = camera.aspect < 1 ? lerp(0.055, 0.045, ease(t)) : lerp(0.085, 0.055, ease(t));
        f.t.visible = true;
        f.t.position.copy(en(sale, 0, 0));
        // Suelto, se gira para que se vean las aletas; termina casi derecho
        const giro = V(0, 1, 0);
        f.t.quaternion.setFromUnitVectors(V(0, 0, 1), n).premultiply(new THREE.Quaternion().setFromAxisAngle(giro, n.x * lerp(1.15, 0.5, ease(t))));
        camLookBase.copy(en(0.028, 0, 0));
        camPosBase.copy(en(0.07, 0.07, 0.17));
        marcarPiezas(f.t);
        etiquetas.push({ texto: "tapón", pos: en(sale + 0.004, 0.018, 0.004) }, { texto: "hueco del tubo", pos: en(0, 0.006, 0.01) });
        zonas.push({ pos: en(sale - 0.006, 0, 0), r: 0.02 }, { pos: cara, r: 0.018 });
      } else if (scr.id === "golpes") {
        // Con la mano entra hasta quedar a 9 mm; cada golpe lo mete 3 mm
        const mano = ease(clamp01(t / 0.25));
        const alza = camera.aspect < 1 ? 0.028 : 0.055;   // cuánto retrocede el martillo
        let sale = lerp(alza === 0.055 ? 0.055 : 0.035, 0.009, mano), golpe = 0, retiro = alza;
        if (t > 0.3) {
          const slot = clamp01((t - 0.3) / 0.66) * 3, k = Math.min(2, Math.floor(slot)), g = t >= 0.96 ? 1 : slot - k;
          const baja = g < 0.55 ? Math.pow(g / 0.55, 2) : 1;
          retiro = g < 0.55 ? alza * (1 - baja) : alza * ease(clamp01((g - 0.6) / 0.4));
          const entra = ease(clamp01((g - 0.55) / 0.08));
          sale = 0.009 - 0.003 * (k + entra);
          golpe = k + 1;
          contar(`Golpe ${golpe}`);
          martillo.visible = true;
          martillo.quaternion.setFromUnitVectors(V(0, 0, 1), n);
          martillo.position.copy(en(sale + 0.004 + retiro, 0, 0));
        }
        f.t.visible = true;
        f.t.position.copy(en(sale, 0, 0));
        camLookBase.copy(en(0.012, 0.035, 0));
        camPosBase.copy(en(0.05, 0.1, 0.34));
        marcarPiezas(f.t);
        etiquetas.push({ texto: "tapón", pos: en(sale + 0.002, -0.018, 0.012) }, { texto: "tubo", pos: en(-0.055, -0.012, 0.02) });
        if (martillo.visible) etiquetas.push({ texto: "martillo", pos: en(sale + retiro + 0.03, 0.065, 0) });
        zonas.push({ pos: en(0, 0, 0.02), r: 0.022 });
        if (martillo.visible) zonas.push({ pos: en(sale + retiro + 0.03, 0, 0), r: 0.035 });
      } else {
        f.t.visible = true;
        const lejos = ease(clamp01((t - 0.45) / 0.3));
        const g = encuadrar(caja(true), [-lado * 0.55, 0.9, 0.8]);
        camPosBase.lerpVectors(en(0.07, 0.055, 0.14), g.pos, lejos);
        camLookBase.lerpVectors(cara, g.mira, lejos);
        if (lejos >= 1) {
          contar(`${tapones.length} tapones`);
          marcarPiezas(...tapones.map(x => x.t));
        } else if (lejos === 0) {
          etiquetas.push({ texto: "tapón", pos: en(0.003, 0.018, 0.014) }, { texto: "tubo", pos: en(-0.045, 0.012, 0.02) });
          zonas.push({ pos: cara, r: 0.022 });
        }
      }
      return { etiquetas, zonas };
    }

    const elContadorOculto = () => ctx.ocultarContador();
    camera.updateMatrixWorld();
    return { estado: id === "marco" ? marcoEn : taponesEn, miniCaja: caja(true) };
  }

  function montar(contenedor, opts) {
    destruir();
    if (!opts || !opts.taller3d || !opts.d || !opts.receta) return false;
    const { id, receta, metal, d, taller3d, alTerminar, alAnterior } = opts;
    const datosGuion = guion(d, receta);
    const infoPaso = datosGuion[id];
    if (!infoPaso) return false;

    const {
      geometriaTubo,
      geometriaOreja,
      geometriaTapa,
      normalizarUVsTapa,
      normalizarUVsBrazo,
      crearTexturaTapa,
      crearTexturaRombos,
      crearTexturaPiso,
      colorLineal,
      crearEntorno,
      COLORES_TAPA,
      COLORES_METAL,
    } = taller3d;

    const reduceMotion = typeof window !== "undefined" && window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const A = receta.dimensiones.ancho;
    const P = receta.dimensiones.profundidad;
    const H = receta.dimensiones.alto;
    const espM = d.espesorTapa / 1000;
    const anchoM = A / 1000;
    const fondoM = P / 1000;
    const altoM = H / 1000;
    const a3D = (x, y, z) => new THREE.Vector3((x - A / 2) / 1000, z / 1000, (P / 2 - y) / 1000);

    const wrap = document.createElement("div");
    wrap.className = "pasos3d-wrap";
    wrap.innerHTML = `<p class="pasos3d-frase" aria-live="polite"></p>
<div class="pasos3d-marco">
  <canvas class="pasos3d-canvas" aria-label="Vista 3D interactiva del paso"></canvas>
  <div class="pasos3d-contador" hidden></div>
  <div class="pasos3d-corte" hidden>Abierto solo para que veas adentro. Tus tubos quedan enteros.</div>
  <div class="pasos3d-etiquetas"></div>
  <div class="pasos3d-minimap-borde" hidden></div>
</div>
<div class="pasos3d-controles">
  <button type="button" class="btn-secundario" data-p3d="otra-vez">Otra vez</button>
  ${reduceMotion ? '<button type="button" class="pasos3d-ver" data-p3d="ver">Ver el movimiento</button>' : ""}
  <button type="button" class="btn-secundario" data-p3d="atras">Atrás</button>
  <span class="pasos3d-cuenta"></span>
  <button type="button" class="btn-principal" data-p3d="siguiente">Siguiente</button>
</div>`;
    contenedor.innerHTML = "";
    contenedor.appendChild(wrap);

    const elFrase = wrap.querySelector(".pasos3d-frase");
    const elMarco = wrap.querySelector(".pasos3d-marco");
    const elCanvas = wrap.querySelector(".pasos3d-canvas");
    const elContador = wrap.querySelector(".pasos3d-contador");
    const elCorte = wrap.querySelector(".pasos3d-corte");
    const elEtiquetas = wrap.querySelector(".pasos3d-etiquetas");
    const elMiniBorde = wrap.querySelector(".pasos3d-minimap-borde");
    const elCuenta = wrap.querySelector(".pasos3d-cuenta");
    const btnOtraVez = wrap.querySelector('[data-p3d="otra-vez"]');
    const btnAtras = wrap.querySelector('[data-p3d="atras"]');
    const btnSig = wrap.querySelector('[data-p3d="siguiente"]');
    const btnVer = wrap.querySelector('[data-p3d="ver"]');

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: elCanvas, antialias: true });
    } catch (_) {
      wrap.remove();
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.autoClear = false;

    const scene = new THREE.Scene();
    scene.background = colorLineal("#c3cec9");
    crearEntorno(renderer, scene);

    const sol = new THREE.DirectionalLight(0xfff1dc, 1.35);
    sol.position.set(-2.6, 3.8, 2.8);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    sol.shadow.camera.near = 0.3;
    sol.shadow.camera.far = 12;
    sol.shadow.camera.left = -2.4;
    sol.shadow.camera.right = 2.4;
    sol.shadow.camera.top = 2.4;
    sol.shadow.camera.bottom = -1.6;
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.015;
    scene.add(sol);
    scene.add(new THREE.HemisphereLight(0xeaf2f0, 0x9b8265, 0.16));
    const relleno = new THREE.DirectionalLight(0xd9e8ee, 0.28);
    relleno.position.set(3.2, 2.2, 1.6);
    scene.add(relleno);
    const luzAbajo = new THREE.DirectionalLight(0xf6f3ee, 0.38);
    luzAbajo.position.set(0.5, -1.5, 2.2);
    scene.add(luzAbajo);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 40);
    const luzCamara = new THREE.PointLight(0xffffff, 0.5, 1.4, 1);
    luzCamara.position.set(0.05, 0.07, 0.01);
    camera.add(luzCamara);
    scene.add(camera);
    const miniCam = new THREE.PerspectiveCamera(38, 1.3, 0.1, 30);
    miniCam.position.set(1.6, 1.35, 2.2);
    miniCam.lookAt(0, 0.45, 0);

    const recursos = [];
    const texPiso = crearTexturaPiso();
    recursos.push(texPiso);
    const piso = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshStandardMaterial({ map: texPiso, roughness: 0.72, metalness: 0.04 })
    );
    piso.rotation.x = -Math.PI / 2;
    piso.receiveShadow = true;
    scene.add(piso);

    const pared = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 4.2),
      new THREE.MeshStandardMaterial({ color: colorLineal("#c3cec9"), roughness: 0.92, metalness: 0 })
    );
    pared.position.set(0, 2.1, -fondoM / 2 - 0.015);
    pared.receiveShadow = true;
    scene.add(pared);

    const infoMetal = COLORES_METAL.find(c => c.nombre === metal) || COLORES_METAL[0];
    const infoTapa = COLORES_TAPA.find(c => c.nombre === receta.material.color) || COLORES_TAPA[1];
    const texTapa = crearTexturaTapa(infoTapa);
    recursos.push(texTapa);

    const matMetal = new THREE.MeshStandardMaterial({ color: colorLineal(infoMetal.hex), roughness: 0.34, metalness: 0.4 });
    const matInteriorTubo = new THREE.MeshStandardMaterial({ color: colorLineal("#5d676d"), roughness: 0.62, metalness: 0.55 });
    const matGoma = new THREE.MeshStandardMaterial({ color: colorLineal("#222528"), roughness: 0.88, metalness: 0.05 });
    const matTapa = new THREE.MeshStandardMaterial({ map: texTapa, roughness: infoTapa.veta ? 0.46 : 0.42, metalness: 0.02 });
    const matGalv = new THREE.MeshStandardMaterial({ color: colorLineal("#bcc6cc"), roughness: 0.26, metalness: 0.86 });
    const texRoscaM8 = crearTexturaRosca(48, recursos);
    const matRoscaM8 = new THREE.MeshStandardMaterial({ map: texRoscaM8, bumpMap: texRoscaM8, bumpScale: 0.0018, roughness: 0.30, metalness: 0.84 });
    const matCorte = new THREE.MeshStandardMaterial({ color: colorLineal("#c9d2d8"), roughness: 0.4, metalness: 0.5, emissive: colorLineal("#596066"), emissiveIntensity: 0.4 });
    const matHueco = new THREE.MeshStandardMaterial({ color: colorLineal("#181c1f"), roughness: 0.9, metalness: 0.2 });
    const matLlave = new THREE.MeshStandardMaterial({ color: colorLineal("#4a545b"), roughness: 0.28, metalness: 0.9 });
    const matFlecha = new THREE.MeshStandardMaterial({ color: colorLineal("#e06d1b"), emissive: colorLineal("#9d450c"), emissiveIntensity: 0.5, roughness: 0.4 });
    const matMango = new THREE.MeshStandardMaterial({ color: colorLineal("#c4472f"), roughness: 0.5, metalness: 0.05 });
    const matViruta = new THREE.MeshStandardMaterial({ color: colorLineal("#d9bd93"), roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    const matCasquillo = new THREE.MeshStandardMaterial({ color: colorLineal("#5b8fc4"), roughness: 0.45, metalness: 0.45, emissive: colorLineal("#1d3f63"), emissiveIntensity: 0.35 });
    const matAnillo = new THREE.MeshStandardMaterial({ color: colorLineal("#2f6fb2"), roughness: 0.55, metalness: 0.1 });
    const matMarcaMini = new THREE.MeshBasicMaterial({ color: colorLineal("#e06d1b"), depthTest: false, transparent: true });

    const grupoEscritorio = new THREE.Group();
    const grupoBrazo = new THREE.Group();
    const grupoTapa = new THREE.Group();
    const grupoCorte = new THREE.Group();
    const grupoHerrajes = new THREE.Group();
    const grupoMiniMarca = new THREE.Group();
    scene.add(grupoEscritorio, grupoBrazo, grupoTapa, grupoCorte, grupoHerrajes, grupoMiniMarca);
    // En la malla y el estante la parte corta todavía está suelta: se une después
    if (id === "malla" || id === "estante") grupoBrazo.visible = false;

    const esferaMini = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), matMarcaMini);
    esferaMini.renderOrder = 999;
    grupoMiniMarca.add(esferaMini);
    grupoMiniMarca.visible = false;

    // Rombos de verdad, del mismo tamaño en cada paño
    const matMallaDe = (ancho, alto) => {
      const tex = crearTexturaRombos();
      tex.repeat.set(ancho / 0.042, alto / 0.028);
      const m = new THREE.MeshStandardMaterial({ color: colorLineal(infoMetal.hex), alphaMap: tex, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.34, metalness: 0.4 });
      recursos.push(tex, m);
      return m;
    };
    const orejas = [];
    const tubosUnion = [];

    const malla = (geom, mat, destino) => {
      const m = new THREE.Mesh(geom, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      destino.add(m);
      return m;
    };

    // Pata regulable (hasta 15 mm) y tapa de planchuela de 3 mm: van pegadas a su tubo y se mueven con él
    const ponerPie = tubo => {
      const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.015, 16), matGoma);
      pie.position.set(0, 0.0075 - tubo.position.y, 0);
      const tapa = new THREE.Mesh(new THREE.BoxGeometry(0.04, MEDIDAS.tapaPata / 1000, 0.04), matMetal);
      tapa.position.set(0, 0.015 + MEDIDAS.tapaPata / 2000 - tubo.position.y, 0);
      tubo.add(pie, tapa);
    };

    const deMarco = id === "marco" || id === "tapones";
    const deExtra = Boolean(EXTRAS_3D[id]);
    const moviles = [];   // piezas que entran en el paso de un extra: {mesh, base}
    d.piezas.forEach(p => {
      if (deMarco) return;
      if (p.nombre.startsWith("Tapa") || p.nombre.startsWith("Brazo: tapa") || p.nombre === "Brazo: repisa") return;
      const movil = deExtra && infoPaso.piezas.includes(p.nombre);
      // La malla y la tabla del estante se ponen en los primeros pasos: en los siguientes ya se ven puestas
      const puesto = (p.extra === "malla" && ["estante", "elevador", "unir", "tapa"].includes(id)) ||
        (p.extra === "estante" && ["elevador", "unir", "tapa"].includes(id));
      if (p.extra && !movil && !puesto) return;
      const destino = esDeParteCorta(p) ? grupoBrazo : grupoEscritorio;
      if (p.diagonal) {
        const [q0, q1] = p.puntos.map(q => a3D(q[0], q[1], q[2]));
        const barra = malla(new THREE.BoxGeometry(p.grosor / 1000, p.grosor / 1000, q0.distanceTo(q1)), matMetal, destino);
        barra.position.copy(q0).add(q1).multiplyScalar(0.5);
        barra.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), q1.clone().sub(q0).normalize());
        return;
      }
      const [px, py, pz] = p.pos;
      const [dx, dy, dz] = p.dim;
      const sx = dx / 1000, sy = dz / 1000, sz = dy / 1000;
      const cx = (px + dx / 2 - A / 2) / 1000;
      const cy = (pz + dz / 2) / 1000;
      const cz = (P / 2 - (py + dy / 2)) / 1000;
      if (p.nombre === "Bandeja de cables") {
        const b = d.bandeja;
        if (!b) return;
        const [bx, by, bz] = b.pos, [bdx] = b.dim;
        const addB = (x0, x1, y0, y1, z0, z1) => {
          const m = malla(new THREE.BoxGeometry((x1 - x0) / 1000, (z1 - z0) / 1000, (y1 - y0) / 1000), matMetal, destino);
          m.position.set(((x0 + x1) / 2 - A / 2) / 1000, (z0 + z1) / 2000, (P / 2 - (y0 + y1) / 2) / 1000);
        };
        addB(bx, bx + bdx, by, by + 150, bz, bz + 2);
        addB(bx, bx + bdx, by + 148, by + 150, bz, bz + 80);
        addB(bx, bx + bdx, by, by + 2, bz, bz + 40);
        addB(bx, bx + bdx, by + 150, by + 190, bz + 78, bz + 80);
        return;
      }
      const esOreja = p.nombre.startsWith("Oreja");
      const liso = p.extra && !esTuboDe(p);
      const geom = esOreja ? geometriaOreja(sx, sy, sz, MEDIDAS.agujeroOreja / 2000)
        : liso ? new THREE.BoxGeometry(sx, sy, sz) : geometriaTubo(sx, sy, sz);
      const matPieza = /^Melamina/.test(p.material) ? matTapa : /^Escuadra/.test(p.material) ? matGalv
        : /^Malla de/.test(p.material) ? matMallaDe(Math.max(sx, sz), sy) : matMetal;
      const mesh = malla(geom, matPieza, destino);
      mesh.position.set(cx, cy, cz);
      if (movil) moviles.push({ mesh, base: mesh.position.clone() });
      if (esOreja) orejas.push({ mesh, p });
      if (p.nombre === "Brazo: travesaño de unión" || p.nombre === "Larguero superior delantero") tubosUnion.push({ mesh, p });
      if (p.nombre.startsWith("Pata") || p.nombre.startsWith("Brazo: pata") || p.nombre.startsWith("Estante: pata corta")) {
        ponerPie(mesh);
      }
    });

    // Tapa principal (solo se ve en paso "tapa")
    const agujerosPrin = d.perforaciones.filter(p => p.pieza === "Tapa").map(p => ({
      x: (p.x - A / 2) / 1000,
      y: (p.y - P / 2) / 1000,
      r: p.diametro / 2000,
    }));
    const geomTapaPrin = geometriaTapa(anchoM, fondoM, espM, agujerosPrin);
    normalizarUVsTapa(geomTapaPrin, anchoM, fondoM);
    const meshTapaPrin = malla(geomTapaPrin, matTapa, grupoTapa);
    meshTapaPrin.position.set(0, altoM - espM, 0);

    // Perno M8 con sus dos arandelas y su tuerca. En 3D el eje Y de los datos va hacia -Z: se gira PI.
    const gArM8 = crearArandelaGeom(MEDIDAS.arandelaM8Ext / 2000, MEDIDAS.arandelaM8Int / 2000, MEDIDAS.arandelaM8Esp / 1000);
    const crearConjuntoPerno = u => {
      const perno = crearPernoM8(matGalv, matRoscaM8);
      const ar1 = new THREE.Mesh(gArM8, matGalv);
      const ar2 = new THREE.Mesh(gArM8, matGalv);
      const tuerca = crearTuercaM8(matGalv);
      // El anillo de plástico que la frena
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.0052, 0.0009, 8, 24), matAnillo);
      anillo.position.z = MEDIDAS.tuercaM8Alt / 1000 + 0.0004;
      tuerca.add(anillo);
      ar1.castShadow = true; ar2.castShadow = true;
      [perno, ar1, ar2, tuerca].forEach(o => { o.rotation.y = Math.PI; });
      grupoHerrajes.add(perno, ar1, ar2, tuerca);
      const x = (u.x - A / 2) / 1000, y = u.z / 1000;
      const zz = v => (P / 2 - v) / 1000;
      const c = {
        perno, ar1, ar2, tuerca,
        fin: { perno: zz(u.perno.yInicio), ar1: zz(u.arandela1.yInicio), ar2: zz(u.arandela2.yInicio), tuerca: zz(u.tuerca.yInicio) },
      };
      c.ponerFinal = () => {
        [["perno", perno], ["ar1", ar1], ["ar2", ar2], ["tuerca", tuerca]].forEach(([k, o]) => o.position.set(x, y, c.fin[k]));
        tuerca.rotation.z = 0;
      };
      c.ponerFinal();
      return c;
    };

    const gArTor = crearArandelaGeom(MEDIDAS.arandelaTornilloExt / 2000, MEDIDAS.arandelaTornilloInt / 2000, MEDIDAS.arandelaTornilloEsp / 1000);
    gArTor.rotateX(-Math.PI / 2);
    const crearConjuntoTornillo = largoMm => {
      const tornillo = crearTornilloAglomerado(largoMm, matGalv, matHueco);
      const arandela = new THREE.Mesh(gArTor, matGalv);
      arandela.castShadow = true;
      grupoHerrajes.add(tornillo, arandela);
      return { tornillo, arandela };
    };

    // Objetos específicos del paso
    let objetosUnir = null;
    let objetosTapa = null;
    const uniones = (datosGuion.unir && datosGuion.unir.uniones) || [];
    const lado = d.brazo && d.brazo.lado === "izq" ? -1 : 1;

    // Caja que encierra todo el mueble (para los planos generales)
    const cajaMueble = (extraZ, altoMax) => ({
      min: [-anchoM / 2, 0, -fondoM / 2],
      max: [anchoM / 2, altoMax, fondoM / 2 + (d.brazo ? d.brazo.largo / 1000 : 0) + extraZ],
    });

    if (id === "unir") {
      grupoTapa.visible = false;
      const u0 = infoPaso.uniones[0];
      const u1 = infoPaso.uniones[1] || infoPaso.uniones[0];
      const posU0 = a3D(u0.x, u0.yContacto, u0.z);
      const posU1 = a3D(u1.x, u1.yContacto, u1.z);

      // Los dos tubos de la primera unión, abiertos como con un cuchillo en un tramo de 9 cm
      const tramos = tubosUnion.map(({ mesh, p }) => {
        const ini = p.pos[0], fin = p.pos[0] + p.dim[0];
        const x0 = Math.max(ini, u0.x - 45), x1 = Math.min(fin, u0.x + 45);
        const yc = (P / 2 - (p.pos[1] + p.dim[1] / 2)) / 1000, zc = (p.pos[2] + p.dim[2] / 2) / 1000;
        const corte = crearTuboCortado((x1 - x0) / 1000, 0.04, 0.04, MEDIDAS.paredTubo / 1000, MEDIDAS.casquilloExt / 2000,
          (u0.x - (x0 + x1) / 2) / 1000, matMetal, matInteriorTubo, matCorte);
        corte.position.set(((x0 + x1) / 2 - A / 2) / 1000, zc, yc);
        grupoCorte.add(corte);
        const casquillo = crearCasquillo(p.dim[1] / 1000, matCasquillo, matCorte);
        casquillo.position.set((u0.x - A / 2) / 1000, zc, yc);
        grupoCorte.add(casquillo);
        [[ini, x0, 1], [x1, fin, -1]].forEach(([a, b, hacia]) => {
          const l = (b - a) / 1000;
          if (l <= 0.0005) return;
          const g = l > 0.041 ? geometriaTubo(l, 0.04, 0.04) : new THREE.BoxGeometry(l, 0.04, 0.04);
          malla(g, matMetal, grupoCorte).position.set(((a + b) / 2 - A / 2) / 1000, zc, yc);
          const hueco = (40 - 2 * MEDIDAS.paredTubo) / 1000;
          const boca = new THREE.Mesh(new THREE.PlaneGeometry(hueco, hueco), matInteriorTubo);
          boca.rotation.y = hacia * Math.PI / 2;
          boca.position.set(((hacia > 0 ? b : a) - A / 2) / 1000 + hacia * 0.00015, zc, yc);
          grupoCorte.add(boca);
        });
        return { mesh, p, x0, x1 };
      });
      // Una plaquita pegada a un tramo abierto se esconde junto con él
      const orejasEnCorte = orejas.filter(({ p }) => tramos.some(t =>
        p.pos[0] < t.x1 && p.pos[0] + p.dim[0] > t.x0 &&
        p.pos[1] <= t.p.pos[1] + t.p.dim[1] + 0.5 && p.pos[1] + p.dim[1] >= t.p.pos[1] - 0.5 &&
        p.pos[2] + p.dim[2] > t.p.pos[2]));

      const c0 = crearConjuntoPerno(u0);
      const c1 = crearConjuntoPerno(u1);
      const flecha = crearFlechaCurva(0.019, matFlecha);
      flecha.rotation.x = GIRO.tuerca.flechaRotX;
      grupoHerrajes.add(flecha);

      objetosUnir = { u0, u1, posU0, posU1, c0, c1, flecha, tramos, orejasEnCorte };
    } else if (id === "tapa") {
      // Paso TAPA: ya se unió la parte corta, así que está el marco en L completo, con repisa y pernos
      grupoCorte.visible = false;
      uniones.forEach(crearConjuntoPerno);
      if (d.brazo && d.brazo.repisa) {
        const [rx, ry, rz] = d.brazo.repisa.pos, [rdx, rdy, rdz] = d.brazo.repisa.dim;
        const rep = malla(new THREE.BoxGeometry(rdx / 1000, rdz / 1000, rdy / 1000), matTapa, grupoBrazo);
        rep.position.set((rx + rdx / 2 - A / 2) / 1000, (rz + rdz / 2) / 1000, (P / 2 - (ry + rdy / 2)) / 1000);
        d.perforaciones.filter(p => p.pieza === "Brazo: repisa").forEach(p => {
          const c = crearConjuntoTornillo(MEDIDAS.tornilloLargoDelgado);
          const y = (rz - MEDIDAS.orejaEsp - MEDIDAS.arandelaTornilloEsp) / 1000;
          [c.tornillo, c.arandela].forEach(o => o.position.set((p.x - A / 2) / 1000, y, (P / 2 - p.y) / 1000));
        });
      }

      // La guía de 3 mm: un punto oscuro con su borde de madera recién agujereada, apenas bajo la tapa
      const rG = MEDIDAS.guiaDia / 2000;
      const hoyoG = new THREE.CircleGeometry(rG, 20);
      hoyoG.rotateX(Math.PI / 2);
      hoyoG.translate(0, -0.0002, 0);
      const viruta = new THREE.RingGeometry(rG, rG * 1.6, 24);
      viruta.rotateX(Math.PI / 2);
      viruta.translate(0, -0.00025, 0);

      const tornillos = infoPaso.plaquitas.map(pl => {
        const p3 = a3D(pl.x, pl.y, pl.zMarco);
        const guia = new THREE.Group();
        guia.add(new THREE.Mesh(hoyoG, matHueco), new THREE.Mesh(viruta, matViruta));
        // La tapa no tiene el hueco calado: la guía se dibuja apenas por debajo de su cara
        guia.position.set(p3.x, p3.y - 0.0001, p3.z);
        grupoTapa.add(guia);
        return Object.assign({ pl, p3, guia }, crearConjuntoTornillo(pl.tornillo.largo));
      });

      const destornillador = crearDestornillador(matLlave, matMango, matHueco);
      grupoHerrajes.add(destornillador);
      const flecha = crearFlechaCurva(0.018, matFlecha);
      flecha.rotation.x = GIRO.tornillo.flechaRotX;
      grupoHerrajes.add(flecha);

      // Plaquita destacada para el primer plano (primera delantera)
      const focoIdx = Math.max(0, infoPaso.plaquitas.findIndex(pl => pl.y < P / 2));
      // Las demás, en recorrido: la fila de adelante de ida y la de atrás de vuelta
      const resto = infoPaso.plaquitas.map((_, i) => i).filter(i => i !== focoIdx);
      const xDe = i => infoPaso.plaquitas[i].x, atras = i => infoPaso.plaquitas[i].y > P / 2;
      resto.sort((a, b) => atras(a) - atras(b) || (atras(a) ? xDe(b) - xDe(a) : xDe(a) - xDe(b)));
      objetosTapa = { tornillos, destornillador, flecha, focoIdx, resto, posFoco: tornillos[focoIdx].p3.clone() };
    }

    if (deExtra) {
      grupoCorte.visible = false;
      grupoTapa.visible = id === "elevador";
      pared.visible = id === "elevador";
      if (d.brazo && d.brazo.repisa && id === "elevador") {
        // La repisa de abajo y la tapa de la parte corta también están puestas
        const [rx, ry, rz] = d.brazo.repisa.pos, [rdx, rdy, rdz] = d.brazo.repisa.dim;
        const rep = malla(new THREE.BoxGeometry(rdx / 1000, rdz / 1000, rdy / 1000), matTapa, grupoBrazo);
        rep.position.set((rx + rdx / 2 - A / 2) / 1000, (rz + rdz / 2) / 1000, (P / 2 - (ry + rdy / 2)) / 1000);
        const t = d.piezas.filter(p => /^Brazo: tapa/.test(p.nombre));
        const x0 = d.brazo.x, F = d.brazo.ancho, B = d.brazo.largo;
        if (t.length) {
          const corta = malla(new THREE.BoxGeometry(F / 1000, espM, B / 1000), matTapa, grupoTapa);
          corta.position.set((x0 + F / 2 - A / 2) / 1000, altoM - espM / 2, (P / 2 + B / 2) / 1000);
        }
      }
    }

    let prep = null;
    if (deMarco) { grupoTapa.visible = false; grupoCorte.visible = false; pared.visible = false; }

    // Cámara y órbita del usuario
    let pantallaIdx = 0;
    let tNorm = reduceMotion ? 1 : 0;
    let reproduciendo = !reduceMotion;
    let rafId = null;
    let ultimoMs = 0;
    let esperaFin = 0;
    let offsetYaw = 0;
    let offsetPitch = 0;
    let arrastrando = false;
    let ptrX = 0, ptrY = 0;
    const puntoAccion = new THREE.Vector3();
    const camPosBase = new THREE.Vector3();
    const camLookBase = new THREE.Vector3();
    let etiquetasActuales = [];
    let zonasActuales = [];     // lo que ninguna etiqueta puede tapar: {pos, r (metros)}
    let resaltados = [];        // piezas con contorno naranja
    let memoriaEtiquetas = {};
    let usarMinimap = false;
    const limpiarEventos = [];

    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // Aleja la cámara en la dirección `dir` lo justo para que entre toda la caja
    function encuadrar(caja, dir, margen) {
      const centro = V((caja.min[0] + caja.max[0]) / 2, (caja.min[1] + caja.max[1]) / 2, (caja.min[2] + caja.max[2]) / 2);
      const atras = V(dir[0], dir[1], dir[2]).normalize();
      const derecha = V(0, 1, 0).cross(atras).normalize();
      const arriba = atras.clone().cross(derecha);
      const tv = Math.tan(camera.fov * Math.PI / 360) * (margen || 1.02), th = tv * camera.aspect;
      let dist = 0.3;
      for (let i = 0; i < 8; i++) {
        const q = V(i & 1 ? caja.max[0] : caja.min[0], i & 2 ? caja.max[1] : caja.min[1], i & 4 ? caja.max[2] : caja.min[2]).sub(centro);
        const fondoQ = q.dot(atras);
        dist = Math.max(dist, fondoQ + Math.abs(q.dot(derecha)) / th, fondoQ + Math.abs(q.dot(arriba)) / tv);
      }
      return { pos: centro.clone().addScaledVector(atras, dist), mira: centro };
    }

    const marcarPiezas = (...objs) => { resaltados = objs.filter(Boolean); };

    // Etiquetas apartadas, con línea fina hasta la pieza
    function actualizarEtiquetas(lista, w, h, bloques) {
      if (!lista.length) { elEtiquetas.innerHTML = ""; return; }
      const pantalla = v => {
        const p = v.clone().project(camera);
        return [(p.x * 0.5 + 0.5) * w, (-p.y * 0.5 + 0.5) * h];
      };
      const pxPorMetro = v => h / 2 / Math.tan(camera.fov * Math.PI / 360) / Math.max(0.02, camera.position.distanceTo(v));
      const zonas = zonasActuales.map(z => {
        const [x, y] = pantalla(z.pos);
        return { x, y, r: Math.min(h * 0.22, w * 0.18, z.r * pxPorMetro(z.pos)) };
      });
      const items = lista.slice(0, 4).map(it => {
        const [ax, ay] = pantalla(it.pos);
        return { texto: it.texto, ax, ay, antes: memoriaEtiquetas[pantallaIdx + it.texto] };
      });
      const puestas = colocarEtiquetas(items, w, h, zonas, bloques);
      const lineas = puestas.map(p => {
        const pts = `x1="${p.desde[0].toFixed(1)}" y1="${p.desde[1].toFixed(1)}" x2="${p.ancla[0].toFixed(1)}" y2="${p.ancla[1].toFixed(1)}"`;
        return `<line class="halo" ${pts}/><line ${pts}/><circle cx="${p.ancla[0].toFixed(1)}" cy="${p.ancla[1].toFixed(1)}" r="3.5"/>`;
      }).join("");
      elEtiquetas.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${lineas}</svg>` + puestas.map(p => {
        const x = (p.caja.x0 + p.caja.x1) / 2, y = (p.caja.y0 + p.caja.y1) / 2;
        memoriaEtiquetas[pantallaIdx + p.texto] = { x, y };
        return `<span class="pasos3d-etiqueta" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${p.texto}</span>`;
      }).join("");
    }

    const contar = texto => { elContador.hidden = false; elContador.textContent = texto; };
    if (deMarco) {
      prep = crearPreparar({ id, d, A, P, info: datosGuion, scene, matMetal, colorLineal, recursos, V, encuadrar, camPosBase,
        camLookBase, puntoAccion, contar, marcarPiezas, camera, ocultarContador: () => { elContador.hidden = true; } });
    }

    function aplicarEstado(pIdx, t) {
      const scr = infoPaso.pantallas[pIdx];
      elFrase.textContent = scr.frase;
      elCuenta.textContent = `${pIdx + 1} de ${infoPaso.pantallas.length}`;
      btnAtras.disabled = pIdx === 0 && !alAnterior;
      btnSig.textContent = pIdx === infoPaso.pantallas.length - 1 ? "Listo, siguiente paso" : "Siguiente";
      elContador.hidden = true;
      usarMinimap = Boolean(scr.primerPlano) || scr.id === "otros-tornillos";
      etiquetasActuales = [];
      zonasActuales = [];
      resaltados = [];
      luzCamara.intensity = usarMinimap ? 0.5 : 0.08;
      renderer.toneMappingExposure = usarMinimap ? 1.0 : 0.85;

      const eT = ease(t);
      grupoMiniMarca.visible = false;

      if (id === "unir") {
        const { u0, u1, posU0, posU1, c0, c1, flecha, tramos, orejasEnCorte } = objetosUnir;
        const zBrazoExt = (P / 2 - u0.yBrazoExt) / 1000;
        const zEscInt = (P / 2 - u0.yEscritorioInt) / 1000;
        const zc = posU0.z;
        const mostrarCorte = pIdx >= 1 && pIdx <= 3;
        const s = lado;

        grupoBrazo.position.set(0, 0, 0);
        grupoCorte.visible = mostrarCorte;
        tramos.forEach(tr => { tr.mesh.visible = !mostrarCorte; });
        orejas.forEach(o => { o.mesh.visible = true; });
        if (mostrarCorte) orejasEnCorte.forEach(o => { o.mesh.visible = false; });

        c0.ponerFinal();
        c1.ponerFinal();
        c0.perno.visible = c0.ar1.visible = pIdx >= 1;
        c0.ar2.visible = c0.tuerca.visible = pIdx >= 2;
        c1.perno.visible = c1.ar1.visible = c1.ar2.visible = c1.tuerca.visible = pIdx >= 4;
        flecha.visible = pIdx === 3;
        puntoAccion.copy(posU0);

        if (pIdx === 0) {
          grupoBrazo.position.z = lerp(MEDIDAS.acercamientoBrazo / 1000, 0, ease(clamp01(t / 0.72)));
          const zoomT = ease(clamp01((t - 0.72) / 0.28));
          const lejos = encuadrar(cajaMueble(MEDIDAS.acercamientoBrazo / 1000, H / 1000), [-s * 0.45, 0.5, 0.75]);
          camPosBase.lerpVectors(lejos.pos, V(posU0.x + 0.3 * s, posU0.y + 0.3, posU0.z + 0.35), zoomT);
          camLookBase.lerpVectors(lejos.mira, posU0, zoomT);
          marcarPiezas(t < 0.9 ? grupoBrazo : null);
        } else if (pIdx === 1) {
          // La arandela entra por la punta hasta la cabeza (0..0.3); después el conjunto atraviesa los dos tubos
          const tAr = ease(clamp01(t / 0.3));
          const tIn = ease(clamp01((t - 0.32) / 0.6));
          const zStart = zBrazoExt + 0.14;
          const zActual = lerp(zStart, c0.fin.perno, tIn);
          c0.perno.position.z = zActual;
          c0.ar1.position.z = lerp(zStart - 0.118, zActual, tAr);
          marcarPiezas(c0.perno, c0.ar1);
          camLookBase.set(posU0.x, posU0.y, lerp(zc + 0.075, zc, tIn));
          const lej = V(0.11 * s, 0.22, 0.12), cer = V(0.065 * s, 0.135, 0.075);
          camPosBase.copy(camLookBase).add(lej.lerp(cer, tIn));
          etiquetasActuales = [
            { texto: "perno", pos: V(posU0.x, posU0.y + 0.004, zActual - 0.07) },
            { texto: "arandela", pos: V(posU0.x, posU0.y + 0.012, c0.ar1.position.z - 0.001) },
            { texto: "casquillo", pos: V(posU0.x - 0.0055 * s, posU0.y - 0.001, (zc + zBrazoExt) / 2) },
            { texto: "tubo de la parte corta", pos: V(posU0.x + 0.034 * s, posU0.y, zBrazoExt - 0.001) },
            { texto: "tubo del escritorio", pos: V(posU0.x + 0.034 * s, posU0.y, zEscInt + 0.001) },
          ];
          zonasActuales = [{ pos: V(posU0.x, posU0.y, zc), r: 0.035 }, { pos: V(posU0.x, posU0.y, zActual - 0.04), r: 0.028 }, { pos: V(posU0.x, posU0.y, zActual), r: 0.016 }];
        } else if (pIdx === 2) {
          const tAr2 = ease(clamp01(t / 0.45));
          const tTu = ease(clamp01((t - 0.45) / 0.55));
          c0.ar2.position.z = lerp(zEscInt - 0.055, c0.fin.ar2, tAr2);
          c0.tuerca.position.z = lerp(zEscInt - 0.07, zEscInt - 0.016, tTu);
          marcarPiezas(c0.ar2, c0.tuerca);
          camPosBase.set(posU0.x + 0.12 * s, posU0.y + 0.095, zEscInt - 0.13);
          camLookBase.set(posU0.x, posU0.y, zEscInt - 0.018);
          etiquetasActuales = [
            { texto: "tuerca", pos: V(posU0.x, posU0.y + 0.0075, c0.tuerca.position.z - 0.003) },
            { texto: "arandela", pos: V(posU0.x, posU0.y - 0.011, c0.ar2.position.z - 0.001) },
            { texto: "perno", pos: V(posU0.x, posU0.y + 0.004, c0.fin.perno - 0.098) },
            { texto: "tubo del escritorio", pos: V(posU0.x + 0.036 * s, posU0.y - 0.012, zEscInt) },
          ];
          zonasActuales = [{ pos: V(posU0.x, posU0.y, zEscInt - 0.012), r: 0.022 }, { pos: V(posU0.x, posU0.y, c0.tuerca.position.z), r: 0.015 }];
        } else if (pIdx === 3) {
          // 5 vueltas, una por una, con pausa entre vueltas
          const nVueltas = 5;
          const slot = t * nVueltas;
          const idxV = Math.min(nVueltas - 1, Math.floor(slot));
          const frac = clamp01((slot - idxV) / 0.72);
          const vueltas = idxV + ease(frac);
          c0.tuerca.position.z = lerp(zEscInt - 0.016, c0.fin.tuerca, vueltas / nVueltas);
          c0.tuerca.rotation.z = GIRO.tuerca.signo * vueltas * Math.PI * 2;
          marcarPiezas(c0.tuerca);
          flecha.position.set(posU0.x, posU0.y, zEscInt - 0.02);
          contar(`Vuelta ${idxV + 1}`);
          camPosBase.set(posU0.x + 0.075 * s, posU0.y + 0.065, zEscInt - 0.125);
          camLookBase.set(posU0.x, posU0.y, zEscInt - 0.01);
          etiquetasActuales = [
            { texto: "tuerca", pos: V(posU0.x, posU0.y + 0.0075, c0.tuerca.position.z - 0.003) },
            { texto: "arandela", pos: V(posU0.x, posU0.y - 0.011, c0.ar2.position.z - 0.001) },
            { texto: "perno", pos: V(posU0.x, posU0.y + 0.002, c0.fin.perno - 0.099) },
            { texto: "tubo del escritorio", pos: V(posU0.x + 0.04 * s, posU0.y - 0.014, zEscInt) },
          ];
          zonasActuales = [{ pos: V(posU0.x, posU0.y, zEscInt - 0.012), r: 0.027 }];
        } else if (pIdx === 4) {
          // Primero se ve el lado del perno; a mitad de la escena la cámara pasa por arriba al lado de la tuerca
          const tIn = ease(clamp01(t / 0.38));
          const tCam = ease(clamp01((t - 0.4) / 0.18));
          const tTu = ease(clamp01((t - 0.6) / 0.4));
          c1.perno.position.z = c1.ar1.position.z = lerp(zBrazoExt + 0.11, c1.fin.perno, tIn);
          c1.ar2.visible = c1.tuerca.visible = t >= 0.56;
          c1.ar2.position.z = lerp(zEscInt - 0.05, c1.fin.ar2, ease(clamp01(tTu * 2)));
          c1.tuerca.position.z = lerp(zEscInt - 0.065, c1.fin.tuerca, tTu);
          c1.tuerca.rotation.z = GIRO.tuerca.signo * tTu * Math.PI * 6;
          puntoAccion.copy(posU1);
          if (tTu > 0) puntoAccion.z = zEscInt;
          if (tTu === 0) marcarPiezas(c1.perno, c1.ar1);
          else marcarPiezas(c1.ar2, c1.tuerca);
          const off = V(-0.1 * s, 0.15, 0.2).lerp(V(-0.095 * s, 0.075, -0.095), tCam);
          off.y += Math.sin(Math.PI * tCam) * 0.14;
          camLookBase.set(posU1.x, posU1.y, lerp(zBrazoExt + 0.02, zEscInt - 0.02, tCam));
          camPosBase.copy(camLookBase).add(off);
          etiquetasActuales = tCam < 0.5 ? [
            { texto: "perno", pos: V(posU1.x, posU1.y + 0.004, c1.perno.position.z - 0.05 * (1 - tIn) + 0.003 * tIn) },
            { texto: "arandela", pos: V(posU1.x, posU1.y - 0.011, c1.ar1.position.z - 0.001) },
          ] : [
            { texto: "perno", pos: V(posU1.x, posU1.y + 0.002, c1.fin.perno - 0.099) },
            { texto: "arandela", pos: V(posU1.x, posU1.y - 0.011, c1.ar2.position.z - 0.001) },
            { texto: "tuerca", pos: V(posU1.x, posU1.y + 0.0075, c1.tuerca.position.z - 0.003) },
          ];
          if (tCam >= 0.5 && !c1.tuerca.visible) etiquetasActuales.length = 1;
          zonasActuales = [{ pos: V(posU1.x, posU1.y, tCam < 0.5 ? zBrazoExt : zEscInt - 0.01), r: 0.022 }];
        } else {
          const mid = posU0.clone().lerp(posU1, 0.5);
          const ang = lerp(-0.6, 0.9, ease(clamp01(t / 0.65))) * s;
          const aleja = ease(clamp01((t - 0.65) / 0.35));
          const pCerca = V(mid.x + Math.sin(ang) * 0.42, mid.y + 0.24, mid.z + Math.cos(ang) * 0.42);
          const lejos = encuadrar(cajaMueble(0, H / 1000), [-s * 0.45, 0.5, 0.75]);
          camPosBase.lerpVectors(pCerca, lejos.pos, aleja);
          camLookBase.lerpVectors(mid, lejos.mira, aleja);
        }
      } else if (deMarco) {
        const r = prep.estado(pIdx, t);
        etiquetasActuales = r.etiquetas;
        zonasActuales = r.zonas;
      } else if (deExtra) {
        const falta = scr.id === "entra" ? 1 - ease(clamp01(t / 0.7)) : 0;
        const [dx, dy, dz] = infoPaso.desde;
        moviles.forEach(m => {
          m.mesh.visible = scr.id !== "antes";
          m.mesh.position.set(m.base.x + dx * falta, m.base.y + dy * falta, m.base.z + dz * falta);
        });
        if (scr.id === "entra") marcarPiezas(...moviles.map(m => m.mesh));
        // El estante se mira desde su costado; la malla y el elevador, de frente
        const giro = scr.id === "listo" ? lerp(-0.25, 0.25, eT) : 0;
        const ang = (id === "estante" ? lado * 0.6 : -lado * 0.35) + giro;
        // El estante es chico: la cámara se acerca a él y lo mira desde el hueco de las rodillas
        let caja = cajaMueble(0, altoM + (id === "elevador" ? 0.3 : 0.05));
        if (id === "estante" && moviles.length) {
          const xs = moviles.map(m => m.base.x), zs = moviles.map(m => m.base.z);
          caja = { min: [Math.min(...xs) - 0.4, 0, Math.min(...zs) - 0.5], max: [Math.max(...xs) + 0.4, 0.55, Math.max(...zs) + 0.5] };
        }
        const g = encuadrar(caja, [Math.sin(ang), id === "malla" ? 0.45 : 0.6, Math.cos(ang)], 0.96);
        camPosBase.copy(g.pos);
        camLookBase.copy(g.mira);
        puntoAccion.set(0, 0.4, 0);
      } else {
        // Paso TAPA
        const { tornillos, destornillador, flecha, focoIdx, resto, posFoco } = objetosTapa;
        const foco = tornillos[focoIdx];
        const yPlaqBot = foco.p3.y - MEDIDAS.orejaEsp / 1000;
        const yTorFin = yPlaqBot - MEDIDAS.arandelaTornilloEsp / 1000;
        const hCabeza = MEDIDAS.tornilloCabezaAlt / 1000;
        const lejos = foco.pl.lejos;   // hacia el lado donde la plaquita no tiene tubo
        const poner = (tr, y) => {
          tr.tornillo.position.set(tr.p3.x, y, tr.p3.z);
          // La arandela viaja con la cabeza hasta apoyar en la plaquita
          tr.arandela.position.set(tr.p3.x, y, tr.p3.z);
        };

        grupoTapa.position.set(0, 0, 0);
        destornillador.visible = false;
        flecha.visible = pIdx === 2 || pIdx === 4;
        puntoAccion.copy(posFoco);

        tornillos.forEach((tr, idx) => {
          poner(tr, pIdx >= 5 ? yTorFin : yTorFin - 0.0025);
          tr.tornillo.rotation.y = 0;
          const visible = (pIdx === 2 && idx === focoIdx) || pIdx >= 3;
          tr.tornillo.visible = tr.arandela.visible = visible;
        });

        if (pIdx === 0) {
          grupoTapa.position.y = lerp(MEDIDAS.bajadaTapa / 1000, 0, eT);
          const g = encuadrar(cajaMueble(0, altoM + MEDIDAS.bajadaTapa / 1000), [-0.45 * lado, 0.5, 0.75]);
          camPosBase.copy(g.pos);
          camLookBase.copy(g.mira);
          marcarPiezas(t < 0.97 ? meshTapaPrin : null);
        } else if (pIdx === 1) {
          grupoTapa.position.x = lerp(MEDIDAS.corrimientoTapa / 1000, 0, eT);
          camPosBase.set(posFoco.x + 0.024 * lejos, yPlaqBot - 0.07, posFoco.z + 0.036);
          camLookBase.set(posFoco.x, yPlaqBot, posFoco.z);
          marcarPiezas(t < 0.97 ? foco.guia : null);
          etiquetasActuales = [
            { texto: "guía", pos: V(posFoco.x + grupoTapa.position.x + 0.0018, posFoco.y - 0.0006, posFoco.z) },
            { texto: "plaquita", pos: V(posFoco.x - 0.004 * lejos, yPlaqBot, posFoco.z - 0.016) },
            { texto: "tapa", pos: V(posFoco.x + 0.032 * lejos, posFoco.y, posFoco.z - 0.012) },
          ];
          const corrida = Math.abs(grupoTapa.position.x);
          if (corrida > 0.002 && corrida < 0.024) etiquetasActuales.shift();
          zonasActuales = [{ pos: V(posFoco.x, yPlaqBot, posFoco.z), r: 0.012 }, { pos: V(posFoco.x + grupoTapa.position.x, posFoco.y, posFoco.z), r: 0.008 }];
        } else if (pIdx === 2) {
          // Sube hasta que la punta toca la guía y desde ahí entra vuelta por vuelta
          const nVueltas = 3;
          const tEntra = ease(clamp01(t / 0.28));
          const tGira = clamp01((t - 0.28) / 0.72);
          const slot = tGira * nVueltas;
          const idxV = Math.min(nVueltas - 1, Math.floor(slot));
          const vueltas = idxV + ease(clamp01((slot - idxV) / 0.75));
          const yToca = foco.p3.y - foco.pl.tornillo.largo / 1000;
          const y = lerp(yToca - 0.025, yToca, tEntra) + (vueltas / nVueltas) * (yTorFin - 0.0025 - yToca);
          poner(foco, y);
          foco.tornillo.rotation.y = GIRO.tornillo.signo * vueltas * Math.PI * 2;
          destornillador.visible = true;
          destornillador.position.set(posFoco.x, y - hCabeza, posFoco.z);
          destornillador.rotation.y = foco.tornillo.rotation.y;
          marcarPiezas(foco.tornillo, foco.arandela);
          flecha.position.set(posFoco.x, y - 0.014, posFoco.z);
          flecha.visible = t >= 0.28;
          if (t >= 0.28) contar(`Vuelta ${idxV + 1}`);
          camPosBase.set(posFoco.x + 0.085 * lejos, yPlaqBot - 0.095, posFoco.z + 0.105);
          camLookBase.set(posFoco.x, yPlaqBot - 0.022, posFoco.z);
          etiquetasActuales = [
            { texto: "tornillo", pos: V(posFoco.x + 0.0025 * lejos, Math.min(y + 0.006, yPlaqBot - 0.004), posFoco.z) },
            { texto: "arandela", pos: V(posFoco.x - 0.007 * lejos, y + 0.0005, posFoco.z) },
            { texto: "plaquita", pos: V(posFoco.x + 0.004 * lejos, yPlaqBot, posFoco.z - 0.016) },
          ];
          zonasActuales = [{ pos: V(posFoco.x, y - 0.006, posFoco.z), r: 0.022 }, { pos: V(posFoco.x, yPlaqBot, posFoco.z), r: 0.014 }];
        } else if (pIdx === 3) {
          // Uno por uno: la cámara va a cada plaquita que falta, entra el tornillo y se cuenta
          const n = resto.length;
          const slot = t * n;
          const k = Math.max(0, Math.min(n - 1, Math.floor(slot)));
          const f = clamp01(slot - k);
          const vista = i => {
            const tr = tornillos[i];
            const mira = V(tr.p3.x, yPlaqBot - 0.012, tr.p3.z);
            return { mira, pos: V(mira.x + 0.07 * tr.pl.lejos, mira.y - 0.062, mira.z + 0.085) };
          };
          const antes = vista(k === 0 ? focoIdx : resto[k - 1]), ahora = vista(resto[k]);
          const tCam = ease(clamp01(f / 0.35));
          camPosBase.lerpVectors(antes.pos, ahora.pos, tCam);
          camLookBase.lerpVectors(antes.mira, ahora.mira, tCam);
          resto.forEach((i, j) => {
            if (j > k) tornillos[i].tornillo.visible = tornillos[i].arandela.visible = false;
          });
          const tr = tornillos[resto[k]];
          const tIn = ease(clamp01((f - 0.3) / 0.6));
          poner(tr, lerp(yPlaqBot - 0.04, yTorFin - 0.0025, tIn));
          tr.tornillo.rotation.y = GIRO.tornillo.signo * tIn * Math.PI * 4;
          marcarPiezas(tr.tornillo, tr.arandela);
          puntoAccion.copy(tCam < 0.5 ? (k === 0 ? posFoco : tornillos[resto[k - 1]].p3) : tr.p3);
          contar(`${k + 2} de ${n + 1}`);
        } else if (pIdx === 4) {
          // Apriete con el destornillador: cuarto de vuelta a cuarto de vuelta
          const nGolpes = 4;
          const slot = t * nGolpes;
          const idxG = Math.min(nGolpes - 1, Math.floor(slot));
          const fG = t >= 1 ? 0.72 : slot - idxG;
          let bajaHerr = 0;
          let giroHerr = 0;
          if (fG < 0.2) {
            bajaHerr = lerp(0.014, 0, ease(fG / 0.2));
          } else if (fG < 0.72) {
            giroHerr = lerp(0, Math.PI / 2, ease((fG - 0.2) / 0.52));
          } else {
            bajaHerr = lerp(0, 0.014, ease((fG - 0.72) / 0.28));
            giroHerr = Math.PI / 2;
          }
          const avance = (idxG + clamp01((fG - 0.2) / 0.52)) / nGolpes;
          const y = lerp(yTorFin - 0.0025, yTorFin, avance);
          poner(foco, y);
          foco.tornillo.rotation.y = GIRO.tornillo.signo * (idxG * Math.PI / 2 + giroHerr);
          const yPunta = y - hCabeza - bajaHerr;
          destornillador.visible = true;
          destornillador.position.set(posFoco.x, yPunta, posFoco.z);
          destornillador.rotation.y = GIRO.tornillo.signo * giroHerr;
          marcarPiezas(destornillador);
          flecha.position.set(posFoco.x, y - 0.014, posFoco.z);
          contar(`Apriete ${idxG + 1}`);
          camPosBase.set(posFoco.x + 0.09 * lejos, yPlaqBot - 0.125, posFoco.z + 0.135);
          camLookBase.set(posFoco.x + 0.006 * lejos, yPlaqBot - 0.03, posFoco.z);
          etiquetasActuales = [
            { texto: "destornillador", pos: V(posFoco.x + 0.0105 * lejos, yPunta - 0.06, posFoco.z) },
            { texto: "tornillo", pos: V(posFoco.x - 0.004 * lejos, y - 0.002, posFoco.z) },
            { texto: "arandela", pos: V(posFoco.x + 0.0072 * lejos, y + 0.0005, posFoco.z) },
            { texto: "plaquita", pos: V(posFoco.x + 0.004 * lejos, yPlaqBot, posFoco.z - 0.016) },
          ];
          zonasActuales = [{ pos: V(posFoco.x, y - 0.006, posFoco.z), r: 0.023 }];
          [0.02, 0.05, 0.08, 0.11].forEach(k => zonasActuales.push({ pos: V(posFoco.x, yPunta - k, posFoco.z), r: 0.01 }));
        } else {
          const ang = lerp(-0.75, -0.2, eT) * lado;
          const g = encuadrar(cajaMueble(0, altoM), [Math.sin(ang), 0.5, Math.cos(ang)]);
          camPosBase.copy(g.pos);
          camLookBase.copy(g.mira);
        }
      }

      // Aplicar offset de órbita del usuario
      const vec = camPosBase.clone().sub(camLookBase);
      // En pantalla angosta los primeros planos se alejan un poco para que no se corte la pieza
      const radio = vec.length() * (usarMinimap ? Math.max(1, Math.min(1.35, 1.1 / camera.aspect)) : 1);
      let yaw = Math.atan2(vec.x, vec.z) + offsetYaw;
      let pitch = Math.asin(Math.max(-0.98, Math.min(0.98, vec.y / Math.max(0.001, radio)))) + offsetPitch;
      pitch = Math.max(-1.2, Math.min(1.25, pitch));
      camera.position.set(
        camLookBase.x + Math.sin(yaw) * Math.cos(pitch) * radio,
        camLookBase.y + Math.sin(pitch) * radio,
        camLookBase.z + Math.cos(yaw) * Math.cos(pitch) * radio
      );
      camera.lookAt(camLookBase);
      camera.updateMatrixWorld();
      esferaMini.position.copy(puntoAccion);
    }

    // Contorno naranja: se dibuja aparte qué se ve de la pieza marcada y se pinta solo su borde
    const rtMascara = new THREE.WebGLRenderTarget(4, 4);
    const matSi = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
    const matNo = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, toneMapped: false });
    const matContorno = new THREE.ShaderMaterial({
      uniforms: { mascara: { value: rtMascara.texture }, paso: { value: new THREE.Vector2() } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform sampler2D mascara; uniform vec2 paso; varying vec2 vUv;
void main() {
  if (texture2D(mascara, vUv).r > 0.5) discard;
  float a = 0.0;
  for (int i = 0; i < 16; i++) {
    float g = float(i) * 0.3926991;
    vec2 d = vec2(cos(g), sin(g)) * paso;
    a += step(0.5, texture2D(mascara, vUv + d).r) + step(0.5, texture2D(mascara, vUv + d * 0.5).r);
  }
  if (a < 0.5) discard;
  gl_FragColor = vec4(0.878, 0.427, 0.106, 1.0);
}`,
      depthTest: false,
      depthWrite: false,
    });
    const escenaContorno = new THREE.Scene();
    escenaContorno.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matContorno));
    const camContorno = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    recursos.push(rtMascara, matSi, matNo, matContorno, escenaContorno.children[0].geometry);

    function dibujarContorno(w, h) {
      if (!resaltados.length) return;
      const pr = renderer.getPixelRatio();
      const W = Math.round(w * pr), H2 = Math.round(h * pr);
      if (rtMascara.width !== W || rtMascara.height !== H2) rtMascara.setSize(W, H2);
      const marcadas = new Set();
      resaltados.forEach(o => o.traverse(m => { if (m.isMesh) marcadas.add(m); }));
      const originales = [];
      scene.traverse(m => {
        if (!m.isMesh) return;
        originales.push([m, m.material]);
        m.material = marcadas.has(m) ? matSi : matNo;
      });
      const fondoEscena = scene.background;
      scene.background = null;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rtMascara);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = true;
      scene.background = fondoEscena;
      originales.forEach(([m, mat]) => { m.material = mat; });
      matContorno.uniforms.paso.value.set(3.2 / w, 3.2 / h);
      renderer.setViewport(0, 0, w, h);
      renderer.render(escenaContorno, camContorno);
    }

    function dibujar() {
      const w = elMarco.clientWidth || 1;
      const h = elMarco.clientHeight || 1;
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, w, h);
      renderer.clear();
      grupoMiniMarca.visible = false;
      renderer.render(scene, camera);
      dibujarContorno(w, h);

      const bloques = [];
      // Aviso: el tubo abierto es un truco del dibujo, no hay que cortar nada
      elCorte.hidden = !grupoCorte.visible;
      elCorte.style.top = elContador.hidden ? "12px" : `${elContador.offsetHeight + 20}px`;
      if (!elCorte.hidden) bloques.push({ x0: 0, y0: 0, x1: elCorte.offsetLeft + elCorte.offsetWidth + 6, y1: elCorte.offsetTop + elCorte.offsetHeight + 6 });
      if (!elContador.hidden) bloques.push({ x0: 0, y0: 0, x1: elContador.offsetWidth + 18, y1: elContador.offsetHeight + 18 });
      if (usarMinimap && w >= 260 && h >= 200) {
        const mw = Math.round(Math.min(170, w * 0.24));
        const mh = Math.round(mw * 0.68);
        const mx = w - mw - 12;
        const my = 12;
        bloques.push({ x0: mx - 4, y0: h - my - mh - 4, x1: w, y1: h });
        elMiniBorde.hidden = false;
        elMiniBorde.style.width = `${mw}px`;
        elMiniBorde.style.height = `${mh}px`;
        miniCam.aspect = mw / mh;
        miniCam.updateProjectionMatrix();
        const g = encuadrar(prep ? prep.miniCaja : cajaMueble(0, altoM), [-0.45 * lado, 0.75, 0.65]);
        miniCam.position.copy(g.mira).addScaledVector(g.pos.clone().sub(g.mira), Math.max(1, camera.aspect / miniCam.aspect) * 0.95);
        miniCam.lookAt(g.mira);
        esferaMini.scale.setScalar(miniCam.position.distanceTo(esferaMini.position) * 0.4);   // siempre del mismo tamaño en el recuadro
        grupoMiniMarca.visible = true;
        renderer.setScissorTest(true);
        renderer.setScissor(mx, my, mw, mh);
        renderer.setViewport(mx, my, mw, mh);
        renderer.clearDepth();
        renderer.render(scene, miniCam);
        renderer.setScissorTest(false);
        grupoMiniMarca.visible = false;
      } else {
        elMiniBorde.hidden = true;
      }
      actualizarEtiquetas(etiquetasActuales, w, h, bloques);
    }

    // El visor toma lo que sobra: la frase, el visor y los botones entran sin desplazar
    function ajustarAlto() {
      const sc = wrap.closest(".pantalla-armado");
      if (!sc) return;
      elFrase.textContent = infoPaso.pantallas[pantallaIdx].frase;
      btnSig.textContent = pantallaIdx === infoPaso.pantallas.length - 1 ? "Listo, siguiente paso" : "Siguiente";
      elCuenta.textContent = `${pantallaIdx + 1} de ${infoPaso.pantallas.length}`;
      const abajo = Math.min(sc.getBoundingClientRect().bottom, window.innerHeight);
      const arriba = elMarco.getBoundingClientRect().top + sc.scrollTop;
      const controles = wrap.querySelector(".pasos3d-controles");
      const alto = Math.max(200, Math.floor(abajo - arriba - controles.offsetHeight - 16));
      if (Math.abs(alto - elMarco.offsetHeight) > 1) elMarco.style.height = `${alto}px`;
    }

    function redimensionar() {
      ajustarAlto();
      const w = elMarco.clientWidth || 1;
      const h = elMarco.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      memoriaEtiquetas = {};
      aplicarEstado(pantallaIdx, tNorm);
      dibujar();
    }

    function ir(pIdx) {
      pantallaIdx = Math.max(0, Math.min(infoPaso.pantallas.length - 1, pIdx));
      offsetYaw = 0;
      offsetPitch = 0;
      esperaFin = 0;
      tNorm = reduceMotion ? 1 : 0;
      reproduciendo = !reduceMotion;
      ultimoMs = performance.now();
      memoriaEtiquetas = {};
      redimensionar();
      arrancarLoop();
    }

    function loop(now) {
      if (!activo) return;
      rafId = null;
      if (document.hidden) return;
      if (!reproduciendo) return;
      const dt = Math.max(0, Math.min(0.1, (now - ultimoMs) / 1000));
      ultimoMs = now;
      const dur = infoPaso.pantallas[pantallaIdx].duracion || 5;
      if (tNorm < 1) {
        tNorm = Math.min(1, tNorm + dt / dur);
      } else {
        esperaFin += dt;
        if (esperaFin >= 1.0) {
          esperaFin = 0;
          tNorm = 0;
        }
      }
      aplicarEstado(pantallaIdx, tNorm);
      dibujar();
      rafId = requestAnimationFrame(loop);
    }

    function arrancarLoop() {
      if (rafId !== null || !reproduciendo || document.hidden) return;
      ultimoMs = performance.now();
      rafId = requestAnimationFrame(loop);
    }

    // Controles de pantalla
    const onOtraVez = () => {
      offsetYaw = 0;
      offsetPitch = 0;
      esperaFin = 0;
      tNorm = 0;
      reproduciendo = true;
      aplicarEstado(pantallaIdx, tNorm);
      dibujar();
      arrancarLoop();
    };
    const onAtras = () => {
      if (pantallaIdx > 0) ir(pantallaIdx - 1);
      else if (alAnterior) alAnterior();
    };
    const onSig = () => {
      if (pantallaIdx < infoPaso.pantallas.length - 1) ir(pantallaIdx + 1);
      else if (alTerminar) alTerminar();
    };
    const onVer = () => {
      esperaFin = 0;
      tNorm = 0;
      reproduciendo = true;
      aplicarEstado(pantallaIdx, tNorm);
      dibujar();
      arrancarLoop();
    };
    btnOtraVez.addEventListener("click", onOtraVez);
    btnAtras.addEventListener("click", onAtras);
    btnSig.addEventListener("click", onSig);
    if (btnVer) btnVer.addEventListener("click", onVer);
    limpiarEventos.push(() => {
      btnOtraVez.removeEventListener("click", onOtraVez);
      btnAtras.removeEventListener("click", onAtras);
      btnSig.removeEventListener("click", onSig);
      if (btnVer) btnVer.removeEventListener("click", onVer);
    });

    // Arrastrar para girar
    const onDown = e => {
      arrastrando = true;
      ptrX = e.clientX;
      ptrY = e.clientY;
      elCanvas.setPointerCapture && elCanvas.setPointerCapture(e.pointerId);
    };
    const onMove = e => {
      if (!arrastrando) return;
      const dx = e.clientX - ptrX;
      const dy = e.clientY - ptrY;
      ptrX = e.clientX;
      ptrY = e.clientY;
      offsetYaw -= dx * 0.008;
      offsetPitch += dy * 0.008;
      aplicarEstado(pantallaIdx, tNorm);
      dibujar();
    };
    const onUp = () => { arrastrando = false; };
    elCanvas.addEventListener("pointerdown", onDown);
    elCanvas.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    limpiarEventos.push(() => {
      elCanvas.removeEventListener("pointerdown", onDown);
      elCanvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    });

    const onVis = () => {
      if (document.hidden && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && reproduciendo) {
        arrancarLoop();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    limpiarEventos.push(() => document.removeEventListener("visibilitychange", onVis));

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(redimensionar) : null;
    if (ro) ro.observe(elMarco);
    window.addEventListener("resize", redimensionar);
    limpiarEventos.push(() => window.removeEventListener("resize", redimensionar));

    // rafId cambia en cada cuadro: destruir() tiene que leer el de ahora para cortar la animación
    activo = { renderer, scene, get rafId() { return rafId; }, limpiarEventos, ro, recursos };
    redimensionar();
    arrancarLoop();

    // Gancho de prueba
    window.__pasos3d = {
      pantallas: infoPaso.pantallas.length,
      ir(n) { ir(n); },
      congelar(t0a1) {
        reproduciendo = false;
        if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
        tNorm = clamp01(Number(t0a1));
        aplicarEstado(pantallaIdx, tNorm);
        dibujar();
      },
      puntoDeAccion() {
        const p = puntoAccion.clone().project(camera);
        return { x: p.x, y: p.y, z: p.z, enCuadro: p.x >= -1 && p.x <= 1 && p.y >= -1 && p.y <= 1 && p.z >= -1 && p.z <= 1 };
      },
    };
    return true;
  }

  return { guion, tiene, montar, destruir, MEDIDAS, GIRO, puntosFlecha, esDeParteCorta, colocarEtiquetas };
})();
if (typeof module !== "undefined") module.exports = Pasos3D;
