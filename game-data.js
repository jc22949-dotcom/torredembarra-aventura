/**
 * TORREDEMBARRA ADVENTURE - DATOS DEL JUEGO
 * Toda la información del juego: localizaciones, puzzles, logros, personajes, etc.
 */

const GAME_DATA = {
    // Configuración general
    config: {
        title: "Torredembarra: La Aventura del Guardián",
        version: "1.0.0",
        schemaVersion: 2,
        totalFragments: 8,
        autoSaveInterval: 30000, // 30 segundos
        storageKey: "torredembarra_adventure_save"
    },

    // Personajes jugables
    // Fase 4A: cada explorador tiene una habilidad pasiva real definida en `passiveBonus`.
    // Estructura de passiveBonus:
    //   id          -> identificador único de la habilidad
    //   type        -> tipo principal ('trivia' | 'hiddenObject' | 'memory' | 'slider' | 'sequence' | 'xp' | 'all')
    //   appliesTo   -> tipos de mini-juego donde se aplica (['all'] = cualquier actividad)
    //   name        -> nombre visible de la habilidad
    //   icon        -> emoji de la habilidad
    //   description -> explicación clara para el jugador (visible en la tarjeta del personaje)
    //   badge/badges-> texto de la insignia que aparece en la cabecera del mini-juego
    //   effects     -> parámetros numéricos que leen MiniGames y GameEngine
    characters: [
        {
            id: "marina",
            name: "Marina",
            avatar: "🧜‍♀️",
            description: "Historiadora del patrimonio de Torredembarra. Su habilidad pasiva, Memoria del Patrimonio, descarta automáticamente una opción incorrecta en cada pregunta de trivia.",
            description_ca: "Historiadora del patrimoni de Torredembarra. La seva habilitat passiva, Memòria del Patrimoni, descarta automàticament una opció incorrecta en cada pregunta de trivia.",
            specialty: "historia",
            specialtyLabel: "Historia y Patrimonio",
            specialtyLabel_ca: "Història i Patrimoni",
            color: "#4ecdc4",
            passiveBonus: {
                id: "trivia-eliminate-one",
                type: "trivia",
                appliesTo: ["trivia"],
                name: "Memoria del Patrimonio",
                name_ca: "Memòria del Patrimoni",
                icon: "🔎",
                description: "Descarta automáticamente 1 opción incorrecta en cada pregunta de trivia (nunca la correcta).",
                description_ca: "Descarta automàticament 1 opció incorrecta en cada pregunta de trivia (mai la correcta).",
                badge: "1 opción descartada por pregunta",
                badge_ca: "1 opció descartada per pregunta",
                effects: {
                    eliminateOptions: 1
                }
            }
        },
        {
            id: "lluc",
            name: "Lluc",
            avatar: "🌿",
            description: "Explorador de la naturaleza y ecologista. Su habilidad pasiva, Instinto del Bosque, resalta al inicio un objeto oculto o una pareja de cartas.",
            description_ca: "Explorador de la natura i ecologista. La seva habilitat passiva, Instint del Bosc, ressalta a l'inici un objecte amagat o una parella de cartes.",
            specialty: "naturaleza",
            specialtyLabel: "Naturaleza y Ecología",
            specialtyLabel_ca: "Natura i Ecologia",
            color: "#2ecc71",
            passiveBonus: {
                id: "nature-highlight",
                type: "hiddenObject",
                appliesTo: ["hiddenObject", "memory"],
                name: "Instinto del Bosque",
                name_ca: "Instint del Bosc",
                icon: "👁️",
                description: "Al empezar una búsqueda resalta 1 objeto oculto y al empezar una partida de memoria revela brevemente 1 pareja.",
                description_ca: "En començar una cerca ressalta 1 objecte amagat i en començar una partida de memòria revela breument 1 parella.",
                badges: {
                    hiddenObject: "1 objeto resaltado al inicio",
                    memory: "1 pareja revelada al inicio"
                },
                badges_ca: {
                    hiddenObject: "1 objecte resaltat a l'inici",
                    memory: "1 parella revelada a l'inici"
                },
                badge: "1 pista visual al inicio",
                badge_ca: "1 pista visual a l'inici",
                effects: {
                    highlightObjects: 1,
                    highlightObjectMs: 1500,
                    previewPairs: 1,
                    previewPairMs: 1000
                }
            }
        },
        {
            id: "ana",
            name: "Ana",
            avatar: "🎨",
            description: "Alma creativa de la cultura, las tradiciones y la gastronomía. Su habilidad pasiva, Alma Creativa, otorga un 15 % más de XP y añade una curiosidad cultural extra al completar actividades.",
            description_ca: "Ànima creativa de la cultura, les tradicions i la gastronomia. La seva habilitat passiva, Ànima Creativa, atorga un 15 % més de XP i afegeix una curiositat cultural extra en completar activitats.",
            specialty: "cultura",
            specialtyLabel: "Cultura y Gastronomía",
            specialtyLabel_ca: "Cultura i Gastronomia",
            color: "#9b59b6",
            passiveBonus: {
                id: "xp-and-curiosity",
                type: "xp",
                appliesTo: ["all"],
                name: "Alma Creativa",
                name_ca: "Ànima Creativa",
                icon: "✨",
                description: "+15 % de XP al completar actividades y una curiosidad cultural extra en las recompensas.",
                description_ca: "+15 % de XP en completar activitats i una curiositat cultural extra a les recompenses.",
                badge: "+15 % de XP y una curiosidad cultural extra",
                badge_ca: "+15 % de XP i una curiositat cultural extra",
                effects: {
                    xpMultiplier: 1.15,
                    extraCuriosity: true
                }
            }
        },
        {
            id: "pol",
            name: "Pol",
            avatar: "🧩",
            description: "Mente lógica y amante de los retos. Su habilidad pasiva, Mente Lógica, concede 15 segundos extra en el puzzle deslizante y ralentiza un 25 % la secuencia inicial.",
            description_ca: "Ment lògica i amant dels reptes. La seva habilitat passiva, Ment Lògica, concedeix 15 segons extra en el puzle lliscant i alenteix un 25 % la seqüència inicial.",
            specialty: "logica",
            specialtyLabel: "Lógica e Ingenio",
            specialtyLabel_ca: "Lògica i Enginy",
            color: "#d4956a",
            passiveBonus: {
                id: "logic-head-start",
                type: "slider",
                appliesTo: ["slider", "sequence"],
                name: "Mente Lógica",
                name_ca: "Ment Lògica",
                icon: "🧠",
                description: "Concede 15 segundos extra para lograr el reto perfecto en el puzzle deslizante y hace la secuencia un 25 % más lenta.",
                description_ca: "Concedeix 15 segons extra per aconseguir el repte perfecte en el puzle lliscant i fa la seqüència un 25 % més lenta.",
                badges: {
                    slider: "+15 s de margen para el reto perfecto",
                    sequence: "secuencia un 25 % más lenta"
                },
                badges_ca: {
                    slider: "+15 s de marge per al repte perfecte",
                    sequence: "seqüència un 25 % més lenta"
                },
                badge: "+15 s y secuencia más lenta",
                badge_ca: "+15 s i seqüència més lenta",
                effects: {
                    sliderPerfectTimeBonusMs: 15000,
                    sequenceShowTimeMultiplier: 1.25
                }
            }
        }
    ],

    // Localizaciones principales (orden de desbloqueo sugerido)
    // Localizaciones principales (orden de desbloqueo sugerido)
    locations: [
        {
            id: "castell",
            order: 1,
            unlockAfter: null,
            name: "Castillo de Torredembarra",
            name_ca: "Castell de Torredembarra",
            shortName: "Castillo",
            shortName_ca: "Castell",
            icon: "🏰",
            position: { x: 27.0, y: 30.4 },
            unlocked: true,
            completed: false,
            description: "El castillo de Torredembarra, también conocido como Castell dels Icart, es el único edificio civil de nueva planta del Renacimiento catalán que se conserva en Cataluña. Se empezó a construir en el siglo XVI y hoy es la sede del Ayuntamiento.",
            description_ca: "El castell de Torredembarra, també conegut com a Castell dels Icart, és l'únic edifici civil de nova planta del Renaixement català que es conserva a Catalunya. Es va començar a construir al segle XVI i avui és la seu de l'Ajuntament.",
            history: "Lo mandó construir en 1565 Lluís d'Icart, señor de la villa y alto cargo del gobierno de Nápoles, siguiendo el modelo de la escuela del Camp de Tarragona, vinculada al maestro Pere Blai. Es una residencia-fortaleza de planta cuadrada con cuatro torres en las esquinas y un patio central porticado; la bóveda entre la puerta principal y el patio se atribuye a Pere Blai. Fue declarado Bien Cultural de Interés Nacional (BCIN), resultó dañado en las Guerras Carlistas —en la batalla del 15 de abril de 1874— y desde el año 2000 es la sede del Ayuntamiento de Torredembarra.",
            history_ca: "El va manar construir el 1565 Lluís d'Icart, senyor de la vila i alt càrrec del govern de Nàpols, seguint el model de l'escola del Camp de Tarragona, vinculada al mestre Pere Blai. És una residència-fortalesa de planta quadrada amb quatre torres als cantons i un pati central porticat; la volta entre la porta principal i el pati s'atribueix a Pere Blai. Va ser declarat Bé Cultural d'Interès Nacional (BCIN), va resultar danyat a les Guerres Carlines —a la batalla del 15 d'abril de 1874— i des de l'any 2000 és la seu de l'Ajuntament de Torredembarra.",
            curiosities: [
                "Se comenzó a construir en 1565 por orden de Lluís d'Icart, señor de la villa.",
                "Tiene planta cuadrada, cuatro torres en las esquinas y un patio central porticado con arcadas.",
                "La bóveda entre la puerta principal y el patio se atribuye al maestro Pere Blai.",
                "Es el único edificio civil de nueva planta del Renacimiento catalán que se conserva en Cataluña.",
                "El 15 de abril de 1874 sufrió daños en una batalla de las Guerras Carlistas; desde el año 2000 alberga el Ayuntamiento."
            ],
            curiosities_ca: [
                "Es va començar a construir el 1565 per ordre de Lluís d'Icart, senyor de la vila.",
                "Té planta quadrada, quatre torres als cantons i un pati central porticat amb arcades.",
                "La volta entre la porta principal i el pati s'atribueix al mestre Pere Blai.",
                "És l'únic edifici civil de nova planta del Renaixement català que es conserva a Catalunya.",
                "El 15 d'abril de 1874 va patir danys en una batalla de les Guerres Carlines; des de l'any 2000 acull l'Ajuntament."
            ],
            activities: [
                {
                    id: "castell-heraldry",
                    type: "memory",
                    title: "Símbolos del Castillo",
                    title_ca: "Símbols del Castell",
                    description: "Encuentra las parejas de símbolos que evocan el castillo renacentista: torres, coronas, escudos y estrellas.",
                    description_ca: "Troba les parelles de símbols que evoquen el castell renaixentista: torres, corones, escuts i estrelles.",
                    icon: "🛡️",
                    reward: { type: "fragment", fragmentId: "castell", name: "Fragmento de la Torre", name_ca: "Fragment de la Torre", icon: "🏰" },
                    rewardXP: 100,
                    difficulty: "fácil",
                    config: {
                        pairs: 6,
                        theme: "castle",
                        symbols: ["🦁", "🏰", "⚔️", "👑", "🦅", "🌊", "🌿", "⭐"]
                    }
                },
                {
                    id: "castell-trivia",
                    type: "trivia",
                    title: "Guardianes del Castillo",
                    title_ca: "Guardians del Castell",
                    description: "Responde preguntas sobre la historia y la arquitectura del castillo.",
                    description_ca: "Respon preguntes sobre la història i l'arquitectura del castell.",
                    icon: "❓",
                    reward: { type: "item", itemId: "llave-antigua", name: "Llave Antigua", name_ca: "Clau Antiga", icon: "🔑", description: "Una llave de hierro forjado, oxidada por el tiempo.", description_ca: "Una clau de ferro forjat, oxidada pel temps." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿En qué año se empezó a construir el castillo actual?",
                                question_ca: "En quin any es va començar a construir el castell actual?",
                                options: ["1454", "1565", "1640", "1771"],
                                options_ca: ["1454", "1565", "1640", "1771"],
                                correct: 1,
                                explanation: "Lluís d'Icart, señor de la villa, mandó iniciar las obras en 1565. Se construyó como edificio de nueva planta.",
                                explanation_ca: "Lluís d'Icart, senyor de la vila, va manar iniciar les obres el 1565. Es va construir com a edifici de nova planta."
                            },
                            {
                                question: "¿Qué hace singular al castillo de Torredembarra?",
                                question_ca: "Què fa singular el castell de Torredembarra?",
                                options: ["Es el único edificio civil de nueva planta del Renacimiento catalán que se conserva en Cataluña", "Fue construido por los romanos", "Es un faro del siglo XX", "Fue levantado en el siglo XIII"],
                                options_ca: ["És l'únic edifici civil de nova planta del Renaixement català que es conserva a Catalunya", "El van construir els romans", "És un far del segle XX", "Es va aixecar al segle XIII"],
                                correct: 0,
                                explanation: "Es el único edificio civil de nueva planta del Renacimiento catalán que se conserva en Cataluña.",
                                explanation_ca: "És l'únic edifici civil de nova planta del Renaixement català que es conserva a Catalunya."
                            },
                            {
                                question: "¿Qué elemento arquitectónico se atribuye al maestro Pere Blai?",
                                question_ca: "Quin element arquitectònic s'atribueix al mestre Pere Blai?",
                                options: ["La bóveda entre la puerta principal y el patio", "El campanario de 37 metros", "El faro de la Punta de la Galera", "El portal de la muralla"],
                                options_ca: ["La volta entre la porta principal i el pati", "El campanar de 37 metres", "El far de la Punta de la Galera", "El portal de la muralla"],
                                correct: 0,
                                explanation: "La bóveda que cubre el tramo entre la puerta principal y el patio porticado se atribuye a Pere Blai, maestro de la escuela del Camp de Tarragona.",
                                explanation_ca: "La volta que cobreix el tram entre la porta principal i el pati porticat s'atribueix a Pere Blai, mestre de l'escola del Camp de Tarragona."
                            },
                            {
                                question: "¿Qué institución ocupa el castillo desde el año 2000?",
                                question_ca: "Quina institució ocupa el castell des de l'any 2000?",
                                options: ["El Ayuntamiento", "La Biblioteca", "El Museo", "Una escuela de música"],
                                options_ca: ["L'Ajuntament", "La Biblioteca", "El Museu", "Una escola de música"],
                                correct: 0,
                                explanation: "Desde el año 2000 el Castell dels Icart es la sede del Ayuntamiento de Torredembarra.",
                                explanation_ca: "Des de l'any 2000 el Castell dels Icart és la seu de l'Ajuntament de Torredembarra."
                            },
                            {
                                question: "¿Qué ocurrió en el castillo el 15 de abril de 1874?",
                                question_ca: "Què va passar al castell el 15 d'abril de 1874?",
                                options: ["Sufrió daños en una batalla de las Guerras Carlistas", "Se encendió el faro por primera vez", "Se inauguró la iglesia de Sant Pere", "Se celebró el primer mercado semanal"],
                                options_ca: ["Va patir danys en una batalla de les Guerres Carlines", "Es va encendre el far per primera vegada", "Es va inaugurar l'església de Sant Pere", "Es va celebrar el primer mercat setmanal"],
                                correct: 0,
                                explanation: "El castillo resultó dañado durante las Guerras Carlistas, en la batalla del 15 de abril de 1874.",
                                explanation_ca: "El castell va resultar danyat durant les Guerres Carlines, a la batalla del 15 d'abril de 1874."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "castell",
                name: "Fragmento de la Torre",
                name_ca: "Fragment de la Torre",
                icon: "🏰",
                description: "Un trozo de piedra dorada que brilla con la fuerza de la historia.",
                description_ca: "Un tros de pedra daurada que brilla amb la força de la història."
            }
        },
        {
            id: "iglesia",
            order: 2,
            unlockAfter: "castell",
            name: "Iglesia de Sant Pere",
            name_ca: "Església de Sant Pere",
            shortName: "Iglesia",
            shortName_ca: "Església",
            icon: "⛪",
            position: { x: 31.5, y: 35.2 },
            unlocked: true,
            completed: false,
            description: "Iglesia de estilo renacentista y barroco construida por etapas entre los siglos XV y XVIII. Su campanario barroco de 37,08 m es una referencia visual en todo el pueblo.",
            description_ca: "Església d'estil renaixentista i barroc construïda per etapes entre els segles XV i XVIII. El seu campanar barroc de 37,08 m és una referència visual a tot el poble.",
            history: "Se levanta donde hubo un templo anterior documentado desde el siglo XIII, cuando la población era Torre de Clarà. Las obras empezaron en 1454 y en 1558 el maestro de obras tarraconense Bernat Cassany impulsó su construcción; entre 1676 y 1680 se hicieron reformas y entre 1771 y 1774 se construyeron el transepto y el ábside. Tiene una portada renacentista 'a la romana' con columnas corintias estriadas y frontón triangular, un campanario barroco de 37,08 m levantado entre 1558 y 1763, un órgano barroco de 1705 de los hermanos Guilla de Tremp y una pintura de Santa Rosalia del siglo XVII. Las campanas y ornamentos antiguos se perdieron en 1936; las campanas actuales, como la Romana (Sant Pere) y la Major (Santa Rosalia), se refundieron en 1939 y 1940.",
            history_ca: "S'aixeca on hi va haver un temple anterior documentat des del segle XIII, quan la població era Torre de Clarà. Les obres van començar el 1454 i el 1558 el mestre d'obres tarragoní Bernat Cassany va impulsar-ne la construcció; entre 1676 i 1680 s'hi van fer reformes i entre 1771 i 1774 es van construir el creuer i l'absis. Té una portada renaixentista 'a la romana' amb columnes corínties estriades i frontó triangular, un campanar barroc de 37,08 m aixecat entre 1558 i 1763, un orgue barroc de 1705 dels germans Guilla de Tremp i una pintura de Santa Rosalia del segle XVII. Les campanes i ornaments antics es van perdre el 1936; les campanes actuals, com la Romana (Sant Pere) i la Major (Santa Rosalia), es van refondre el 1939 i el 1940.",
            curiosities: [
                "La portada principal es renacentista, 'a la romana', con columnas corintias estriadas y frontón triangular.",
                "El campanario barroco mide 37,08 m y se construyó entre 1558 y 1763.",
                "Las campanas actuales, como la Romana (Sant Pere) y la Major (Santa Rosalia), se refundieron en 1939 y 1940 tras perderse las antiguas en 1936.",
                "El órgano barroco es de 1705 y lo construyeron los hermanos Guilla, de Tremp.",
                "En el interior se conserva una pintura de Santa Rosalia del siglo XVII."
            ],
            curiosities_ca: [
                "La portada principal és renaixentista, 'a la romana', amb columnes corínties estriades i frontó triangular.",
                "El campanar barroc fa 37,08 m i es va construir entre 1558 i 1763.",
                "Les campanes actuals, com la Romana (Sant Pere) i la Major (Santa Rosalia), es van refondre el 1939 i el 1940 després de perdre's les antigues el 1936.",
                "L'orgue barroc és de 1705 i el van construir els germans Guilla, de Tremp.",
                "A l'interior es conserva una pintura de Santa Rosalia del segle XVII."
            ],
            activities: [
                {
                    id: "iglesia-bell",
                    type: "sequence",
                    title: "Repique de Sant Pere",
                    title_ca: "Repic de Sant Pere",
                    description: "Repite la secuencia de campanadas de Sant Pere para celebrar la fiesta. Memoriza el ritmo.",
                    description_ca: "Repeteix la seqüència de campanades de Sant Pere per celebrar la festa. Memoritza el ritme.",
                    icon: "🔔",
                    reward: { type: "fragment", fragmentId: "iglesia", name: "Fragmento de la Fe", name_ca: "Fragment de la Fe", icon: "⛪" },
                    rewardXP: 100,
                    difficulty: "medio",
                    config: {
                        initialLength: 3,
                        maxRounds: 7,
                        colors: ["#f9c74f", "#f9844a", "#f94144", "#90be6d", "#43aa8b"],
                        sounds: [261.63, 293.66, 329.63, 349.23, 392.00],
                        showTime: 900,
                        gapTime: 300
                    }
                },
                {
                    id: "iglesia-architecture",
                    type: "slider",
                    title: "Restauración Renacentista",
                    title_ca: "Restauració Renaixentista",
                    description: "Recompone la imagen de la portada renacentista deslizando las piezas.",
                    description_ca: "Recompon la imatge de la portada renaixentista lliscant les peces.",
                    icon: "🧩",
                    reward: { type: "item", itemId: "rosario-antiguo", name: "Rosario Antiguo", name_ca: "Rosari Antic", icon: "📿", description: "Cuentas de madera oscura, gastadas por siglos de oraciones.", description_ca: "Comptes de fusta fosca, gastats per segles d'oracions." },
                    rewardXP: 75,
                    difficulty: "fácil",
                    config: {
                        gridSize: 3,
                        image: "iglesia-portada"
                    }
                }
            ],
            fragment: {
                id: "iglesia",
                name: "Fragmento de la Fe",
                name_ca: "Fragment de la Fe",
                icon: "⛪",
                description: "Un cristal que late al compás de las campanas centenarias.",
                description_ca: "Un vidre que batega al compàs de les campanes centenàries."
            }
        },
        {
            id: "casco",
            order: 3,
            unlockAfter: "iglesia",
            name: "Casco Antiguo",
            name_ca: "Centre Històric",
            shortName: "Casco",
            shortName_ca: "Centre Històric",
            icon: "🏘️",
            position: { x: 22.0, y: 26.4 },
            unlocked: false,
            completed: false,
            description: "El corazón histórico de Torredembarra, con calles estrechas y edificios que recuerdan su pasado medieval y moderno. Aquí se encuentran la Torre de la Vila, la muralla del siglo XVII y el edificio Antoni Roig.",
            description_ca: "El cor històric de Torredembarra, amb carrers estrets i edificis que recorden el seu passat medieval i modern. Aquí es troben la Torre de la Vila, la muralla del segle XVII i l'edifici Antoni Roig.",
            history: "El núcleo original de la villa creció junto al castillo y la iglesia de Sant Pere. La Torre de la Vila, de los siglos XII-XIII y estilo mudéjar, es el edificio más antiguo que se conserva, pudo formar parte del castillo viejo y dio nombre al pueblo (Torre de Clarà / Torredembarra). De la muralla del siglo XVII quedan los portales de Padrines y de la Bassa y un contrafuerte en la calle Mañé i Flaquer. El recorrido por el centro histórico, de unos 2.000 metros, incluye también el Edificio Antoni Roig, antigua Escuela Roig inaugurada en 1892. En el término municipal se encuentra la Vil·la del Moro, un yacimiento romano con termas, zona de servicios y sector residencial.",
            history_ca: "El nucli original de la vila va créixer al costat del castell i de l'església de Sant Pere. La Torre de la Vila, dels segles XII-XIII i estil mudèjar, és l'edifici més antic que es conserva, va poder formar part del castell vell i va donar nom al poble (Torre de Clarà / Torredembarra). De la muralla del segle XVII queden els portals de Padrines i de la Bassa i un contrafort al carrer Mañé i Flaquer. El recorregut pel centre històric, d'uns 2.000 metres, inclou també l'Edifici Antoni Roig, antiga Escola Roig inaugurada el 1892. Al terme municipal es troba la Vil·la del Moro, un jaciment romà amb termes, àrea de serveis i sector residencial.",
            curiosities: [
                "La Torre de la Vila, junto a Sant Pere, es el edificio más antiguo de Torredembarra (siglos XII-XIII) y es de estilo mudéjar.",
                "La Torre de la Vila era una torre de defensa y vigilancia que dio nombre al pueblo: Torre de Clarà / Torredembarra.",
                "De la muralla del siglo XVII se conservan los portales de Padrines y de la Bassa; también queda un contrafuerte en la calle Mañé i Flaquer.",
                "El Edificio Antoni Roig se inauguró en 1892 como Escuela Roig, gracias al indià Antoni Roig i Copons; hoy acoge servicios municipales de educación y bienestar social.",
                "El yacimiento romano de la Vil·la del Moro tiene termas, zona de servicios y sector residencial, con dos fases: republicana (siglos II a. C.-I d. C.) y augusta (siglos I-II d. C.).",
                "El recorrido por el centro histórico mide unos 2.000 metros y dura aproximadamente 1 hora y 15 minutos."
            ],
            curiosities_ca: [
                "La Torre de la Vila, al costat de Sant Pere, és l'edifici més antic de Torredembarra (segles XII-XIII) i és d'estil mudèjar.",
                "La Torre de la Vila era una torre de defensa i vigilància que va donar nom al poble: Torre de Clarà / Torredembarra.",
                "De la muralla del segle XVII es conserven els portals de Padrines i de la Bassa; també queda un contrafort al carrer Mañé i Flaquer.",
                "L'Edifici Antoni Roig es va inaugurar el 1892 com a Escola Roig, gràcies a l'indià Antoni Roig i Copons; avui acull serveis municipals d'educació i benestar social.",
                "El jaciment romà de la Vil·la del Moro té termes, àrea de serveis i sector residencial, amb dues fases: republicana (segles II a. C.-I d. C.) i augusta (segles I-II d. C.).",
                "El recorregut pel centre històric fa uns 2.000 metres i dura aproximadament 1 hora i 15 minuts."
            ],
            activities: [
                {
                    id: "casco-hidden",
                    type: "hiddenObject",
                    title: "Secretos del Centro Histórico",
                    title_ca: "Secrets del Centre Històric",
                    description: "Busca los detalles escondidos en las fachadas y plazas del centro histórico.",
                    description_ca: "Troba els detalls amagats a les façanes i places del centre històric.",
                    icon: "🔍",
                    reward: { type: "fragment", fragmentId: "casco", name: "Fragmento del Tiempo", name_ca: "Fragment del Temps", icon: "🏘️" },
                    rewardXP: 100,
                    difficulty: "fácil",
                    config: {
                        scene: "casco-centro",
                        objects: [
                            { id: "torre-vila", name: "Torre de la Vila", name_ca: "Torre de la Vila", icon: "🗼", x: 25, y: 35 },
                            { id: "portal-bassa", name: "Portal de la Bassa", name_ca: "Portal de la Bassa", icon: "🚪", x: 70, y: 40 },
                            { id: "portal-padrines", name: "Portal de Padrines", name_ca: "Portal de Padrines", icon: "🏛️", x: 15, y: 70 },
                            { id: "balcon", name: "Balcón de hierro forjado", name_ca: "Balcó de ferro forjat", icon: "🪟", x: 55, y: 25 },
                            { id: "ventana", name: "Ventana de piedra", name_ca: "Finestra de pedra", icon: "🧱", x: 85, y: 75 }
                        ]
                    }
                },
                {
                    id: "casco-trivia",
                    type: "trivia",
                    title: "Vida en la Villa",
                    title_ca: "Vida a la Vila",
                    description: "¿Cómo era Torredembarra en la Edad Media y en su historia moderna?",
                    description_ca: "Com era Torredembarra a l'Edat Mitjana i en la seva història moderna?",
                    icon: "❓",
                    reward: { type: "item", itemId: "moneda-antigua", name: "Moneda Antigua", name_ca: "Moneda Antiga", icon: "🪙", description: "Una pequeña moneda antigua de plata y vellón.", description_ca: "Una petita moneda antiga de plata i billó." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Qué es la Torre de la Vila?",
                                question_ca: "Què és la Torre de la Vila?",
                                options: ["Una torre defensiva medieval que pudo formar parte del castillo viejo", "El campanario de la iglesia de Sant Pere", "Un faro construido en 1999", "El ayuntamiento del siglo XVI"],
                                options_ca: ["Una torre defensiva medieval que va poder formar part del castell vell", "El campanar de l'església de Sant Pere", "Un far construït el 1999", "L'ajuntament del segle XVI"],
                                correct: 0,
                                explanation: "La Torre de la Vila, junto a la iglesia de Sant Pere, es el edificio más antiguo que se conserva, probablemente de los siglos XII-XIII y de estilo mudéjar. Pudo formar parte del castillo viejo y dio nombre al pueblo.",
                                explanation_ca: "La Torre de la Vila, al costat de l'església de Sant Pere, és l'edifici més antic que es conserva, probablement dels segles XII-XIII i d'estil mudèjar. Va poder formar part del castell vell i va donar nom al poble."
                            },
                            {
                                question: "¿Qué portales de la muralla del siglo XVII se conservan?",
                                question_ca: "Quins portals de la muralla del segle XVII es conserven?",
                                options: ["Los de Padrines y la Bassa", "Los de Sant Pere y del Forn", "Solo el de la Galera", "Ninguno"],
                                options_ca: ["Els de Padrines i la Bassa", "Els de Sant Pere i del Forn", "Només el de la Galera", "Cap"],
                                correct: 0,
                                explanation: "De la muralla del siglo XVII quedan el portal de Padrines (carretera de la Riera - plaza del Castell), el de la Bassa (calle Ample) y restos de un contrafuerte en la calle Mañé i Flaquer.",
                                explanation_ca: "De la muralla del segle XVII queden el portal de Padrines (carretera de la Riera - plaça del Castell), el de la Bassa (carrer Ample) i restes d'un contrafort al carrer Mañé i Flaquer."
                            },
                            {
                                question: "¿Qué edificio se inauguró en 1892 como Escuela Roig?",
                                question_ca: "Quin edifici es va inaugurar el 1892 com a Escola Roig?",
                                options: ["El Edificio Antoni Roig", "El Castillo dels Icart", "Cal Bofill", "La Torre de la Vila"],
                                options_ca: ["L'Edifici Antoni Roig", "El Castell dels Icart", "Cal Bofill", "La Torre de la Vila"],
                                correct: 0,
                                explanation: "El Edificio Antoni Roig, de estilo modernista, se inauguró en 1892. Fue la antigua Escuela Roig, fundada gracias al indià Antoni Roig i Copons.",
                                explanation_ca: "L'Edifici Antoni Roig, d'estil modernista, es va inaugurar el 1892. Va ser l'antiga Escola Roig, fundada gràcies a l'indià Antoni Roig i Copons."
                            },
                            {
                                question: "¿Qué restos romanos se conservan en la Vil·la del Moro?",
                                question_ca: "Quines restes romanes es conserven a la Vil·la del Moro?",
                                options: ["Termas, zona de servicios y sector residencial", "Un anfiteatro y un circo", "Una muralla del siglo XVII", "Un castillo renacentista"],
                                options_ca: ["Termes, àrea de serveis i sector residencial", "Un amfiteatre i un circ", "Una muralla del segle XVII", "Un castell renaixentista"],
                                correct: 0,
                                explanation: "La Vil·la del Moro tiene un conjunto termal, un área de servicios y un sector residencial, con dos fases constructivas: republicana (siglos II a. C.-I d. C.) y augusta (siglos I-II d. C.).",
                                explanation_ca: "La Vil·la del Moro té un conjunt termal, una àrea de serveis i un sector residencial, amb dues fases constructives: republicana (segles II a. C.-I d. C.) i augusta (segles I-II d. C.)."
                            },
                            {
                                question: "¿Cuándo se celebra principalmente la Festa Major de Santa Rosalia en Torredembarra?",
                                question_ca: "Quan se celebra principalment la Festa Major de Santa Rosalia a Torredembarra?",
                                options: ["Entre finales de agosto y el 4 de septiembre", "Solo el 15 de julio", "El 1 de enero", "En Semana Santa"],
                                options_ca: ["Entre finals d'agost i el 4 de setembre", "Només el 15 de juliol", "L'1 de gener", "A Setmana Santa"],
                                correct: 0,
                                explanation: "La Festa Major se celebra entre finales de agosto y el 4 de septiembre. El Seguici Popular despliega su riqueza en cercavilas, correfocs, bailes, bailes hablados, entremeses y castillos humanos.",
                                explanation_ca: "La Festa Major se celebra entre finals d'agost i el 4 de setembre. El Seguici Popular desplega la seva riquesa en cercaviles, correfocs, balls, balls parlats, entremesos i castells."
                            },
                            {
                                question: "¿Qué se conmemora el 15 de julio en Torredembarra?",
                                question_ca: "Què es commemora el 15 de juliol a Torredembarra?",
                                options: ["La fiesta votiva del Quadre de Santa Rosalia, nacida en 1640", "La llegada del faro", "La construcción del castillo", "El mercado de antigüedades"],
                                options_ca: ["La festa votiva del Quadre de Santa Rosalia, nascuda el 1640", "L'arribada del far", "La construcció del castell", "El mercat d'antiguitats"],
                                correct: 0,
                                explanation: "Cada 15 de julio se celebra la fiesta votiva del Quadre de Santa Rosalia, que recuerda el milagro de 1640 cuando la peste desapareció. El cuadro sale en procesión desde la parroquia de Sant Pere hasta Cal Saia, en el número 8 de la calle Ample.",
                                explanation_ca: "Cada 15 de juliol se celebra la festa votiva del Quadre de Santa Rosalia, que recorda el miracle del 1640 quan la pesta va desaparèixer. El quadre surt en processó des de la parròquia de Sant Pere fins a Cal Saia, al número 8 del carrer Ample."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "casco",
                name: "Fragmento del Tiempo",
                name_ca: "Fragment del Temps",
                icon: "🏘️",
                description: "Arena dorada que guarda la memoria de las piedras antiguas del centro histórico.",
                description_ca: "Sorra daurada que guarda la memòria de les pedres antigues del centre històric."
            }
        },
        {
            id: "mercado",
            order: 4,
            unlockAfter: "casco",
            name: "Mercados de Torredembarra",
            name_ca: "Mercats de Torredembarra",
            shortName: "Mercado",
            shortName_ca: "Mercat",
            icon: "🏪",
            position: { x: 38.5, y: 39.2 },
            unlocked: false,
            completed: false,
            description: "Dos mercados al aire libre forman parte de la vida cotidiana del pueblo: el mercado semanal de los martes y el mercado de antigüedades de los sábados por la tarde.",
            description_ca: "Dos mercats a l'aire lliure formen part de la vida quotidiana del poble: el mercat setmanal dels dimarts i el mercat d'antiguitats dels dissabtes a la tarda.",
            history: "El mercado semanal se celebra los martes por la mañana en el aparcamiento de Mañé i Flaquer, con decenas de paradas de alimentación, ropa, calzado, hogar y juguetes, y se regula por la ordenanza municipal de mercados de venta no sedentaria. El mercado de antigüedades reúne libros, bisutería artesanal y objetos de coleccionismo los sábados por la tarde entre la plaza del Castell, la calle Joan Güell y la calle Ample; se rige por el reglamento de 1995.",
            history_ca: "El mercat setmanal se celebra els dimarts al matí a l'aparcament de Mañé i Flaquer, amb desenes de parades d'alimentació, roba, calçat, llar i joguines, i es regula per l'ordenança municipal de mercats de venda no sedentària. El mercat d'antiguitats aplega llibres, bijuteria artesanal i objectes de col·leccionisme els dissabtes a la tarda entre la plaça del Castell, el carrer Joan Güell i el carrer Ample; es regeix pel reglament de 1995.",
            curiosities: [
                "El mercado semanal de los martes tiene actualmente 61 paradas y se celebra de 7 a 14 h aproximadamente.",
                "El mercado de antigüedades de los sábados reúne unas 5 paradas autorizadas en horario aproximado de 16 a 21 h.",
                "En el mercado semanal se encuentran fruta y verdura, embutidos y quesos, pollo al asta, especias, miel o churros, además de ropa, calzado y juguetes.",
                "El mercado de antigüedades vende libros, bisutería artesanal y pequeños objetos de coleccionismo."
            ],
            curiosities_ca: [
                "El mercat setmanal dels dimarts té actualment 61 parades i se celebra de 7 a 14 h aproximadament.",
                "El mercat d'antiguitats dels dissabtes aplega unes 5 parades autoritzades en horari aproximat de 16 a 21 h.",
                "Al mercat setmanal s'hi troben fruita i verdura, embotits i formatges, pollastre a l'ast, espècies, mel o xurros, a més de roba, calçat i joguines.",
                "El mercat d'antiguitats ven llibres, bijuteria artesanal i petits objectes de col·leccionisme."
            ],
            activities: [
                {
                    id: "mercado-memory",
                    type: "memory",
                    title: "Puestos del Mercado",
                    title_ca: "Parades del Mercat",
                    description: "Empareja productos que puedes encontrar en el mercado: fruta, verdura, pan, queso, miel...",
                    description_ca: "Empareja productes que pots trobar al mercat: fruita, verdura, pa, formatge, mel...",
                    icon: "🛒",
                    reward: { type: "fragment", fragmentId: "mercado", name: "Fragmento del Sabor", name_ca: "Fragment del Sabor", icon: "🏪" },
                    rewardXP: 100,
                    difficulty: "fácil",
                    config: {
                        pairs: 6,
                        theme: "market",
                        symbols: ["🍅", "🥦", "🍞", "🧀", "🍊", "🥔", "🍯", "🍗"]
                    }
                },
                {
                    id: "mercado-recipe",
                    type: "trivia",
                    title: "Compras y Productos del Mercado",
                    title_ca: "Compres i Productes del Mercat",
                    description: "Descubre cuándo y dónde se celebran los mercados de Torredembarra.",
                    description_ca: "Descobreix quan i on se celebren els mercats de Torredembarra.",
                    icon: "🍳",
                    reward: { type: "item", itemId: "receta-abuela", name: "Cuaderno de Cocina", name_ca: "Quadern de Cuina", icon: "📝", description: "Cuaderno con recetas tradicionales de pescado y verduras de la costa.", description_ca: "Quadern amb receptes tradicionals de peix i verdures de la costa." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Qué día se celebra el mercado semanal de Torredembarra?",
                                question_ca: "Quin dia se celebra el mercat setmanal de Torredembarra?",
                                options: ["Lunes", "Martes", "Jueves", "Domingo"],
                                options_ca: ["Dilluns", "Dimarts", "Dijous", "Diumenge"],
                                correct: 1,
                                explanation: "El mercado semanal se celebra todos los martes en el aparcamiento de Mañé i Flaquer, de 7 a 14 h aproximadamente.",
                                explanation_ca: "El mercat setmanal se celebra tots els dimarts a l'aparcament de Mañé i Flaquer, de 7 a 14 h aproximadament."
                            },
                            {
                                question: "¿Dónde se celebra el mercado de antigüedades?",
                                question_ca: "On se celebra el mercat d'antiguitats?",
                                options: ["En la plaza del Castell, la calle Joan Güell y la calle Ample", "En el aparcamiento de Mañé i Flaquer", "En la playa de La Paella", "En Els Muntanyans"],
                                options_ca: ["A la plaça del Castell, el carrer Joan Güell i el carrer Ample", "A l'aparcament de Mañé i Flaquer", "A la platja de La Paella", "Als Muntanyans"],
                                correct: 0,
                                explanation: "El mercado de antigüedades ocupa la plaza del Castell, la calle Joan Güell y la calle Ample los sábados por la tarde, de 16 a 21 h aproximadamente.",
                                explanation_ca: "El mercat d'antiguitats ocupa la plaça del Castell, el carrer Joan Güell i el carrer Ample els dissabtes a la tarda, de 16 a 21 h aproximadament."
                            },
                            {
                                question: "¿Cuántas paradas tiene aproximadamente el mercado semanal?",
                                question_ca: "Quantes parades té aproximadament el mercat setmanal?",
                                options: ["5", "61", "15", "200"],
                                options_ca: ["5", "61", "15", "200"],
                                correct: 1,
                                explanation: "El mercado semanal consta actualmente de 61 paradas.",
                                explanation_ca: "El mercat setmanal consta actualment de 61 parades."
                            },
                            {
                                question: "¿Qué se vende en el mercado de antigüedades?",
                                question_ca: "Què es ven al mercat d'antiguitats?",
                                options: ["Libros, bisutería artesanal y objetos de coleccionismo", "Solo fruta y verdura", "Solo pescado", "Solo ropa"],
                                options_ca: ["Llibres, bijuteria artesanal i objectes de col·leccionisme", "Només fruita i verdura", "Només peix", "Només roba"],
                                correct: 0,
                                explanation: "El mercado de antigüedades, con unas 5 paradas autorizadas, vende libros, bisutería artesanal y pequeños objetos de coleccionismo.",
                                explanation_ca: "El mercat d'antiguitats, amb unes 5 parades autoritzades, ven llibres, bijuteria artesanal i petits objectes de col·leccionisme."
                            },
                            {
                                question: "¿Qué reglamento regula el mercado de antigüedades?",
                                question_ca: "Quin reglament regula el mercat d'antiguitats?",
                                options: ["El reglamento de 1995", "El reglamento de 1565", "El reglamento de 1999", "El reglamento de 2000"],
                                options_ca: ["El reglament de 1995", "El reglament de 1565", "El reglament de 1999", "El reglament de 2000"],
                                correct: 0,
                                explanation: "El mercado de antigüedades se rige por el Reglamento de la muestra-exposición de antigüedades y coleccionismo de Torredembarra del año 1995.",
                                explanation_ca: "El mercat d'antiguitats es regeix pel Reglament de la mostra-exposició d'antiguitats i col·leccionisme de Torredembarra de l'any 1995."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "mercado",
                name: "Fragmento del Sabor",
                name_ca: "Fragment del Sabor",
                icon: "🏪",
                description: "Esencia de mar y huerta, con aroma a productos frescos del mercado.",
                description_ca: "Essència de mar i horta, amb aroma a productes frescos del mercat."
            }
        },
        {
            id: "puerto",
            order: 5,
            unlockAfter: "mercado",
            name: "Puerto Deportivo",
            name_ca: "Port Esportiu",
            shortName: "Puerto",
            shortName_ca: "Port",
            icon: "⛵",
            position: { x: 41.0, y: 68.8 },
            unlocked: false,
            completed: false,
            description: "Puerto deportivo de Torredembarra, junto a la playa de La Paella y al paseo marítimo. Es un buen punto de partida para practicar deportes náuticos en el Mediterráneo.",
            description_ca: "Port esportiu de Torredembarra, a tocar de la platja de La Paella i del passeig marítim. És un bon punt de partida per practicar esports nàutics a la Mediterrània.",
            history: "El puerto deportivo se encuentra en la zona de Els Munts, junto a la playa de La Paella. En la playa hay una zona deportiva con cuatro campos de voleibol y tres de fútbol playa, y en la zona se ofrecen actividades náuticas como submarinismo, snorkel, paddle surf, kayak, esquí acuático o salidas en barco. Cerca se extienden los acantilados de El Roquer, de unos 2.000 metros de longitud y hasta 25 metros de altura.",
            history_ca: "El port esportiu es troba a la zona dels Munts, a tocar de la platja de La Paella. A la platja hi ha una zona esportiva amb quatre camps de voleibol i tres de futbol platja, i a la zona s'ofereixen activitats nàutiques com submarinisme, snorkel, paddle surf, caiac, esquí aquàtic o sortides en vaixell. A prop s'estenen els penya-segats d'El Roquer, d'uns 2.000 metres de longitud i fins a 25 metres d'alçada.",
            curiosities: [
                "La playa de La Paella, junto al puerto, mide unos 800 metros de longitud y tiene una anchura media de 108 metros.",
                "En la zona de Els Munts hay una zona deportiva con cuatro campos de voleibol y tres de fútbol playa.",
                "Desde la zona portuaria se pueden practicar actividades náuticas como submarinismo, snorkel, paddle surf, kayak o esquí acuático.",
                "En la playa de La Paella hay un canal para la entrada y salida de patinetes de agua y un área abalizada para surfistas.",
                "El antiguo barrio de pescadores de Baix a Mar se encuentra muy cerca, con su playa de 800 metros y las rocas sumergidas de Les Antines."
            ],
            curiosities_ca: [
                "La platja de La Paella, a tocar del port, fa uns 800 metres de longitud i té una amplada mitjana de 108 metres.",
                "A la zona dels Munts hi ha una zona esportiva amb quatre camps de voleibol i tres de futbol platja.",
                "Des de la zona portuària es poden practicar activitats nàutiques com submarinisme, snorkel, paddle surf, caiac o esquí aquàtic.",
                "A la platja de La Paella hi ha un canal per a l'entrada i sortida de patinets d'aigua i una àrea abalisada per a surfistes.",
                "L'antic barri de pescadors de Baix a Mar es troba molt a prop, amb la seva platja de 800 metres i les roques submergides de Les Antines."
            ],
            activities: [
                {
                    id: "puerto-sequence",
                    type: "sequence",
                    title: "Luces del Puerto",
                    title_ca: "Llums del Port",
                    description: "Memoriza la secuencia de luces del puerto para guiar un barco a puerto seguro.",
                    description_ca: "Memoritza la seqüència de llums del port per guiar un vaixell a port segur.",
                    icon: "🚨",
                    reward: { type: "fragment", fragmentId: "puerto", name: "Fragmento del Viento", name_ca: "Fragment del Vent", icon: "⛵" },
                    rewardXP: 100,
                    difficulty: "medio",
                    config: {
                        initialLength: 3,
                        maxRounds: 7,
                        colors: ["#ff6b6b", "#4ecdc4", "#f9c74f", "#9b59b6", "#2ecc71", "#ffffff"],
                        sounds: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00],
                        showTime: 900,
                        gapTime: 300
                    }
                },
                {
                    id: "puerto-trivia",
                    type: "trivia",
                    title: "Vida Marinera",
                    title_ca: "Vida Marinera",
                    description: "Actividades náuticas, playas y el antiguo barrio de pescadores de Torredembarra.",
                    description_ca: "Activitats nàutiques, platges i l'antic barri de pescadors de Torredembarra.",
                    icon: "❓",
                    reward: { type: "item", itemId: "nudos-marinero", name: "Manual de Nudos", name_ca: "Manual de Nusos", icon: "🧶", description: "Pequeño libro con nudos marineros explicados paso a paso.", description_ca: "Petit llibre amb nusos mariners explicats pas a pas." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿En qué zona de Torredembarra se encuentra el puerto deportivo, junto a la playa de La Paella?",
                                question_ca: "En quina zona de Torredembarra es troba el port esportiu, a tocar de la platja de La Paella?",
                                options: ["Els Munts", "Els Muntanyans", "El Canyadell", "La Bassa"],
                                options_ca: ["Els Munts", "Els Muntanyans", "El Canyadell", "La Bassa"],
                                correct: 0,
                                explanation: "El puerto deportivo se encuentra en la zona de Els Munts, junto a la playa de La Paella y al paseo marítimo.",
                                explanation_ca: "El port esportiu es troba a la zona dels Munts, a tocar de la platja de La Paella i del passeig marítim."
                            },
                            {
                                question: "¿Qué actividad náutica se puede practicar en la zona de La Paella?",
                                question_ca: "Quina activitat nàutica es pot practicar a la zona de La Paella?",
                                options: ["Submarinismo y snorkel", "Esquí de montaña", "Escalada en hielo", "Caza mayor"],
                                options_ca: ["Submarinisme i snorkel", "Esquí de muntanya", "Escalada en gel", "Caça major"],
                                correct: 0,
                                explanation: "En la zona de La Paella se pueden practicar actividades como submarinismo, snorkel, paddle surf, kayak o esquí acuático.",
                                explanation_ca: "A la zona de La Paella es poden practicar activitats com submarinisme, snorkel, paddle surf, caiac o esquí aquàtic."
                            },
                            {
                                question: "¿Cómo se llama el antiguo barrio de pescadores de Torredembarra?",
                                question_ca: "Com es diu l'antic barri de pescadors de Torredembarra?",
                                options: ["Baix a Mar", "Els Munts", "El Roquer", "La Bassa"],
                                options_ca: ["Baix a Mar", "Els Munts", "El Roquer", "La Bassa"],
                                correct: 0,
                                explanation: "Baix a Mar es el antiguo barrio de pescadores, con una playa de 800 metros desde el Club Marítimo hasta la plaza Narcís Monturiol.",
                                explanation_ca: "Baix a Mar és l'antic barri de pescadors, amb una platja de 800 metres des del Club Marítim fins a la plaça Narcís Monturiol."
                            },
                            {
                                question: "¿Qué son Les Antines?",
                                question_ca: "Què són Les Antines?",
                                options: ["Tres barras de roca sumergidas frente a la playa de Baix a Mar", "Unas dunas de Els Muntanyans", "Los arcos del puerto", "Unas calles del centro histórico"],
                                options_ca: ["Tres barres de roca submergides davant de la platja de Baix a Mar", "Unes dunes dels Muntanyans", "Els arcs del port", "Uns carrers del centre històric"],
                                correct: 0,
                                explanation: "Les Antines son tres barras de roca que se alzan paralelas a la línea de costa, un buen lugar para practicar snorkel.",
                                explanation_ca: "Les Antines són tres barres de roca que s'alcen paral·leles a la línia de costa, un bon lloc per practicar snorkel."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "puerto",
                name: "Fragmento del Viento",
                name_ca: "Fragment del Vent",
                icon: "⛵",
                description: "Aire salado atrapado en cristal, susurra rutas de navegantes.",
                description_ca: "Aire salat atrapat en vidre, xiuxiueja rutes de navegants."
            }
        },
        {
            id: "playa",
            order: 6,
            unlockAfter: "puerto",
            name: "Playa de La Paella",
            name_ca: "Platja de la Paella",
            shortName: "Playa",
            shortName_ca: "Platja",
            icon: "🏖️",
            position: { x: 59.0, y: 54.4 },
            unlocked: false,
            completed: false,
            description: "La Paella es la playa más extensa de Torredembarra: unos 800 metros de arena fina y dorada, junto al puerto deportivo y al paseo marítimo. Muy cerca, los acantilados de El Roquer llegan hasta los 25 metros de altura.",
            description_ca: "La Paella és la platja més extensa de Torredembarra: uns 800 metres de sorra fina i daurada, a tocar del port esportiu i del passeig marítim. Molt a prop, els penya-segats d'El Roquer arriben fins als 25 metres d'alçada.",
            history: "La playa de La Paella se encuentra en la zona de Els Munts, junto al Port Esportiu y al paseo marítimo. Tiene una zona deportiva con cuatro campos de voleibol y tres de fútbol playa, y en ella se practican actividades náuticas como submarinismo, snorkel, paddle surf, kayak o esquí acuático. Hacia Canyadell se extiende El Roquer, un tramo de acantilados de unos 2.000 metros de longitud y hasta 25 metros de altura. En la Punta de la Galera, en este litoral rocoso, se levanta el Faro de Torredembarra.",
            history_ca: "La platja de La Paella es troba a la zona dels Munts, a tocar del Port Esportiu i del passeig marítim. Té una zona esportiva amb quatre camps de voleibol i tres de futbol platja, i s'hi practiquen activitats nàutiques com submarinisme, snorkel, paddle surf, caiac o esquí aquàtic. Cap al Canyadell s'estén El Roquer, un tram de penya-segats d'uns 2.000 metres de longitud i fins a 25 metres d'alçada. A la Punta de la Galera, en aquest litoral rocós, s'alça el Far de Torredembarra.",
            curiosities: [
                "La Paella mide unos 800 metros de longitud y tiene una anchura media de 108 metros.",
                "En la zona de Els Munts hay cuatro campos de voleibol y tres campos de fútbol playa.",
                "La playa dispone de un canal para la entrada y salida de patinetes de agua y un área abalizada para surfistas.",
                "El Roquer es un tramo de acantilados de unos 2.000 metros entre La Paella y Canyadell, con una altura máxima de 25 metros.",
                "La playa de Baix a Mar, de 800 metros, va desde el Club Marítimo hasta la plaza Narcís Monturiol, en el antiguo barrio de pescadores.",
                "El Canyadell es la playa más pequeña de Torredembarra, de unos 60 metros, y está rodeada de acantilados."
            ],
            curiosities_ca: [
                "La Paella fa uns 800 metres de longitud i té una amplada mitjana de 108 metres.",
                "A la zona dels Munts hi ha quatre camps de voleibol i tres camps de futbol platja.",
                "La platja disposa d'un canal per a l'entrada i sortida de patinets d'aigua i una àrea abalisada per a surfistes.",
                "El Roquer és un tram de penya-segats d'uns 2.000 metres entre La Paella i Canyadell, amb una alçada màxima de 25 metres.",
                "La platja de Baix a Mar, de 800 metres, va des del Club Marítim fins a la plaça Narcís Monturiol, a l'antic barri de pescadors.",
                "El Canyadell és la platja més petita de Torredembarra, d'uns 60 metres, i està envoltada de penya-segats."
            ],
            activities: [
                {
                    id: "playa-hidden",
                    type: "hiddenObject",
                    title: "Tesoros de la Orilla",
                    title_ca: "Tresors de la Vora",
                    description: "Encuentra objetos y pequeños tesoros que el mar deja en la arena.",
                    description_ca: "Troba objectes i petits tresors que la mar deixa a la sorra.",
                    icon: "🐚",
                    reward: { type: "fragment", fragmentId: "playa", name: "Fragmento del Mar", name_ca: "Fragment del Mar", icon: "🏖️" },
                    rewardXP: 100,
                    difficulty: "fácil",
                    config: {
                        scene: "playa-orilla",
                        objects: [
                            { id: "concha", name: "Concha marina", name_ca: "Petxina marina", icon: "🐚", x: 30, y: 60 },
                            { id: "estrella", name: "Estrella de mar", name_ca: "Estrella de mar", icon: "⭐", x: 85, y: 30 },
                            { id: "cangrejo", name: "Cangrejo de roca", name_ca: "Cranc de roca", icon: "🦀", x: 20, y: 80 },
                            { id: "vidrio", name: "Vidrio pulido por el mar", name_ca: "Vidre polit per la mar", icon: "💎", x: 50, y: 70 },
                            { id: "pluma", name: "Pluma de gaviota", name_ca: "Ploma de gavina", icon: "🪶", x: 70, y: 45 }
                        ]
                    }
                },
                {
                    id: "playa-trivia",
                    type: "trivia",
                    title: "Guardianes de la Costa",
                    title_ca: "Guardians de la Costa",
                    description: "Playas, acantilados y el litoral de Torredembarra.",
                    description_ca: "Platges, penya-segats i el litoral de Torredembarra.",
                    icon: "❓",
                    reward: { type: "item", itemId: "guia-playa", name: "Guía de Playas", name_ca: "Guia de Platges", icon: "📖", description: "Identifica conchas, algas, peces y aves de la costa catalana.", description_ca: "Identifica petxines, algues, peixos i aus de la costa catalana." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Cuánto mide aproximadamente la playa de La Paella?",
                                question_ca: "Quant fa aproximadament la platja de La Paella?",
                                options: ["800 metros", "60 metros", "2.200 metros", "200 metros"],
                                options_ca: ["800 metres", "60 metres", "2.200 metres", "200 metres"],
                                correct: 0,
                                explanation: "La Paella mide unos 800 metros de longitud (790 m en la ficha técnica) y una anchura media de 108 metros.",
                                explanation_ca: "La Paella fa uns 800 metres de longitud (790 m a la fitxa tècnica) i una amplada mitjana de 108 metres."
                            },
                            {
                                question: "¿Qué es El Roquer?",
                                question_ca: "Què és El Roquer?",
                                options: ["Un tramo de acantilados de hasta 25 metros de altura", "Una playa de arena fina", "Un puerto deportivo", "Una zona de dunas"],
                                options_ca: ["Un tram de penya-segats de fins a 25 metres d'alçada", "Una platja de sorra fina", "Un port esportiu", "Una zona de dunes"],
                                correct: 0,
                                explanation: "El Roquer es un tramo de acantilados de unos 2.000 metros de longitud y hasta 25 metros de altura que va de la playa de La Paella hasta la del Canyadell.",
                                explanation_ca: "El Roquer és un tram de penya-segats d'uns 2.000 metres de longitud i fins a 25 metres d'alçada que va de la platja de La Paella fins a la del Canyadell."
                            },
                            {
                                question: "¿Qué playa está junto al antiguo barrio de pescadores y tiene las rocas de Les Antines?",
                                question_ca: "Quina platja és a tocar de l'antic barri de pescadors i té les roques de Les Antines?",
                                options: ["Baix a Mar", "Els Muntanyans", "El Canyadell", "La Paella"],
                                options_ca: ["Baix a Mar", "Els Muntanyans", "El Canyadell", "La Paella"],
                                correct: 0,
                                explanation: "Baix a Mar se extiende 800 metros desde el Club Marítimo hasta la plaza Narcís Monturiol. Les Antines son tres barras de roca paralelas a la costa.",
                                explanation_ca: "Baix a Mar s'estén 800 metres des del Club Marítim fins a la plaça Narcís Monturiol. Les Antines són tres barres de roca paral·leles a la costa."
                            },
                            {
                                question: "¿Cuál es la playa más pequeña de Torredembarra?",
                                question_ca: "Quina és la platja més petita de Torredembarra?",
                                options: ["El Canyadell", "La Paella", "Baix a Mar", "Els Muntanyans"],
                                options_ca: ["El Canyadell", "La Paella", "Baix a Mar", "Els Muntanyans"],
                                correct: 0,
                                explanation: "El Canyadell mide unos 60 metros de longitud y es una cala rodeada de acantilados, muy cerca del faro.",
                                explanation_ca: "El Canyadell fa uns 60 metres de longitud i és una cala envoltada de penya-segats, molt a prop del far."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "playa",
                name: "Fragmento del Mar",
                name_ca: "Fragment del Mar",
                icon: "🏖️",
                description: "Agua de mar solidificada, late con el ritmo de las olas.",
                description_ca: "Aigua de mar solidificada, batega amb el ritme de les onades."
            }
        },
        {
            id: "muntanyans",
            order: 7,
            unlockAfter: "playa",
            name: "Els Muntanyans",
            name_ca: "Els Muntanyans",
            shortName: "Muntanyans",
            shortName_ca: "Muntanyans",
            icon: "🌿",
            position: { x: 82.0, y: 28.0 },
            unlocked: false,
            completed: false,
            description: "Espacio natural protegido: dunas, marismas, pinares y lagunas junto al mar. Forma parte del espacio natural Platja de Torredembarra i Creixell, incluido en la Red Natura 2000.",
            description_ca: "Espai natural protegit: dunes, maresmes, pinedes i llacunes vora el mar. Forma part de l'espai natural Platja de Torredembarra i Creixell, inclòs a la Xarxa Natura 2000.",
            history: "Els Muntanyans forma parte del espacio natural protegido Platja de Torredembarra i Creixell, incluido en la Red Natura 2000. Conserva dunas y marismas salobres consideradas las más importantes del litoral catalán después del Delta del Ebro. La playa tiene 2.200 metros de longitud, arena fina y dorada y una anchura media de 66 metros. Dispone de un circuito sensorial de 452 metros adaptado para personas con discapacidad visual, forma parte del Sender Blau y cuenta con una zona nudista de unos 400 metros. La entidad GEPEC-EdC organiza visitas guiadas y actividades divulgativas.",
            history_ca: "Els Muntanyans forma part de l'espai natural protegit Platja de Torredembarra i Creixell, inclòs a la Xarxa Natura 2000. Conserva dunes i maresmes salabroses considerades les més importants del litoral català després del Delta de l'Ebre. La platja té 2.200 metres de longitud, sorra fina i daurada i una amplada mitjana de 66 metres. Disposa d'un circuit sensorial de 452 metres adaptat per a persones amb discapacitat visual, forma part del Sender Blau i compta amb una zona nudista d'uns 400 metres. L'entitat GEPEC-EdC organitza visites guiades i activitats divulgatives.",
            curiosities: [
                "La playa de Els Muntanyans mide 2.200 metros de longitud y tiene una anchura media de 66 metros.",
                "Sus dunas y marismas salobres son las más importantes del litoral catalán después del Delta del Ebro.",
                "Dispone de un circuito sensorial de 452 metros adaptado para personas con discapacidad visual.",
                "Forma parte del Sender Blau y tiene una zona nudista de unos 400 metros.",
                "La entidad GEPEC-EdC organiza a lo largo del año visitas guiadas y actividades divulgativas.",
                "Junto al paseo marítimo se encuentra Cal Bofill, centro de actividades medioambientales instalado en un antiguo chalet de principios del siglo XX."
            ],
            curiosities_ca: [
                "La platja dels Muntanyans fa 2.200 metres de longitud i té una amplada mitjana de 66 metres.",
                "Les seves dunes i maresmes salabroses són les més importants del litoral català després del Delta de l'Ebre.",
                "Disposa d'un circuit sensorial de 452 metres adaptat per a persones amb discapacitat visual.",
                "Forma part del Sender Blau i té una zona nudista d'uns 400 metres.",
                "L'entitat GEPEC-EdC organitza al llarg de l'any visites guiades i activitats divulgatives.",
                "A tocar del passeig marítim es troba Cal Bofill, centre d'activitats mediambientals instal·lat en un antic xalet de principis del segle XX."
            ],
            activities: [
                {
                    id: "muntanyans-memory",
                    type: "memory",
                    title: "Naturaleza de Els Muntanyans",
                    title_ca: "Natura dels Muntanyans",
                    description: "Identifica parejas de aves, plantas y elementos del paisaje de Els Muntanyans.",
                    description_ca: "Identifica parelles d'aus, plantes i elements del paisatge dels Muntanyans.",
                    icon: "🦜",
                    reward: { type: "fragment", fragmentId: "muntanyans", name: "Fragmento de la Naturaleza", name_ca: "Fragment de la Natura", icon: "🌿" },
                    rewardXP: 100,
                    difficulty: "medio",
                    config: {
                        pairs: 8,
                        theme: "nature",
                        symbols: ["🦆", "🐦", "🕊️", "🦉", "🦅", "🐚", "🌿", "🌾"]
                    }
                },
                {
                    id: "muntanyans-trivia",
                    type: "trivia",
                    title: "Ecología del Humedal",
                    title_ca: "Ecologia de l'Humedal",
                    description: "Importancia ecológica, paisaje y conservación de Els Muntanyans.",
                    description_ca: "Importància ecològica, paisatge i conservació dels Muntanyans.",
                    icon: "❓",
                    reward: { type: "item", itemId: "binoculares", name: "Prismáticos de Observación", name_ca: "Prismàtics d'Observació", icon: "🔭", description: "Prismáticos para observar la fauna y el paisaje sin molestarlos.", description_ca: "Prismàtics per observar la fauna i el paisatge sense molestar-los." },
                    rewardXP: 75,
                    difficulty: "difícil",
                    config: {
                        questions: [
                            {
                                question: "¿A qué red europea de conservación pertenece Els Muntanyans?",
                                question_ca: "A quina xarxa europea de conservació pertany Els Muntanyans?",
                                options: ["Red Natura 2000", "Red de Parques Nacionales", "Reserva de la Biosfera de la UNESCO", "Convenio Ramsar"],
                                options_ca: ["Xarxa Natura 2000", "Xarxa de Parcs Nacionals", "Reserva de la Biosfera de la UNESCO", "Conveni Ramsar"],
                                correct: 0,
                                explanation: "Els Muntanyans forma parte del espacio natural Platja de Torredembarra i Creixell, incluido en la Red Natura 2000, una red ecológica europea.",
                                explanation_ca: "Els Muntanyans forma part de l'espai natural Platja de Torredembarra i Creixell, inclòs a la Xarxa Natura 2000, una xarxa ecològica europea."
                            },
                            {
                                question: "¿Qué formaciones costeras destacan en Els Muntanyans?",
                                question_ca: "Quines formacions costaneres destaquen als Muntanyans?",
                                options: ["Dunas y marismas salobres", "Volcanes y coladas de lava", "Fiordos y glaciares", "Arrecifes de coral"],
                                options_ca: ["Dunes i maresmes salabroses", "Volcans i colades de lava", "Fiords i glaceres", "Esculls de corall"],
                                correct: 0,
                                explanation: "Conserva las dunas y marismas salobres más importantes del litoral catalán después del Delta del Ebro.",
                                explanation_ca: "Conserva les dunes i maresmes salabroses més importants del litoral català després del Delta de l'Ebre."
                            },
                            {
                                question: "¿Cuánto mide el circuito sensorial adaptado para personas con discapacidad visual?",
                                question_ca: "Quant fa el circuit sensorial adaptat per a persones amb discapacitat visual?",
                                options: ["452 metros", "100 metros", "1.000 metros", "5 kilómetros"],
                                options_ca: ["452 metres", "100 metres", "1.000 metres", "5 quilòmetres"],
                                correct: 0,
                                explanation: "El circuito sensorial mide 452 metros y está adaptado para personas con discapacidad visual.",
                                explanation_ca: "El circuit sensorial fa 452 metres i està adaptat per a persones amb discapacitat visual."
                            },
                            {
                                question: "¿Cuánto mide la playa de Els Muntanyans?",
                                question_ca: "Quant fa la platja dels Muntanyans?",
                                options: ["2.200 metros", "60 metros", "800 metros", "400 metros"],
                                options_ca: ["2.200 metres", "60 metres", "800 metres", "400 metres"],
                                correct: 0,
                                explanation: "La playa mide 2.200 metros de longitud y tiene una anchura media de 66 metros.",
                                explanation_ca: "La platja fa 2.200 metres de longitud i té una amplada mitjana de 66 metres."
                            },
                            {
                                question: "¿Qué entidad organiza visitas guiadas en Els Muntanyans?",
                                question_ca: "Quina entitat organitza visites guiades als Muntanyans?",
                                options: ["GEPEC-EdC", "El Patronat Roig", "La Cruz Roja", "El Ayuntamiento de Tarragona"],
                                options_ca: ["GEPEC-EdC", "El Patronat Roig", "La Creu Roja", "L'Ajuntament de Tarragona"],
                                correct: 0,
                                explanation: "GEPEC-EdC, un movimiento ciudadano activo en la preservación del medio ambiente, realiza distintas actividades y visitas guiadas.",
                                explanation_ca: "GEPEC-EdC, un moviment ciutadà actiu en la preservació del medi ambient, hi porta a terme diferents activitats i visites guiades."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "muntanyans",
                name: "Fragmento de la Naturaleza",
                name_ca: "Fragment de la Natura",
                icon: "🌿",
                description: "Grano de arena dorada que guarda el paisaje de dunas y marismas.",
                description_ca: "Gra de sorra daurada que guarda el paisatge de dunes i maresmes."
            }
        },
        {
            id: "torre",
            order: 8,
            unlockAfter: "muntanyans",
            name: "Faro de Torredembarra",
            name_ca: "Far de Torredembarra",
            shortName: "Faro",
            shortName_ca: "Far",
            icon: "🗼",
            position: { x: 18.5, y: 80.0 },
            unlocked: false,
            completed: false,
            description: "Faro situado en la Punta de la Galera, en el litoral rocoso de Torredembarra. Se terminó en 1999 y se encendió por primera vez el 1 de enero de 2000; su torre de 38 metros es la más alta de los faros de Cataluña.",
            description_ca: "Far situat a la Punta de la Galera, al litoral rocós de Torredembarra. Es va acabar el 1999 i es va encendre per primera vegada l'1 de gener de 2000; la seva torre de 38 metres és la més alta dels fars de Catalunya.",
            history: "Diseñado por el arquitecto Josep Maria Llinàs, el Faro de Torredembarra fue el último faro construido en España en el siglo XX y el primero en iluminar el siglo XXI. Entró en servicio el 1 de enero de 2000. Su torre mide 38 metros (la más alta de Cataluña) y el plano focal está a 58 metros sobre el nivel del mar. Su luz, con un alcance de 17 a 20 millas náuticas, cubre la zona oscura entre Salou y Vilanova i la Geltrú.",
            history_ca: "Dissenyat per l'arquitecte Josep Maria Llinàs, el Far de Torredembarra va ser l'últim far construït a Espanya al segle XX i el primer a il·luminar el segle XXI. Va entrar en servei l'1 de gener de 2000. La seva torre fa 38 metres (la més alta de Catalunya) i el pla focal és a 58 metres sobre el nivell del mar. La seva llum, amb un abast de 17 a 20 milles nàutiques, cobreix la zona fosca entre Salou i Vilanova i la Geltrú.",
            curiosities: [
                "Se terminó en 1999 y se encendió por primera vez el 1 de enero de 2000.",
                "Fue el último faro construido en España en el siglo XX y el primero en iluminar el siglo XXI.",
                "Su torre mide 38 metros, la más alta de todos los faros de Cataluña.",
                "El plano focal del faro está a 58 metros sobre el nivel del mar.",
                "Su luz alcanza entre 17 y 20 millas náuticas y cubre la zona oscura entre Salou y Vilanova i la Geltrú.",
                "Lo diseñó el arquitecto Josep Maria Llinàs y se encuentra en la Punta de la Galera.",
                "Se puede visitar con reserva previa en las visitas guiadas organizadas con la Autoridad Portuaria de Tarragona."
            ],
            curiosities_ca: [
                "Es va acabar el 1999 i es va encendre per primera vegada l'1 de gener de 2000.",
                "Va ser l'últim far construït a Espanya al segle XX i el primer a il·luminar el segle XXI.",
                "La seva torre fa 38 metres, la més alta de tots els fars de Catalunya.",
                "El pla focal del far és a 58 metres sobre el nivell del mar.",
                "La seva llum arriba entre 17 i 20 milles nàutiques i cobreix la zona fosca entre Salou i Vilanova i la Geltrú.",
                "El va dissenyar l'arquitecte Josep Maria Llinàs i es troba a la Punta de la Galera.",
                "Es pot visitar amb reserva prèvia a les visites guiades organitzades amb l'Autoritat Portuària de Tarragona."
            ],
            activities: [
                {
                    id: "torre-signal",
                    type: "sequence",
                    title: "Señales del Faro",
                    title_ca: "Senyal del Far",
                    description: "Memoriza y repite la secuencia de destellos del faro para guiar a los barcos.",
                    description_ca: "Memoritza i repeteix la seqüència de destells del far per guiar els vaixells.",
                    icon: "💡",
                    reward: { type: "fragment", fragmentId: "torre", name: "Fragmento de la Luz", name_ca: "Fragment de la Llum", icon: "🗼" },
                    rewardXP: 100,
                    difficulty: "difícil",
                    config: {
                        initialLength: 3,
                        maxRounds: 7,
                        colors: ["#7f8c8d", "#95a5a6", "#bdc3c7", "#ecf0f1", "#ffffff", "#f39c12", "#e74c3c"],
                        sounds: [130.81, 146.83, 164.81, 174.61, 196.00, 220.00, 246.94],
                        showTime: 900,
                        gapTime: 300
                    }
                },
                {
                    id: "torre-trivia",
                    type: "trivia",
                    title: "El Faro de Torredembarra",
                    title_ca: "El Far de Torredembarra",
                    description: "Historia, medidas y función del faro más alto de Cataluña.",
                    description_ca: "Història, mesures i funció del far més alt de Catalunya.",
                    icon: "❓",
                    reward: { type: "item", itemId: "mapa-torres", name: "Carta Náutica del Faro", name_ca: "Carta Nàutica del Far", icon: "🗺️", description: "Mapa náutico con la zona iluminada por el Faro de Torredembarra entre Salou y Vilanova i la Geltrú.", description_ca: "Mapa nàutic amb la zona il·luminada pel Far de Torredembarra entre Salou i Vilanova i la Geltrú." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Dónde se encuentra el Faro de Torredembarra?",
                                question_ca: "On es troba el Far de Torredembarra?",
                                options: ["En la Punta de la Galera", "En la plaza del Castell", "En Els Muntanyans", "En la playa de La Paella"],
                                options_ca: ["A la Punta de la Galera", "A la plaça del Castell", "Als Muntanyans", "A la platja de La Paella"],
                                correct: 0,
                                explanation: "El faro se levanta en la Punta de la Galera, en el litoral rocoso de Torredembarra.",
                                explanation_ca: "El far s'aixeca a la Punta de la Galera, al litoral rocós de Torredembarra."
                            },
                            {
                                question: "¿Cuándo se encendió por primera vez el faro?",
                                question_ca: "Quan es va encendre per primera vegada el far?",
                                options: ["El 1 de enero de 2000", "El 15 de abril de 1874", "En 1558", "En 1989"],
                                options_ca: ["L'1 de gener de 2000", "El 15 d'abril de 1874", "El 1558", "El 1989"],
                                correct: 0,
                                explanation: "Se terminó en 1999 y se encendió por primera vez el 1 de enero de 2000; fue el primer faro en iluminar el siglo XXI.",
                                explanation_ca: "Es va acabar el 1999 i es va encendre per primera vegada l'1 de gener de 2000; va ser el primer far a il·luminar el segle XXI."
                            },
                            {
                                question: "¿Cuánto mide la torre del faro?",
                                question_ca: "Quant fa la torre del far?",
                                options: ["38 metros", "17 metros", "58 metros", "100 metros"],
                                options_ca: ["38 metres", "17 metres", "58 metres", "100 metres"],
                                correct: 0,
                                explanation: "La torre mide 38 metros de altura, la más alta de todos los faros de Cataluña; el plano focal está a 58 metros sobre el nivel del mar.",
                                explanation_ca: "La torre fa 38 metres d'alçada, la més alta de tots els fars de Catalunya; el pla focal és a 58 metres sobre el nivell del mar."
                            },
                            {
                                question: "¿Quién diseñó el Faro de Torredembarra?",
                                question_ca: "Qui va dissenyar el Far de Torredembarra?",
                                options: ["Josep Maria Llinàs", "Pere Blai", "Bernat Cassany", "Antoni Roig i Copons"],
                                options_ca: ["Josep Maria Llinàs", "Pere Blai", "Bernat Cassany", "Antoni Roig i Copons"],
                                correct: 0,
                                explanation: "Lo diseñó el arquitecto Josep Maria Llinàs.",
                                explanation_ca: "El va dissenyar l'arquitecte Josep Maria Llinàs."
                            },
                            {
                                question: "¿Qué zona marítima cubre la luz del faro?",
                                question_ca: "Quina zona marítima cobreix la llum del far?",
                                options: ["Entre Salou y Vilanova i la Geltrú", "Entre Barcelona y Valencia", "Solo la playa de La Paella", "Entre Tarragona y Reus"],
                                options_ca: ["Entre Salou i Vilanova i la Geltrú", "Entre Barcelona i València", "Només la platja de La Paella", "Entre Tarragona i Reus"],
                                correct: 0,
                                explanation: "Su alcance es de 17 a 20 millas náuticas y cubre la zona oscura entre Salou y Vilanova i la Geltrú.",
                                explanation_ca: "El seu abast és de 17 a 20 milles nàutiques i cobreix la zona fosca entre Salou i Vilanova i la Geltrú."
                            },
                            {
                                question: "¿Qué dos récords tiene el Faro de Torredembarra?",
                                question_ca: "Quins dos rècords té el Far de Torredembarra?",
                                options: ["Ser el último faro construido en España en el siglo XX y el primero en iluminar el siglo XXI", "Ser el faro más antiguo de Cataluña y el más bajo del Mediterráneo", "Ser el único faro de España y el más antiguo de Europa", "Ser el faro más alto de España y el más antiguo de Cataluña"],
                                options_ca: ["Ser l'últim far construït a Espanya al segle XX i el primer a il·luminar el segle XXI", "Ser el far més antic de Catalunya i el més baix de la Mediterrània", "Ser l'únic far d'Espanya i el més antic d'Europa", "Ser el far més alt d'Espanya i el més antic de Catalunya"],
                                correct: 0,
                                explanation: "Fue el último faro construido en España en el siglo XX y el primero en iluminar el siglo XXI.",
                                explanation_ca: "Va ser l'últim far construït a Espanya al segle XX i el primer a il·luminar el segle XXI."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "torre",
                name: "Fragmento de la Luz",
                name_ca: "Fragment de la Llum",
                icon: "🗼",
                description: "Luz dorada que gira sobre el mar y guía a los navegantes entre Salou y Vilanova i la Geltrú.",
                description_ca: "Llum daurada que gira sobre la mar i guia els navegants entre Salou i Vilanova i la Geltrú."
            }
        }
    ],


    // Logros (achievements)
    achievements: [
        {
            id: "first_step",
            name: "Primer Paso",
            name_ca: "Primer Pas",
            icon: "👣",
            description: "Completa tu primera actividad",
            description_ca: "Completa la teva primera activitat",
            condition: "complete_first_activity",
            hidden: false
        },
        {
            id: "castle_explorer",
            name: "Explorador del Castillo",
            name_ca: "Explorador del Castell",
            icon: "🏰",
            description: "Completa todas las actividades del Castillo renacentista de los Icart",
            description_ca: "Completa totes les activitats del castell renaixentista dels Icart",
            condition: "complete_location:castell",
            hidden: false
        },
        {
            id: "church_explorer",
            name: "Guardián de la Fe",
            name_ca: "Guardià de la Fe",
            icon: "⛪",
            description: "Completa todas las actividades de la iglesia de Sant Pere",
            description_ca: "Completa totes les activitats de l'església de Sant Pere",
            condition: "complete_location:iglesia",
            hidden: false
        },
        {
            id: "old_town_explorer",
            name: "Cronista del Centro Histórico",
            name_ca: "Cronista del Centre Històric",
            icon: "🏘️",
            description: "Completa todas las actividades del Casco Antiguo",
            description_ca: "Completa totes les activitats del Centre Històric",
            condition: "complete_location:casco",
            hidden: false
        },
        {
            id: "market_explorer",
            name: "Gourmet Local",
            name_ca: "Gurmet Local",
            icon: "🏪",
            description: "Completa todas las actividades de los Mercados de Torredembarra",
            description_ca: "Completa totes les activitats dels Mercats de Torredembarra",
            condition: "complete_location:mercado",
            hidden: false
        },
        {
            id: "port_explorer",
            name: "Lobo de Mar",
            name_ca: "Llop de Mar",
            icon: "⛵",
            description: "Completa todas las actividades del Puerto Deportivo",
            description_ca: "Completa totes les activitats del Port Esportiu",
            condition: "complete_location:puerto",
            hidden: false
        },
        {
            id: "beach_explorer",
            name: "Hijo del Mar",
            name_ca: "Fill de la Mar",
            icon: "🏖️",
            description: "Completa todas las actividades de la playa de La Paella",
            description_ca: "Completa totes les activitats de la platja de la Paella",
            condition: "complete_location:playa",
            hidden: false
        },
        {
            id: "nature_explorer",
            name: "Guardián Natural",
            name_ca: "Guardià Natural",
            icon: "🌿",
            description: "Completa todas las actividades de Els Muntanyans",
            description_ca: "Completa totes les activitats dels Muntanyans",
            condition: "complete_location:muntanyans",
            hidden: false
        },
        {
            id: "tower_explorer",
            name: "Guardián de la Luz",
            name_ca: "Guardià de la Llum",
            icon: "🗼",
            description: "Completa todas las actividades del Faro de Torredembarra",
            description_ca: "Completa totes les activitats del Far de Torredembarra",
            condition: "complete_location:torre",
            hidden: false
        },
        {
            id: "fragment_collector",
            name: "Coleccionista de Fragmentos",
            name_ca: "Col·leccionista de Fragments",
            icon: "🔑",
            description: "Consigue los 8 fragmentos de la Llave Maestra",
            description_ca: "Aconsegueix els 8 fragments de la Clau Mestra",
            condition: "collect_all_fragments",
            hidden: false
        },
        {
            id: "trivia_master",
            name: "Sabio de Torredembarra",
            name_ca: "Savi de Torredembarra",
            icon: "🧠",
            description: "Acierta 20 preguntas de trivia",
            description_ca: "Encerta 20 preguntes de trivia",
            condition: "trivia_correct:20",
            hidden: false
        },
        {
            id: "memory_master",
            name: "Memoria de Elefante",
            name_ca: "Memòria d'Elefant",
            icon: "🐘",
            description: "Completa 5 juegos de memoria sin fallos",
            description_ca: "Completa 5 jocs de memòria sense fallar",
            condition: "perfect_memory:5",
            hidden: false
        },
        {
            id: "speed_runner",
            name: "Velocista",
            name_ca: "Velocista",
            icon: "⚡",
            description: "Completa un puzzle deslizante en menos de 60 segundos",
            description_ca: "Completa un puzle lliscant en menys de 60 segons",
            condition: "slider_under_60",
            hidden: false
        },
        {
            id: "night_owl",
            name: "Búho Nocturno",
            name_ca: "Duc Nocturn",
            icon: "🦉",
            description: "Juega después de las 22:00",
            description_ca: "Juga després de les 22:00",
            condition: "play_after_22",
            hidden: true
        },
        {
            id: "early_bird",
            name: "Madrugador",
            name_ca: "Matinader",
            icon: "🌅",
            description: "Juega antes de las 8:00",
            description_ca: "Juga abans de les 8:00",
            condition: "play_before_8",
            hidden: true
        },
        {
            id: "completionist",
            name: "Guardián Completo",
            name_ca: "Guardià Complet",
            icon: "🌟",
            description: "Desbloquea todos los logros",
            description_ca: "Desbloqueja tots els assoliments",
            condition: "unlock_all_achievements",
            hidden: true
        }
    ],

    // Objetos coleccionables
    items: [
        {
            id: "llave-antigua",
            name: "Llave Antigua",
            name_ca: "Clau Antiga",
            icon: "🔑",
            description: "Una llave de hierro forjado, oxidada por el tiempo. ¿Qué abrirá?",
            description_ca: "Una clau de ferro forjat, oxidada pel temps. Què obrirà?",
            type: "key",
            location: "castell"
        },
        {
            id: "rosario-antiguo",
            name: "Rosario Antiguo",
            name_ca: "Rosari Antic",
            icon: "📿",
            description: "Cuentas de madera oscura, gastadas por siglos de oraciones.",
            description_ca: "Comptes de fusta fosca, gastats per segles d'oracions.",
            type: "relic",
            location: "iglesia"
        },
        {
            id: "moneda-antigua",
            name: "Moneda Antigua",
            name_ca: "Moneda Antiga",
            icon: "🪙",
            description: "Una pequeña moneda antigua de plata y vellón.",
            description_ca: "Una petita moneda antiga de plata i billó.",
            type: "coin",
            location: "casco"
        },
        {
            id: "receta-abuela",
            name: "Cuaderno de Cocina",
            name_ca: "Quadern de Cuina",
            icon: "📝",
            description: "Cuaderno con recetas tradicionales de pescado y verduras de la costa.",
            description_ca: "Quadern amb receptes tradicionals de peix i verdures de la costa.",
            type: "recipe",
            location: "mercado"
        },
        {
            id: "nudos-marinero",
            name: "Manual de Nudos",
            name_ca: "Manual de Nusos",
            icon: "🧶",
            description: "Pequeño libro con nudos marineros explicados paso a paso.",
            description_ca: "Petit llibre amb nusos mariners explicats pas a pas.",
            type: "book",
            location: "puerto"
        },
        {
            id: "guia-playa",
            name: "Guía de Playas",
            name_ca: "Guia de Platges",
            icon: "📖",
            description: "Identifica conchas, algas, peces y aves de la costa catalana.",
            description_ca: "Identifica petxines, algues, peixos i aus de la costa catalana.",
            type: "guide",
            location: "playa"
        },
        {
            id: "binoculares",
            name: "Prismáticos de Observación",
            name_ca: "Prismàtics d'Observació",
            icon: "🔭",
            description: "Prismáticos para observar la fauna y el paisaje sin molestarlos.",
            description_ca: "Prismàtics per observar la fauna i el paisatge sense molestar-los.",
            type: "tool",
            location: "muntanyans"
        },
        {
            id: "mapa-torres",
            name: "Carta Náutica del Faro",
            name_ca: "Carta Nàutica del Far",
            icon: "🗺️",
            description: "Mapa náutico con la zona iluminada por el Faro de Torredembarra entre Salou y Vilanova i la Geltrú.",
            description_ca: "Mapa nàutic amb la zona il·luminada pel Far de Torredembarra entre Salou i Vilanova i la Geltrú.",
            type: "map",
            location: "torre"
        }
    ],

    // Textos de narrativa (ES + CA; las funciones leen el idioma activo)
    narrative: {
        intro: "Bienvenido, joven guardián. El viento trae ecos de una antigua promesa...",
        intro_ca: "Benvingut, jove guardià. El vent porta ecos d'una antiga promesa...",
        fragmentFound: (locationName, fragmentName) => {
            const ca = (typeof getCurrentLanguage === 'function') && getCurrentLanguage() === 'ca';
            return ca
                ? `Has trobat el ${fragmentName} a ${locationName}! La seva llum s'uneix a les demés.`
                : `¡Has encontrado el ${fragmentName} en ${locationName}! Su luz se une a las demás.`;
        },
        allFragments: "Los 8 fragmentos brillan juntos. La Llave Maestra se ha forjado de nuevo. El pueblo está a salvo.",
        allFragments_ca: "Els 8 fragments brillen junts. La Clau Mestra s'ha forjat de nou. El poble està a salvo.",
        locationUnlocked: (locationName) => {
            const ca = (typeof getCurrentLanguage === 'function') && getCurrentLanguage() === 'ca';
            return ca
                ? `Nou lloc descobert: ${locationName}! El mapa s'actualitza.`
                : `¡Nuevo lugar descubierto: ${locationName}! El mapa se actualiza.`;
        },
        achievementUnlocked: (achievementName) => {
            const ca = (typeof getCurrentLanguage === 'function') && getCurrentLanguage() === 'ca';
            return ca
                ? `Assoliment desbloquejat: ${achievementName}!`
                : `¡Logro desbloqueado: ${achievementName}!`;
        },
        itemFound: (itemName) => {
            const ca = (typeof getCurrentLanguage === 'function') && getCurrentLanguage() === 'ca';
            return ca
                ? `Has obtingut: ${itemName}. Es guarda al teu inventari.`
                : `Has obtenido: ${itemName}. Se guarda en tu inventario.`;
        }
    },

    // Configuración de mini-juegos
    miniGameConfig: {
        memory: {
            baseTime: 60,
            flipBackDelay: 800,
            maxPairs: 8
        },
        trivia: {
            timePerQuestion: 30,
            pointsCorrect: 10,
            pointsWrong: -5
        },
        hiddenObject: {
            timeLimit: 120,
            hintPenalty: 10
        },
        slider: {
            gridSize: 3,
            shuffleMoves: 50
        },
        sequence: {
            baseLength: 4,
            maxLength: 10,
            showTime: 800,
            gapTime: 300,
            difficulties: {
                facil: {
                    label: "Fácil 🟢",
                    label_ca: "Fàcil 🟢",
                    initialLength: 2,
                    showTime: 1200,
                    gapTime: 400,
                    maxRounds: 7,
                    xpMultiplier: 0.8
                },
                medio: {
                    label: "Medio 🟡",
                    label_ca: "Mitjà 🟡",
                    initialLength: 3,
                    showTime: 900,
                    gapTime: 300,
                    maxRounds: 7,
                    xpMultiplier: 1.0
                },
                dificil: {
                    label: "Difícil 🔴",
                    label_ca: "Difícil 🔴",
                    initialLength: 4,
                    showTime: 700,
                    gapTime: 200,
                    maxRounds: 7,
                    xpMultiplier: 1.3
                }
            }
        }
    }
};

// Exportar para uso en módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GAME_DATA;
}