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
  const seccion = (titulo, cuerpo) => `<section class="armado-seccion"><h3>${titulo}</h3>${cuerpo}</section>`;
  const lista = (etiqueta, items) => `<${etiqueta}>${items.map(i => `<li>${i}</li>`).join("")}</${etiqueta}>`;

  function pasoHtml(p, i) {
    const agarra = (p.agarra || []).map(a =>
      (a.cantidad === undefined || a.cantidad === null ? "" : `<strong>${esc(String(a.cantidad).replace(".", ","))}</strong> × `) + esc(a.texto));
    // La lista ya numera: se quita el número si el texto lo trae
    const como = (p.como || []).map((t, n) => esc(String(t).replace(new RegExp(`^${n + 1}[.)]?\\s+`), "")));
    const mal = (p.mal || []).map(m =>
      `<strong>Si ${esc(String(m.si).replace(/^si\s+/i, "").replace(/\s*[:.]$/, ""))}:</strong> ${esc(m.haz)}`);
    return `<article class="paso-armado" data-paso="${i}" data-id="${esc(p.id)}" hidden>
  <h2 class="armado-titulo-paso" tabindex="-1"><span class="armado-casilla" aria-hidden="true"></span><span class="armado-num">${i + 1}. </span>${esc(p.titulo)}</h2>
  ${p.ayuda ? '<p class="armado-ayuda">Para esto necesitas a otra persona</p>' : ""}
  <div class="armado-columnas">
    <div class="armado-dibujos">${figuras(p.dibujos)}</div>
    <div class="armado-textos">
      ${agarra.length ? seccion("Qué agarras", lista("ul", agarra)) : ""}
      ${p.donde ? seccion("Dónde va", `<p>${esc(p.donde)}</p>`) : ""}
      ${p.cuidado ? `<div class="armado-cuidado"><strong>Cuidado, antes de empezar</strong><p>${esc(String(p.cuidado).replace(/^cuidado:\s*/i, ""))}</p></div>` : ""}
      ${como.length ? seccion("Cómo se hace", lista("ol", como)) : ""}
      ${p.queda ? seccion("Cómo debe quedar", `<p>${esc(p.queda)}</p>`) : ""}
      ${mal.length ? seccion("Si quedó mal", lista("ul", mal)) : ""}
      ${p.porque ? seccion("Por qué", `<p>${esc(p.porque)}</p>`) : ""}
    </div>
  </div>
</article>`;
  }

  function enfocar(contenedor, titulo) {
    contenedor.scrollTop = 0;
    titulo.focus({ preventScroll: true });
  }

  function montarPasos(contenedor, cual, pasos, irA) {
    const total = pasos.length;
    contenedor.innerHTML = `<div class="armado-cuerpo">
  <header class="armado-cabeza">
    <h1 class="armado-titulo">${TITULO[cual]}</h1>
    <p class="armado-cuenta" aria-live="polite"></p>
    <nav class="armado-saltos" aria-label="Ir a un paso">${pasos.map((p, i) =>
      `<button type="button" class="armado-salto" aria-label="${esc(`Paso ${i + 1}: ${p.titulo}`)}"></button>`).join("")}</nav>
  </header>
  ${pasos.map(pasoHtml).join("")}
  <div class="armado-pie">
    <button type="button" class="btn-principal" data-accion="listo"></button>
    <button type="button" class="btn-secundario" data-accion="anterior">Paso anterior</button>
    <button type="button" class="btn-secundario" data-accion="imprimir">Imprimir todos los pasos</button>
  </div>
</div>`;
    const articulos = [...contenedor.querySelectorAll(".paso-armado")];
    const saltos = [...contenedor.querySelectorAll(".armado-salto")];
    const listo = contenedor.querySelector('[data-accion="listo"]');
    const anterior = contenedor.querySelector('[data-accion="anterior"]');
    let actual = 0;

    const mostrar = i => {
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
      enfocar(contenedor, articulos[i].querySelector(".armado-titulo-paso"));
    };

    saltos.forEach((b, j) => b.addEventListener("click", () => mostrar(j)));
    listo.addEventListener("click", () => {
      marcar(pasos[actual].id, true);
      if (actual === total - 1) irA(FINAL[cual].destino); else mostrar(actual + 1);
    });
    anterior.addEventListener("click", () => mostrar(actual - 1));
    contenedor.querySelector('[data-accion="imprimir"]').addEventListener("click", () => window.print());

    const hechos = leer();
    const primero = pasos.findIndex(p => !hechos[p.id]);
    mostrar(primero < 0 ? 0 : primero);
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
  Armado.montar = function (contenedor, { cual, receta, metal, d, irA, tonos }) {
    if (tonos) { contenedor.style.setProperty("--tono-tapa", tonos.tapa); contenedor.style.setProperty("--tono-metal", tonos.metal); }
    const datos = Armado.pasos(receta, metal, d);
    if (cual === "terminado") montarTerminado(contenedor, datos.terminado, irA);
    else montarPasos(contenedor, cual, datos[cual], irA);
  };
})();
