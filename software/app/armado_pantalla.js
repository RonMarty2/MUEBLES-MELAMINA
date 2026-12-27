/* Pantallas «Preparar», «Armar» y «Terminado». Solo dibuja: los pasos y los dibujos salen de Armado (armado.js).
   Armado.montar(contenedor, {cual, receta, metal, d, irA}) */
(() => {
  "use strict";
  const CLAVE = "mi_escritorio_armado";
  const TITULO = { preparar: "Preparar", armar: "Armar", terminado: "Terminado" };
  const FINAL = {
    preparar: { boton: "Listo, vamos a armar", destino: "armar" },
    armar: { boton: "Listo, está terminado", destino: "terminado" },
  };
  let memoria = {};   // por si el navegador no deja usar localStorage

  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function leer() {
    try { memoria = JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (_) {}
    return memoria;
  }
  function marcar(id, valor) {
    const m = leer();
    if (valor) m[id] = true; else delete m[id];
    try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch (_) {}
  }

  const figuras = dibujos => (dibujos || []).map(f =>
    `<figure class="armado-figura"><figcaption>${esc(f.titulo)}</figcaption>${f.svg}</figure>`).join("");
  // Fotos reales de otras personas, por paso. Se leen de la carpeta fotos_reales (no se incrustan ni se publican);
  // si la carpeta no está, el cuadro no aparece.
  const FOTOS = {
    "marco": [
      {
        "archivo": "plaquita_1.jpg",
        "titulo": "Las plaquitas ya soldadas",
        "mira": "Mira las chapitas con agujero en las puntas de los tubos.",
        "dif": "Las tuyas miden 4 × 4 cm y tienen un solo agujero.",
        "alt": "Plaquitas de acero con agujeros soldadas en las puntas de tubos cuadrados.",
        "pagina": "https://www.flickr.com/photos/33143672@N08/4585936415",
        "autor": "Weld House LLC",
        "licencia": "CC BY-ND 2.0"
      }
    ],
    "prueba-union": [
      {
        "archivo": "perno-tubos_1.jpg",
        "titulo": "Un perno que atraviesa un tubo",
        "mira": "La cabeza del perno aprieta la arandela contra el tubo.",
        "dif": "Es el soporte de una máquina; el tubito de adentro no se ve.",
        "alt": "Perno hexagonal con arandela atravesando un tubo cuadrado negro, sobre un cordón de soldadura.",
        "pagina": "https://www.instructables.com/How-to-cap-square-tubing/",
        "autor": "good_apollo",
        "licencia": "CC BY-NC-SA 4.0"
      }
    ],
    "pintar": [
      {
        "archivo": "pintura-metal_1.jpg",
        "titulo": "Pintando un marco de escritorio",
        "mira": "El piso está protegido y el marco se pinta entero.",
        "dif": "Usan aerosol; tú usarás brocha.",
        "alt": "Persona pintando con aerosol un marco de escritorio de tubo cuadrado, con el piso protegido.",
        "pagina": "https://www.instructables.com/Plywood-Waterfall-Desk-made-From-Scrap/",
        "autor": "KeithDecent",
        "licencia": "CC BY-NC-SA 4.0"
      }
    ],
    "tapones": [
      {
        "archivo": "tapon-puesto_1.jpg",
        "titulo": "Metiendo el tapón",
        "mira": "Las piezas negras son los tapones. La mano está metiendo uno en la punta del tubo.",
        "dif": "Estos son alargados; los tuyos son cuadrados.",
        "alt": "Una mano mete el tapón plástico en la punta del tubo; otra punta sigue abierta para comparar.",
        "pagina": "https://www.instructables.com/Shock-Absorber-Stools/",
        "autor": "eamonwalshdiy",
        "licencia": "CC BY-NC-SA 4.0"
      }
    ],
    "patas": [
      {
        "archivo": "pata-regulable_1.jpg",
        "titulo": "La pata regulable",
        "mira": "La varilla con rosca entra en la tuerca de la pata. Girándola, sube o baja.",
        "dif": "Estas son hechas en casa; las tuyas se compran.",
        "alt": "Patas niveladoras con base de goma, varilla roscada y tuerca, sueltas.",
        "pagina": "https://www.instructables.com/Heavy-Duty-Leveling-Feet-on-the-Cheap/",
        "autor": "cornflake_81",
        "licencia": "CC BY-NC-SA 4.0"
      }
    ],
    "nivelar": [
      {
        "archivo": "nivel_1.jpg",
        "titulo": "El nivel de burbuja",
        "mira": "Se apoya encima. Está parejo cuando la burbuja queda al centro.",
        "dif": "Aquí está sobre las tablas de una cama.",
        "alt": "Nivel de burbuja largo apoyado sobre unas tablas sujetas con prensas.",
        "pagina": "https://www.instructables.com/Superking-Oak-Walnut-Elm-Bed/",
        "autor": "benjenky",
        "licencia": "CC BY-NC-SA 4.0"
      }
    ],
    "elevador": [
      {
        "archivo": "elevador-monitor_1.jpg",
        "titulo": "Un elevador de monitores",
        "mira": "La tabla levantada, con espacio abajo para guardar cosas.",
        "dif": "Este es de madera; el tuyo es de melamina.",
        "alt": "Dos monitores sobre un elevador de madera en un escritorio real.",
        "pagina": "https://www.instructables.com/Monitor-Stand-Made-From-Wood-Flooring/",
        "autor": "danthemakerman",
        "licencia": "CC BY-NC-SA 4.0"
      }
    ],
    "led": [
      {
        "archivo": "luz-escritorio_1.jpg",
        "titulo": "Una tira de luz en un escritorio",
        "mira": "La tira ilumina el borde del mueble.",
        "dif": "Aquí la luz va por delante; la tuya va escondida detrás.",
        "alt": "Escritorio real con tira LED roja alrededor del mueble de los monitores.",
        "pagina": "https://www.instructables.com/Dual-monitor-Shelving-Made-Out-of-Spare-Laminate-F/",
        "autor": "nerdyKat",
        "licencia": "CC BY-NC-SA 4.0"
      }
    ],
    "unir": [
      {
        "archivo": "perno-tubos_1.jpg",
        "titulo": "Un perno que atraviesa un tubo",
        "mira": "La cabeza del perno aprieta la arandela contra el tubo.",
        "dif": "Es el soporte de una máquina; el tubito de adentro no se ve.",
        "alt": "Perno hexagonal con arandela atravesando un tubo cuadrado negro, sobre un cordón de soldadura.",
        "pagina": "https://www.instructables.com/How-to-cap-square-tubing/",
        "autor": "good_apollo",
        "licencia": "CC BY-NC-SA 4.0"
      }
    ]
  };
  const fotosHtml = id => (FOTOS[id] || []).map(f => `<details class="pasos3d-detalles armado-foto">
    <summary>Foto real: ${esc(f.titulo)}</summary>
    <img src="fotos_reales/${esc(f.archivo)}" alt="${esc(f.alt)}" onerror="this.closest('details').remove()">
    <p>${esc(f.mira)}</p>
    <p><strong>En qué se diferencia:</strong> ${esc(f.dif)}</p>
    <p class="armado-foto-de"><a href="${esc(f.pagina)}" target="_blank" rel="noopener">Ver de dónde salió</a> · ${esc(f.autor)} · ${esc(f.licencia)}</p>
  </details>`).join("");
  const seccion = (titulo, cuerpo) => `<section class="armado-seccion"><h3>${titulo}</h3>${cuerpo}</section>`;
  const lista = (etiqueta, items) => `<${etiqueta}>${items.map(i => `<li>${i}</li>`).join("")}</${etiqueta}>`;

  function pasoHtml(p, i, con3d) {
    const agarra = (p.agarra || []).map(a =>
      (a.cantidad === undefined || a.cantidad === null ? "" : `<strong>${esc(String(a.cantidad).replace(".", ","))}</strong> × `) + esc(a.texto));
    // La lista ya numera: se quita el número si el texto lo trae
    const como = (p.como || []).map((t, n) => esc(String(t).replace(new RegExp(`^${n + 1}[.)]?\\s+`), "")));
    const mal = (p.mal || []).map(m =>
      `<strong>Si ${esc(String(m.si).replace(/^si\s+/i, "").replace(/\s*[:.]$/, ""))}:</strong> ${esc(m.haz)}`);
    const cuidadoHtml = p.cuidado ? `<div class="armado-cuidado"><strong>Cuidado<span class="armado-antes">, antes de empezar</span></strong><p>${esc(String(p.cuidado).replace(/^cuidado:\s*/i, ""))}</p></div>` : "";
    const dibujosHtml = `<div class="armado-dibujos">${figuras(p.dibujos)}</div>`;
    const textosInner = `
      ${agarra.length ? seccion("Qué agarras", lista("ul", agarra)) : ""}
      ${p.donde ? seccion("Dónde va", `<p>${esc(p.donde)}</p>`) : ""}
      ${!con3d ? cuidadoHtml : ""}
      ${como.length ? seccion("Cómo se hace", lista("ol", como)) : ""}
      ${p.queda ? seccion("Cómo debe quedar", `<p>${esc(p.queda)}</p>`) : ""}
      ${mal.length ? seccion("Si quedó mal", lista("ul", mal)) : ""}
      ${p.porque ? seccion("Por qué", `<p>${esc(p.porque)}</p>`) : ""}`;
    if (con3d) {
      return `<article class="paso-armado paso-con-3d" data-paso="${i}" data-id="${esc(p.id)}" hidden>
  <h2 class="armado-titulo-paso" tabindex="-1"><span class="armado-casilla" aria-hidden="true"></span><span class="armado-num">${i + 1}. </span>${esc(p.titulo)}</h2>
  ${p.ayuda ? '<p class="armado-ayuda">Para esto necesitas a otra persona</p>' : ""}
  ${cuidadoHtml}
  <div class="pasos3d-slot" data-paso3d="${esc(p.id)}"></div>
  <details class="pasos3d-detalles">
    <summary>Más detalle</summary>
    <div class="armado-columnas">
      ${dibujosHtml}
      <div class="armado-textos">${textosInner}</div>
    </div>
  </details>
  ${fotosHtml(p.id)}
</article>`;
    }
    return `<article class="paso-armado" data-paso="${i}" data-id="${esc(p.id)}" hidden>
  <h2 class="armado-titulo-paso" tabindex="-1"><span class="armado-casilla" aria-hidden="true"></span><span class="armado-num">${i + 1}. </span>${esc(p.titulo)}</h2>
  ${p.ayuda ? '<p class="armado-ayuda">Para esto necesitas a otra persona</p>' : ""}
  <div class="armado-columnas">
    ${dibujosHtml}
    <div class="armado-textos">${textosInner}</div>
  </div>
  ${fotosHtml(p.id)}
</article>`;
  }

  function enfocar(contenedor, titulo) {
    contenedor.scrollTop = 0;
    titulo.focus({ preventScroll: true });
  }

  function montarPasos(contenedor, cual, pasos, irA, opts) {
    const { receta, metal, d, taller3d, pasoInicial } = opts || {};
    const total = pasos.length;
    const tiene3d = p => (cual === "armar" || cual === "preparar") && taller3d && typeof Pasos3D !== "undefined" && Pasos3D.tiene(p.id, d);
    contenedor.innerHTML = `<div class="armado-cuerpo">
  <header class="armado-cabeza">
    <h1 class="armado-titulo">${TITULO[cual]}</h1>
    <p class="armado-cuenta" aria-live="polite"></p>
    <nav class="armado-saltos" aria-label="Ir a un paso">${pasos.map((p, i) =>
      `<button type="button" class="armado-salto" aria-label="${esc(`Paso ${i + 1}: ${p.titulo}`)}"></button>`).join("")}</nav>
  </header>
  ${pasos.map((p, i) => pasoHtml(p, i, tiene3d(p))).join("")}
  <div class="armado-pie">
    <button type="button" class="btn-principal" data-accion="listo"></button>
    <button type="button" class="btn-secundario" data-accion="anterior">Paso anterior</button>
    <button type="button" class="btn-secundario" data-accion="imprimir">Imprimir todos los pasos</button>
  </div>
</div>`;
    const articulos = [...contenedor.querySelectorAll(".paso-armado")];
    const saltos = [...contenedor.querySelectorAll(".armado-salto")];
    const pie = contenedor.querySelector(".armado-pie");
    const listo = contenedor.querySelector('[data-accion="listo"]');
    const anterior = contenedor.querySelector('[data-accion="anterior"]');
    let actual = 0;

    const completarPaso = () => {
      marcar(pasos[actual].id, true);
      if (actual === total - 1) irA(FINAL[cual].destino); else mostrar(actual + 1);
    };

    const mostrar = i => {
      if (typeof Pasos3D !== "undefined" && Pasos3D.destruir) Pasos3D.destruir();
      actual = i;
      const hechos = leer();
      articulos.forEach((a, j) => { a.hidden = j !== i; });
      saltos.forEach((b, j) => {
        const hecho = Boolean(hechos[pasos[j].id]);
        b.textContent = hecho ? `${j + 1} ✓` : String(j + 1);
        b.classList.toggle("hecho", hecho);
        if (hecho) b.setAttribute("aria-description", "hecho"); else b.removeAttribute("aria-description");
        if (j === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      contenedor.querySelector(".armado-cuenta").textContent = `Paso ${i + 1} de ${total}`;
      listo.textContent = i === total - 1 ? FINAL[cual].boton : "Listo, siguiente paso";
      anterior.hidden = i === 0;

      const p = pasos[i];
      let activo3d = false;
      const cuerpo = contenedor.querySelector(".armado-cuerpo");
      cuerpo.classList.toggle("con-visor", Boolean(tiene3d(p)));
      if (tiene3d(p)) {
        contenedor.querySelector(".armado-cuenta").textContent =
          `Paso ${i + 1} de ${total} · ${p.titulo}${p.ayuda ? " · entre dos personas" : ""}`;
        const fila = contenedor.querySelector(".armado-saltos");
        fila.scrollLeft = saltos[i].offsetLeft - fila.offsetLeft - fila.clientWidth / 2;
      }
      if (tiene3d(p)) {
        const slot = articulos[i].querySelector(".pasos3d-slot");
        const det = articulos[i].querySelector(".pasos3d-detalles");
        if (slot) {
          activo3d = Pasos3D.montar(slot, {
            id: p.id,
            receta,
            metal,
            d,
            taller3d,
            alTerminar: completarPaso,
            alAnterior: i > 0 ? () => mostrar(i - 1) : null,
            alImprimir: () => window.print(),
          });
          if (!activo3d) {
            cuerpo.classList.remove("con-visor");
            contenedor.querySelector(".armado-cuenta").textContent = `Paso ${i + 1} de ${total}`;
            if (det) det.open = true;
          }
        }
      }
      // En pasos con visor 3D no se repiten los botones de paso a la vista
      listo.hidden = activo3d;
      anterior.hidden = activo3d || i === 0;
      pie.classList.toggle("solo-imprimir", activo3d);
      enfocar(contenedor, articulos[i].querySelector(".armado-titulo-paso"));
    };

    saltos.forEach((b, j) => b.addEventListener("click", () => mostrar(j)));
    listo.addEventListener("click", completarPaso);
    anterior.addEventListener("click", () => mostrar(actual - 1));
    contenedor.querySelector('[data-accion="imprimir"]').addEventListener("click", () => window.print());

    let inicial = -1;
    if (pasoInicial) inicial = pasos.findIndex(p => p.id === pasoInicial);
    if (inicial < 0) {
      const hechos = leer();
      inicial = pasos.findIndex(p => !hechos[p.id]);
    }
    mostrar(inicial < 0 ? 0 : inicial);
  }

  function montarTerminado(contenedor, t, irA) {
    const hechos = leer();
    contenedor.innerHTML = `<div class="armado-cuerpo">
  <header class="armado-cabeza">
    <h1 class="armado-titulo" tabindex="-1">${TITULO.terminado}</h1>
    <p class="armado-frase">${esc(t.frase)}</p>
  </header>
  <div class="armado-columnas">
    <div class="armado-dibujos">${figuras(t.dibujos)}</div>
    <div class="armado-textos">
      ${seccion("Última revisión", `<ul class="armado-revision">${t.revision.map(r =>
        `<li><label><input type="checkbox" data-clave="${esc(r.id)}"${hechos["revision:" + r.id] ? " checked" : ""}><span>${esc(r.texto)}</span></label></li>`).join("")}</ul>`)}
      ${seccion("Para que dure", lista("ul", t.dure.map(esc)))}
    </div>
  </div>
  <div class="armado-pie">
    <button type="button" class="btn-principal" data-accion="mueble">Ver mi escritorio en 3D</button>
    <button type="button" class="btn-secundario" data-accion="volver">Volver a los pasos de armar</button>
  </div>
</div>`;
    contenedor.querySelectorAll("input[data-clave]").forEach(cb => {
      cb.addEventListener("change", () => marcar("revision:" + cb.dataset.clave, cb.checked));
    });
    contenedor.querySelector('[data-accion="mueble"]').addEventListener("click", () => irA("mueble"));
    contenedor.querySelector('[data-accion="volver"]').addEventListener("click", () => irA("armar"));
    enfocar(contenedor, contenedor.querySelector(".armado-titulo"));
  }

  // El contenedor tiene que estar visible: si no, el foco no se mueve
  Armado.montar = function (contenedor, { cual, receta, metal, d, irA, tonos, taller3d, pasoInicial }) {
    if (tonos) { contenedor.style.setProperty("--tono-tapa", tonos.tapa); contenedor.style.setProperty("--tono-metal", tonos.metal); }
    const datos = Armado.pasos(receta, metal, d);
    if (cual === "terminado") montarTerminado(contenedor, datos.terminado, irA);
    else montarPasos(contenedor, cual, datos[cual], irA, { receta, metal, d, taller3d, pasoInicial });
  };
})();
