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
            description: "El símbolo de la villa, construido en el siglo XVI sobre restos medievales. Desde su torre se divisa todo el litoral.",
            description_ca: "El símbol de la vila, construït al segle XVI sobre restes medievals. Des de la seva torre es divisa tot el litoral.",
            history: "Fue residencia de los condes de Torredembarra y defensa contra piratas berberiscos. Restaurado en 1999, hoy alberga el Ayuntamiento y exposiciones.",
            curiosities: [
                "Tiene planta cuadrada con cuatro torres en las esquinas",
                "El escudo de los Icart-Cervera preside la entrada principal",
                "Desde la azotea se ve la costa desde Tarragona hasta Vilanova"
            ],
            activities: [
                {
                    id: "castell-heraldry",
                    type: "memory",
                    title: "Escudos Heráldicos",
                    description: "Encuentra las parejas de escudos nobiliarios escondidos en las paredes del castillo.",
                    icon: "🛡️",
                    reward: { type: "fragment", fragmentId: "castell", name: "Fragmento de la Torre", icon: "🏰" },
                    rewardXP: 100,
                    difficulty: "fácil",
                    config: {
                        pairs: 6,
                        theme: "heraldry",
                        symbols: ["🦁", "🏰", "⚔️", "👑", "🦅", "🌊", "🌿", "⭐"]
                    }
                },
                {
                    id: "castell-trivia",
                    type: "trivia",
                    title: "Guardianes del Castillo",
                    description: "Responde preguntas sobre la historia del castillo y sus antiguos habitantes.",
                    icon: "❓",
                    reward: { type: "item", itemId: "llave-antigua", name: "Llave Antigua", icon: "🔑", description: "Una llave de hierro forjado, oxidada por el tiempo." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿En qué siglo se construyó el castillo actual sobre restos medievales?",
                                options: ["XIV", "XV", "XVI", "XVII"],
                                correct: 2,
                                explanation: "El castillo renacentista se construyó en el siglo XVI (años 1500s) por orden de la familia Icart."
                            },
                            {
                                question: "¿Contra qué amenaza defendía principalmente el castillo?",
                                options: ["Ejércitos franceses", "Piratas berberiscos", "Invasiones romanas", "Vikingos"],
                                correct: 1,
                                explanation: "Las costas catalanas sufrían frecuentes ataques de corsarios berberiscos desde el norte de África."
                            },
                            {
                                question: "¿Qué familia noble residió en el castillo?",
                                options: ["Familia Requesens", "Familia Icart-Cervera", "Familia Cardona", "Familia Montcada"],
                                correct: 1,
                                explanation: "Los Icart-Cervera, condes de Torredembarra, fueron los señores feudales de la villa."
                            },
                            {
                                question: "¿Qué edificio municipal alberga el castillo hoy?",
                                options: ["Biblioteca", "Museo", "Ayuntamiento", "Escuela de música"],
                                correct: 2,
                                explanation: "Desde su restauración en 1999, el castillo acoge las oficinas del Ayuntamiento."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "castell",
                name: "Fragmento de la Torre",
                icon: "🏰",
                description: "Un trozo de piedra dorada que brilla con la fuerza de la vigilancia."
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
            description: "Iglesia de estilo renacentista y barroco. Su campanario es referencia visual en todo el pueblo.",
            description_ca: "Església d'estil renaixentista i barroc. El seu campanar és una referència visual a tot el poble.",
            history: "Construida sobre una iglesia románica anterior. Destaca su portada renacentista y el retablo mayor. Sufrió daños en la Guerra Civil y fue restaurada.",
            history_ca: "Construïda sobre una església romànica anterior. Destaca la seva portada renaixentista i el retaule major. Va patir danys durant la Guerra Civil i va ser restaurada.",
            curiosities: [
                "La campana mayor se llama 'Maria' y pesa más de 800 kg",
                "El reloj de la torre marca la hora desde 1880",
                "Bajo el altar mayor hay una cripta medieval"
            ],
            activities: [
                {
                    id: "iglesia-bell",
                    type: "sequence",
                    title: "El Repique de María",
                    title_ca: "El Repic de Maria",
                    description: "Repite la secuencia de campanas para despertar al pueblo. Memoriza el ritmo.",
                    description_ca: "Repeteix la seqüència de campanes per despertar el poble. Memoritza el ritme.",
                    icon: "🔔",
                    reward: { type: "fragment", fragmentId: "iglesia", name: "Fragmento de la Fe", icon: "⛪" },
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
                    reward: { type: "item", itemId: "rosario-antiguo", name: "Rosario Antiguo", icon: "📿", description: "Cuentas de madera oscura, gastadas por siglos de oraciones." },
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
                icon: "⛪",
                description: "Un cristal que late al compás de las campanas centenarias."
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
            description: "Calles estrechas y empedradas, casas de piedra con balcones de hierro forjado. El corazón histórico donde el tiempo se detuvo.",
            description_ca: "Carrers estrets i empedrat, cases de pedra amb balcons de ferro forjat. El cor històric on el temps es va aturar.",
            history: "El núcleo original de la villa medieval. Conserva la estructura urbana del siglo XIII-XIV. Calles como Mayor, Sant Pere o del Forn mantienen su trazado original.",
            curiosities: [
                "La Calle Mayor era el camino real hacia Tarragona",
                "Los portales de las casas tienen dinteles con fechas del 1600-1700",
                "Quedan restos de la antigua muralla en algunos patios interiores"
            ],
            activities: [
                {
                    id: "casco-hidden",
                    type: "hiddenObject",
                    title: "Secretos del Casco",
                    description: "Busca los detalles arquitectónicos escondidos en las fachadas de la Calle Mayor.",
                    icon: "🔍",
                    reward: { type: "fragment", fragmentId: "casco", name: "Fragmento del Tiempo", icon: "🏘️" },
                    rewardXP: 100,
                    difficulty: "fácil",
                    config: {
                        scene: "casco-mayor",
                        objects: [
                            { id: "dintel", name: "Dintel fechado 1673", icon: "📜", x: 25, y: 40 },
                            { id: "balcon", name: "Balconada de hierro forjado", icon: "🏺", x: 65, y: 30 },
                            { id: "portal", name: "Portal con dovelas", icon: "🚪", x: 15, y: 70 },
                            { id: "gargola", name: "Gárgola en cornisa", icon: "👺", x: 85, y: 20 },
                            { id: "pozo", name: "Boca de pozo empedrada", icon: "⛲", x: 45, y: 85 }
                        ]
                    }
                },
                {
                    id: "casco-trivia",
                    type: "trivia",
                    title: "Vida en la Villa Medieval",
                    description: "¿Cómo vivían los torredembarrencs hace 500 años?",
                    icon: "❓",
                    reward: { type: "item", itemId: "moneda-antigua", name: "Moneda Antigua", icon: "🪙", description: "Un dinero de plata, moneda de vellón de los Austrias." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Qué oficio era esencial en la Calle del Forn?",
                                options: ["Carpintero", "Panadero", "Herrero", "Zapatero"],
                                correct: 1,
                                explanation: "El 'forn' significa horno en catalán. Era el horno comunal donde todos cocían su pan."
                            },
                            {
                                question: "¿Para qué servían los 'portals' de la muralla?",
                                options: ["Entrada de mercancías", "Defensa y control de acceso", "Almacenamiento", "Vivienda de guardias"],
                                correct: 1,
                                explanation: "Los portales se cerraban al anochecer y controlaban quién entraba y salía de la villa amurallada."
                            },
                            {
                                question: "¿Qué fiesta tradicional se celebra en la plaza mayor?",
                                options: ["Festa Major", "Ball de Bastons", "Correfoc", "Todas las anteriores"],
                                correct: 3,
                                explanation: "La Festa Major de agosto incluye ball de bastons, correfoc, gigantes y fuegos artificiales."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "casco",
                name: "Fragmento del Tiempo",
                icon: "🏘️",
                description: "Arena dorada que fluye como las horas en el reloj de la plaza."
            }
        },
        {
            id: "mercado",
            order: 4,
            unlockAfter: "casco",
            name: "Mercado Municipal",
            name_ca: "Mercat Municipal",
            shortName: "Mercado",
            shortName_ca: "Mercat",
            icon: "🏪",
            position: { x: 38.5, y: 39.2 },
            unlocked: false,
            completed: false,
            description: "Edificio modernista de 1929, corazón comercial del pueblo. Aquí se reúne la vida local entre puestos de pescado fresco, fruta y artesanía.",
            description_ca: "Edifici modernista de 1929, cor comercial del poble. Aquí es reuneix la vida local entre parades de peix fresc, fruita i artesania.",
            history: "Diseñado por Antoni Pons Domínguez. Ejemplo de arquitectura del hierro y cerámica modernista. Fue abastecimiento vital durante la posguerra.",
            curiosities: [
                "La cerámica de los frontones representa frutas y verduras",
                "Los martes y sábados hay mercado semanal en la plaza exterior",
                "El puesto de pescado más antiguo lleva 3 generaciones en la familia"
            ],
            activities: [
                {
                    id: "mercado-memory",
                    type: "memory",
                    title: "Puestos del Mercado",
                    description: "Empareja los productos típicos del mercado: pescado, fruta, verduras, embutidos...",
                    icon: "🛒",
                    reward: { type: "fragment", fragmentId: "mercado", name: "Fragmento del Sabor", icon: "🏪" },
                    rewardXP: 100,
                    difficulty: "fácil",
                    config: {
                        pairs: 6,
                        theme: "market",
                        symbols: ["🐟", "🍅", "🥦", "🍞", "🧀", "🍊", "🥔", "🫒"]
                    }
                },
                {
                    id: "mercado-recipe",
                    type: "trivia",
                    title: "Gastronomía Local",
                    description: "Descubre los platos típicos de Torredembarra y sus ingredientes.",
                    icon: "🍳",
                    reward: { type: "item", itemId: "receta-abuela", name: "Receta de la Abuela", icon: "📝", description: "Manuscrito con la auténtica receta del 'suquet de peix'." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Cuál es el plato estrella de la cocina torredembarrense?",
                                options: ["Paella", "Suquet de peix", "Fideuà", "Arroz negro"],
                                correct: 1,
                                explanation: "El suquet de peix es un guiso de pescado de roca con patatas, ajo, tomate y picada de almendras."
                            },
                            {
                                question: "¿Qué pescado es protagonista del 'suquet'?",
                                notation: "Pescado de roca (rascacio, gallo, rape...)",
                                options: ["Merluza", "Bacalao", "Pescado de roca", "Salmón"],
                                correct: 2,
                                explanation: "Se usa pescado de roca fresco del día: rascacio, gallo, rape, escórpora..."
                            },
                            {
                                question: "¿Qué dulce tradicional se hace en Semana Santa?",
                                options: ["Panellets", "Buñuelos", "Mona de Pascua", "Tortell"],
                                correct: 1,
                                explanation: "Los buñuelos de viento (bunyols) son típicos de Cuaresma y Semana Santa."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "mercado",
                name: "Fragmento del Sabor",
                icon: "🏪",
                description: "Esencia concentrada de mar y huerta, aroma a suquet recién hecho."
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
            description: "Puerto moderno nacido de la antigua playa de pescadores. 400 amarres, club náutico, y el punto de partida para avistar delfines.",
            description_ca: "Port modern nascut de l'antiga platja de pescadors. 400 amarratges, club nàutic i el punt de partida per albirar dofins.",
            history: "Hasta los años 80 era una playa natural donde varaban las barcas de pesca. El puerto se inauguró en 1989 transformando la relación del pueblo con el mar.",
            curiosities: [
                "La cofradía de pescadores sigue activa con 15 barcas profesionales",
                "Desde aquí salen excursiones para ver rorcuales y delfines mulares",
                "El faro verde de la escollera guía a los navegantes desde 1990"
            ],
            activities: [
                {
                    id: "puerto-sequence",
                    type: "sequence",
                    title: "Luces del Puerto",
                    description: "Memoriza la secuencia de boyas y faros para guiar un barco a puerto seguro.",
                    icon: "🚨",
                    reward: { type: "fragment", fragmentId: "puerto", name: "Fragmento del Viento", icon: "⛵" },
                    rewardXP: 100,
                    difficulty: "medio",
                    config: {
                        initialLength: 3,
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
                    description: "Tradiciones, oficios y especies del litoral torredembarrenc.",
                    icon: "❓",
                    reward: { type: "item", itemId: "nudos-marinero", name: "Manual de Nudos", icon: "🧶", description: "Pequeño libro con 20 nudos marineros explicados paso a paso." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Qué arte de pesca tradicional se usa en la costa?",
                                options: ["Arrastres", "Palangre", "Trasmallos", "Todas las anteriores"],
                                correct: 3,
                                explanation: "Los pescadores artesanales usan trasmallos, palangre y nasas según la especie y temporada."
                            },
                            {
                                question: "¿Qué cetáceo se avista frecuentemente frente a Torredembarra?",
                                options: ["Ballena azul", "Rorcual común", "Orca", "Beluga"],
                                correct: 1,
                                explanation: "El rorcual común (segunda ballena más grande) pasa por estas aguas en primavera."
                            },
                            {
                                question: "¿Cuál es el patrón de los pescadores?",
                                options: ["San Pedro", "Virgen del Carmen", "San Telmo", "San Elmo"],
                                correct: 1,
                                explanation: "La Virgen del Carmen (16 julio) es la gran fiesta marinera con procesión marítima."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "puerto",
                name: "Fragmento del Viento",
                icon: "⛵",
                description: "Aire salado atrapado en cristal, susurra rutas de navegantes."
            }
        },
        {
            id: "playa",
            order: 6,
            unlockAfter: "puerto",
            name: "Playa del Francés / La Paella",
            name_ca: "Platja del Francès / La Paella",
            shortName: "Playa",
            shortName_ca: "Platja",
            icon: "🏖️",
            position: { x: 59.0, y: 54.4 },
            unlocked: false,
            completed: false,
            description: "Playas de arena dorada y aguas tranquilas. Bandera Azul desde 1987. El Francés al norte, La Paella al sur del puerto.",
            description_ca: "Platges de sorra daurada i aigües tranquil·les. Bandera Blava des de 1987. El Francès al nord, La Paella al sud del port.",
            history: "Eran playas de pescadores hasta el boom turístico de los 60. El nombre 'Francés' viene de un naufragio galo del siglo XVIII. 'La Paella' por la forma redonda de su ensenada.",
            curiosities: [
                "Posidonia oceánica en el fondo: indicador de agua limpia",
                "Nidifican tortugas bobas ocasionalmente (protegidas)",
                "El paseo marítimo une 5 km de costa ininterrumpida"
            ],
            activities: [
                {
                    id: "playa-hidden",
                    type: "hiddenObject",
                    title: "Tesoros de la Orilla",
                    description: "Encuentra especies marinas y objetos que el mar devuelve a la arena.",
                    icon: "🐚",
                    reward: { type: "fragment", fragmentId: "playa", name: "Fragmento del Mar", icon: "🏖️" },
                    rewardXP: 100,
                    difficulty: "fácil",
                    config: {
                        scene: "playa-orilla",
                        objects: [
                            { id: "posidonia", name: "Bolita de posidonia", icon: "🌿", x: 30, y: 60 },
                            { id: "concha", name: "Concha de tellina", icon: "🐚", x: 70, y: 45 },
                            { id: "cangrejo", name: "Cangrejo ermitaño", icon: "🦀", x: 20, y: 80 },
                            { id: "estrella", name: "Estrella de mar", icon: "⭐", x: 85, y: 30 },
                            { id: "vidrio", name: "Vidrio de mar pulido", icon: "💎", x: 50, y: 70 }
                        ]
                    }
                },
                {
                    id: "playa-trivia",
                    type: "trivia",
                    title: "Guardianes de la Costa",
                    description: "Ecosistema dunar, posidonia y especies protegidas.",
                    icon: "❓",
                    reward: { type: "item", itemId: "guia-playa", name: "Guía de Playas", icon: "📖", description: "Identifica conchas, algas, peces y aves de la costa catalana." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Qué planta marina forma praderas submarinas protegidas?",
                                options: ["Alga roja", "Posidonia oceánica", "Sargazo", "Kelp"],
                                correct: 1,
                                explanation: "La posidonia es una fanerógama marina endémica del Mediterráneo, clave para el ecosistema."
                            },
                            {
                                question: "¿Qué bandera ondea en playas de calidad excelente?",
                                options: ["Roja", "Amarilla", "Verde", "Azul"],
                                correct: 3,
                                explanation: "Bandera Azul certifica calidad de agua, gestión ambiental, seguridad y servicios."
                            },
                            {
                                question: "¿Qué tortuga marina visita ocasionalmente estas playas?",
                                options: ["Tortuga laúd", "Tortuga boba", "Tortuga verde", "Tortuga carey"],
                                correct: 1,
                                explanation: "La tortuga boba (Caretta caretta) nidifica esporádicamente en playas catalanas."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "playa",
                name: "Fragmento del Mar",
                icon: "🏖️",
                description: "Agua de mar solidificada, late con el ritmo de las olas."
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
            description: "Espacio natural protegido: dunas, marismas, pinares y lagunas. Refugio de aves migratorias y flora endémica. Un pulmón verde junto al mar.",
            description_ca: "Espai natural protegit: dunes, maresmes, pinedes i llacunes. Refugi d'aus migratòries i flora endèmica. Un pulmó verd vora el mar.",
            history: "Declarado Plan de Espacios de Interés Natural (PEIN). Antiguamente zona de cultivo de arroz y salinas. Recuperado ecológicamente desde los 90.",
            curiosities: [
                "Más de 200 especies de aves observadas (flamencos, garzas, chorlitos...)",
                "Dunas móviles y fijadas: formaciones geomorfológicas únicas",
                "Senderos adaptados para personas con movilidad reducida"
            ],
            activities: [
                {
                    id: "muntanyans-memory",
                    type: "memory",
                    title: "Aves de Els Muntanyans",
                    description: "Identifica parejas de aves que habitan en este humedal costero.",
                    icon: "🦜",
                    reward: { type: "fragment", fragmentId: "muntanyans", name: "Fragmento de la Naturaleza", icon: "🌿" },
                    rewardXP: 100,
                    difficulty: "medio",
                    config: {
                        pairs: 8,
                        theme: "birds",
                        symbols: ["🦩", "🦆", "🦅", "🐦", "🦉", "🕊️", "🦢", "🐧"]
                    }
                },
                {
                    id: "muntanyans-trivia",
                    type: "trivia",
                    title: "Ecología del Humedal",
                    description: "Importancia ecológica, especies y conservación.",
                    icon: "❓",
                    reward: { type: "item", itemId: "binoculares", name: "Binoculares de Ornitólogo", icon: "🔭", description: "Prismáticos 8x42 para observar aves sin molestarlas." },
                    rewardXP: 75,
                    difficulty: "difícil",
                    config: {
                        questions: [
                            {
                                question: "¿Qué función vital cumplen los humedales costeros?",
                                options: ["Solo decoran el paisaje", "Filtro natural, reserva de biodiversidad, protección costera", "Solo sirven para caza", "Generan electricidad"],
                                correct: 1,
                                explanation: "Son riñones del paisaje: filtran agua, amortiguan tormentas, albergan biodiversidad única."
                            },
                            {
                                question: "¿Ave emblemática que invernada en Els Muntanyans?",
                                options: ["Águila real", "Flamenco común", "Buitre leonado", "Cigüeña blanca"],
                                correct: 1,
                                explanation: "Bandadas de flamencos tiñen de rosa las lagunas salinas en invierno."
                            },
                            {
                                question: "¿Planta pionera que fija las dunas?",
                                options: ["Pino piñonero", "Barrón (Ammophila arenaria)", "Lentisco", "Romero"],
                                correct: 1,
                                explanation: "El barrón o hierba de dunas tiene rizomas que atrapan arena y crean dunas fijas."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "muntanyans",
                name: "Fragmento de la Naturaleza",
                icon: "🌿",
                description: "Hoja de barrón cristalizada, guarda el aliento del viento en las dunas."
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
            description: "Faro alzado sobre los acantilados de El Roquer, en el extremo suroeste de Torredembarra. Su luz guía a los navegantes y recuerda la antigua red de torres de vigilancia contra los piratas.",
            description_ca: "Far alçat sobre els penya-segats d'El Roquer, a l'extrem sud-oest de Torredembarra. La seva llum guia els navegants i recorda l'antiga xarxa de torres de vigilància contra els pirates.",
            history: "El faro corona el cabo rocoso de El Roquer, donde antaño se encendían hogueras y señales de humo. Las torres de guardia, repartidas cada 10-15 km, avisaban de barcos sospechosos; los 'atalayas' vivían en ellas. Restaurado en 2005 como mirador.",
            history_ca: "El far corona el cap rocós d'El Roquer, on antany s'encenien fogueres i senyals de fum. Les torres de guàrdia, repartides cada 10-15 km, avisaven de vaixells sospitosos; els 'atalayas' hi vivien. Restaurat el 2005 com a mirador.",
            curiosities: [
                "Se encendían hogueras de retama (planta pirogénica) para la señal",
                "El código de humo indicaba: 1 columna = 1 barco, 2 = varios, 3 = flota",
                "Desde su terraza se ve el sistema completo: Creixell, Torredembarra, Altafulla"
            ],
            activities: [
                {
                    id: "torre-signal",
                    type: "sequence",
                    title: "Código de Humo",
                    description: "Aprende y reproduce el lenguaje de humo de los atalayas para advertir al pueblo.",
                    icon: "💨",
                    reward: { type: "fragment", fragmentId: "torre", name: "Fragmento de la Vigilia", icon: "🗼" },
                    rewardXP: 100,
                    difficulty: "difícil",
                    config: {
                        initialLength: 3,
                        colors: ["#7f8c8d", "#95a5a6", "#bdc3c7", "#ecf0f1", "#ffffff", "#f39c12", "#e74c3c"],
                        sounds: [130.81, 146.83, 164.81, 174.61, 196.00, 220.00, 246.94],
                        showTime: 900,
                        gapTime: 300
                    }
                },
                {
                    id: "torre-trivia",
                    type: "trivia",
                    title: "La Red de Vigilancia",
                    description: "Sistema defensivo del litoral catalán contra el corso berberisco.",
                    icon: "❓",
                    reward: { type: "item", itemId: "mapa-torres", name: "Mapa de Torres Costeras", icon: "🗺️", description: "Pergamino con las 30 torres de vigía entre Barcelona y Valencia." },
                    rewardXP: 75,
                    difficulty: "medio",
                    config: {
                        questions: [
                            {
                                question: "¿Cómo se comunicaban las torres entre sí?",
                                options: ["Palomas mensajeras", "Fuego de noche, humo de día", "Tambores", "Semáforos con banderas"],
                                correct: 1,
                                explanation: "Sistema óptico: hogueras nocturnas y humo diurno con códigos estandarizados."
                            },
                            {
                                question: "¿Quiénes eran los 'atalayas'?",
                                options: ["Soldados profesionales", "Campesinos turno rotatorio", "Pescadores voluntarios", "Monjes ermitaños"],
                                correct: 1,
                                explanation: "Vecinos del pueblo que turnaban guardias de 24h, exentos de otros impuestos."
                            },
                            {
                                question: "Último avistamiento corsario documentado en Torredembarra:",
                                options: ["1580", "1650", "1798", "1815"],
                                correct: 2,
                                explanation: "1798: una fragata argelina fue avistada y el pueblo se refugió en el castillo."
                            }
                        ]
                    }
                }
            ],
            fragment: {
                id: "torre",
                name: "Fragmento de la Vigilia",
                icon: "🗼",
                description: "Ceniza de retama vitrificada, aún humea con la memoria del deber."
            }
        }
    ],

    // Logros (achievements)
    achievements: [
        {
            id: "first_step",
            name: "Primer Paso",
            icon: "👣",
            description: "Completa tu primera actividad",
            condition: "complete_first_activity",
            hidden: false
        },
        {
            id: "castle_explorer",
            name: "Explorador del Castillo",
            icon: "🏰",
            description: "Completa todas las actividades del Castillo",
            condition: "complete_location:castell",
            hidden: false
        },
        {
            id: "church_explorer",
            name: "Guardián de la Fe",
            icon: "⛪",
            description: "Completa todas las actividades de la Iglesia",
            condition: "complete_location:iglesia",
            hidden: false
        },
        {
            id: "old_town_explorer",
            name: "Cronista del Casco",
            icon: "🏘️",
            description: "Completa todas las actividades del Casco Antiguo",
            condition: "complete_location:casco",
            hidden: false
        },
        {
            id: "market_explorer",
            name: "Gourmet Local",
            icon: "🏪",
            description: "Completa todas las actividades del Mercado",
            condition: "complete_location:mercado",
            hidden: false
        },
        {
            id: "port_explorer",
            name: "Lobo de Mar",
            icon: "⛵",
            description: "Completa todas las actividades del Puerto",
            condition: "complete_location:puerto",
            hidden: false
        },
        {
            id: "beach_explorer",
            name: "Hijo del Mar",
            icon: "🏖️",
            description: "Completa todas las actividades de la Playa",
            condition: "complete_location:playa",
            hidden: false
        },
        {
            id: "nature_explorer",
            name: "Guardián Natural",
            icon: "🌿",
            description: "Completa todas las actividades de Els Muntanyans",
            condition: "complete_location:muntanyans",
            hidden: false
        },
        {
            id: "tower_explorer",
            name: "Atalaya Eterna",
            icon: "🗼",
            description: "Completa todas las actividades del Faro de Torredembarra",
            condition: "complete_location:torre",
            hidden: false
        },
        {
            id: "fragment_collector",
            name: "Coleccionista de Fragmentos",
            icon: "🔑",
            description: "Consigue los 8 fragmentos de la Llave Maestra",
            condition: "collect_all_fragments",
            hidden: false
        },
        {
            id: "trivia_master",
            name: "Sabio de Torredembarra",
            icon: "🧠",
            description: "Acierta 20 preguntas de trivia",
            condition: "trivia_correct:20",
            hidden: false
        },
        {
            id: "memory_master",
            name: "Memoria de Elefante",
            icon: "🐘",
            description: "Completa 5 juegos de memoria sin fallos",
            condition: "perfect_memory:5",
            hidden: false
        },
        {
            id: "speed_runner",
            name: "Velocista",
            icon: "⚡",
            description: "Completa un puzzle deslizante en menos de 60 segundos",
            condition: "slider_under_60",
            hidden: false
        },
        {
            id: "night_owl",
            name: "Búho Nocturno",
            icon: "🦉",
            description: "Juega después de las 22:00",
            condition: "play_after_22",
            hidden: true
        },
        {
            id: "early_bird",
            name: "Madrugador",
            icon: "🌅",
            description: "Juega antes de las 8:00",
            condition: "play_before_8",
            hidden: true
        },
        {
            id: "completionist",
            name: "Guardián Completo",
            icon: "🌟",
            description: "Desbloquea todos los logros",
            condition: "unlock_all_achievements",
            hidden: true
        }
    ],

    // Objetos coleccionables
    items: [
        {
            id: "llave-antigua",
            name: "Llave Antigua",
            icon: "🔑",
            description: "Una llave de hierro forjado, oxidada por el tiempo. ¿Qué abrirá?",
            type: "key",
            location: "castell"
        },
        {
            id: "rosario-antiguo",
            name: "Rosario Antiguo",
            icon: "📿",
            description: "Cuentas de madera oscura, gastadas por siglos de oraciones.",
            type: "relic",
            location: "iglesia"
        },
        {
            id: "moneda-antigua",
            name: "Moneda Antigua",
            icon: "🪙",
            description: "Un dinero de plata, moneda de vellón de los Austrias.",
            type: "coin",
            location: "casco"
        },
        {
            id: "receta-abuela",
            name: "Receta de la Abuela",
            icon: "📝",
            description: "Manuscrito con la auténtica receta del 'suquet de peix'.",
            type: "recipe",
            location: "mercado"
        },
        {
            id: "nudos-marinero",
            name: "Manual de Nudos",
            icon: "🧶",
            description: "Pequeño libro con 20 nudos marineros explicados paso a paso.",
            type: "book",
            location: "puerto"
        },
        {
            id: "guia-playa",
            name: "Guía de Playas",
            icon: "📖",
            description: "Identifica conchas, algas, peces y aves de la costa catalana.",
            type: "guide",
            location: "playa"
        },
        {
            id: "binoculares",
            name: "Binoculares de Ornitólogo",
            icon: "🔭",
            description: "Prismáticos 8x42 para observar aves sin molestarlas.",
            type: "tool",
            location: "muntanyans"
        },
        {
            id: "mapa-torres",
            name: "Mapa de Torres Costeras",
            icon: "🗺️",
            description: "Pergamino con las 30 torres de vigía entre Barcelona y Valencia.",
            type: "map",
            location: "torre"
        }
    ],

    // Textos de narrativa
    narrative: {
        intro: "Bienvenido, joven guardián. El viento trae ecos de una antigua promesa...",
        fragmentFound: (locationName, fragmentName) => 
            `¡Has encontrado el ${fragmentName} en ${locationName}! Su luz se une a las demás.`,
        allFragments: "Los 8 fragmentos brillan juntos. La Llave Maestra se ha forjado de nuevo. El pueblo está a salvo.",
        locationUnlocked: (locationName) => 
            `¡Nuevo lugar descubierto: ${locationName}! El mapa se actualiza.`,
        achievementUnlocked: (achievementName) => 
            `¡Logro desbloqueado: ${achievementName}!`,
        itemFound: (itemName) => 
            `Has obtenido: ${itemName}. Se guarda en tu inventario.`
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