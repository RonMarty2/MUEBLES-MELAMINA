/* Pantalla «Qué comprar»: tres hojas para llevar a la maderera, la ferretería y el soldador.
   Todas las cantidades y medidas salen de MotorMetal.despiece(receta); aquí no hay números de la pieza escritos a mano.
   Compras.hojas, Compras.planoPlaca y Compras.tubos son puras (sin DOM). Compras.montar dibuja la pantalla.
   Sirve en el navegador (global) y en node (module.exports), igual que motor_metal.js. */
const Compras = (() => {
  "use strict";
  const motor = () => (typeof MotorMetal !== "undefined" ? MotorMetal : require("./motor_metal.js"));
  const fab = () => (typeof Fabricacion !== "undefined" ? Fabricacion : require("./fabricacion.js"));

  const PLACA = { largo: 2600, ancho: 1830, separacion: 4 };
  const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const CLAVE_MARCAS = "mi_escritorio_compras";
  const ORDEN = ["maderera", "ferreteria", "soldador"];
  // Fecha del último cambio de cada hoja: tests/test_compras.js falla si la hoja cambia y la fecha no
  const FECHA_HOJA = { maderera: "27-12-2026, versión 2", ferreteria: "28-12-2026, versión 3", soldador: "27-12-2026, versión 2" };
  const PESTANA = { maderera: "Maderera", ferreteria: "Ferretería", soldador: "Soldador" };
  const COLORES_CON_VETA = ["Roble", "Nogal", "Roble oscuro"];   // los mismos que tienen veta en COLORES_TAPA de la guía

  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const coma = x => String(x).replace(".", ",");
  const cmTxt = mm => coma(Math.round(mm) / 10);          // 2000 -> "200", 605 -> "60,5"
  const mmTxt = mm => `${Math.round(mm)} mm`;
  const cmCm = mm => `${cmTxt(mm)} cm`;                   // para Ronald: centímetros con coma
  // Metros para el canto: +10 % y redondeo hacia arriba a 0,1 m (misma cuenta que el motor)
  const metrosDeCanto = mm => Math.ceil(+(mm * 1.1 / 100).toFixed(6)) / 10;

  const LINDO = [
    [/^Brazo: /, "Parte corta: "],
    [/Pata delantera/, "Pata de adelante"],
    [/Pata trasera/, "Pata de atrás"],
    [/Larguero superior delantero/, "Barra de arriba, de adelante"],
    [/Larguero superior trasero/, "Barra de arriba, de atrás"],
    [/Larguero inferior trasero/, "Barra baja, de atrás"],
    [/Travesaño superior/, "Travesaño de arriba"],
    [/Travesaño intermedio/, "Travesaño del medio"],
    [/Travesaño inferior/, "Travesaño bajo"],
    [/capa inferior/, "de abajo"],
    [/capa superior/, "de arriba"],
    [/\(izq\)/, "(izquierda)"],
    [/\(der\)/, "(derecha)"],
    [/Oreja de fijación/, "Plaquita"],
    [/Parte corta: repisa/, "Repisa de la parte corta"],
  ];
  const lindo = nombre => LINDO.reduce((s, [re, to]) => s.replace(re, to), nombre);
  // Nombre corto para escribir dentro de la tabla dibujada sobre la placa
  const cortoNombre = pieza => {
    if (/^Repisa de pared/.test(pieza)) return "Repisa de pared";
    if (/^Estante/.test(pieza)) return "Estante";
    if (/^Elevador de/.test(pieza)) return "Elevador";
    if (/^Elevador: apoyo/.test(pieza)) return "Apoyo";
    if (/^Elevador: trave/.test(pieza)) return "Travesaño";
    if (/^Repisa/.test(pieza)) return "Repisa";
    if (/^Parte corta/.test(pieza)) return /abajo/.test(pieza) ? "Parte corta de abajo" : "Parte corta";
    return /abajo/.test(pieza) ? "Tapa de abajo" : "Tapa";
  };

  const esTapa = p => /^(Melamina|Aglomerado)/.test(p.material);
  const esTubo = p => /^Tubo/.test(p.material);
  const esDeMalla = p => p.extra === "malla";
  const esPlaquita = p => /^Oreja/.test(p.nombre);
  const ESPESOR_PLAQUITA = 3, LADO_PLAQUITA = 40;

  // Tablas de madera: una por cada tapa, repisa o parte corta. Largo = lado mayor, ancho = lado menor.
  function cortesDe(d, color) {
    return d.piezas.filter(esTapa).map(p => {
      const melamina = /^Melamina/.test(p.material);
      const lados = [...p.dim].sort((a, b) => b - a);        // una tabla parada (apoyo, travesaño) también se corta acostada
      return {
        pieza: lindo(p.nombre),
        corto: cortoNombre(lindo(p.nombre)),
        largo: Math.round(lados[0]),
        ancho: Math.round(lados[1]),
        material: melamina ? `Melamina de 18 mm, color ${color}` : "Aglomerado crudo de 18 mm",
        cantidad: 1,
        veta: melamina && COLORES_CON_VETA.includes(color),
        capa: melamina ? "visible" : "oculta",
        piezas: [p.nombre],
      };
    });
  }

  // Dibujo del corte sobre una placa de 2600 x 1830: tabla acostada abajo, parte corta encima, repisa al lado.
  // Sin girar ninguna tabla: el lado largo va siempre a lo largo de la placa (la veta queda igual en todas).
  function planoPlaca(d, capa) {
    const cual = capa || "visible";
    const orden = cortesDe(d, "").filter(c => c.capa === cual)
      .sort((a, b) => b.ancho - a.ancho || b.largo - a.largo);
    // Cortes de lado a lado (así trabaja la sierra de la maderera): cada tabla ocupa la esquina de un retazo
    // libre y el resto queda partido en dos retazos rectangulares.
    const S = PLACA.separacion;
    let libres = [{ x: 0, y: 0, w: PLACA.largo + S, h: PLACA.ancho + S }];
    let sobra = 0;                                             // si algo no entra, se dibuja fuera y la prueba falla
    return orden.map(c => {
      const w = c.largo + S, h = c.ancho + S;
      const i = libres.reduce((m, f, k) => (w <= f.w && h <= f.h && (m < 0 || f.y < libres[m].y ||
        (f.y === libres[m].y && f.x < libres[m].x)) ? k : m), -1);
      let x, y;
      if (i < 0) {
        x = 0;
        y = PLACA.ancho + S + sobra;
        sobra += h;
      } else {
        const f = libres.splice(i, 1)[0];
        x = f.x;
        y = f.y;
        const derecha = { x: f.x + w, y: f.y, w: f.w - w, h: h }, encima = { x: f.x, y: f.y + h, w: f.w, h: f.h - h };
        libres.push(...[derecha, encima].filter(r => r.w > S && r.h > S));
      }
      return {
        pieza: c.pieza, corto: c.corto, piezas: c.piezas, veta: c.veta,
        x, y, w: c.largo, h: c.ancho,
        fuera: x + c.largo > PLACA.largo || y + c.ancho > PLACA.ancho,
      };
    });
  }

  // Agujeros para pasar cables en la tapa ya unida. Medidas al centro del agujero.
  function agujerosDe(d) {
    const tapaP = d.piezas.find(p => p.nombre === "Tapa" || p.nombre === "Tapa capa superior (visible)");
    const tapaC = d.piezas.find(p => /^Brazo: tapa( capa superior \(visible\))?$/.test(p.nombre));
    const lista = [];
    d.perforaciones.filter(h => h.diametro >= 20).forEach(h => {
      if (h.pieza === "Tapa") {
        lista.push({ parte: "principal", x: h.x, y: h.y, diametro: h.diametro,
          desdeIzq: h.x - tapaP.pos[0], desdeAtras: tapaP.pos[1] + tapaP.dim[1] - h.y });
      } else if (tapaC && h.pieza === tapaC.nombre) {
        lista.push({ parte: "corta", x: h.x, y: h.y, diametro: h.diametro,
          desdeIzq: h.x - tapaC.pos[0], desdeAtras: h.y - tapaC.pos[1] });
      }
    });
    const chicos = d.perforaciones.filter(h => h.diametro < 20);
    return { agujeros: lista, chicos, tapaP, tapaC };
  }

  // Tubos agrupados por largo, de mayor a menor. Cada grupo con su letra.
  function tubos(d) {
    const grupos = new Map();
    d.piezas.filter(esTubo).forEach(p => {
      const clave = `${p.material}|${Math.round(p.largo)}|${p.angulo || ""}`;
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(p);
    });
    const orden = Object.keys(fab().TUBOS);
    const tipo = ps => fab().tipoTubo(ps[0]);
    return [...grupos.values()]
      .sort((a, b) => orden.indexOf(tipo(a)) - orden.indexOf(tipo(b)) || Boolean(a[0].diagonal) - Boolean(b[0].diagonal) || b[0].largo - a[0].largo)
      .map((ps, i) => ({
        letra: LETRAS[i] || `Z${i - 25}`, largo: Math.round(ps[0].largo), cantidad: ps.length,
        tipo: tipo(ps), diagonal: Boolean(ps[0].diagonal), angulo: ps[0].angulo,
        piezas: ps.map(p => p.nombre),
        donde: ps.map(p => lindo(p.nombre)),
      }));
  }

  function letrasDeTubos(d) {
    const mapa = {};
    tubos(d).forEach(g => g.piezas.forEach(n => { mapa[n] = g.letra; }));
    return mapa;
  }

  // Dónde se suelda cada plaquita, para el soldador. Medidas al CENTRO de cada plaquita, en mm, salidas de las
  // posiciones reales de piezas (L derecha, L izquierda y recto). Devuelve [{texto, medidas}].
  function plaquitasDe(d) {
    const orejas = d.piezas.filter(p => esPlaquita(p) && !p.estante);
    const zTope = Math.max(...orejas.map(p => p.pos[2]));                 // al ras de arriba del marco
    const esTope = p => p.pos[2] === zTope;
    const centroX = p => p.pos[0] + p.dim[0] / 2;
    const centroY = p => p.pos[1] + p.dim[1] / 2;
    const parte = (nombre) => nombre.replace(/ \d+$/, "");
    const salida = [];

    // 1. Marco principal: en cada travesaño de arriba, dos plaquitas del mismo lado (una cerca de adelante, otra de atrás)
    const adel = d.piezas.find(p => p.nombre === "Larguero superior delantero");
    const atras = d.piezas.find(p => p.nombre === "Larguero superior trasero");
    const caraAdel = adel.pos[1], caraAtras = atras.pos[1] + atras.dim[1];   // caras de afuera de los tubos de adelante y de atrás
    const travesanos = d.piezas.filter(p => esTubo(p) && /^Travesaño (superior|intermedio)|^Costado .*barra de arriba/.test(p.nombre));
    travesanos.forEach(t => {
      const ps = orejas.filter(p => esTope(p) && p.pos[1] >= 0 && (
        Math.abs(p.pos[0] - (t.pos[0] + t.dim[0])) < 0.5 || Math.abs(p.pos[0] + p.dim[0] - t.pos[0]) < 0.5))
        .sort((a, b) => a.pos[1] - b.pos[1]);
      if (ps.length === 0) return;
      const lado = ps[0].pos[0] > t.pos[0] ? "a la derecha" : "a la izquierda";
      const medidas = ps.map(p => [centroY(p) - caraAdel, caraAtras - centroY(p)]).reduce((a, b) => a.concat(b), []);
      salida.push({
        texto: `${lindo(t.nombre)}, ${lado} del tubo, al ras de arriba: una plaquita queda a ${Math.round(medidas[0])} mm de la cara de afuera del tubo de adelante y a ${Math.round(medidas[1])} mm de la del tubo de atrás; la otra, a ${Math.round(medidas[2])} mm de la del tubo de adelante y a ${Math.round(medidas[3])} mm de la del tubo de atrás.`,
        medidas,
      });
    });

    // 2. Parte corta: en cada travesaño de arriba de la parte corta, dos plaquitas a los lados; las medidas son a los tubos largos
    const largas = d.piezas.filter(p => esTubo(p) && /^Brazo: barra larga/.test(p.nombre));
    if (largas.length === 2) {
      const izqX = Math.min(...largas.map(p => p.pos[0]));
      const derX = Math.max(...largas.map(p => p.pos[0] + p.dim[0]));
      const travBrazo = d.piezas.filter(p => esTubo(p) && /^Brazo: (travesaño|barra ancha de arriba)/.test(p.nombre));
      travBrazo.forEach(t => {
        const ps = orejas.filter(p => esTope(p) && p.pos[1] < 0 && (
          Math.abs(p.pos[1] - (t.pos[1] + t.dim[1])) < 0.5 || Math.abs(p.pos[1] + p.dim[1] - t.pos[1]) < 0.5))
          .sort((a, b) => a.pos[0] - b.pos[0]);
        if (ps.length === 0) return;
        const lado = ps[0].pos[1] > t.pos[1] ? "del lado del escritorio" : "del lado de la punta";
        const medidas = ps.map(p => [centroX(p) - izqX, derX - centroX(p)]).reduce((a, b) => a.concat(b), []);
        salida.push({
          texto: `${parte(lindo(t.nombre))}, ${lado}, al ras de arriba: una plaquita queda a ${Math.round(medidas[0])} mm de la cara de afuera del tubo largo de la izquierda y a ${Math.round(medidas[1])} mm del de la derecha; la otra, a ${Math.round(medidas[2])} mm del de la izquierda y a ${Math.round(medidas[3])} mm del de la derecha.`,
          medidas,
        });
      });
    }

    // 3. Repisa: las 2 que van aparte, en la cara de adentro de cada soporte, al ras de arriba
    const soportes = d.piezas.filter(p => esTubo(p) && /^Brazo: soporte de la repisa/.test(p.nombre));
    const repisa = orejas.filter(p => !esTope(p) && p.pos[1] < 0);
    if (repisa.length) {
      const medidas = [];
      soportes.forEach(s => {
        const p = repisa.find(q => Math.abs(q.pos[0] - (s.pos[0] + s.dim[0])) < 0.5 || Math.abs(q.pos[0] + q.dim[0] - s.pos[0]) < 0.5);
        if (p) medidas.push(centroY(p) - s.pos[1]);   // desde el extremo de adelante del soporte
      });
      salida.push({
        texto: `Repisa (son 2, van aparte): en la cara de adentro de cada soporte de la repisa, al ras de arriba. ${medidas.every(m => Math.round(m) === Math.round(medidas[0]))
          ? `Su centro queda a ${Math.round(medidas[0])} mm del extremo que toca la pata, en cada soporte.`
          : `Su centro queda a ${medidas.map(m => Math.round(m)).join(" mm y a ")} mm del extremo que toca la pata, en cada soporte.`}`,
        medidas,
      });
    }
    return salida;
  }

  // ---------- Dibujos (SVG propio, líneas simples) ----------
  const NS = 'xmlns="http://www.w3.org/2000/svg"';
  const svg = (vb, cuerpo, etiqueta) =>
    `<svg ${NS} viewBox="${vb.map(n => Math.round(n * 10) / 10).join(" ")}" role="img" aria-label="${esc(etiqueta)}">${cuerpo}</svg>`;

  function svgPlaca(rects) {
    const L = PLACA.largo, A = PLACA.ancho, fs = 100;
    let g = `<rect x="0" y="0" width="${L}" height="${A}" class="placa"/>`;
    for (const r of rects) {
      const yS = A - (r.y + r.h);            // la placa se dibuja con la base abajo
      const cx = r.x + r.w / 2, cy = yS + r.h / 2;
      const letra = Math.min(fs, r.w / 8.5, r.h * 0.8);
      g += `<rect x="${r.x}" y="${yS}" width="${r.w}" height="${r.h}" class="corte${r.fuera ? " fuera" : ""}"/>`;
      if (r.h < 250) {
        g += `<text x="${cx}" y="${cy + letra * 0.35}" font-size="${Math.min(letra, r.w / 6)}" text-anchor="middle" class="txt">${esc(r.corto)}</text>`;
        continue;
      }
      g += `<text x="${cx}" y="${cy - fs * 0.15}" font-size="${letra}" text-anchor="middle" class="txt">${esc(r.corto)}</text>`;
      g += `<text x="${cx}" y="${cy + fs * 0.95}" font-size="${letra}" text-anchor="middle" class="txt">${cmTxt(r.w)} × ${cmTxt(r.h)} cm</text>`;
    }
    return svg([0, 0, L, A], g, "Dibujo del corte sobre la placa");
  }

  const VISTAS = [
    { id: "frente", titulo: "De frente", h: 0, v: 2 },
    { id: "costado", titulo: "De costado", h: 1, v: 2 },
    { id: "arriba", titulo: "Desde arriba (adelante abajo)", h: 0, v: 1 },
  ];

  function svgVista(piezas, letras, vista) {
    const cajas = piezas.map(p => ({ p, x: p.pos[vista.h], w: p.dim[vista.h], y: p.pos[vista.v], h: p.dim[vista.v] }));
    if (vista.id === "arriba") cajas.sort((a, b) => a.p.pos[2] - b.p.pos[2]);
    const x0 = Math.min(...cajas.map(c => c.x)), x1 = Math.max(...cajas.map(c => c.x + c.w));
    const y0 = Math.min(...cajas.map(c => c.y)), y1 = Math.max(...cajas.map(c => c.y + c.h));
    const m = 120, fs = Math.max(70, (x1 - x0) / 34), fc = Math.max(60, fs * 0.85);
    let g = "";
    // Una diagonal vista de frente a su X es una barra inclinada, no la caja que la encierra
    const inclinada = c => c.p.diagonal && c.p.puntos[0][vista.h] !== c.p.puntos[1][vista.h] && c.p.puntos[0][vista.v] !== c.p.puntos[1][vista.v];
    for (const c of cajas) {
      if (inclinada(c)) {
        const [a, b] = c.p.puntos.map(q => [q[vista.h], -q[vista.v]]);
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * c.p.grosor / 2, ny = (b[0] - a[0]) / l * c.p.grosor / 2;
        g += `<polygon class="tubo" points="${[[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]
          .map(q => q.map(Math.round).join(",")).join(" ")}"/>`;
      } else g += `<rect x="${c.x}" y="${-(c.y + c.h)}" width="${c.w}" height="${c.h}" class="${esTubo(c.p) ? "tubo" : "plaquita"}"/>`;
    }
    // Las letras van FUERA del dibujo (arriba o a la derecha) y una línea guía lleva a cada tubo
    const arribaDe = -Math.max(...cajas.map(c => c.y + c.h)), derechaDe = x1;
    const marcas = [];
    for (const c of cajas.filter(k => letras[k.p.nombre] && !(vista.sinLetra || []).includes(k.p))) {
      const letra = letras[c.p.nombre];
      let punto, lado;
      if (inclinada(c)) {
        const q = c.p.puntos[0].map((v, i) => v + (c.p.puntos[1][i] - v) * 0.3);
        punto = [q[vista.h], -q[vista.v]]; lado = "der";
      } else if (c.w >= c.h) {
        punto = [c.x + c.w - Math.min(c.w * 0.3, 90), -(c.y + c.h / 2)]; lado = "der";
      } else {
        punto = [c.x + c.w / 2, -(c.y + c.h) + Math.min(c.h * 0.3, 90)]; lado = "arr";
      }
      if (marcas.some(o => o.letra === letra && Math.hypot(o.punto[0] - punto[0], o.punto[1] - punto[1]) < 1)) continue;   // un tubo igual justo detrás
      marcas.push({ letra, punto, lado });
    }
    const paso = fs * 1.6, puestas = [];
    for (const [lado, eje] of [["arr", 0], ["der", 1]]) {
      let previo = -Infinity;
      marcas.filter(m => m.lado === lado).sort((a, b) => a.punto[eje] - b.punto[eje]).forEach(m => {
        previo = Math.max(m.punto[eje], previo + paso);
        const en = lado === "arr" ? [previo, arribaDe - fs * 1.8] : [derechaDe + fs * 1.8, previo];
        puestas.push(en);
        g += `<path d="M${m.punto[0]} ${m.punto[1]}L${en[0]} ${en[1]}" fill="none" stroke="#56656b" stroke-width="${fs * 0.07}"/>`;
        g += `<circle class="punto" cx="${m.punto[0]}" cy="${m.punto[1]}" r="${fs * 0.13}" fill="#56656b"/>`;
        g += `<circle cx="${en[0]}" cy="${en[1]}" r="${fs * 0.62}" class="marca"/>`;
        g += `<text x="${en[0]}" y="${en[1] + fs * 0.34}" font-size="${fs}" class="letra">${m.letra}</text>`;
      });
    }
    // Cotas en mm: la horizontal bajo el dibujo, la vertical a la izquierda; fuera del dibujo, sin encimarse con las letras
    const NOMBRE_EJE = ["ancho", "fondo", "alto"];           // eje 0 = x, 1 = y, 2 = z
    const cotaH = x1 - x0, cotaV = y1 - y0;
    const lineaH = -y0 + 70, baseH = lineaH + 20 + fc * 0.8;
    const lineaV = x0 - 70, baseV = x0 - 125;
    g += `<path d="M${x0} ${lineaH}H${x1} M${x0} ${lineaH - 20}V${lineaH + 20} M${x1} ${lineaH - 20}V${lineaH + 20}" class="cota"/>`;
    g += `<text x="${(x0 + x1) / 2}" y="${baseH}" font-size="${fc}" class="cota-txt" text-anchor="middle">${NOMBRE_EJE[vista.h]} ${Math.round(cotaH)} mm</text>`;
    g += `<path d="M${lineaV} ${-y1}V${-y0} M${lineaV - 20} ${-y1}H${lineaV + 20} M${lineaV - 20} ${-y0}H${lineaV + 20}" class="cota"/>`;
    const cyV = -(y0 + y1) / 2;
    g += `<text x="${baseV}" y="${cyV}" font-size="${fc}" class="cota-txt" text-anchor="middle" transform="rotate(-90 ${baseV} ${cyV})">${NOMBRE_EJE[vista.v]} ${Math.round(cotaV)} mm</text>`;
    const izq = m + fc * 1.6 + 40, abajo = m + fc * 1.8 + 40;
    const cajaX1 = Math.max(x1 + m, ...puestas.map(q => q[0] + fs)), cajaY0 = Math.min(-y1 - m, ...puestas.map(q => q[1] - fs));
    const cajaY1 = Math.max(-y0 + abajo, ...puestas.map(q => q[1] + fs));
    // Un marco angosto no se estira a todo el ancho: se le da aire a los lados para que sus letras midan como las demás
    const anchoVb = cajaX1 - x0 + izq, aire = Math.max(0, 2000 - anchoVb) / 2;
    return svg([x0 - izq - aire, cajaY0, anchoVb + aire * 2, cajaY1 - cajaY0], g, vista.titulo);
  }

  // Medidas de un marco (solo tubos y plaquitas de esa parte)
  function medidasMarco(piezas, e) {
    const cajas = piezas.map(p => ({ x: p.pos[0], w: p.dim[0], y: p.pos[1], h: p.dim[1], z: p.pos[2], k: p.dim[2] }));
    const ancho = Math.max(...cajas.map(c => c.x + c.w)) - Math.min(...cajas.map(c => c.x));
    const fondo = Math.max(...cajas.map(c => c.y + c.h)) - Math.min(...cajas.map(c => c.y));
    const alto = Math.max(...cajas.map(c => c.z + c.k)) - Math.min(...cajas.map(c => c.z));
    // Cada barra acostada que no es del marco de arriba, con la altura de su cara de abajo medida desde la punta
    // de abajo de la pata (el tubo nace sobre la pata regulable)
    const bajos = piezas.filter(p => esTubo(p) && !p.diagonal && p.pos[2] < 500 && p.dim[2] <= Math.max(p.dim[0], p.dim[1]))
      .map(p => ({ nombre: p.nombre, alto: Math.round(p.pos[2] - motor().BASE_TUBO) }));
    const trav = piezas.filter(p => esTubo(p) && /travesaño|^Costado .*barra de arriba|barra ancha de arriba/i.test(p.nombre) && !/inferior/i.test(p.nombre));
    const ejeX = trav.every(p => p.dim[1] > p.dim[0]);      // los travesaños corren hacia el fondo: se separan de lado a lado
    const vals = [...new Set(trav.map(p => Math.round(ejeX ? p.pos[0] : p.pos[1])))].sort((a, b) => a - b);
    const huecos = vals.slice(1).map((v, i) => v - vals[i] - e);
    return { ancho, fondo, alto, bajos, huecos };
  }

  // Perfil de la bandeja (chapa de 1,5 mm): labio 40, fondo 150, pared 80, pestaña 40
  function svgBandeja() {
    const pts = "0,-40 0,0 150,0 150,-80 190,-80";
    const g = `<polyline points="${pts}" class="chapa"/>`
      + `<text x="-14" y="-20" font-size="13" class="txt" text-anchor="end">labio 40</text>`
      + `<text x="75" y="16" font-size="13" class="txt" text-anchor="middle">fondo 150</text>`
      + `<text x="156" y="-44" font-size="13" class="txt">pared 80</text>`
      + `<text x="170" y="-88" font-size="13" class="txt" text-anchor="middle">pestaña 40</text>`
      + `<text x="95" y="38" font-size="13" class="txt" text-anchor="middle">desarrollo de la chapa: 310 mm</text>`;
    return svg([-70, -110, 290, 170], g, "Perfil de la bandeja de cables");
  }

  // Tapa ya unida con los agujeros para cables (vista desde arriba, adelante abajo)
  function svgTapaUnida(ags) {
    const cajas = [ags.tapaP];
    if (ags.tapaC) cajas.push(ags.tapaC);
    const x0 = Math.min(...cajas.map(p => p.pos[0])), x1 = Math.max(...cajas.map(p => p.pos[0] + p.dim[0]));
    const y0 = Math.min(...cajas.map(p => p.pos[1])), y1 = Math.max(...cajas.map(p => p.pos[1] + p.dim[1]));
    let g = "";
    for (const p of cajas) {
      g += `<rect x="${p.pos[0]}" y="${-(p.pos[1] + p.dim[1])}" width="${p.dim[0]}" height="${p.dim[1]}" class="tapa"/>`;
    }
    ags.todos.forEach(h => {
      g += `<circle cx="${h.x}" cy="${-h.y}" r="${h.diametro / 2}" class="${h.diametro >= 20 ? "agujero" : "chico"}"/>`;
    });
    ags.agujeros.forEach((h, i) => {
      g += `<text x="${h.x}" y="${-h.y + 22}" font-size="70" class="letra">${i + 1}</text>`;
    });
    g += `<text x="${x0 + 20}" y="${-y1 + 80}" font-size="60" class="txt">atrás</text>`;
    g += `<text x="${x0 + 20}" y="${-y0 - 40}" font-size="60" class="txt">adelante</text>`;
    return svg([x0 - 150, -y1 - 150, x1 - x0 + 300, y1 - y0 + 300], g, "Tapa unida con los agujeros de los cables");
  }

  // Iconos de los renglones: líneas simples de 64 × 64
  const ico = cuerpo => `<svg ${NS} viewBox="0 0 64 64" class="icono" aria-hidden="true">${cuerpo}</svg>`;
  const ICONOS = {
    placa: ico('<rect x="6" y="12" width="52" height="40"/><path d="M10 22h44M10 32h44M10 42h44" class="fino"/>'),
    aglomerado: ico('<rect x="6" y="12" width="52" height="40"/><path d="M12 18l5 5M24 18l5 5M36 18l5 5M12 30l5 5M24 30l5 5M36 30l5 5M12 42l5 5M24 42l5 5M36 42l5 5" class="fino"/>'),
    canto: ico('<rect x="6" y="26" width="52" height="12"/><circle cx="14" cy="32" r="5" class="fino"/>'),
    tornillo: ico('<rect x="4" y="27" width="12" height="10"/><path d="M16 32h42M22 27v10M30 27v10M38 27v10M46 27v10" class="fino"/>'),
    tuerca: ico('<polygon points="32,8 52,20 52,44 32,56 12,44 12,20"/><circle cx="32" cy="32" r="8"/>'),
    perno: ico('<polygon points="4,24 14,18 14,46 4,40"/><rect x="14" y="28" width="46" height="8"/><path d="M24 28v8M34 28v8M44 28v8" class="fino"/>'),
    tapon: ico('<rect x="12" y="20" width="40" height="24" rx="4"/><circle cx="32" cy="32" r="6"/>'),
    cola: ico('<rect x="20" y="22" width="24" height="34" rx="3"/><rect x="27" y="10" width="10" height="12"/><path d="M20 34h24" class="fino"/>'),
    pata: ico('<rect x="26" y="6" width="12" height="38"/><rect x="16" y="46" width="32" height="8"/><path d="M26 16h12" class="fino"/>'),
    pintura: ico('<rect x="18" y="22" width="28" height="34" rx="3"/><ellipse cx="32" cy="22" rx="14" ry="4"/><path d="M46 32l8-14" class="fino"/>'),
    regleta: ico('<rect x="6" y="24" width="52" height="16"/><path d="M12 28h5M20 28h5M28 28h5M36 28h5M44 28h5M52 28h2" class="fino"/>'),
    base: ico('<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="8" class="fino"/>'),
    barra: ico('<rect x="4" y="27" width="56" height="10"/><path d="M4 27l-2 10 2 10M60 27l2 10-2 10" class="fino"/>'),
    plaquita: ico('<rect x="16" y="16" width="32" height="32"/><circle cx="32" cy="32" r="5" class="fino"/>'),
    soldadura: ico('<path d="M6 46l10-14 10 14 10-14 10 14 10-14 10 14" class="fino"/><path d="M10 54h44" class="fino"/>'),
    bandeja: ico('<polyline points="10,16 10,50 48,50 48,34 56,34"/>'),
    lija: ico('<rect x="10" y="16" width="44" height="32"/><path d="M16 24h2M26 24h2M36 24h2M46 24h2M16 34h2M26 34h2M36 34h2M46 34h2M16 42h2M26 42h2M36 42h2M46 42h2" class="fino"/>'),
    trapo: ico('<path d="M10 20c8 8 4 16 12 20s12-6 20 0 6-10 12-14" class="fino"/><rect x="10" y="16" width="44" height="32" class="fino"/>'),
    cinta: ico('<circle cx="22" cy="32" r="14"/><circle cx="22" cy="32" r="5" class="fino"/><path d="M36 32h18" class="fino"/>'),
    broca: ico('<rect x="28" y="6" width="8" height="40"/><path d="M28 46l4 12 4-12" class="fino"/>'),
    lapiz: ico('<path d="M10 54l4-14 26-26 10 10-26 26z"/><path d="M40 16l8 8" class="fino"/>'),
    metro: ico('<rect x="6" y="24" width="52" height="16"/><path d="M12 24v6M18 24v4M24 24v6M30 24v4M36 24v6M42 24v4M48 24v6" class="fino"/>'),
    nivel: ico('<rect x="6" y="22" width="52" height="20"/><circle cx="32" cy="32" r="5"/>'),
    taladro: ico('<path d="M8 16h32v14H26l4 24H16l-3-24H8z"/><rect x="40" y="19" width="6" height="8"/><path d="M46 23h14" class="fino"/>'),
    allen: ico('<path d="M10 10h8v36h36v8H10z"/>'),
    brocha: ico('<rect x="27" y="4" width="10" height="24" rx="4"/><rect x="18" y="28" width="28" height="8"/><path d="M19 36l2 22h22l2-22"/><path d="M27 40v14M32 40v14M37 40v14" class="fino"/>'),
    lentes: ico('<rect x="6" y="24" width="22" height="16" rx="6"/><rect x="36" y="24" width="22" height="16" rx="6"/><path d="M28 30q4-4 8 0"/>'),
    manta: ico('<path d="M8 20h36l12 28H20z"/><path d="M14 34h36M26 20l12 28" class="fino"/>'),
    llave: ico('<circle cx="20" cy="26" r="10"/><path d="M26 32l24 22M44 50l6-4" class="fino"/>'),
  };

  // ---------- Las tres hojas ----------
  function hojas(receta, metal, dEntrada) {
    const d = dEntrada || motor().despiece(receta);
    const c = d.compras;
    const color = receta.material.color;
    const doble = d.espesorTapa === 36;
    const cortaSi = Boolean(receta.brazo);
    const letras = letrasDeTubos(d);
    const R = (codigo, datos) => (c[codigo] === undefined ? null : { codigo, cantidad: c[codigo], ...datos });
    const sinNulos = lista => lista.filter(Boolean);
    const cantoTapaCm = doble ? 4.5 : 2.2;
    const ags = agujerosDe(d);
    const plano = planoPlaca(d, "visible");
    const planoAbajo = doble ? planoPlaca(d, "oculta") : null;
    const cortes = cortesDe(d, color);
    const orejas = d.piezas.filter(esPlaquita);
    const bandeja = d.bandeja;
    const conX = d.estilo === "x";
    const de = re => d.piezas.filter(p => re.test(p.nombre)).map(p => p.nombre);
    const hayExtra = k => d.piezas.some(p => p.extra === k);

    // ----- 1. Maderera -----
    const madRen = sinNulos([
      { id: "mad-melamina", codigo: "MELAMINA", nombre: `Placa de melamina de 18 mm, color ${color}`, cantidad: 1,
        unidad: "placa entera (2,60 × 1,83 m)",
        paraQue: "Es la cara que se ve: la tapa y la parte corta, con el color que elegiste. La melamina es madera con una capa de color.",
        comoPedirlo: "Pide la placa entera y que te corten las piezas de la tabla de cortes.", dibujo: ICONOS.placa, piezas: [] },
      doble ? { id: "mad-aglo", codigo: "AGLOMERADO", nombre: "Placa de aglomerado crudo de 18 mm", cantidad: 1,
        unidad: "placa entera (2,60 × 1,83 m)",
        paraQue: "Es la capa de abajo, la que no se ve. El aglomerado es madera prensada sin color.",
        comoPedirlo: "Pide la placa entera y que te corten las piezas de la tabla de cortes.", dibujo: ICONOS.aglomerado, piezas: [] } : null,
      { id: "mad-canto-tapa", codigo: "H-09", nombre: `Cinta de PVC de 2 mm para el borde de la tapa, ${coma(cantoTapaCm)} cm de ancho`,
        cantidad: metrosDeCanto(d.cantos.tapa), unidad: "metros",
        paraQue: `El tapacanto es la cinta que tapa el borde de la tabla. Va en el borde de la tapa${doble ? ", ya con las dos capas unidas" : ""}.`,
        comoPedirlo: `Pídela del color ${color} (igual que la placa). Va en los 4 bordes de cada tapa. Se compra por metro.`, dibujo: ICONOS.canto, piezas: [] },
      cortaSi ? { id: "mad-canto-repisa", codigo: "H-09", nombre: "Cinta de PVC de 2 mm para el borde de la repisa, 2,2 cm de ancho",
        cantidad: metrosDeCanto(d.cantos.repisa), unidad: "metros",
        paraQue: "Es el borde de la repisa de la parte corta.",
        comoPedirlo: `Del color ${color} (igual que la placa). Va en los 4 bordes.`, dibujo: ICONOS.canto, piezas: [] } : null,
      d.cantos.extras ? { id: "mad-canto-extras", codigo: "H-09", nombre: "Cinta de PVC de 2 mm para las tablas de los extras, 2,2 cm de ancho",
        cantidad: metrosDeCanto(d.cantos.extras), unidad: "metros",
        paraQue: `Es el borde de las tablas chicas: ${[["estante", "el estante de la CPU"], ["elevador", "el elevador de monitores"], ["repisaPared", "la repisa de pared"]].filter(([k]) => hayExtra(k)).map(e => e[1]).join(", ")}.`,
        comoPedirlo: `Del color ${color} (igual que la placa). Va en los 4 bordes de cada tabla chica.`, dibujo: ICONOS.canto, piezas: [] } : null,
      R("H-04", { id: "mad-tornillos", nombre: "Tornillo para aglomerado de 4 × 30 mm", unidad: "tornillos",
        paraQue: "Une las dos capas de la tapa: se atornilla desde la cara de abajo, que no se ve, con cola de carpintero (la cola para madera) entre las dos capas.",
        comoPedirlo: "Pídelo de cabeza cónica (fresada), que queda al ras de la madera. Si la maderera no los pone, se compran en la ferretería.", dibujo: ICONOS.tornillo, piezas: [] }),
      doble ? { id: "mad-cola", codigo: null, nombre: "Cola de carpintero (cola blanca para madera)", cantidad: 1, unidad: "frasco",
        paraQue: "Pega las dos capas de la tapa antes de atornillarlas. Va entre la capa de color y la de abajo.",
        comoPedirlo: "Pregunta si la ponen ellos. Si la compras tú, pide medio kilo.", dibujo: ICONOS.cola, piezas: [] } : null,
    ]);
    const maderera = {
      id: "maderera",
      titulo: "Maderera: tablas cortadas a medida",
      frase: doble
        ? "Quiero estas tablas cortadas a medida. Las dos capas de cada tapa van pegadas y atornilladas una sobre otra, y después el canto (la cinta que tapa el borde)."
        : "Quiero estas tablas cortadas a medida, y la cinta para el borde.",
      grupos: [{ renglones: madRen }],
      secciones: [
        { tipo: "tabla", id: "cortes", titulo: "Tabla de cortes (en cm)",
          cabeza: ["Tabla", "Largo × ancho (cm)", "Material", "Cuántas"],
          filas: cortes.map(t => [t.pieza + (t.veta ? " (con la veta, las líneas de la madera, a lo largo)" : ""), `${cmTxt(t.largo)} × ${cmTxt(t.ancho)}`, t.material, String(t.cantidad)]) },
        { tipo: "placas", id: "placas", titulo: "Cómo cortar cada placa",
          figuras: [{ titulo: doble ? "Placa 1: melamina (la que se ve)" : "Placa: melamina",
              svg: svgPlaca(plano),
              notas: ["Cada tabla lleva su nombre y su medida (las muy angostas, solo el nombre: la medida está en la tabla de cortes). La maderera puede acomodarlas de otra forma: lo que no cambia son las medidas y que ninguna se gire."] }]
            .concat(doble ? [{ titulo: "Placa 2: aglomerado (la de abajo)", svg: svgPlaca(planoAbajo),
              notas: ["Estas son las tablas que van debajo, sin color."] }] : []) },
        { tipo: "lista", id: "pasos-madera", titulo: "Pasos en la maderera", ordenada: true,
          items: sinNulos([
            doble ? "Pide que unan las dos capas: cola de carpintero entre ellas y los tornillos 4 × 30 desde la cara de abajo." : null,
            "Después de unirlas, que peguen el tapacanto en el borde: la cinta va al final, cuando la tapa ya está entera.",
            "Pide que hagan los agujeros de los cables con sierra de copa de 6 cm, en las medidas del dibujo de abajo.",
          ]) },
        { tipo: "tapaUnida", id: "agujeros", titulo: "Agujeros para los cables (tapa ya unida)",
          svg: svgTapaUnida({ ...ags, todos: d.perforaciones.filter(h => h.diametro >= 20) }),
          lineas: sinNulos([
            "Mira cada tapa desde arriba, con la cara de color hacia ti" + (cortaSi ? ". La grande, con el borde de adelante (el de la silla) hacia tu cuerpo; la corta, con la punta (el lado angosto que queda lejos del escritorio) hacia tu cuerpo." : " y el borde de adelante (el de la silla) hacia tu cuerpo."),
            ...ags.agujeros.map((h, i) => {
              const donde = h.parte === "principal" ? "tapa principal" : "parte corta";
              const atras = h.parte === "principal" ? "del borde de atrás" : "del borde de la punta, el que tienes delante";
              return `Agujero ${i + 1} (${donde}, de ${cmCm(h.diametro)} de diámetro): a ${cmCm(h.desdeIzq)} del borde izquierdo y a ${cmCm(h.desdeAtras)} ${atras}.`;
            }),
            ags.chicos.length ? "Los agujeros chicos de abajo no se hacen aquí: se marcan después, con el marco puesto." : null,
          ]) },
      ],
    };

    // ----- 2. Ferretería -----
    // Superficie por fuera de los tubos y las dos caras de la bandeja, en metros cuadrados
    const PERIMETRO = { "40x40": 0.16, "80x40": 0.24, "20x20": 0.08 };
    const metrosPintura = Math.ceil(Object.entries(d.tubos || { "40x40": { metros: d.metrosTubo } }).reduce((a, [k, t]) => a + t.metros * PERIMETRO[k], 0)
      + d.piezas.filter(p => /^Bandeja/.test(p.nombre)).reduce((a, p) => a + p.dim[0] / 1000 * 0.62, 0));
    const herr = [
      { id: "her-destornillador", nombre: "Destornillador de estrella (o punta para taladro)", cantidad: 1, unidad: "destornillador", paraQue: "Para apretar los tornillos que sujetan la tapa y las tablas.", comoPedirlo: "Pide un destornillador de estrella (PH2); lleva un tornillo para probar que calce.", dibujo: ICONOS.llave, codigo: null, piezas: [] },
      { id: "her-taladro", nombre: "Taladro", cantidad: 1, unidad: "taladro", paraQue: "Para hacer los agujeros guía de la madera, donde entran los tornillos.", comoPedirlo: "No hace falta comprarlo: mejor si alguien te lo presta.", dibujo: ICONOS.taladro, codigo: null, piezas: [] },
      { id: "her-broca-3", nombre: "Broca de 3 mm para madera", cantidad: 1, unidad: "broca", paraQue: "Para hacer la guía (un agujero fino) antes de meter cada tornillo de la tapa, así la madera no se raja. Se hacen después, con el marco puesto, no en la maderera.", comoPedirlo: "Pide una broca fina de 3 mm para madera. Si alguien te la presta, mejor.", dibujo: ICONOS.broca, codigo: null, piezas: [] },
      c["E-02"] || c["R-02"] ? { id: "her-broca-25", nombre: "Broca de 2,5 mm para madera", cantidad: 1, unidad: "broca", paraQue: "Para la guía de los tornillos cortos del elevador o de la repisa de pared.", comoPedirlo: "Pide una broca de 2,5 mm. Pruébala antes en un pedazo sobrante.", dibujo: ICONOS.broca, codigo: null, piezas: [] } : null,
      c["R-03"] ? { id: "her-broca-pared", nombre: "Broca de 8 mm para pared", cantidad: 1, unidad: "broca", paraQue: "Para el taco de 8 × 40 de la repisa de pared.", comoPedirlo: "Pide «de 8 para pared».", dibujo: ICONOS.broca, codigo: null, piezas: [] } : null,
      c["R-03"] ? { id: "her-broca-pared-3", nombre: "Broca de 3 mm para pared", cantidad: 1, unidad: "broca", paraQue: "Para el agujero de prueba que muestra de qué es tu pared.", comoPedirlo: "Pide «de 3 para pared». Lo tapa la escuadra.", dibujo: ICONOS.broca, codigo: null, piezas: [] } : null,
      { id: "her-lija", nombre: "Lija fina para metal", cantidad: 1, unidad: "hoja", paraQue: "Para pasar por el metal antes de pintar.", comoPedirlo: "Pide lija para metal, grano 180 o 220 (el número viene atrás de la hoja).", dibujo: ICONOS.lija, codigo: null, piezas: [] },
      { id: "her-brocha", nombre: "Brocha", cantidad: 1, unidad: "brocha", paraQue: "Para pintar el marco.", comoPedirlo: "Pide una brocha para esmalte, de unos 5 cm de ancho.", dibujo: ICONOS.brocha, codigo: null, piezas: [] },
      { id: "her-diluyente", nombre: "Diluyente para pintura (aguarrás)", cantidad: 1, unidad: "frasco", paraQue: "Para lavar la brocha entre una capa de pintura y la otra. Si se seca, ya no sirve.", comoPedirlo: "Muestra tu lata de pintura y pide el diluyente que le corresponde.", dibujo: ICONOS.cola, codigo: null, piezas: [] },
      { id: "her-guantes", nombre: "Guantes y lentes de protección", cantidad: 1, unidad: "juego", paraQue: "Para cuidarte las manos y los ojos al lijar, pintar y agujerear.", comoPedirlo: "Pide guantes de trabajo y lentes transparentes.", dibujo: ICONOS.lentes, codigo: null, piezas: [] },
      { id: "her-manta", nombre: "Manta", cantidad: 1, unidad: "manta", paraQue: "Para apoyar la tapa en el piso sin rayarla.", comoPedirlo: "No la compres: usa una de tu casa.", dibujo: ICONOS.manta, codigo: null, piezas: [] },
      { id: "her-cartones", nombre: "Cartones o diarios viejos", cantidad: 1, unidad: "montón", paraQue: "Para poner debajo del marco al pintar. Van aparte de la manta, porque se manchan.", comoPedirlo: "No los compres: junta cajas viejas.", dibujo: ICONOS.manta, codigo: null, piezas: [] },
      { id: "her-trapo", nombre: "Trapo", cantidad: 1, unidad: "trapo", paraQue: "Para limpiar el polvo del metal antes de pintar.", comoPedirlo: "Cualquier trapo viejo.", dibujo: ICONOS.trapo, codigo: null, piezas: [] },
      c["H-32"] ? { id: "her-alcohol", nombre: "Alcohol", cantidad: 1, unidad: "frasco", paraQue: "Para limpiar la tabla antes de pegar las bases de los cables.", comoPedirlo: "El de farmacia; seguro ya tienes en casa.", dibujo: ICONOS.cola, codigo: null, piezas: [] } : null,
      { id: "her-cinta", nombre: "Cinta de papel", cantidad: 1, unidad: "rollo", paraQue: "Para tapar lo que no se pinta.", comoPedirlo: "Si alguien te la presta, mejor.", dibujo: ICONOS.cinta, codigo: null, piezas: [] },
      { id: "her-lapiz", nombre: "Lápiz", cantidad: 1, unidad: "lápiz", paraQue: "Para marcar las medidas.", comoPedirlo: "Cualquiera.", dibujo: ICONOS.lapiz, codigo: null, piezas: [] },
      { id: "her-metro", nombre: "Metro", cantidad: 1, unidad: "metro", paraQue: "Para medir.", comoPedirlo: "Si alguien te lo presta, mejor.", dibujo: ICONOS.metro, codigo: null, piezas: [] },
      { id: "her-nivel", nombre: "Nivel chico", cantidad: 1, unidad: "nivel", paraQue: "Para ver que la tapa quede pareja.", comoPedirlo: "Si alguien te lo presta, mejor.", dibujo: ICONOS.nivel, codigo: null, piezas: [] },
      cortaSi ? { id: "her-llaves-13", nombre: "Llave de 13 mm", cantidad: 2, unidad: "llaves", paraQue: "Para apretar los dos pernos grandes que unen las dos partes (tuerca y tornillo M8).", comoPedirlo: "Si alguien te las presta, mejor.", dibujo: ICONOS.llave, codigo: null, piezas: [] } : null,
    ].filter(Boolean);
    const patasMain = d.patas ? d.patas.marco : d.piezas.filter(p => /^Pata /.test(p.nombre)).length;
    const patasCorta = d.patas ? d.patas.corta : d.piezas.filter(p => /^Brazo: pata/.test(p.nombre)).length;
    const extrasFerre = sinNulos([
      R("T-25", { id: "fer-tapon-ancho", nombre: "Tapón plástico para tubo de 80 × 40, pared 2 mm", unidad: "tapones",
        paraQue: "Van en las dos puntas de la barra de arriba de cada marco de los costados.",
        comoPedirlo: "Pide «80 × 40, pared 2». Si usas el tubo de 40 × 40, no hacen falta: son más tapones de 40 × 40.", dibujo: ICONOS.tapon, piezas: [] }),
      R("T-22", { id: "fer-tapon-chico", nombre: "Tapón plástico para tubo de 20 × 20, pared 1,6 mm", unidad: "tapones",
        paraQue: "Van en las puntas abiertas de las barras delgadas.", comoPedirlo: "Pide «20 × 20, pared 1,6».", dibujo: ICONOS.tapon, piezas: [] }),
      R("E-01", { id: "fer-escuadrita", nombre: "Escuadra chica de metal de 25 × 25 mm", unidad: "escuadras",
        paraQue: "Sujetan las tablas del elevador de monitores entre sí. Ningún tornillo atraviesa la cara que se ve.",
        comoPedirlo: "Pide escuadras chicas con 2 agujeros por lado.", dibujo: ICONOS.plaquita, piezas: de(/^Elevador: escuadra/) }),
      R("E-02", { id: "fer-tornillo-14", nombre: "Tornillo para madera de 3,5 × 14 mm", unidad: "tornillos",
        paraQue: "Para las escuadras del elevador. Es corto a propósito: la tabla tiene 18 mm y no la atraviesa.",
        comoPedirlo: "Pide de 14 mm, no más largos.", dibujo: ICONOS.tornillo, piezas: [] }),
      R("E-03", { id: "fer-fieltro", nombre: "Topes de fieltro autoadhesivos", unidad: "topes",
        paraQue: "Van debajo de los 4 apoyos del elevador, 2 en cada uno, para que no raye la tapa ni resbale.", comoPedirlo: "Pide fieltros para patas de muebles.", dibujo: ICONOS.base, piezas: [] }),
      R("R-01", { id: "fer-escuadra-repisa", nombre: "Escuadra para repisa de 15 × 16 cm", unidad: "escuadras",
        paraQue: "Sostienen la repisa de pared.", comoPedirlo: "Pide escuadras para repisa que aguanten unos 15 kg cada una (supuesto).", dibujo: ICONOS.plaquita, piezas: de(/^Repisa de pared: escuadra/) }),
      R("R-02", { id: "fer-tornillo-escuadra", nombre: "Tornillo para madera de 4 × 16 mm", unidad: "tornillos",
        paraQue: "Unen la repisa a sus escuadras desde abajo, sin atravesarla.", comoPedirlo: "Pide de 16 mm, no más largos.", dibujo: ICONOS.tornillo, piezas: [] }),
      R("R-03", { id: "fer-tarugo", nombre: "Tarugo (taco) de 8 × 40 mm con su tornillo", unidad: "juegos",
        paraQue: "Sujetan las escuadras a la pared.", comoPedirlo: "Primero mira de qué es tu pared (ladrillo, cemento, placa de yeso o adobe): para placa de yeso se usa taco mariposa, y en adobe no conviene colgarla.", dibujo: ICONOS.tornillo, piezas: [] }),
      R("L-01", { id: "fer-led", nombre: "Tira de luz LED de 12 voltios, luz cálida", unidad: "metros",
        paraQue: "Alumbra suave la pared de atrás.", comoPedirlo: "Se compra en una tienda de electrónica o de iluminación. Pide que sea autoadhesiva, de no más de 10 vatios por metro, cortada a esta medida y con el cable y el conector ya soldados.", dibujo: ICONOS.regleta, piezas: de(/^Luz LED/) }),
      d.led ? R("L-02", { id: "fer-led-fuente", nombre: `Fuente de 12 V y ${coma(d.led.amperios)} A, con interruptor`, unidad: "fuente",
        paraQue: "Da corriente a la tira de luz; se enchufa en la regleta.", comoPedirlo: "Cómprala junto con la tira y pide que la enchufen ahí mismo, para ver que prende.", dibujo: ICONOS.regleta, piezas: [] }) : null,
    ]);
    const ferreteria = {
      id: "ferreteria",
      titulo: "Ferretería: tornillos y piezas",
      frase: "Quiero estos herrajes para un escritorio de metal, con las cantidades de esta hoja.",
      grupos: [
        { renglones: sinNulos([
          R("H-22", { id: "fer-arandela", nombre: "Arandela ancha para tornillo de 5 mm", unidad: "arandelas",
            paraQue: "Va una en cada tornillo, debajo de la cabeza: reparte la fuerza contra la plaquita (la chapita con agujero soldada al marco).",
            comoPedirlo: "Pide arandelas planas de ala ancha para tornillo de 5 mm: unos 15 mm por fuera. La común es muy chica para el agujero de la plaquita, que mide 7 mm.", dibujo: ICONOS.tuerca, piezas: [] }),
          R("H-23", { id: "fer-tornillo-30", nombre: "Tornillo para aglomerado de 5 × 30 mm", unidad: "tornillos",
            paraQue: "Entra desde abajo por la plaquita y la arandela, y sujeta la tapa doble de 36 mm (entra 26 mm en la madera, no atraviesa la tapa).",
            comoPedirlo: "Pide tornillos para aglomerado de 5 × 30 mm, con ranura de estrella y cabeza plana por debajo (no en forma de cono), para que apoye bien en la arandela.", dibujo: ICONOS.tornillo, piezas: [] }),
          R("H-33", { id: "fer-tornillo-16", nombre: "Tornillo para aglomerado de 5 × 16 mm", unidad: "tornillos",
            paraQue: "Entra desde abajo por la plaquita y la arandela, y sujeta las tablas de 18 mm (entra 12 mm en la madera, no asoma arriba).",
            comoPedirlo: "Pide tornillos para aglomerado de 5 × 16 mm, con ranura de estrella y cabeza plana por debajo (no en forma de cono).", dibujo: ICONOS.tornillo, piezas: [] }),
          R("H-24", { id: "fer-pata", nombre: "Pata regulable M8", unidad: "patas",
            paraQue: `Son las patas que se ajustan para que el escritorio no baile. Se enroscan en la tuerca M8 de la tapa de pata: ${patasMain} del escritorio${cortaSi ? ` y ${patasCorta} de la parte corta` : ""}.`,
            comoPedirlo: "Pide patas regulables con rosca M8, no de 5/16 (se parece, pero no entra bien): de unos 15 mm de alto y rosca de 25 a 30 mm. Pruébalas ahí mismo con una tuerca M8. Las tuercas de las patas las pone el soldador.", dibujo: ICONOS.pata, piezas: [] }),
          R("H-25", { id: "fer-tapon", nombre: "Tapón plástico para tubo de 40 × 40, pared 2 mm", unidad: "tapones",
            paraQue: `Van en las puntas abiertas de las barras${cortaSi ? ", también en los soportes de la repisa" : ""}${d.extras && d.extras.estante ? " y en el marco del estante" : ""}, para que no entre polvo ni humedad.`,
            comoPedirlo: "Pide por la medida de afuera y la pared del tubo: «40 × 40, pared 2».", dibujo: ICONOS.tapon, piezas: [] }),
          R("H-26", { id: "fer-pintura", nombre: `Pintura para metal: anticorrosiva y de esmalte, color ${metal}`, unidad: "juego de 2 latas",
            paraQue: `Pinta el marco y las patas. La pintura anticorrosiva protege el metal y el esmalte le da color: ${metal}.`,
            comoPedirlo: `Son 2 latas: anticorrosiva para metal y esmalte sintético ${metal.toLowerCase()} satinado (con poco brillo). Di que vas a pintar unos ${metrosPintura} metros cuadrados, 2 manos de cada una, y que te digan el tamaño de lata: cuánto rinde está escrito en cada una.`, dibujo: ICONOS.pintura, piezas: [] }),
          cortaSi ? R("H-28", { id: "fer-perno", nombre: "Perno M8 × 100, cada uno con 2 arandelas anchas y 1 tuerca autofrenante", unidad: "pernos",
            paraQue: "Une la parte corta con el escritorio. Entra por el casquillo (el tubito que el soldador pone dentro de cada tubo). La tuerca autofrenante (con un anillo de plástico) no se afloja sola.",
            comoPedirlo: `Pide pernos M8 de 100 mm de cabeza hexagonal (de 6 lados), no de 5/16. En total: ${c["H-28"]} pernos, ${c["H-28"] * 2} arandelas anchas y ${c["H-28"]} tuercas autofrenantes. Prueba una tuerca ahí mismo.`, dibujo: ICONOS.perno, piezas: [] }) : null,
          R("H-06", { id: "fer-tapa-cables", nombre: "Tapa plástica para el agujero de los cables", unidad: "tapas",
            paraQue: "Es un aro con tapita: cubre el borde del agujero y la tapita deja pasar los cables. Va en el agujero de la tapa.",
            comoPedirlo: `Pide el tamaño del agujero: un aro con tapita para ${cmCm(receta.pasacables.diametro)} de diámetro.`, dibujo: ICONOS.tapon, piezas: [] }),
          R("H-30", { id: "fer-tornillo-bandeja", nombre: "Tornillo autoperforante para metal de 4,8 × 16 mm", unidad: "tornillos",
            paraQue: c["P-01"] ? `${c["H-30"] - c["P-01"]} sujetan la bandeja de cables: esos llévaselos al soldador. Los otros ${c["P-01"]} guárdalos: con ellos atornillas tú el marco de la malla.` : "Sujetan la bandeja de cables. Llévaselos al soldador para que la coloque.",
            comoPedirlo: "Pídelos con punta de broca (hacen su propio agujero en el metal) y cabeza hexagonal. Pide también la punta para taladro que calza en esa cabeza.", dibujo: ICONOS.tornillo, piezas: [] }),
          R("H-31", { id: "fer-regleta", nombre: "Regleta de 8 tomacorrientes con protector y cable de 3 metros", unidad: "regleta",
            paraQue: "Aquí se enchufa todo: la computadora, el monitor, el router. Va en la bandeja debajo de la tapa.",
            comoPedirlo: "Pide una regleta de 8 tomas con protector contra picos de luz y cable de 3 m.", dibujo: ICONOS.regleta, piezas: [] }),
          R("H-32", { id: "fer-base-adhesiva", nombre: "Base adhesiva con precinto para cable", unidad: "bases",
            paraQue: "Se pega debajo de la tapa o en la bandeja para sujetar los cables. No se ve.",
            comoPedirlo: "Pide bases adhesivas con precinto para cable. Lleva un par más, por si una se despega.", dibujo: ICONOS.base, piezas: [] }),
        ]) },
        ...(extrasFerre.length ? [{ titulo: "Para el estilo y los extras", renglones: extrasFerre }] : []),
        { titulo: "Para prepararlo y armarlo", nota: "De las herramientas di: «Si alguien te las presta, mejor».", renglones: herr },
      ],
      secciones: [],
    };

    // ----- 3. Soldador -----
    const porSeccion = {};
    d.piezas.filter(p => esTubo(p) && !p.diagonal && /[Pp]ata/.test(p.nombre)).forEach(p => {
      const s = p.dim.filter((_, i) => i !== 2).sort((a, b) => b - a).join(" × ");
      porSeccion[s] = (porSeccion[s] || 0) + 1;
    });
    const medidasPata = Object.entries(porSeccion).map(([s, n]) => `${n} de ${s} mm`).join(" y ");
    const sold = sinNulos([
      R("H-20", { id: "sol-barras", nombre: "Barra de tubo de acero de 40 × 40 × 2 mm, de 6 metros", unidad: "barras",
        paraQue: `Con estas barras salen todos los tubos de 40 × 40 de la tabla de tubos. En total son ${coma(d.tubos ? d.tubos["40x40"].metros : d.metrosTubo)} metros de tubo, con los cortes ya contados.`,
        comoPedirlo: "Pide «tubo negro estructural» de 40 × 40 × 2 mm, barras enteras de 6 metros.", dibujo: ICONOS.barra,
        piezas: [] }),
      conX ? R("T-80", { id: "sol-barras-anchas", nombre: "Barra de tubo de acero de 80 × 40 × 2 mm, de 6 metros", unidad: "barras",
        paraQue: `Para los marcos de los costados, con la cara de 8 cm a la vista. Son ${coma(d.tubos["80x40"].metros)} metros.`,
        comoPedirlo: "Pide «tubo negro estructural» de 80 × 40 × 2 mm. Si no hay, usa la lista «Si no hay tubo de 80 × 40».", dibujo: ICONOS.barra, piezas: [] }) : null,
      conX ? R("T-20", { id: "sol-barras-finas", nombre: "Barra de tubo de acero de 20 × 20 × 1,6 mm, de 6 metros", unidad: "barras",
        paraQue: `Para las X y el marco de la malla. Son ${coma(d.tubos["20x20"].metros)} metros.`,
        comoPedirlo: "Pide «tubo negro estructural» de 20 × 20 × 1,6 mm.", dibujo: ICONOS.barra, piezas: [] }) : null,
      R("M-01", { id: "sol-malla", nombre: d.malla ? `Malla de metal con rombos: una tira de al menos ${cmTxt(d.malla.largo)} × ${cmTxt(d.malla.alto)} cm` : "", unidad: "metros de largo",
        paraQue: d.malla ? `Tapa los cables por detrás. Se corta en ${d.malla.partes.length} partes de ${cmTxt(d.malla.partes[0].largo)} × ${cmTxt(d.malla.partes[0].alto)} cm (déjale 1 cm más por lado para soldarla).` : "",
        comoPedirlo: "Pide malla expandida (de rombos): usa la que haya de unos 1,5 mm de grueso.", dibujo: ICONOS.aglomerado, piezas: de(/^Malla de rombos/) }),
      R("P-01", { id: "sol-pestanas", nombre: "Pestaña de planchuela de 40 × 3 mm con un agujero de 5 mm", unidad: "pestañas",
        paraQue: "Se sueldan al marco de la malla: por ellas se atornilla al escritorio.",
        comoPedirlo: "Las hace el soldador con la misma planchuela de las plaquitas: 4 de 40 mm de alto y 2 de 134 mm.", dibujo: ICONOS.plaquita, piezas: de(/^Malla: pestaña/) }),
      R("H-21", { id: "sol-plaquitas", nombre: "Plaquita de 40 × 40 × 3 mm con agujero de 7 mm", unidad: "plaquitas",
        paraQue: "Se suelda al marco. Por su agujero entra el tornillo que sujeta la tapa.",
        comoPedirlo: "Pide plaquitas ya cortadas y con el agujero hecho; el soldador las suelda.", dibujo: ICONOS.plaquita,
        piezas: orejas.map(p => p.nombre) }),
      R("H-34", { id: "sol-casquillos", nombre: "Casquillo: tubito de acero de 12,7 mm por fuera, pared 1,5 mm y 40 mm de largo", unidad: "casquillos",
        paraQue: "Van soldados dentro de los tubos, donde pasan los pernos: así el perno aprieta sin aplastar el tubo.",
        comoPedirlo: "Los corta el soldador de un tubo redondo de acero de 1/2 pulgada: 12,7 mm por fuera, pared 1,5 mm. Si no hay, sirve otro que tenga de 9 a 10 mm por dentro.", dibujo: ICONOS.soldadura, piezas: [] }),
      R("H-35", { id: "sol-tapas-pata", nombre: "Tapa de pata: planchuela de 3 mm con tuerca M8 soldada por dentro", unidad: "tapas",
        paraQue: `Cierra la punta de abajo de cada pata y recibe la pata regulable. ${medidasPata}.`,
        comoPedirlo: "Las hace el soldador: planchuela del tamaño del tubo, agujero al centro y la tuerca soldada por la cara de adentro.", dibujo: ICONOS.plaquita, piezas: [] }),
      R("H-27", { id: "sol-trabajo", nombre: "Trabajo de soldadura y armado del marco", unidad: "trabajo",
        paraQue: "Cortar, soldar, lijar y dejar el marco a escuadra (con los ángulos rectos). Se dice que está a escuadra cuando las esquinas son de 90 grados.",
        comoPedirlo: "Pregunta cuánto cobra por el trabajo completo con esta hoja. Pon el precio en la línea.", dibujo: ICONOS.soldadura,
        piezas: [] }),
      bandeja ? R("H-29", { id: "sol-bandeja", nombre: `Bandeja de cables de chapa de 1,5 mm, ${mmTxt(bandeja.dim[0])} de largo`, unidad: "bandeja",
        paraQue: "Va debajo de la tapa: aquí se enchufa todo. Es una chapa doblada, como una caja abierta.",
        comoPedirlo: "Pide la chapa doblada con el perfil de la hoja de abajo. Si el soldador no tiene dobladora, la hace un taller de plegado de chapa.", dibujo: ICONOS.bandeja,
        piezas: ["Bandeja de cables"] }) : null,
    ]);
    const marcos = [];
    const soldada = p => (esTubo(p) || esPlaquita(p)) && !esDeMalla(p);
    const partePrincipal = d.piezas.filter(p => soldada(p) && p.pos[1] >= 0);
    const parteCorta = d.piezas.filter(p => soldada(p) && p.pos[1] < 0);
    const marcoMalla = d.piezas.filter(p => esDeMalla(p) && (esTubo(p) || /pestaña/.test(p.nombre)));
    // Las barras que van a la misma altura y con la misma letra se dicen juntas
    const bajasTxt = bajos => {
      const g = new Map();
      bajos.forEach(b => {
        const k = `${letras[b.nombre]}|${b.alto}`;
        if (!g.has(k)) g.set(k, { letra: letras[b.nombre], alto: b.alto, donde: [] });
        g.get(k).donde.push(lindo(b.nombre));
      });
      return [...g.values()].sort((a, b) => a.alto - b.alto || a.letra.localeCompare(b.letra)).map(x =>
        `Barra ${x.letra} (${x.donde.join("; ")}): ${x.alto === 0 ? "al ras de la punta de abajo de sus patas" : `su cara de abajo a ${mmTxt(x.alto)} de la punta de abajo de la pata`}.`);
    };
    const huecosTxt = h => h.every(v => v === h[0])
      ? `Arriba, los ${h.length} huecos entre un travesaño y el siguiente miden ${mmTxt(h[0])} libres cada uno.`
      : `Arriba, los huecos entre un travesaño y el siguiente miden, en orden, ${h.map(mmTxt).join(", ")} libres.`;
    // Cada dibujo lleva solo las piezas de un plano, para que las letras se lean
    const planos = (piezas, esCorta) => {
      const tubosDe = piezas.filter(esTubo);
      const menor = e => Math.min(...tubosDe.map(p => p.pos[e])), mayor = e => Math.max(...tubosDe.map(p => p.pos[e] + p.dim[e]));
      const x0 = menor(0), x1 = mayor(0), y0 = menor(1), y1 = mayor(1), zTope = mayor(2);
      const esEstante = p => /^Estante/.test(p.nombre);
      const centro = (p, e) => p.pos[e] + p.dim[e] / 2;
      const lista = [];
      // «dePunta» son las barras que cruzan el plano: se dibuja su corte, sin letra, para que se vea dónde apoya cada pata
      const figura = (titulo, ps, v, dePunta = []) => {
        if (ps.some(esTubo)) lista.push({ titulo, svg: svgVista(dePunta.concat(ps), letras, { ...VISTAS[v], titulo, sinLetra: dePunta }) });
      };
      figura("Marco de arriba, visto desde arriba (adelante abajo)", piezas.filter(p => !p.diagonal && !p.estante && p.pos[2] + p.dim[2] === zTope), 2);
      if (!esCorta) {
        const delCostado = lado => tubosDe.filter(p => !esEstante(p) && p.dim[0] < 200 && (lado < 0 ? centro(p, 0) < x0 + 100 : centro(p, 0) > x1 - 100));
        figura("Costado izquierdo, visto de lado", delCostado(-1), 1);
        figura("Costado derecho, visto de lado", delCostado(1), 1);
        const atras = tubosDe.filter(p => !esEstante(p) && p.pos[1] + p.dim[1] >= y1 - 0.5);
        figura("Lado de atrás, visto de frente", atras.filter(p => p.dim[1] < 200), 0, atras.filter(p => p.dim[1] >= 200));
        const estante = tubosDe.filter(esEstante);
        if (estante.length) {
          const lado = centro(estante[0], 0) < (x0 + x1) / 2 ? -1 : 1;
          const comparte = estante.some(p => p.nombre === "Estante: barra de afuera") ? []
            : delCostado(lado).filter(p => /^Travesaño inferior/.test(p.nombre));
          figura("Estante de la CPU, visto desde arriba", estante.filter(p => !/pata corta/.test(p.nombre)).concat(comparte), 2,
            delCostado(lado).filter(p => /pata/i.test(p.nombre)));
          figura("Estante de la CPU, visto de frente", estante.filter(p => /adelante/.test(p.nombre)), 0);
        }
      } else {
        figura("La punta, vista de frente", tubosDe.filter(p => p.dim[1] < 200 && centro(p, 1) < y0 + 70), 0);
        const lado = tubosDe.filter(p => centro(p, 0) - p.dim[0] / 2 < x0 + 0.5);
        figura("Un lado largo, visto de lado (los dos son iguales)", lado.filter(p => p.dim[0] < 200), 1, lado.filter(p => p.dim[0] >= 200));
        figura("Repisa de abajo, vista desde arriba", tubosDe.filter(p => /repisa|barra baja de la punta/.test(p.nombre)), 2,
          tubosDe.filter(p => /pata/i.test(p.nombre)));
      }
      return lista;
    };
    const dibujosDe = (piezas, titulo, esCorta) => {
      const m = medidasMarco(piezas, motor().TUBO);
      return {
        titulo,
        medidas: [
          `Ancho ${mmTxt(m.ancho)}, fondo ${mmTxt(m.fondo)}, alto ${mmTxt(m.alto)}. El alto es sin la pata regulable: se mide desde la punta de abajo del tubo de la pata, sin su tapa de planchuela.`,
          ...bajasTxt(m.bajos),
          huecosTxt(m.huecos),
        ],
        figuras: planos(piezas, esCorta),
      };
    };
    marcos.push(dibujosDe(cortaSi ? partePrincipal : d.piezas.filter(soldada),
      cortaSi ? "Escritorio (la parte larga)" : "Marco completo"));
    if (cortaSi) marcos.push(dibujosDe(parteCorta, "Parte corta (es un marco aparte)", true));
    if (marcoMalla.length) {
      marcos.push({ titulo: "Marco de la malla (se suelda aparte y va atornillado)",
        medidas: [`Ancho ${mmTxt(d.malla.largo)}, alto del marco ${mmTxt(d.malla.alto)}, en tubo de 20 × 20. Tiene ${d.malla.partes.length} huecos para la malla.`,
          `En el dibujo el alto dice ${mmTxt(d.malla.alto + 134)} porque cuenta las pestañas: las de abajo cuelgan 20 mm y las 2 largas suben 114 mm.`,
          "La malla va soldada por puntos dentro de cada hueco.",
          `Pestañas: ${d.compras["P-01"]}. Todas van en la cara de adelante del marco. Las 4 de abajo miden 40 mm de alto y cuelgan 20 mm; las 2 de arriba miden 134 mm de alto y suben 114 mm, hasta la barra larga de arriba. El agujero de cada una queda a 10 mm de la punta que sobresale.`],
        figuras: [{ titulo: "De frente", svg: svgVista(marcoMalla, letras, VISTAS[0]) }] });
    }
    // Lo que hay que decirle al soldador además de los largos
    const diag = tubos(d).filter(g => g.diagonal);
    const notasCorte = conX ? [
      "Todos los tubos se cortan rectos (a 90°), menos las barras de las X.",
      ...diag.map(g => `Barra ${g.letra} (de la X): ${mmTxt(g.largo)} de punta a punta, inclinada ${coma(g.angulo)}° respecto del piso. La punta que entra en una esquina lleva dos cortes: uno a ${coma(g.angulo)}° y otro a ${coma(+(90 - g.angulo).toFixed(1))}° respecto del largo del tubo.`),
      "En cada X una barra va entera y la otra en dos mitades que llegan a ella. Córtalas 5 mm más largas y ajústalas sobre el marco ya armado.",
    ] : ["Todos los tubos se cortan rectos (a 90°)."];
    const lijar = sinNulos([
      "Toda la cara de arriba del marco, donde apoya la tapa: ningún cordón sobresale.",
      conX ? "La cara de afuera de los marcos de los costados y de las X: es lo que se ve." : "Las uniones de las patas que quedan a la vista.",
      cortaSi ? "La cara donde se tocan los dos marcos (la de los pernos)." : null,
      d.extras && d.extras.estante ? "La cara de arriba de las barras del estante, donde apoya la tabla." : null,
      marcoMalla.length ? "La cara de adelante de la barra baja de atrás y de la barra de arriba de atrás, donde se apoyan las pestañas de la malla." : null,
    ]);
    const estanteAlto = () => {
      const b = d.piezas.find(p => p.nombre === "Estante: barra de adelante");
      return Math.round(b.pos[2] + b.dim[2] - motor().BASE_TUBO);
    };
    const plaquitasEstante = () => {
      const cara = d.piezas.find(p => p.nombre === "Larguero superior delantero").pos[1];
      const alto = d.piezas.find(p => p.nombre === "Estante: barra de adelante");
      const ps = orejas.filter(p => p.pos[1] >= 0 && Math.abs(p.pos[2] + p.dim[2] - alto.pos[2] - alto.dim[2]) < 0.5);
      return [...new Set(ps.map(p => Math.round(p.pos[1] + p.dim[1] / 2 - cara)))].sort((a, b) => a - b);
    };
    const estanteTxt = d.extras && d.extras.estante ? [
      `El estante tiene marco propio: la barra de adelante y la de atrás se sueldan a las dos patas del costado, con la cara de arriba a ${mmTxt(estanteAlto())} de la punta de abajo de la pata.`,
      "El lado de adentro apoya en 2 patas cortas, con su base para pata regulable, igual que las otras.",
      `Sus 4 plaquitas van al ras de arriba: 2 en ${conX ? "la barra de afuera" : "la barra baja del costado"} y 2 en la barra de adentro, mirándose. En cada barra, el centro de una queda a ${mmTxt(plaquitasEstante()[0])} de la cara de afuera del tubo de adelante, y el de la otra a ${mmTxt(plaquitasEstante()[1])}.`,
    ] : [];
    const alternativa = conX ? (() => {
      const alt = fab().despiece(receta, { ...d.extras, estiloX: true }, 40);
      const cambia = n => /Costado|de la punta|ancha/.test(n);
      const filas = [];
      tubos(alt).filter(g => g.tipo === "40x40").forEach(g => {
        const donde = g.donde.filter(cambia);
        if (donde.length) filas.push(["40 × 40", mmTxt(g.largo), String(donde.length), donde.join("; ")]);
      });
      tubos(alt).filter(g => g.diagonal).forEach(g =>
        filas.push(["20 × 20 (barras de las X)", `${mmTxt(g.largo)}, inclinada ${coma(g.angulo)}°`, String(g.cantidad), g.donde.join("; ")]));
      const barras = Object.entries(alt.tubos).map(([k, t]) => [k.replace("x", " × "), String(t.barras), `${coma(t.metros)} m`]);
      return { filas, barras: barras.concat([["80 × 40", "0", "ninguna"]]) };
    })() : null;
    const pernos = cortaSi ? (() => {
      const pr = d.piezas.find(p => p.nombre === "Larguero superior delantero");
      const pc = d.piezas.find(p => p.nombre === "Brazo: travesaño de unión");
      return d.uniones.map((u, i) => `Perno ${i + 1}: a ${mmTxt(u.x - pr.pos[0])} de la punta izquierda de la barra de arriba de adelante, y a ${mmTxt(u.x - pc.pos[0])} de la punta izquierda del travesaño de unión de la parte corta. Agujero de 13 mm, a media altura del tubo: ahí va el casquillo.`);
    })() : [];
    const soldador = {
      id: "soldador",
      titulo: "Soldador: el marco de metal",
      frase: conX ? "Necesito estos marcos soldados con tubo de 80 × 40, 40 × 40 y 20 × 20, a escuadra y con las soldaduras lijadas."
        : "Necesito este marco soldado con tubo de 40 × 40 × 2 mm, a escuadra y con las soldaduras lijadas.",
      nota: "Aquí las medidas van en milímetros, porque así trabaja el soldador.",
      grupos: [{ renglones: sold }],
      secciones: [
        { tipo: "tabla", id: "tubos", titulo: "Tabla de tubos",
          cabeza: ["Tubo", "Cuántos", "Dónde van"],
          filas: tubos(d).map(g => [`${g.letra}: ${mmTxt(g.largo)}${conX ? `, de ${g.tipo.replace("x", " × ")}` : ""}`, String(g.cantidad), g.donde.join("; ")]) },
        { tipo: "lista", id: "cortes-tubo", titulo: "Cómo se cortan", items: notasCorte },
        { tipo: "lista", id: "como", titulo: "Cómo hacerlo", items: sinNulos([
          "Soldadura: MIG con alambre de 0,8 (" + (conX ? "tubo de 1,6 mm: 70 a 90 A; " : "") + "tubo de 2 mm: 90 a 110 A), o electrodo 6013 (de 2,0 mm a 55-70 A; de 2,5 mm a 70-90 A).",
          "Arma cada marco plano sobre una superficie pareja y puntea TODO antes de soldar corrido.",
          "Mide las dos diagonales: pueden diferir hasta 3 mm.",
          "Suelda cordones cortos, alternando esquinas, para que no se tuerza. Vuelve a medir las diagonales.",
          "Rellena las canaletas entre tubos y rebaja con el disco solo el cordón, no la pared del tubo.",
          conX ? "X: preséntalas sobre el marco ya soldado, córtalas largas y ajústalas una por una." : null,
          marcoMalla.length ? "Malla: usa la que haya de unos 1,5 mm. Puntos en el nudo del rombo cada 10 a 15 cm, con el arco hacia el tubo. Prueba antes en un retazo." : null,
          conX && cortaSi ? "Barra baja de la punta de la parte corta: apoya solo la mitad en cada pata, para dejar lugar a la X. Suéldala por los lados que tocan y cierra con chapita la media boca que asoma." : null,
          cortaSi ? "Casquillos: córtalos de tubo redondo de acero de 1/2 pulgada: 12,7 mm por fuera, pared 1,5 mm (si no hay, otro de 9 a 10 mm por dentro). Agujerea los dos tubos de cada unión a esa medida de afuera, 13 mm, pásalo de lado a lado (40 mm) y suéldalo en las dos caras, al ras. Prueba que el perno M8 pase suelto." : null,
          `Patas: suelda la tuerca M8 por dentro de cada tapa de planchuela y la tapa en la punta de abajo del tubo. El tubo de la pata ya viene 3 mm más corto en la tabla. Van ${medidasPata}.`,
          "Si harías algo distinto, dímelo antes de empezar.",
        ]) },
        { tipo: "marcos", id: "marcos", titulo: "Dibujos del marco", marcos },
        estanteTxt.length ? { tipo: "lista", id: "estante", titulo: "Marco del estante de la CPU", items: estanteTxt } : null,
        { tipo: "lista", id: "lijar", titulo: "Dónde lijar plano", items: lijar },
        alternativa ? { tipo: "tabla", id: "alternativa", titulo: "Solo si NO hay tubo de 80 × 40: estas piezas cambian",
          cabeza: ["Tubo", "Largo", "Cuántos", "Dónde van"], filas: alternativa.filas } : null,
        alternativa ? { tipo: "tabla", id: "alternativa-barras", titulo: "Barras de 6 m en total si no hay 80 × 40",
          cabeza: ["Tubo", "Barras de 6 m", "Metros"], filas: alternativa.barras } : null,
        { tipo: "lista", id: "plaquitas", titulo: "Dónde se suelda cada plaquita (medidas al centro de la plaquita)",
          items: plaquitasDe(d).map(x => x.texto) },
        cortaSi ? { tipo: "lista", id: "pernos", titulo: "Los 2 pernos que unen las dos partes", items: pernos } : null,
        bandeja ? { tipo: "bandeja", id: "bandeja", titulo: "Bandeja de cables (chapa de 1,5 mm)",
          medidas: [`Largo ${mmTxt(bandeja.dim[0])}. Desde adelante hacia atrás: labio de 40 hacia arriba, fondo de 150, pared de 80 hacia arriba, pestaña de 40 hacia atrás. En total son 310 mm de chapa.`,
            `La pestaña se atornilla debajo del tubo largo de arriba de atrás, con 4 tornillos (los de la ferretería), a ${[0, 1, 2, 3].map(i => Math.round(100 + i * (bandeja.dim[0] - 200) / 3)).join(", ").replace(/, (\d+)$/, " y $1")} mm de una punta de la bandeja.`,
            `Mirando desde adelante, la punta izquierda de la bandeja queda a ${mmTxt(bandeja.pos[0] - d.piezas.find(p => p.nombre === "Larguero superior trasero").pos[0])} de la punta izquierda de ese tubo.`],
          svg: svgBandeja() } : null,
        { tipo: "lista", id: "base", titulo: "Tapas de las patas",
          items: [`Tapa de planchuela de 3 mm con tuerca M8 soldada por dentro en la punta de abajo de cada pata (${patasMain + patasCorta} en total). El color para pintar es el del metal elegido: ${metal}.`] },
        { tipo: "lista", id: "comprobar", titulo: "Antes de pagar, comprueba", items: sinNulos([
          "Las patas apoyan todas a la vez en piso parejo.",
          "Las dos diagonales de arriba miden igual (diferencia de hasta 3 mm).",
          "La tapa apoya pareja sobre las plaquitas.",
          cortaSi ? "Los dos pernos entran sin forzar." : null,
        ]) },
      ].filter(Boolean),
    };

    const cubre = {
      cortes: cortes.reduce((a, t) => a.concat(t.piezas), []),
      tubos: tubos(d).reduce((a, g) => a.concat(g.piezas), []),
      soldador: orejas.map(p => p.nombre).concat(bandeja ? ["Bandeja de cables"] : [], de(/^Malla de rombos|^Malla: pestaña/)),
      ferreteria: extrasFerre.reduce((a, r) => a.concat(r.piezas), []),
    };
    return { maderera, ferreteria, soldador, cubre };
  }

  // «Pide precio por los dos»: una hoja para que el soldador ponga su precio en cada estilo.
  function hojaPrecio(receta, extras) {
    const c = fab().comparar(receta, extras);
    const s = c.sencillo, x = c.x;
    const m = v => `${coma(v)} m`;
    const fila = (t, a, b) => [t, a, b];
    const de = (q, k) => (q.tubos[k] ? `${m(q.tubos[k].metros)} (${q.tubos[k].barras} ${q.tubos[k].barras === 1 ? "barra" : "barras"})` : "no lleva");
    const masMetros = Math.round((x.metros - s.metros) * 10) / 10;
    const barrasDe = q => Object.values(q.tubos).reduce((a, t) => a + t.barras, 0);
    const barrasMas = barrasDe(x) - barrasDe(s);
    return {
      datos: c,
      resumen: `«Con X y malla» lleva ${m(masMetros)} más de tubo que «Sencillo» (${Math.round(masMetros * 100 / s.metros)} % más), ${barrasMas} ${barrasMas === 1 ? "barra" : "barras"} de 6 m más, ${x.uniones - s.uniones} uniones soldadas más, unos ${x.kg - s.kg} kg más de tubo y la malla.`,
      filas: [
        fila("Tubo de 40 × 40", de(s, "40x40"), de(x, "40x40")),
        fila("Tubo de 80 × 40", de(s, "80x40"), de(x, "80x40")),
        fila("Tubo de 20 × 20", de(s, "20x20"), de(x, "20x20")),
        fila("Total de tubo", m(s.metros), m(x.metros)),
        fila("Piezas de tubo que cortar", String(s.piezas), String(x.piezas)),
        fila("Plaquitas", String(s.plaquitas), String(x.plaquitas)),
        ...[["Pestañas de la malla", "P-01"], ["Tapas de pata con tuerca M8", "H-35"], ["Casquillos para los pernos", "H-34"], ["Bandeja de cables de chapa doblada", "H-29"]]
          .filter(([, k]) => s.d.compras[k] || x.d.compras[k])
          .map(([t, k]) => fila(t, String(s.d.compras[k] || "no lleva"), String(x.d.compras[k] || "no lleva"))),
        fila("Uniones soldadas (aprox.)", String(s.uniones), String(x.uniones)),
        fila("Kilos de tubo (aprox.)", `${s.kg} kg`, `${x.kg} kg`),
        fila("Malla de rombos", "no lleva", x.malla ? `${cmTxt(x.malla.largo)} × ${cmTxt(x.malla.alto)} cm` : "no lleva"),
        fila("Precio del soldador, con material", "", ""),
        fila("Precio del soldador, solo trabajo", "", ""),
        fila("Cuántos días tarda", "", ""),
      ],
    };
  }

  // ---------- Pantalla ----------
  function leerMarcas() {
    try { return JSON.parse(localStorage.getItem(CLAVE_MARCAS) || "{}") || {}; } catch (_) { return {}; }
  }
  function guardarMarca(id, valor) {
    try {
      const m = leerMarcas();
      if (valor) m[id] = true; else delete m[id];
      localStorage.setItem(CLAVE_MARCAS, JSON.stringify(m));
    } catch (_) {}
  }

  function renglonHtml(r, marcas) {
    const cant = typeof r.cantidad === "number" ? coma(r.cantidad) : String(r.cantidad);
    const ya = Boolean(marcas[r.id]);
    return `<article class="renglon${ya ? " listo" : ""}" id="r-${esc(r.id)}">
  <label class="ya-lo-tengo"><input type="checkbox" data-clave="${esc(r.id)}"${ya ? " checked" : ""}> <span>Ya lo tengo</span></label>
  <div class="renglon-cuerpo">
    <div class="dibujo">${r.dibujo || ""}</div>
    <div class="texto">
      <h4 class="renglon-nombre">${esc(r.nombre)}</h4>
      <p class="cantidad"><span class="numero">${esc(cant)}</span> <span class="unidad">${esc(r.cantidad === 1 ? (r.unidad || "").replace(/^barras$/, "barra") : r.unidad || "")}</span></p>
      <p><strong>Para qué sirve:</strong> ${esc(r.paraQue)}</p>
      <p><strong>Cómo pedirlo:</strong> ${esc(r.comoPedirlo)}</p>
      <p class="precio">Precio: ________</p>
    </div>
  </div>
</article>`;
  }

  function listaHtml(items, ordenada) {
    const etiqueta = ordenada ? "ol" : "ul";
    return `<${etiqueta} class="lista">${items.map(i => `<li>${esc(i)}</li>`).join("")}</${etiqueta}>`;
  }

  function seccionHtml(s) {
    const titulo = s.titulo ? `<h3 class="seccion-titulo">${esc(s.titulo)}</h3>` : "";
    if (s.tipo === "tabla") {
      return `<section class="bloque">${titulo}<div class="tabla-wrap"><table class="tabla"><thead><tr>${
        s.cabeza.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${
        s.filas.map(f => `<tr>${f.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
    }
    if (s.tipo === "placas") {
      return `<section class="bloque">${titulo}${s.figuras.map(f => `<figure class="figura"><figcaption>${esc(f.titulo)}</figcaption><div class="svg-wrap">${f.svg}</div>${f.notas.map(n => `<p class="nota">${esc(n)}</p>`).join("")}</figure>`).join("")}</section>`;
    }
    if (s.tipo === "lista") return `<section class="bloque">${titulo}${listaHtml(s.items, s.ordenada)}</section>`;
    if (s.tipo === "tapaUnida") {
      return `<section class="bloque">${titulo}<div class="svg-wrap">${s.svg}</div>${listaHtml(s.lineas, false)}</section>`;
    }
    if (s.tipo === "bandeja") {
      return `<section class="bloque">${titulo}${listaHtml(s.medidas, false)}<div class="svg-wrap chica">${s.svg}</div></section>`;
    }
    if (s.tipo === "marcos") {
      return `<section class="bloque">${titulo}${s.marcos.map(m => `<div class="marco"><h4 class="marco-titulo">${esc(m.titulo)}</h4>${listaHtml(m.medidas, false)}${m.figuras.map(f => `<figure class="figura"><figcaption>${esc(f.titulo)}</figcaption><div class="svg-wrap chica">${f.svg}</div></figure>`).join("")}</div>`).join("")}</section>`;
    }
    return "";
  }

  function panelHtml(h, marcas) {
    const grupos = h.grupos.map(g => `<div class="grupo">${g.titulo ? `<h3 class="seccion-titulo">${esc(g.titulo)}</h3>` : ""}${g.nota ? `<p class="nota">${esc(g.nota)}</p>` : ""}${g.renglones.map(r => renglonHtml(r, marcas)).join("")}</div>`).join("");
    return `<section class="hoja" role="tabpanel" id="panel-${h.id}" aria-labelledby="tab-${h.id}" hidden>
  <header class="hoja-cabeza"><h2>${esc(h.titulo)}</h2><p class="frase"><span class="frase-quien">Para decir al llegar:</span> «${esc(h.frase)}»</p>${FECHA_HOJA[h.id] ? `<p class="nota"><strong>Hoja del ${FECHA_HOJA[h.id]}.</strong> Si tienes una impresa que no diga lo mismo aquí, ya no vale: usa esta.</p>` : ""}${h.nota ? `<p class="nota">${esc(h.nota)}</p>` : ""}</header>
  ${grupos}
  ${h.secciones.map(seccionHtml).join("")}
</section>`;
  }

  function precioHtml(p) {
    return `<section class="hoja" role="tabpanel" id="panel-precio" aria-labelledby="tab-precio" hidden>
  <header class="hoja-cabeza"><h2>Pide precio por los dos estilos</h2><p class="frase"><span class="frase-quien">Para decir al llegar:</span> «Deme precio por estos dos escritorios de metal, el mismo tamaño, con lo que lleva cada uno.»</p>
  <p class="nota">${esc(p.resumen)}</p></header>
  <section class="bloque"><div class="tabla-wrap"><table class="tabla"><thead><tr><th scope="col">Qué lleva</th><th scope="col">Sencillo</th><th scope="col">Con X y malla</th></tr></thead><tbody>${
    p.filas.map(f => `<tr>${f.map((x, i) => (i && !x ? '<td style="height:2.6em">________</td>' : `<td>${esc(x)}</td>`)).join("")}</tr>`).join("")
  }</tbody></table></div><p class="nota">Las medidas y los dibujos están en la hoja «Soldador» de cada estilo. Cambia el estilo en «Mi mueble» para imprimir la otra.</p></section>
</section>`;
  }

  function pantallaHtml(H, marcas, precio) {
    const hojasVistas = precio ? ORDEN.concat("precio") : ORDEN;
    const pestanas = hojasVistas.map((k, i) => `<button type="button" role="tab" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" class="pestana" data-hoja="${k}">${PESTANA[k] || "Precio por los dos"}</button>`).join("");
    return `<div class="compras-cuerpo">
  <h1 class="compras-titulo">Qué comprar</h1>
  <p class="compras-intro">Son tres lugares. Lleva la hoja de cada uno.</p>
  <p class="compras-sinprecio">Todavía no tengo precios de tu zona: anótalos en la hoja cuando preguntes.</p>
  <div class="compras-pestanas" role="tablist" aria-label="Lugares a donde ir">${pestanas}</div>
  ${ORDEN.map(k => panelHtml(H[k], marcas)).join("")}${precio ? precioHtml(precio) : ""}
</div>
<div class="compras-pie">
  <button type="button" class="btn-principal" id="compras-imprimir">Imprimir esta hoja</button>
  <button type="button" class="btn-secundario" id="compras-volver">Volver a mi mueble</button>
  <button type="button" class="btn-secundario" id="compras-preparar">Ya tengo todo: preparar</button>
</div>`;
  }

  // op: {receta, metal, d, alVolver, hoja}. Dibuja la pantalla dentro de «contenedor».
  function montar(contenedor, op) {
    const H = hojas(op.receta, op.metal, op.d);
    const precio = op.extras ? hojaPrecio(op.receta, op.extras) : null;
    contenedor.innerHTML = pantallaHtml(H, leerMarcas(), precio);
    const todas = precio ? ORDEN.concat("precio") : ORDEN;
    const elegir = (k, conFoco) => {
      todas.forEach(j => {
        const activa = j === k;
        contenedor.querySelector(`#panel-${j}`).hidden = !activa;
        const pestana = contenedor.querySelector(`#tab-${j}`);
        pestana.setAttribute("aria-selected", String(activa));
        pestana.tabIndex = activa ? 0 : -1;
        if (activa && conFoco) pestana.focus();
      });
    };
    contenedor.querySelectorAll('[role="tab"]').forEach(t => {
      t.addEventListener("click", () => elegir(t.dataset.hoja, false));
      t.addEventListener("keydown", e => {
        const i = todas.indexOf(t.dataset.hoja);
        let j = null;
        if (e.key === "ArrowRight") j = (i + 1) % todas.length;
        if (e.key === "ArrowLeft") j = (i + todas.length - 1) % todas.length;
        if (j !== null) { e.preventDefault(); elegir(todas[j], true); }
      });
    });
    contenedor.querySelectorAll('input[type="checkbox"][data-clave]').forEach(cb => {
      cb.addEventListener("change", () => guardarMarca(cb.dataset.clave, cb.checked));
    });
    contenedor.querySelector("#compras-imprimir").addEventListener("click", () => window.print());
    contenedor.querySelector("#compras-volver").addEventListener("click", () => { if (op.alVolver) op.alVolver(); });
    contenedor.querySelector("#compras-preparar").addEventListener("click", () => { if (op.alPreparar) op.alPreparar(); });
    elegir(op.hoja || "maderera", false);
  }

  return { hojas, hojaPrecio, planoPlaca, cortes: cortesDe, tubos, plaquitas: plaquitasDe, montar, PLACA, ORDEN, FECHA_HOJA };
})();
if (typeof module !== "undefined") module.exports = Compras;
