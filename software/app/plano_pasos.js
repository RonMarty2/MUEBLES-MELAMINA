const PlanoPasos = (() => {
  "use strict";

  const porPrefijos = (piezas, prefijos) =>
    piezas.filter(p => prefijos.some(pre => p.id.startsWith(pre))).map(p => p.id);

  const porRegex = (piezas, re) =>
    piezas.filter(p => re.test(p.id)).map(p => p.id);

  const tanda = (ids, desde, frase) => (ids.length ? [{ ids, desde, frase }] : []);

  // Devuelve las piezas, desplazamientos y estado acumulado para un paso del ropero.
  function pasoRopero(despiece, idx) {
    const pasos = despiece.pasos || [];
    const piezas = despiece.piezas || [];
    if (idx < 0 || idx >= pasos.length) throw new Error("Paso fuera de rango: " + idx);

    const acumulados = [];
    const agregar = ids => ids.forEach(id => { if (!acumulados.includes(id)) acumulados.push(id); });

    const herrajesIzq = porRegex(piezas, /^(correderaIzq|baseBisagraIzq)_/)
      .concat(porRegex(piezas, /^(angPiso|horquilla|horquillaAsiento)_\d+_1$/))
      .concat(porRegex(piezas, /^angRep_\d+_\d+_1$/));
    const herrajesDer = porRegex(piezas, /^(correderaDer|baseBisagraDer)_/)
      .concat(porRegex(piezas, /^(angPiso|horquilla|horquillaAsiento)_\d+_2$/))
      .concat(porRegex(piezas, /^angRep_\d+_\d+_2$/));

    const datosDe = titulo => {
      switch (titulo) {
        case "Medir tu cuarto y probar la pared":
          return {
            tandas: [],
            enMesa: false,
            nota: "Mides tu cuarto, pruebas la pared y confirmas con retazos que la puerta abra 90° sin rozar.",
          };
        case "Comprar las correderas antes de cortar las cajas":
          return {
            tandas: [],
            enMesa: false,
            nota: "Compras primero las correderas de 500 mm, mides su espesor real y encargas tablas y acero.",
          };
        case "Preparar los costados en la mesa": {
          const costIzq = porRegex(piezas, /^costado_\d+_1$/);
          const costDer = porRegex(piezas, /^costado_\d+_2$/);
          return {
            tandas: [
              ...tanda([...costIzq, ...costDer], [0, 0, 260], "Apoya los costados sobre la mesa con la cara interior hacia arriba."),
              ...tanda(porPrefijos(piezas, ["correderaIzq_"]), [120, 0, 0], "Atornilla las correderas en el costado izquierdo con 3 tornillos 4 × 16 mm cada una."),
              ...tanda(porPrefijos(piezas, ["correderaDer_"]), [-120, 0, 0], "Atornilla las correderas en el costado derecho con 3 tornillos 4 × 16 mm cada una."),
              ...tanda(porPrefijos(piezas, ["baseBisagraIzq_"]), [120, 0, 0], "Fija las bases de bisagra en el costado izquierdo con 2 tornillos cada una."),
              ...tanda(porPrefijos(piezas, ["baseBisagraDer_"]), [-120, 0, 0], "Fija las bases de bisagra en el costado derecho con 2 tornillos cada una."),
              ...tanda(porRegex(piezas, /^(angPiso_\d+_1|angRep_\d+_\d+_1)$/), [120, 0, 0], "Atornilla los ángulos de apoyo en el costado izquierdo con 3 tornillos cada uno."),
              ...tanda(porRegex(piezas, /^(angPiso_\d+_2|angRep_\d+_\d+_2)$/), [-120, 0, 0], "Atornilla los ángulos de apoyo en el costado derecho con 3 tornillos cada uno."),
              ...tanda(porRegex(piezas, /^(horquilla|horquillaAsiento)_\d+_1$/), [120, 0, 0], "Fija la horquilla de la barra en el costado izquierdo con 2 tornillos."),
              ...tanda(porRegex(piezas, /^(horquilla|horquillaAsiento)_\d+_2$/), [-120, 0, 0], "Fija la horquilla de la barra en el costado derecho con 2 tornillos."),
            ],
            enMesa: true,
            nota: "",
          };
        }
        case "Entrar y parar cada marco":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["poste_", "tapaPata_", "rielLargo_", "rielCorto_"]), [0, -420, 0], "Este es cada marco soldado. Antes de pararlo, con el marco acostado, ponle las patas y los tapones."),
              ...tanda(porPrefijos(piezas, ["pata_"]), [0, 0, -140], "Enrosca una pata regulable con rosca M8 en la base de cada poste."),
              ...tanda(porPrefijos(piezas, ["tapon40_"]), [0, 0, 140], "Coloca un tapón plástico 40×40 mm en la punta superior de cada poste. Después entra el marco acostado y páralo entre dos personas."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Atornillar la tapa trasera":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["tapaTrasera_"]), [0, 420, 0], "Apoya la tapa trasera de fibrofácil de 3 mm desde atrás contra el marco y atornilla cada 25 cm."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Unir los dos módulos con pernos":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["perno_"]), [-120, 0, 0], "Pasa los 6 pernos M8 × 90 mm por los casquillos de los postes del medio y enrosca en las tuercas soldadas."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Arrimar a la pared, nivelar y anclar":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["anguloParedH_", "anguloParedV_"]), [0, 0, 130], "Coloca los 2 ángulos de cada módulo sobre el riel de atrás de arriba y ancla a la pared."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Colocar y atornillar los costados": {
          const izq = [...porRegex(piezas, /^costado_\d+_1$/), ...herrajesIzq];
          const der = [...porRegex(piezas, /^costado_\d+_2$/), ...herrajesDer];
          return {
            tandas: [
              ...tanda(izq, [0, -450, 0], "Mete cada costado izquierdo con sus herrajes por el frente y atorníllalo a los postes."),
              ...tanda(der, [0, -450, 0], "Mete cada costado derecho con sus herrajes por el frente y atorníllalo a los postes."),
            ],
            enMesa: false,
            nota: "",
          };
        }
        case "Colocar el techo del módulo":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["techo_"]), [0, -450, 0], "Sube el techo por el frente contra los rieles superiores y fíjalo desde abajo con 6 tornillos."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Armar el piso de la ropa con su tubo de refuerzo":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["pisoRopa_", "refPiso_"]), [0, -450, 0], "Mete el piso de la ropa con su tubo de refuerzo atornillado abajo y apóyalo sobre los ángulos."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Colocar la barra de colgar":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["barra_", "tapon20_"]), [0, -350, 40], "Coloca los tapones 20×20 mm en la barra, acércala por el frente y bájala sobre las horquillas en U."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Colocar las repisas y sus tubos de refuerzo":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["repisa_", "refRep_"]), [0, 0, 260], "Baja cada repisa con su tubo de refuerzo atornillado debajo hasta apoyar sobre sus dos ángulos."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Armar las cajas de los cajones":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["fondoCaja_"]), [0, 0, 250], "Apoya cada fondo de cajón sobre la mesa."),
              ...tanda(porPrefijos(piezas, ["ladoCajaIzq_", "ladoCajaDer_"]), [0, 0, 250], "Coloca los dos lados de cada caja encima del fondo."),
              ...tanda(porPrefijos(piezas, ["frenteCaja_", "atrasCaja_"]), [0, 0, 250], "Cierra el frente y el atrás de cada caja y une todo con 16 tornillos confirmat 7 × 50 mm por cajón."),
            ],
            enMesa: true,
            nota: "",
          };
        case "Colocar cajones, frentes y tiradores":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["fondoCaja_", "ladoCajaIzq_", "ladoCajaDer_", "frenteCaja_", "atrasCaja_"]), [0, -520, 0], "Mete cada caja armada por las correderas hasta que trabe en el fondo."),
              ...tanda(porPrefijos(piezas, ["frenteCajon_", "tiradorCaj_"]), [0, -350, 0], "Presenta cada frente ya con sus tiradores y fíjalo desde adentro con 6 tornillos 4 × 30 mm."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Colgar y ajustar las puertas": {
          const izq = [
            ...porRegex(piezas, /^puerta_\d+_1$/),
            ...porPrefijos(piezas, ["cazoletaIzq_"]),
            ...porRegex(piezas, /^tiradorPta_\d+_1$/),
          ];
          const der = [
            ...porRegex(piezas, /^puerta_\d+_2$/),
            ...porPrefijos(piezas, ["cazoletaDer_"]),
            ...porRegex(piezas, /^tiradorPta_\d+_2$/),
          ];
          return {
            tandas: [
              ...tanda(izq, [0, -400, 0], "Acerca cada puerta izquierda con sus 3 cazoletas y su tirador, y engánchala en las bases del costado."),
              ...tanda(der, [0, -400, 0], "Acerca cada puerta derecha con sus 3 cazoletas y su tirador, y engánchala en las bases del costado."),
            ],
            enMesa: false,
            nota: "",
          };
        }
        case "Cargar de a poco y revisar a la semana":
          return {
            tandas: [],
            enMesa: false,
            nota: "Empieza cargando ropa liviana y a la semana revisa que los ángulos de pared y las bisagras sigan firmes.",
          };
        default:
          throw new Error("Paso de ropero no reconocido: " + titulo);
      }
    };

    for (let i = 0; i <= idx; i++) {
      const res = datosDe(pasos[i].titulo);
      if (i === idx) {
        return { tandas: res.tandas, estan: acumulados.slice(), enMesa: res.enMesa, nota: res.nota };
      }
      if (!res.enMesa) {
        res.tandas.forEach(t => agregar(t.ids));
      }
    }
    throw new Error("Paso no encontrado: " + idx);
  }

  // Devuelve las piezas, desplazamientos y estado acumulado para un paso de repisas.
  function pasoRepisas(despiece, idx) {
    const pasos = despiece.pasos || [];
    const piezas = despiece.piezas || [];
    if (idx < 0 || idx >= pasos.length) throw new Error("Paso fuera de rango: " + idx);

    const acumulados = [];
    const agregar = ids => ids.forEach(id => { if (!acumulados.includes(id)) acumulados.push(id); });

    const datosDe = titulo => {
      switch (titulo) {
        case "Preparar: saber de qué es tu pared":
          return {
            tandas: [],
            enMesa: false,
            nota: "Pruebas la pared con broca de 6 mm sin percusión para confirmar que sea de ladrillo u hormigón.",
          };
        case "Preparar: probar un taco":
          return {
            tandas: [],
            enMesa: false,
            nota: "Pruebas un taco 8×40 y un tornillo 6×70 con arandela en un agujero que luego tapará un poste.",
          };
        case "Armar: probar un brazo":
          return {
            tandas: [],
            enMesa: false,
            nota: "El soldador suelda un brazo de prueba y le cuelgas 40 kg a 13 cm del poste antes de fabricar los demás.",
          };
        case "Armar: soldar y pintar los postes":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["poste", "brazo", "oreja"]), [0, -300, 0], "El soldador arma y pinta cada poste con sus 3 brazos y sus 3 orejas."),
              ...tanda(porRegex(piezas, /^taponPoste\d+-2$/), [0, 0, 120], "Coloca a presión un tapón 40×40 en la punta de arriba de cada poste."),
              ...tanda(porRegex(piezas, /^taponPoste\d+-1$/), [0, 0, -120], "Coloca a presión un tapón 40×40 en la punta de abajo de cada poste."),
              ...tanda(porPrefijos(piezas, ["taponBrazo"]), [0, -120, 0], "Coloca a presión un tapón 20×20 en la punta de cada brazo."),
            ],
            enMesa: true,
            nota: "",
          };
        case "Fijar a la pared: marcar y taladrar":
          return {
            tandas: [],
            enMesa: false,
            nota: "Marcas la línea a nivel y los centros de los postes, taladras con broca de 8 mm y metes los tacos.",
          };
        case "Fijar a la pared: atornillar los postes":
          return {
            tandas: [
              ...tanda(porPrefijos(piezas, ["poste", "brazo", "oreja", "taponPoste", "taponBrazo"]), [0, -350, 0], "Apoya cada poste con sus brazos y tapones contra la pared, alineado con los tacos."),
              ...tanda(porPrefijos(piezas, ["tornilloPared"]), [0, -120, 0], "Mete cada tornillo 6×70 con su arandela por el agujero de adelante, aploma con el nivel y aprieta todos."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Fijar a la pared: poner las tablas, de arriba hacia abajo":
          return {
            tandas: [
              ...tanda(porRegex(piezas, /^tabla3$/), [0, 0, 260], "Apoya la tabla de arriba sobre los brazos superiores."),
              ...tanda(porRegex(piezas, /^tornilloTabla\d+-3$/), [0, 0, -100], "Atornilla desde abajo un tornillo 5×16 por oreja en la tabla de arriba."),
              ...tanda(porRegex(piezas, /^tabla2$/), [0, 0, 260], "Apoya la tabla del medio sobre los brazos centrales."),
              ...tanda(porRegex(piezas, /^tornilloTabla\d+-2$/), [0, 0, -100], "Atornilla desde abajo un tornillo 5×16 por oreja en la tabla del medio."),
              ...tanda(porRegex(piezas, /^tabla1$/), [0, 0, 260], "Apoya la tabla de abajo sobre los brazos inferiores."),
              ...tanda(porRegex(piezas, /^tornilloTabla\d+-1$/), [0, 0, -100], "Atornilla desde abajo un tornillo 5×16 por oreja en la tabla de abajo."),
            ],
            enMesa: false,
            nota: "",
          };
        case "Fijar a la pared: cargar de a poco":
          return {
            tandas: [],
            enMesa: false,
            nota: "Carga de a poco respetando el peso máximo y a la semana reaprieta los tornillos con el destornillador.",
          };
        default:
          throw new Error("Paso de repisas no reconocido: " + titulo);
      }
    };

    for (let i = 0; i <= idx; i++) {
      const res = datosDe(pasos[i].titulo);
      if (i === idx) {
        return { tandas: res.tandas, estan: acumulados.slice(), enMesa: res.enMesa, nota: res.nota };
      }
      if (!res.enMesa) {
        res.tandas.forEach(t => agregar(t.ids));
      }
    }
    throw new Error("Paso no encontrado: " + idx);
  }

  function paso(tipo, despiece, idx) {
    if (tipo === "ropero") return pasoRopero(despiece, idx);
    if (tipo === "repisas") return pasoRepisas(despiece, idx);
    throw new Error("Tipo de mueble no reconocido: " + tipo);
  }

  return { paso };
})();
if (typeof module !== "undefined") module.exports = PlanoPasos;
