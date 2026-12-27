"""Genera la guía de armado paso a paso (instrucciones_armado.md).

Frontera de módulo (02_ARQUITECTURA.md): no recalcula nada; deriva del objeto
Mueble ya calculado. Produce pasos en orden lógico de construcción, en lenguaje
de principiante. La app tiene un espejo interactivo de esto (con resaltado 3D).
Orden y conceptos: AI_OPERATING_SYSTEM/12_GUIA_DE_ARMADO.md (D-015).

Cada paso: {n, titulo, texto, piezas:[nombres base], herraje, tip}.
`piezas` referencia nombres de pieza para poder resaltarlos en el 3D (la app).
"""


def _hay(mueble, prefijo):
    """¿Existe alguna pieza cuyo nombre empiece con `prefijo`?"""
    return any(p.nombre.startswith(prefijo) for p in mueble.piezas)


def _tapa_doble(mueble):
    return _hay(mueble, "Tapa capa inferior")


def instrucciones_escritorio(mueble, receta):
    pasos = []

    def paso(titulo, texto, piezas=None, herraje="", tip=""):
        pasos.append({"n": len(pasos) + 1, "titulo": titulo, "texto": texto,
                      "piezas": piezas or [], "herraje": herraje, "tip": tip})

    paso("Entendé las placas y ordená los cortes",
         "Cuando retires los cortes de la tienda, separalos y etiquetalos según la lista "
         "de cortes. Todas las piezas salieron de tableros grandes (placas). Verificá que "
         "las medidas coincidan antes de empezar.",
         tip="Apoyá siempre las piezas sobre cartón o goma para no rayar la melamina.")

    if _tapa_doble(mueble):
        paso("Armá la tapa doble (refuerzo anti-pandeo)",
             "La tapa lleva dos capas: abajo el aglomerado crudo (no se ve) y arriba la "
             "melamina decorativa (la que vas a ver y tocar). Poné cola en toda la capa de "
             "abajo, apoyá la de arriba bien alineada y atornillá desde abajo con tornillos "
             "4×30 cada ~30 cm. Dejá secar con peso encima.",
             piezas=["Tapa capa inferior (oculta)", "Tapa capa superior (visible)"],
             herraje="Tornillo aglomerado 4×30 + cola",
             tip="La cara linda va PARA ARRIBA. La capa cruda queda escondida abajo.")

    if _hay(mueble, "Lateral cajonera"):
        paso("Armá el cajón de la cajonera (la caja estructural)",
             "Uní los dos laterales de la cajonera con el piso, formando una U. Después "
             "cerrala por atrás con el fondo. Pre-perforá SIEMPRE antes de atornillar la "
             "melamina para que no reviente el canto.",
             piezas=["Lateral cajonera interno", "Lateral cajonera externo",
                     "Piso cajonera", "Fondo cajonera"],
             herraje="Confirmat 7×50 (o excéntrico) + clavos para el fondo",
             tip="Verificá la escuadra midiendo las dos diagonales: deben dar igual.")

    if _hay(mueble, "Lateral caja cajón"):
        n_caj = receta.get("cajonera", {}).get("cantidad_cajones", 1)
        for i in range(1, n_caj + 1):
            paso(f"Armá la caja del cajón {i} de {n_caj}",
                 "1. Uní los dos laterales de este cajón con el frente interno y el "
                 "contrafrente, formando una caja cerrada. 2. Pre-perforá siempre antes de "
                 "atornillar. 3. Al final, clavá por debajo el fondo de 3 mm.",
                 piezas=[f"Lateral caja cajón {i} (izq)", f"Lateral caja cajón {i} (der)",
                         f"Frente interno cajón {i}", f"Contrafrente cajón {i}",
                         f"Fondo cajón {i}"],
                 herraje="Confirmat + clavos",
                 tip="Armá esta caja igual que las demás, para que todos los cajones corran parejos.")
            paso(f"Colocá la corredera y meté el cajón {i} de {n_caj}",
                 "1. Atornillá una guía de la corredera a cada lado de esta caja. 2. Atornillá "
                 "la otra guía al mueble, a la misma altura (mirá el plano acotado de la app: "
                 "la línea central debe coincidir). 3. Probá que el cajón corra suave antes de "
                 "poner el frente.",
                 piezas=[f"Lateral caja cajón {i} (izq)", f"Lateral caja cajón {i} (der)"],
                 herraje="Corredera (según el nivel de calidad que elegiste)",
                 tip="Herramientas: cinta métrica, lápiz, escuadra, taladro con broca Ø2 mm y punta PH2. Si elegiste soft-close, no lo fuerces al cerrar.")
            paso(f"Atornillá el frente del cajón {i} de {n_caj}",
                 "1. Metié el cajón ya armado en su lugar, corriendo sobre la corredera. "
                 "2. Apoyá el frente por fuera, centrado, con 3 mm de luz respecto a los de al "
                 "lado. 3. Atornillalo desde ADENTRO del cajón, con tornillos 4×30 (nunca desde "
                 "afuera, se vería el tornillo).",
                 piezas=[f"Frente cajón {i}"], herraje="Tornillo aglomerado 4×30 + tirador")

    apoyos = ["Lateral izquierdo (pata panel)"]
    if _hay(mueble, "Lateral derecho (pata panel)"):
        apoyos.append("Lateral derecho (pata panel)")
    if _hay(mueble, "Parante soporte CPU"):
        apoyos += ["Parante soporte CPU", "Bandeja CPU"]
        texto_apoyo = ("Parás el lateral izquierdo y, al lado, el parante del soporte de "
                       "CPU. Entre ambos va la bandeja donde se apoya la CPU, a 10 cm del "
                       "piso para que ventile.")
    elif len(apoyos) > 1:
        texto_apoyo = "Parás los dos laterales (las patas panel del escritorio)."
    else:
        texto_apoyo = "Parás el lateral izquierdo, que es una de las patas del escritorio."
    paso("Parás los apoyos verticales", texto_apoyo, piezas=apoyos,
         herraje="Confirmat / excéntrico",
         tip="Todavía no aprietes del todo: primero presentá todo, después ajustás.")

    tapa = ["Tapa capa superior (visible)"] if _tapa_doble(mueble) else ["Tapa"]
    apoyos_tapa = list(apoyos)
    if _hay(mueble, "Lateral cajonera"):
        apoyos_tapa += ["Lateral cajonera interno", "Lateral cajonera externo"]
    paso("Colocá la tapa sobre los apoyos",
         "1. Apoyá la tapa encima de la cajonera y del lateral (o parante), bien alineada "
         "por los bordes. 2. Fijala desde ABAJO con escuadras metálicas o tornillos cortos, "
         "sin que ninguno asome arriba de la tapa. 3. Revisá que no se hamaque.",
         piezas=apoyos_tapa + tapa, herraje="Escuadra metálica 25 mm",
         tip="Si se mueve al empujarla, revisá que pusiste suficientes escuadras.")

    if _hay(mueble, "Viga trasera"):
        paso("Poné la viga trasera (rigidez)",
             "Como tu escritorio es ancho, lleva una viga atrás, de canto, que evita que "
             "se hamaque. Atornillala a los dos apoyos y a la tapa.",
             piezas=["Viga trasera"], herraje="Confirmat / excéntrico")

    # ------------------------------------------------------------- Retorno en L (R-31)
    if _hay(mueble, "Pata retorno"):
        if _hay(mueble, "Tapa retorno capa inferior"):
            paso("Armá la tapa del retorno (doble, refuerzo anti-pandeo)",
                 "Igual que la tapa principal: encolá la capa cruda de abajo, alineá la "
                 "capa de melamina arriba y atornillá desde abajo con 4×30 cada ~30 cm. "
                 "Dejá secar con peso encima.",
                 piezas=["Tapa retorno capa inferior (oculta)",
                         "Tapa retorno capa superior (visible)"],
                 herraje="Tornillo 4×30 + cola",
                 tip="La cara linda va PARA ARRIBA.")
        paso("Pará las dos patas del retorno",
             "1. Pará la pata de la esquina (queda al lado del escritorio) y la del "
             "extremo. 2. Todavía no aprietes del todo: primero presentá la tapa.",
             piezas=["Pata retorno (esquina)", "Pata retorno (extremo)"],
             herraje="Escuadra metálica 25 mm",
             tip="El retorno se sostiene SOLO con sus dos patas: la unión al escritorio "
                 "no carga peso (R-31).")
        tapa_ret = (["Tapa retorno capa superior (visible)"]
                    if _hay(mueble, "Tapa retorno capa superior") else ["Tapa retorno"])
        paso("Colocá la tapa del retorno sobre sus patas",
             "1. Apoyá la tapa del retorno sobre sus dos patas, alineada por los bordes. "
             "2. Fijala desde ABAJO con escuadras, sin que asome ningún tornillo arriba.",
             piezas=["Pata retorno (esquina)", "Pata retorno (extremo)"] + tapa_ret,
             herraje="Escuadra metálica 25 mm")
        if _hay(mueble, "Viga retorno"):
            paso("Poné la viga del retorno (rigidez)",
                 "El retorno es largo: lleva una viga de canto por el lado de la pared, "
                 "atornillada a las dos patas y a la tapa (R-13).",
                 piezas=["Viga retorno"], herraje="Confirmat / excéntrico")
        paso("Uní el retorno al escritorio (la esquina de la L)",
             "1. Acercá el retorno al costado del escritorio hasta que las dos tapas "
             "queden A RAS (pasá el dedo: no debe haber escalón). 2. Prensá las tapas "
             "alineadas. 3. Desde ABAJO, atornillá 3 escuadras repartidas a lo largo de "
             "la unión + tornillos 4×30 entre la pata de la esquina y el escritorio. "
             "4. Nivelá el conjunto con los regatones ANTES de apretar del todo.",
             piezas=tapa_ret + (["Tapa capa superior (visible)"]
                                if _hay(mueble, "Tapa capa superior") else ["Tapa"]),
             herraje="Escuadra metálica 25 mm + tornillo 4×30",
             tip="Para mudanzas: sacá estas escuadras y el retorno viaja aparte (R-26/R-31).")

    if getattr(mueble, "grommets", None):
        paso("Hacé los agujeros de pasacables",
             "Marcá y perforá los agujeros de la tapa con una broca copa del diámetro del "
             "grommet. Colocá los grommets (los aros plásticos) para que quede prolijo.",
             tip="Perforá con la cara buena hacia arriba y algo de apoyo abajo, sin astillar.")

    if _hay(mueble, "Tapa elevación monitor"):
        paso("Montá la elevación para el monitor",
             "Sobre la tapa, parás las dos patitas y encima la bandeja elevada. El monitor "
             "va arriba y el teclado se guarda deslizándolo en el hueco de abajo.",
             piezas=["Pata elevación monitor (izq)", "Pata elevación monitor (der)",
                     "Tapa elevación monitor"], herraje="Confirmat / excéntrico")

    paso("Niveladores y terminación final",
         "Colocá los regatones/niveladores en la base para que el escritorio no toque el "
         "piso y quede nivelado. Repasá que todos los cantos visibles tengan su tapacanto "
         "bien pegado. Apretá todas las uniones.",
         herraje="Regatón nivelador + tapacanto",
         tip="Nunca arrastres el escritorio ya armado: movelo entre dos, levantándolo (R-26).")
    return pasos


def instrucciones_ropero(mueble, receta):
    pasos = []

    def paso(titulo, texto, piezas=None, herraje="", tip=""):
        pasos.append({"n": len(pasos) + 1, "titulo": titulo, "texto": texto,
                      "piezas": piezas or [], "herraje": herraje, "tip": tip})

    n_cuerpos = receta.get("cuerpos", {}).get("cantidad", 1)
    paso("Entendé las placas y ordená los cortes",
         "Separá y etiquetá todas las piezas según la lista de cortes. Verificá medidas "
         "antes de empezar."
         + (f" Tu ropero son {n_cuerpos} cuerpos independientes: cada uno se arma completo "
            "por separado y al final se atornillan entre sí (R-30)." if n_cuerpos > 1 else ""),
         tip="Trabajá en un piso parejo y con espacio: el ropero es grande.")

    # ---- pasos del módulo, repetidos por cuerpo (con 1 cuerpo, idénticos a siempre)
    for k in range(1, n_cuerpos + 1):
        suf = "" if n_cuerpos == 1 else f" (cuerpo {k})"
        tag = "" if n_cuerpos == 1 else f" — cuerpo {k} de {n_cuerpos}"

        zocalos = [f"Zócalo frontal{suf}"]
        if _hay(mueble, f"Zócalo trasero{suf}"):
            zocalos.append(f"Zócalo trasero{suf}")
        paso(f"Armá la base y el zócalo{tag}",
             "El zócalo delantero va retranqueado (más adentro) del frente, para que no se vea "
             "al agacharse y separe el mueble del piso."
             + (" El zócalo trasero es la segunda línea de apoyo del piso: sin él, el piso "
                "cargado cede atrás (R-28)." if len(zocalos) > 1 else ""),
             piezas=zocalos, herraje="Confirmat / excéntrico",
             tip="El ropero nunca debe apoyar la melamina directo al piso (humedad).")

        caja_piezas = [f"Lateral izquierdo{suf}", f"Lateral derecho{suf}",
                       f"Piso{suf}", f"Techo (estante superior){suf}"]
        texto_caja = ("Uní los dos laterales con el piso y el techo, formando la caja. "
                      "Pre-perforá antes de atornillar.")
        if _hay(mueble, f"Refuerzo bajo techo{suf}"):
            caja_piezas.append(f"Refuerzo bajo techo{suf}")
            texto_caja += (" El refuerzo de canto va pegado al fondo, debajo del techo: el "
                           "cuerpo es ancho y sin él el techo se dobla por el medio con el "
                           "peso (R-27).")
        paso(f"Parás los laterales y armá la caja{tag}", texto_caja,
             piezas=caja_piezas, herraje="Confirmat / excéntrico",
             tip="Medí las diagonales para verificar la escuadra antes de apretar todo.")

        paso(f"Cerrá el fondo{tag}",
             "El fondo de 3 mm va clavado por detrás. Clavalo también a las líneas intermedias "
             "(zócalo trasero, refuerzo, divisor): el fondo bien clavado es lo que evita que el "
             "mueble se tuerza en paralelogramo al moverlo (R-29/R-26). NO lo selles hermético: "
             "dejá que ventile para que la ropa no tome humedad.",
             piezas=[f"Fondo{suf}"], herraje="Clavos 1½\"")

        if _hay(mueble, f"Divisor cajones{suf}"):
            paso(f"Colocá el divisor de la cajonera{tag}",
                 "1. Atornillá el divisor vertical que separa la zona de cajones del resto. "
                 "2. Cerrá arriba con la tapa de cajonera.",
                 piezas=[f"Divisor cajones{suf}", f"Tapa de cajonera{suf}"],
                 herraje="Confirmat / excéntrico")
            n_caj_rop = receta.get("cajones", {}).get("cantidad_cajones", 1)
            for i in range(1, n_caj_rop + 1):
                paso(f"Armá la caja del cajón {i} de {n_caj_rop}{tag}",
                     "1. Uní los dos laterales de este cajón con el frente interno y el "
                     "contrafrente. 2. Pre-perforá siempre antes de atornillar. 3. Clavá el fondo "
                     "de 3 mm por debajo.",
                     piezas=[f"Lateral caja cajón {i} (izq){suf}", f"Lateral caja cajón {i} (der){suf}",
                             f"Frente interno cajón {i}{suf}", f"Contrafrente cajón {i}{suf}",
                             f"Fondo cajón {i}{suf}"],
                     herraje="Confirmat + clavos",
                     tip="Armá esta caja igual que las demás, para que todos los cajones corran parejos.")
                paso(f"Colocá la corredera y meté el cajón {i} de {n_caj_rop}{tag}",
                     "1. Atornillá una guía de la corredera a cada lado de esta caja. 2. Atornillá "
                     "la otra guía al divisor/lateral, a la misma altura (mirá el plano acotado de "
                     "la app). 3. Probá que corra suave.",
                     piezas=[f"Lateral caja cajón {i} (izq){suf}", f"Lateral caja cajón {i} (der){suf}"],
                     herraje="Corredera (según calidad)")
                paso(f"Atornillá el frente del cajón {i} de {n_caj_rop}{tag}",
                     "1. Metié el cajón en su lugar. 2. Apoyá el frente por fuera, centrado, con "
                     "3 mm de luz respecto a los de al lado. 3. Atornillalo desde ADENTRO del "
                     "cajón.",
                     piezas=[f"Frente cajón {i}{suf}"], herraje="Tornillo aglomerado 4×30 + tirador")

        if _hay(mueble, f"Barral colgador{suf}"):
            paso(f"Colocá el barral para colgar la ropa{tag}",
                 "Atornillá los soportes del barral a los laterales, a la altura indicada, y "
                 "apoyá el tubo. Si el cuerpo es ancho, lleva un soporte en el medio para que "
                 "no se arquee.",
                 piezas=[f"Barral colgador{suf}"], herraje="Barral tubular + soportes")

        if _hay(mueble, f"Estante inferior (zapatos){suf}"):
            est_piezas = [f"Estante inferior (zapatos){suf}"]
            texto_est = "El estante de abajo (para zapatos) se apoya sobre tacos o rinconeras."
            if _hay(mueble, f"Apoyo central estante inferior{suf}"):
                est_piezas.append(f"Apoyo central estante inferior{suf}")
                texto_est += (" Parale el apoyo central al medio: el vano es ancho y sin él "
                              "el estante se dobla con el peso (R-27).")
            paso(f"Colocá el estante inferior{tag}", texto_est,
                 piezas=est_piezas, herraje="Rinconera/taco")

    # ---- unión entre cuerpos (R-30)
    if n_cuerpos > 1:
        laterales_union = []
        for k in range(1, n_cuerpos):
            laterales_union += [f"Lateral derecho (cuerpo {k})",
                                f"Lateral izquierdo (cuerpo {k + 1})"]
        paso("Uní los cuerpos entre sí",
             "1. Pará los cuerpos uno al lado del otro, en su lugar definitivo. 2. Alineá "
             "los frentes y prensá los laterales que se tocan (con sargentos o pidiéndole a "
             "alguien que los apriete). 3. Pre-perforá y atornillá con tornillos 4×30 desde "
             "adentro de un cuerpo hacia el lateral del otro: adelante y atrás, arriba y "
             "abajo, y repartidos en el medio (R-30). 4. Nivelá el conjunto ANTES de apretar "
             "del todo.",
             piezas=laterales_union, herraje="Tornillo aglomerado 4×30",
             tip="Atornillá donde no se vea: cerca de los estantes o detrás del barral. "
                 "Para mudanzas, estos tornillos se sacan y cada cuerpo viaja solo (R-26).")

    if _hay(mueble, "Puerta batiente"):
        paso("Colocá las puertas batientes",
             "Marcá los centros de las cazoletas en la cara interna de cada puerta siguiendo "
             "el plano acotado: distancias desde arriba/abajo y desde el canto lateral. Perforá "
             "con broca copa Ø35 solo 12-13 mm de profundidad (no atravieses la puerta), "
             "atornillá las bisagras y colgá las puertas. Regulá con los tornillos de la "
             "bisagra hasta que cierren parejas.",
             piezas=["Puerta batiente"],
             herraje="Bisagra cazoleta (según calidad) + tirador",
             tip="Herramientas: cinta métrica, lápiz, escuadra, broca copa/Forstner Ø35, tope de profundidad y punta PH2. Si elegiste soft-close, cierran solas sin golpe.")
    elif _hay(mueble, "Puerta corrediza"):
        paso("Colocá los rieles y las puertas corredizas",
             "Atornillá el riel de arriba y el de abajo. Colgá cada hoja en su riel; se "
             "solapan un poco para tapar la luz. Probá que deslicen suave.",
             piezas=["Puerta corrediza"],
             herraje="Riel corredizo (juego) + tirador")

    paso("Terminación final",
         "Repasá tapacantos, apretá todas las uniones y nivelá el mueble en su lugar "
         "definitivo. Un ropero cargado es MUY pesado: ubicalo antes de llenarlo.",
         tip="Fijá el ropero a la pared con un ángulo si es alto, para que no se vuelque.")
    return pasos


def instrucciones_escritorio_metal(mueble, receta):
    """Guía paso a paso para el escritorio de metal (marco soldado + tapa).

    En español de 'tú', sin jerga y sin códigos R-xx en el texto.
    """
    pasos = []

    def paso(titulo, texto, piezas=None, herraje="", tip=""):
        pasos.append({"n": len(pasos) + 1, "titulo": titulo, "texto": texto,
                      "piezas": piezas or [], "herraje": herraje, "tip": tip})

    doble = _tapa_doble(mueble)
    con_brazo = receta.get("brazo") is not None
    piezas_marco = [
        "Larguero superior delantero",
        "Larguero superior trasero",
        "Travesaño superior (izq)",
        "Travesaño superior (der)",
    ]
    if _hay(mueble, "Travesaño intermedio"):
        piezas_marco.append("Travesaño intermedio")
    piezas_marco += [
        "Pata delantera (izq)",
        "Pata delantera (der)",
        "Pata trasera (izq)",
        "Pata trasera (der)",
        "Travesaño inferior (izq)",
        "Travesaño inferior (der)",
        "Larguero inferior trasero",
        "Oreja de fijación",
    ]
    num_orejas = sum(1 for p in mueble.piezas if p.nombre.startswith("Oreja de fijación"))
    largo_tornillo = "5×30" if doble else "5×16"
    hondo_guia = 25 if doble else 12

    # (a) Hoja para el soldador
    texto_soldador = (
        "Lleva al soldador la sección de piezas metálicas de la lista de cortes "
        "para que corte y suelde todos los tubos de 40×40 mm (pared de 2 mm) y las "
        f"{num_orejas} orejas de sujeción (cada una con un agujero de 7 mm en el centro). "
        "En la punta de abajo de cada pata va una tapa de planchuela de 3 mm con tuerca M8 "
        "soldada por dentro. "
    )
    if con_brazo:
        texto_soldador += (
            "En los dos tubos que cruzan los pernos de la parte corta van 4 casquillos "
            "(tubito de 12,7 mm por fuera, pared 1,5 mm y 40 mm de largo, soldados al ras). "
        )
    texto_soldador += "Pídele que lime y deje lisas las soldaduras."
    paso("Prepara la hoja para el soldador",
         texto_soldador,
         piezas=piezas_marco,
         herraje="Barra de tubo de acero 40×40×2 mm (6 m) + Orejas de planchuela 40×40×3 mm + Tapa de pata 3 mm con tuerca M8"
                 + (" + 4 casquillos de 12,7×1,5×40 mm" if con_brazo else ""),
         tip="Las orejas deben quedar al ras de la cara de arriba del marco para que la tapa apoye pareja.")

    # (b) Revisar el marco al recibirlo
    paso("Revisa el marco al recibirlo",
         "Apoya el marco en un piso parejo y comprueba que las 4 patas apoyen a la vez, "
         "sin balancearse. Luego mide las dos diagonales de arriba (de esquina a esquina opuesta) "
         "y las de los costados: deben medir lo mismo (diferencia máxima de 3 mm).",
         piezas=["Pata delantera (izq)", "Pata delantera (der)",
                 "Pata trasera (izq)", "Pata trasera (der)"],
         tip="Si el marco está torcido o cojea, pídele al soldador que lo corrija antes de pintar.")

    # (c) Lijar, limpiar y pintar
    paso("Lija, limpia y pinta el marco",
         "Repasa todo el acero con lija fina para quitar restos de grasa, óxido o escoria. "
         "Limpia el polvo con un trapo y aplica primero 2 o 3 manos de pintura anticorrosiva "
         "y luego 2 manos de esmalte sintético del color que prefieras, dejando secar bien entre manos. "
         "Cuando seque del todo, coloca los tapones plásticos en las puntas abiertas de los "
         "tubos de arriba.",
         piezas=["Larguero superior delantero", "Larguero superior trasero"],
         herraje="Pintura para el marco (anticorrosivo 2-3 manos + esmalte sintético 2 manos) + Tapón plástico 40×40",
         tip="Pinta en un lugar ventilado y deja secar bien antes de apoyar la tapa de melamina.")

    # (d) Unir las dos capas de la tapa (solo si es doble)
    if doble:
        paso("Une las dos capas de la tapa",
             "Tu tapa lleva dos capas: abajo va la capa oculta (aglomerado crudo) y arriba "
             "la capa visible de melamina. Pon cola de carpintero entre ambas, alinea los cuatro "
             "bordes y únelas con tornillos de 4×30 mm atornillados desde abajo cada 30 cm "
             "aproximadamente. Deja secar con peso encima.",
             piezas=["Tapa capa inferior (oculta)", "Tapa capa superior (visible)"],
             herraje="Tornillo aglomerado 4×30",
             tip="Asegúrate de atornillar siempre desde la cara oculta para que no asome ningún tornillo arriba.")

    # (e) Marcar y hacer guías de 3 mm para los tornillos para aglomerado
    base_tapa = "Tapa capa inferior (oculta)" if doble else "Tapa"
    paso("Marca y haz los agujeros guía de 3 mm",
         "Pon la tapa boca abajo sobre una manta o cartón para no rayarla y apoya el marco "
         "boca abajo encima, bien centrado. Marca con un lápiz el centro de cada una de las "
         f"{num_orejas} orejas. Retira el marco y haz un agujero guía de 3 mm de diámetro y "
         f"{hondo_guia} mm de profundidad en cada marca (sin atravesar la tapa).",
         piezas=[base_tapa],
         herraje="Broca de 3 mm para madera + cinta de papel",
         tip=f"Pon cinta adhesiva en la broca a los {hondo_guia} mm como tope para no pasarte de profundidad. Usa el taladro sin martillo.")

    # (f) Pasacables
    pas = receta.get("pasacables", {})
    cant_pas = pas.get("cantidad", 0)
    diam_pas = pas.get("diametro", 60)
    if cant_pas > 0:
        tapa_vis = "Tapa capa superior (visible)" if doble else "Tapa"
        paso("Haz los agujeros pasacables",
             f"Según la hoja de perforaciones, marca la posición de los {cant_pas} pasacables "
             f"de {diam_pas} mm en la parte trasera de la tapa, comprobando que ninguno caiga "
             "sobre un tubo del marco. Perfora con una broca copa y coloca los aros plásticos.",
             piezas=[tapa_vis],
             herraje=f"Grommet Ø{diam_pas}",
             tip="Perfora desde la cara visible hacia abajo con un madero de apoyo para no astillar.")

    # (g) Poner la tapa sobre el marco y atornillar con arandela
    tapa_final = ["Tapa capa inferior (oculta)", "Tapa capa superior (visible)"] if doble else ["Tapa"]
    paso("Coloca la tapa sobre el marco y aprieta los tornillos",
         "Pon el marco de pie en su lugar y apoya la tapa encima, alineada con el vuelo parejo "
         f"por los cuatro lados. Desde abajo, mete los {num_orejas} tornillos para aglomerado "
         f"{largo_tornillo} mm con su arandela a través de cada oreja hacia los agujeros guía. "
         "Apriétalos con destornillador de estrella y para cuando la arandela quede firme.",
         piezas=tapa_final,
         herraje=f"Tornillo para aglomerado {largo_tornillo} mm + arandela para tornillo de 5 mm",
         tip="Presenta primero todos los tornillos sin apretar del todo y ajústalos recién cuando todos hayan entrado.")

    # (h) Regular las patas
    paso("Regula las patas",
         "Enrosca una pata regulable M8 en la tuerca soldada dentro de la tapa de pata de cada "
         "una de las patas del marco. Gíralas con la mano hasta que todas queden firmes contra "
         "el piso y la tapa quede nivelada.",
         piezas=["Pata delantera (izq)", "Pata delantera (der)",
                 "Pata trasera (izq)", "Pata trasera (der)"],
         herraje="Pata regulable M8 + tapa de pata con tuerca M8",
         tip="Si el piso está desnivelado, regula solo la pata que quede en el aire.")

    # (i) Comprobar que no baila
    paso("Comprueba que no baila",
         "Empuja suavemente el escritorio desde el frente y desde un costado, y apoya las manos "
         "en cada esquina. No debe cojear ni moverse. Si notas algún balanceo, vuelve a ajustar "
         "la pata regulable correspondiente y revisa que los tornillos de la tapa estén firmes.",
         tip="Para mover el escritorio más adelante, levántalo entre dos personas o retira la tapa.")
    return pasos


def instrucciones_armado(mueble, receta):
    """Punto de entrada: devuelve la lista de pasos según el tipo de mueble."""
    if receta["tipo_mueble"] == "ropero":
        return instrucciones_ropero(mueble, receta)
    if receta["tipo_mueble"] == "escritorio_metal":
        return instrucciones_escritorio_metal(mueble, receta)
    return instrucciones_escritorio(mueble, receta)


def generar_instrucciones(mueble, receta, ruta_md):
    """Escribe instrucciones_armado.md."""
    pasos = instrucciones_armado(mueble, receta)
    if receta["tipo_mueble"] == "escritorio_metal":
        aviso_cabecera = (
            "> **Consejo antes de empezar:** trabaja sobre una superficie limpia y protegida "
            "para no rayar la melamina ni la pintura del marco."
        )
    else:
        aviso_cabecera = (
            "> **Regla de oro de la melamina:** pre-perforá SIEMPRE antes de atornillar, para "
            "que el canto no reviente (R-09). Y nunca arrastres el mueble ya armado (R-26)."
        )
    lineas = [
        f"# Guía de armado paso a paso — {mueble.nombre}",
        "",
        f"Mueble de {mueble.dimensiones_texto()}.",
        "",
        aviso_cabecera,
        "",
    ]
    for p in pasos:
        lineas.append(f"## Paso {p['n']}: {p['titulo']}")
        lineas.append("")
        lineas.append(p["texto"])
        if p["piezas"]:
            lineas.append("")
            lineas.append(f"- **Piezas:** {', '.join(p['piezas'])}")
        if p["herraje"]:
            lineas.append(f"- **Herraje:** {p['herraje']}")
        if p["tip"]:
            lineas.append(f"- 💡 {p['tip']}")
        lineas.append("")
    with open(ruta_md, "w", encoding="utf-8") as f:
        f.write("\n".join(lineas))
    return ruta_md
