/**
 * TORREDEMBARRA ADVENTURE - CAPA DE INTERNACIONALIZACIÓN (Fase 4B)
 *
 * Capa ligera ES / CA:
 * - Diccionario limpio `I18N` con claves planas para la interfaz.
 * - Helper `t(key, vars, fallback)` con interpolación `{variable}` y fallback
 *   automático al español si falta una clave en el idioma activo.
 * - `localizedField(obj, field, fallback)` para campos localizados opcionales
 *   en GAME_DATA (p. ej. `name_ca` / `description_ca`) con caída al español.
 * - `applyTranslations(root)` actualiza los nodos con `data-i18n`,
 *   `data-i18n-aria-label` y `data-i18n-title`.
 * - `setCurrentLanguage(lang)` actualiza el idioma activo y
 *   `document.documentElement.lang`.
 */

const I18N_SUPPORTED_LANGUAGES = ['es', 'ca'];
const I18N_DEFAULT_LANGUAGE = 'es';

const I18N = {
    es: {
        // Aplicación / carga
        'app.title': 'Torredembarra: La Aventura del Guardián',
        'loading.title': 'La Aventura del Guardián',
        'loading.subtitle': 'Descubre los secretos de tu pueblo',
        'loading.text': 'Cargando mapa de Torredembarra...',
        'loading.stepMap': 'Cargando mapa de Torredembarra...',
        'loading.stepStory': 'Preparando historia y leyendas...',
        'loading.stepMiniGames': 'Configurando mini-juegos...',
        'loading.stepAchievements': 'Cargando logros y recompensas...',
        'loading.stepReady': '¡Todo listo para explorar!',

        // Pantalla de inicio
        'start.title': 'Torredembarra: La Aventura del Guardián',
        'start.tagline': 'Una leyenda antigua dice que el pueblo está protegido por 7 guardianes...',
        'start.legendTitle': 'La Leyenda',
        'start.legendP1': 'Hace siglos, siete guardianes mágicos escondieron sus amuletos en los lugares más emblemáticos de Torredembarra para proteger al pueblo de la oscuridad.',
        'start.legendP2': 'Pero el viento del olvido ha dispersado los fragmentos de la Llave Maestra que une su poder. Solo alguien que conozca y ame el pueblo puede reunirlos.',
        'start.legendP3': '¡Eres tú el elegido!',
        'start.chooseExplorer': 'Elige a tu explorador:',
        'start.startButton': 'Comenzar Aventura',
        'start.creditsButton': 'Créditos y Ayuda',
        'start.newGameButton': 'Nueva Partida (limpiar progreso)',
        'character.selectAria': 'Seleccionar {name}. {description}',

        // Cabecera
        'header.explorer': 'Explorador',
        'header.fragments': 'Fragmentos:',
        'header.mapTitle': 'Mapa de Torredembarra',
        'header.inventoryTitle': 'Inventario (I)',
        'header.achievementsTitle': 'Logros (L)',
        'header.mapTitleButton': 'Mapa (M)',
        'header.settingsTitle': 'Ajustes',

        // Mapa
        'map.legendCompleted': 'Completado',
        'map.legendAvailable': 'Disponible',
        'map.legendLocked': 'Bloqueado',
        'map.tooltipCompleted': 'Completado',
        'map.tooltipAvailable': 'Disponible para explorar',
        'map.tooltipLocked': 'Bloqueado — completa la ubicación anterior',
        'map.hint': '💡 Haz clic en los marcadores brillantes para explorar cada lugar',

        // Localización
        'location.backToMap': 'Volver al Mapa',
        'location.historyTitle': '📜 Historia y Curiosidades',
        'location.play': 'Jugar',
        'location.completed': 'Completado',
        'location.lockedToast': 'Este lugar aún no está disponible. Completa otros para desbloquearlo.',
        'location.ttsRead': 'Leer descripción en voz alta',
        'location.ttsReadTitle': 'Leer en voz alta',
        'location.ttsDisabledTitle': 'Voz desactivada en ajustes',

        // Inventario
        'inventory.title': '🎒 Tu Inventario',
        'inventory.empty': 'Tu inventario está vacío. Explora el pueblo para encontrar objetos.',

        // Logros
        'achievements.title': '🏆 Tus Logros',
        'achievements.lockedHint': 'Completa el reto para desbloquear',

        // Ajustes
        'settings.title': '⚙️ Ajustes',
        'settings.language': 'Idioma',
        'settings.languageLabel': 'Idioma de la interfaz:',
        'settings.languageEs': 'Castellano (ES)',
        'settings.languageCa': 'Català (CA)',
        'settings.languageAria': 'Seleccionar idioma',
        'settings.audio': 'Audio',
        'settings.music': 'Música de fondo',
        'settings.sfx': 'Efectos de sonido',
        'settings.voice': 'Narración (texto a voz)',
        'settings.narratorVoice': 'Voz del Narrador',
        'settings.voiceLabel': 'Voz:',
        'settings.voiceSelectAria': 'Seleccionar voz del narrador',
        'settings.voiceAuto': 'Automática (Mejor voz disponible)',
        'settings.voiceAutoTitle': 'Voz automática actual: {name} ({lang})',
        'settings.voiceGroupEs': 'Español',
        'settings.voiceGroupCa': 'Català',
        'settings.voiceGroupOther': 'Otras',
        'settings.testVoice': 'Probar voz',
        'settings.rate': 'Velocidad:',
        'settings.rateAria': 'Velocidad de lectura',
        'settings.pitch': 'Tono:',
        'settings.pitchAria': 'Tono de voz',
        'settings.accessibility': 'Accesibilidad',
        'settings.highContrast': 'Alto contraste',
        'settings.reducedMotion': 'Reducir animaciones',
        'settings.dyslexicFont': 'Fuente dislexia-friendly',
        'settings.explorer': 'Explorador',
        'settings.changeExplorer': 'Cambiar explorador',
        'settings.changeExplorerHint': 'Vuelve a la selección de personaje sin perder tus localizaciones ni fragmentos.',
        'settings.progress': 'Progreso',
        'settings.resetProgress': 'Reiniciar partida',
        'settings.resetHint': 'Esto borrará todo tu progreso permanentemente.',

        // Pie de página
        'footer.hintEmpty': '💡 Haz clic en los marcadores brillantes del mapa para explorar',
        'footer.hintProgress': '🔑 Tienes {count}/{total} fragmentos. Sigue explorando para completar la Llave Maestra.',
        'footer.hintComplete': '🌟 ¡Has reunido todos los fragmentos! La Llave Maestra protege Torredembarra.',
        'footer.credits': 'Hecho con ❤️ para los niños de Torredembarra',

        // Comunes / modales
        'common.continue': 'Continuar',
        'common.close': 'Cerrar',
        'common.fragment': 'Fragmento',
        'common.item': 'Objeto',
        'completion.title': '¡Actividad Completada!',
        'completion.passed': 'Has superado',
        'completion.in': 'en',
        'completion.sentence': 'Has superado {activity} en {location}.',
        'completion.xpBase': '(base {base} + {bonus} extra)',
        'completion.bonusCuriosity': '🏛️ Curiosidad cultural extra',
        'confirm.reset': '¿Estás seguro? Se borrará TODO tu progreso permanentemente.',
        'confirm.newGame': '¿Empezar una partida nueva? Se borrará tu progreso actual.',
        'minigame.close': 'Cerrar',
        'minigame.unavailable': 'Mini-juego no disponible',
        'minigame.difficulty.intro': 'Elige la dificultad:',
        'minigame.difficulty.start': 'Inicio: {count} campanadas',
        'minigame.difficulty.speed': 'Velocidad: {ms}ms',
        'minigame.difficulty.rounds': 'Rondas máx: {rounds}',
        'minigame.difficulty.xp': 'XP: ×{multiplier}',
        'minigame.memory': 'Juego de memoria',
        'minigame.memory.moves': 'Movimientos:',
        'minigame.memory.pairs': 'Parejas:',
        'minigame.memory.gridLabel': 'Juego de memoria',
        'minigame.memory.cardAria': 'Carta {n}',
        'minigame.trivia': 'Trivia',
        'minigame.trivia.counter': 'Pregunta {n} de {total}',
        'minigame.trivia.next': 'Siguiente',
        'minigame.trivia.correct': '¡Correcto!',
        'minigame.trivia.incorrect': 'Incorrecto.',
        'minigame.trivia.optionsAria': 'Opciones de respuesta',
        'minigame.hiddenObject': 'Búsqueda de objetos',
        'minigame.hiddenObject.instruction': 'Encuentra los {count} objetos ocultos en la escena:',
        'minigame.hiddenObject.found': 'Encontrados: {found}/{total}',
        'minigame.hiddenObject.foundAria': 'Objetos por encontrar',
        'minigame.hiddenObject.sceneAria': 'Escena de búsqueda',
        'minigame.slider': 'Puzzle deslizante',
        'minigame.slider.instruction': 'Desliza las piezas para recomponer la portada renacentista. El espacio vacío se mueve al hacer clic en una pieza adyacente.',
        'minigame.slider.gridLabel': 'Puzle deslizante de la portada renacentista',
        'minigame.slider.previewShow': '👁️ Ver portada completa',
        'minigame.slider.previewHide': 'Ocultar vista previa',
        'minigame.slider.previewAlt': 'Portada renacentista de la Iglesia de Sant Pere de Torredembarra',
        'minigame.slider.moves': 'Movimientos:',
        'minigame.slider.time': 'Tiempo:',
        'minigame.slider.pieceAria': 'Pieza {piece} de {total}: {region}. Objetivo: posición {target}.',
        'minigame.slider.empty': 'Hueco vacío',
        'minigame.slider.region.0': 'esquina superior izquierda',
        'minigame.slider.region.1': 'parte superior central',
        'minigame.slider.region.2': 'esquina superior derecha',
        'minigame.slider.region.3': 'parte central izquierda',
        'minigame.slider.region.4': 'centro de la portada',
        'minigame.slider.region.5': 'parte central derecha',
        'minigame.slider.region.6': 'esquina inferior izquierda',
        'minigame.slider.region.7': 'parte inferior central',
        'minigame.sequence': 'Juego de secuencia',
        'minigame.sequence.instruction': 'Memoriza la secuencia y repítela. Cada ronda añade un paso.',
        'minigame.sequence.start': '🔔 ¡Escuchar secuencia!',
        'minigame.sequence.startAria': 'Comenzar: ¡Escuchar secuencia!',
        'minigame.sequence.startHint': 'Pulsa ¡Escuchar secuencia! para comenzar',
        'minigame.sequence.watch': 'Observa la secuencia...',
        'minigame.sequence.yourTurn': '¡Tu turno! Repite la secuencia',
        'minigame.sequence.failed': '¡Fallaste! Repite la ronda {round}',
        'minigame.sequence.correct': '¡Correcto! Siguiente ronda...',
        'minigame.sequence.completed': '¡Secuencia completada!',
        'minigame.sequence.round': 'Ronda',
        'minigame.sequence.best': 'Récord',
        'minigame.sequence.gridLabel': 'Juego de secuencia',
        'minigame.sequence.padAria': 'Botón {number}',
        'passive.badge': '✨ Habilidad de {name} activa: {detail}',

        // Créditos
        'credits.title': '🏆 Créditos',
        'credits.close': 'Cerrar',
        'credits.development': 'Desarrollo',
        'credits.developmentText': 'Juego educativo creado para los niños y niñas de Torredembarra',
        'credits.inspiration': 'Inspiración',
        'credits.inspirationText': 'Historia, cultura y lugares reales de Torredembarra (Tarragona)',
        'credits.technologies': 'Tecnologías',
        'credits.technologiesText': 'HTML5, CSS3, JavaScript ES6+ — Sin frameworks, 100% vanilla',
        'credits.fonts': 'Fuentes',
        'credits.fontsText': 'Fuentes del sistema (sin peticiones externas)',
        'credits.accessibility': 'Accesibilidad',
        'credits.accessibilityText': 'Alto contraste, reducción de movimiento, fuente dislexia-friendly, navegación por teclado',

        // Narrador (TTS)
        'tts.noVoice': 'Voz no disponible en este dispositivo',
        'tts.fallbackVoice': 'Voz en catalán no instalada en este dispositivo; se usa una voz alternativa',
        'tts.testPhrase': '¡Hola! Te damos la bienvenida a Torredembarra, un pueblo con mucha historia y magia junto al mar Mediterráneo.',
        'tts.completion.intro': '¡Actividad completada! {activity} en {location}.',
        'tts.completion.reward': 'Has conseguido: {reward}.',
        'tts.controls.reading': 'Leyendo...',
        'tts.controls.paused': 'Pausado',
        'tts.controls.pause': 'Pausar',
        'tts.controls.resume': 'Reanudar',
        'tts.controls.stop': 'Detener',
        'tts.controls.volume': 'Volumen',
        'tts.minigame.memory': 'Juego de memoria: {title}. Encuentra las parejas iguales haciendo clic en las cartas.',
        'tts.minigame.trivia': 'Trivia: {title}. Responde las preguntas eligiendo la opción correcta.',
        'tts.minigame.hiddenObject': 'Búsqueda de objetos: {title}. Encuentra los objetos ocultos en la escena haciendo clic sobre ellos.',
        'tts.minigame.slider': 'Puzzle deslizante: {title}. Desliza las piezas para recomponer la portada renacentista.',
        'tts.minigame.sequence': 'Juego de secuencia: {title}. Observa la secuencia de colores y sonidos, luego repítela en el mismo orden.',
        'tts.minigame.generic': 'Inicia el juego: {title}.',
        'tts.curiosity': 'Dato curioso: {text}',
        'tts.curiosityNumbered': 'Curiosidad {index}: {text}',

        // Avisos (toasts)
        'toast.welcome': '¡Bienvenido a Torredembarra! Explora el mapa para comenzar.',
        'toast.locationUnlocked': '¡Nuevo lugar desbloqueado: {name}!',
        'toast.locationComplete': '¡Has completado {name}!',
        'toast.fragment': '¡Fragmento conseguido: {name}!',
        'toast.item': 'Objeto obtenido: {name}',
        'toast.achievement': '¡Logro desbloqueado: {name}!',
        'toast.levelUp': '¡Subiste al nivel {level}!',
        'toast.gameReset': 'Partida reiniciada',
        'toast.newGame': 'Nueva partida iniciada',
        'toast.minigameUnavailable': 'Mini-juego no disponible',

        // Clave solo presente en español (se usa para probar el fallback a ES en CA)
        'legacy.onlySpanish': 'Texto disponible solo en español'
    },

    ca: {
        // Aplicació / càrrega
        'app.title': "Torredembarra: L'Aventura del Guardià",
        'loading.title': "L'Aventura del Guardià",
        'loading.subtitle': 'Descobreix els secrets del teu poble',
        'loading.text': 'Carregant el mapa de Torredembarra...',
        'loading.stepMap': 'Carregant el mapa de Torredembarra...',
        'loading.stepStory': 'Preparant història i llegendes...',
        'loading.stepMiniGames': 'Configurant mini-jocs...',
        'loading.stepAchievements': 'Carregant assoliments i recompenses...',
        'loading.stepReady': 'Tot a punt per explorar!',

        // Pantalla d'inici
        'start.title': "Torredembarra: L'Aventura del Guardià",
        'start.tagline': 'Una llegenda antiga diu que el poble està protegit per 7 guardians...',
        'start.legendTitle': 'La Llegenda',
        'start.legendP1': "Fa segles, set guardians màgics van amagar els seus amulets en els llocs més emblemàtics de Torredembarra per protegir el poble de la foscor.",
        'start.legendP2': "Però el vent de l'oblit ha dispersat els fragments de la Clau Mestra que uneix el seu poder. Només algú que conegui i estimi el poble pot reunir-los.",
        'start.legendP3': "Ets tu l'escollit!",
        'start.chooseExplorer': 'Tria el teu explorador:',
        'start.startButton': 'Començar Aventura',
        'start.creditsButton': 'Crèdits i Ajuda',
        'start.newGameButton': 'Partida Nova (netejar progrés)',
        'character.selectAria': 'Seleccionar {name}. {description}',

        // Capçalera
        'header.explorer': 'Explorador',
        'header.fragments': 'Fragments:',
        'header.mapTitle': 'Mapa de Torredembarra',
        'header.inventoryTitle': 'Inventari (I)',
        'header.achievementsTitle': 'Assoliments (L)',
        'header.mapTitleButton': 'Mapa (M)',
        'header.settingsTitle': 'Configuració',

        // Mapa
        'map.legendCompleted': 'Completat',
        'map.legendAvailable': 'Disponible',
        'map.legendLocked': 'Bloquejat',
        'map.tooltipCompleted': 'Completat',
        'map.tooltipAvailable': 'Disponible per explorar',
        'map.tooltipLocked': 'Bloquejat — completa la ubicació anterior',
        'map.hint': '💡 Fes clic en els marcadors brillants per explorar cada lloc',

        // Localització
        'location.backToMap': 'Tornar al Mapa',
        'location.historyTitle': '📜 Història i Curiositats',
        'location.play': 'Jugar',
        'location.completed': 'Completat',
        'location.lockedToast': 'Aquest lloc encara no està disponible. Completa altres llocs per desbloquejar-lo.',
        'location.ttsRead': 'Llegir descripció en veu alta',
        'location.ttsReadTitle': 'Llegir en veu alta',
        'location.ttsDisabledTitle': 'Veu desactivada a la configuració',

        // Inventari
        'inventory.title': '🎒 El teu Inventari',
        'inventory.empty': 'El teu inventari està buit. Explora el poble per trobar objectes.',

        // Assoliments
        'achievements.title': '🏆 Els teus Assoliments',
        'achievements.lockedHint': 'Completa el repte per desbloquejar-lo',

        // Configuració
        'settings.title': '⚙️ Configuració',
        'settings.language': 'Idioma',
        'settings.languageLabel': 'Idioma de la interfície:',
        'settings.languageEs': 'Castellano (ES)',
        'settings.languageCa': 'Català (CA)',
        'settings.languageAria': 'Seleccionar idioma de la interfície',
        'settings.audio': 'Àudio',
        'settings.music': 'Música de fons',
        'settings.sfx': 'Efectes de so',
        'settings.voice': 'Narració (text a veu)',
        'settings.narratorVoice': 'Veu del Narrador',
        'settings.voiceLabel': 'Veu:',
        'settings.voiceSelectAria': 'Seleccionar veu del narrador',
        'settings.voiceAuto': 'Automàtica (Millor veu disponible)',
        'settings.voiceAutoTitle': 'Veu automàtica actual: {name} ({lang})',
        'settings.voiceGroupEs': 'Espanyol',
        'settings.voiceGroupCa': 'Català',
        'settings.voiceGroupOther': 'Altres',
        'settings.testVoice': 'Provar veu',
        'settings.rate': 'Velocitat:',
        'settings.rateAria': 'Velocitat de lectura',
        'settings.pitch': 'To:',
        'settings.pitchAria': 'To de veu',
        'settings.accessibility': 'Accessibilitat',
        'settings.highContrast': 'Alt contrast',
        'settings.reducedMotion': 'Reduir animacions',
        'settings.dyslexicFont': 'Font amigable amb la dislèxia',
        'settings.explorer': 'Explorador',
        'settings.changeExplorer': 'Canviar explorador',
        'settings.changeExplorerHint': 'Torna a la selecció de personatge sense perdre les teves localitzacions ni fragments.',
        'settings.progress': 'Progrés',
        'settings.resetProgress': 'Reiniciar partida',
        'settings.resetHint': 'Això esborrarà tot el teu progrés permanentment.',

        // Peu de pàgina
        'footer.hintEmpty': '💡 Fes clic en els marcadors brillants del mapa per explorar',
        'footer.hintProgress': '🔑 Tens {count}/{total} fragments. Segueix explorant per completar la Clau Mestra.',
        'footer.hintComplete': '🌟 Has reunit tots els fragments! La Clau Mestra protegeix Torredembarra.',
        'footer.credits': 'Fet amb ❤️ per als nens i nenes de Torredembarra',

        // Comuns / modals
        'common.continue': 'Continuar',
        'common.close': 'Tancar',
        'common.fragment': 'Fragment',
        'common.item': 'Objecte',
        'completion.title': 'Activitat Completada!',
        'completion.passed': 'Has superat',
        'completion.in': 'a',
        'completion.sentence': 'Has superat {activity} a {location}.',
        'completion.xpBase': '(base {base} + {bonus} extra)',
        'completion.bonusCuriosity': '🏛️ Curiositat cultural extra',
        'confirm.reset': "Estàs segur? S'esborrarà TOT el teu progrés permanentment.",
        'confirm.newGame': "Vols començar una partida nova? S'esborrarà el teu progrés actual.",
        'minigame.close': 'Tancar',
        'minigame.unavailable': 'Mini-joc no disponible',
        'minigame.difficulty.intro': 'Tria la dificultat:',
        'minigame.difficulty.start': 'Inici: {count} campanades',
        'minigame.difficulty.speed': 'Velocitat: {ms}ms',
        'minigame.difficulty.rounds': 'Rondes màx: {rounds}',
        'minigame.difficulty.xp': 'XP: ×{multiplier}',
        'minigame.memory': 'Joc de memòria',
        'minigame.memory.moves': 'Moviments:',
        'minigame.memory.pairs': 'Parelles:',
        'minigame.memory.gridLabel': 'Joc de memòria',
        'minigame.memory.cardAria': 'Carta {n}',
        'minigame.trivia': 'Trivia',
        'minigame.trivia.counter': 'Pregunta {n} de {total}',
        'minigame.trivia.next': 'Següent',
        'minigame.trivia.correct': 'Correcte!',
        'minigame.trivia.incorrect': 'Incorrecte.',
        'minigame.trivia.optionsAria': 'Opcions de resposta',
        'minigame.hiddenObject': "Cerca d'objectes",
        'minigame.hiddenObject.instruction': "Troba els {count} objectes amagats a l'escena:",
        'minigame.hiddenObject.found': 'Trobats: {found}/{total}',
        'minigame.hiddenObject.foundAria': 'Objectes per trobar',
        'minigame.hiddenObject.sceneAria': 'Escena de cerca',
        'minigame.slider': 'Puzle lliscant',
        'minigame.slider.instruction': "Llisca les peces per recompondre la portada renaixentista. L'espai buit es mou en fer clic en una peça adjacent.",
        'minigame.slider.gridLabel': 'Puzle lliscant de la portada renaixentista',
        'minigame.slider.previewShow': '👁️ Veure portada completa',
        'minigame.slider.previewHide': 'Amagar vista prèvia',
        'minigame.slider.previewAlt': "Portada renaixentista de l'Església de Sant Pere de Torredembarra",
        'minigame.slider.moves': 'Moviments:',
        'minigame.slider.time': 'Temps:',
        'minigame.slider.pieceAria': 'Peça {piece} de {total}: {region}. Objectiu: posició {target}.',
        'minigame.slider.empty': 'Espai buit',
        'minigame.slider.region.0': 'cantonada superior esquerra',
        'minigame.slider.region.1': 'part superior central',
        'minigame.slider.region.2': 'cantonada superior dreta',
        'minigame.slider.region.3': 'part central esquerra',
        'minigame.slider.region.4': 'centre de la portada',
        'minigame.slider.region.5': 'part central dreta',
        'minigame.slider.region.6': 'cantonada inferior esquerra',
        'minigame.slider.region.7': 'part inferior central',
        'minigame.sequence': 'Joc de seqüència',
        'minigame.sequence.instruction': 'Memoritza la seqüència i repeteix-la. Cada ronda afegeix un pas.',
        'minigame.sequence.start': '🔔 ¡Escolta la seqüència!',
        'minigame.sequence.startAria': 'Començar: ¡Escolta la seqüència!',
        'minigame.sequence.startHint': 'Prem ¡Escolta la seqüència! per començar',
        'minigame.sequence.watch': 'Observa la seqüència...',
        'minigame.sequence.yourTurn': '¡El teu torn! Repeteix la seqüència',
        'minigame.sequence.failed': '¡Has fallat! Repeteix la ronda {round}',
        'minigame.sequence.correct': '¡Correcte! Següent ronda...',
        'minigame.sequence.completed': '¡Seqüència completada!',
        'minigame.sequence.round': 'Ronda',
        'minigame.sequence.best': 'Rècord',
        'minigame.sequence.gridLabel': 'Joc de seqüència',
        'minigame.sequence.padAria': 'Botó {number}',
        'passive.badge': '✨ Habilitat de {name} activa: {detail}',

        // Crèdits
        'credits.title': '🏆 Crèdits',
        'credits.close': 'Tancar',
        'credits.development': 'Desenvolupament',
        'credits.developmentText': 'Joc educatiu creat per als nens i nenes de Torredembarra',
        'credits.inspiration': 'Inspiració',
        'credits.inspirationText': 'Història, cultura i llocs reals de Torredembarra (Tarragona)',
        'credits.technologies': 'Tecnologies',
        'credits.technologiesText': 'HTML5, CSS3, JavaScript ES6+ — Sense frameworks, 100% vanilla',
        'credits.fonts': 'Fonts',
        'credits.fontsText': 'Fonts del sistema (sense peticions externes)',
        'credits.accessibility': 'Accessibilitat',
        'credits.accessibilityText': 'Alt contrast, reducció de moviment, font amigable amb la dislèxia, navegació per teclat',

        // Narrador (TTS)
        'tts.noVoice': 'Veu no disponible en aquest dispositiu',
        'tts.fallbackVoice': "Veu en català no instal·lada en aquest dispositiu; s'usa veu alternativa",
        'tts.testPhrase': "Hola! Et donem la benvinguda a Torredembarra, un poble amb molta història i màgia vora el mar Mediterrani.",
        'tts.completion.intro': 'Activitat completada! {activity} a {location}.',
        'tts.completion.reward': 'Has aconseguit: {reward}.',
        'tts.controls.reading': 'Llegint...',
        'tts.controls.paused': 'Pausat',
        'tts.controls.pause': 'Pausar',
        'tts.controls.resume': 'Reprendre',
        'tts.controls.stop': 'Aturar',
        'tts.controls.volume': 'Volum',
        'tts.minigame.memory': 'Joc de memòria: {title}. Troba les parelles iguals fent clic a les cartes.',
        'tts.minigame.trivia': 'Trivia: {title}. Respon les preguntes triant l\'opció correcta.',
        'tts.minigame.hiddenObject': "Cerca d'objectes: {title}. Troba els objectes amagats a l'escena fent clic sobre ells.",
        'tts.minigame.slider': 'Puzle lliscant: {title}. Llisca les peces per recompondre la portada renaixentista.',
        'tts.minigame.sequence': 'Joc de seqüència: {title}. Observa la seqüència de colors i sons i després repeteix-la en el mateix ordre.',
        'tts.minigame.generic': 'Inicia el joc: {title}.',
        'tts.curiosity': 'Dada curiosa: {text}',
        'tts.curiosityNumbered': 'Curiositat {index}: {text}',

        // Avisos (toasts)
        'toast.welcome': "Benvingut a Torredembarra! Explora el mapa per començar.",
        'toast.locationUnlocked': 'Nou lloc desbloquejat: {name}!',
        'toast.locationComplete': 'Has completat {name}!',
        'toast.fragment': 'Fragment aconseguit: {name}!',
        'toast.item': 'Objecte obtingut: {name}',
        'toast.achievement': 'Assoliment desbloquejat: {name}!',
        'toast.levelUp': 'Has pujat al nivell {level}!',
        'toast.gameReset': 'Partida reiniciada',
        'toast.newGame': 'Nova partida iniciada',
        'toast.minigameUnavailable': 'Mini-joc no disponible'
    }
};

const I18N_TTS_LANGUAGES = {
    es: 'es-ES',
    ca: 'ca-ES'
};

let _currentLanguage = I18N_DEFAULT_LANGUAGE;

/**
 * Normaliza un código de idioma ('ca', 'ca-ES', 'ca_ES', 'es-ES'...) a 'es' o 'ca'.
 * Cualquier valor desconocido cae al español por defecto.
 */
function normalizeLanguage(lang) {
    const base = String(lang || '').trim().toLowerCase().replace(/_/g, '-').split('-')[0];
    return I18N_SUPPORTED_LANGUAGES.includes(base) ? base : I18N_DEFAULT_LANGUAGE;
}

function getCurrentLanguage() {
    return _currentLanguage;
}

/**
 * Cambia el idioma activo de la interfaz y sincroniza <html lang="...">.
 * @param {'es'|'ca'|string} lang
 * @returns {'es'|'ca'} idioma normalizado aplicado
 */
function setCurrentLanguage(lang) {
    _currentLanguage = normalizeLanguage(lang);
    if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.lang = _currentLanguage;
    }
    return _currentLanguage;
}

/**
 * Devuelve el código BCP-47 que debe usar el narrador para un idioma de interfaz.
 */
function languageToTtsLang(lang) {
    return I18N_TTS_LANGUAGES[normalizeLanguage(lang)] || I18N_TTS_LANGUAGES[I18N_DEFAULT_LANGUAGE];
}

/**
 * Traduce una clave con interpolación de variables `{nombre}`.
 * Si la clave falta en el idioma activo, hace fallback al español; si tampoco
 * existe en español, devuelve `fallback` o la propia clave.
 */
function t(key, vars, fallback) {
    if (typeof key !== 'string' || !key) {
        return fallback !== undefined ? fallback : '';
    }

    const lang = _currentLanguage;
    const has = (dict, k) => !!dict && Object.prototype.hasOwnProperty.call(dict, k);
    let template;
    if (has(I18N[lang], key)) {
        template = I18N[lang][key];
    } else if (has(I18N[I18N_DEFAULT_LANGUAGE], key)) {
        template = I18N[I18N_DEFAULT_LANGUAGE][key];
    } else {
        return fallback !== undefined ? fallback : key;
    }

    let text = String(template);
    if (vars && typeof vars === 'object') {
        text = text.replace(/\{(\w+)\}/g, (match, name) => {
            if (!Object.prototype.hasOwnProperty.call(vars, name)) return match;
            const value = vars[name];
            return value === undefined || value === null ? match : String(value);
        });
    }
    return text;
}

/**
 * Devuelve un campo localizado opcional de un objeto de GAME_DATA.
 * Busca `campo_ca` (o el sufijo del idioma activo) y, si no existe o está vacío,
 * hace fallback al campo base en español y, por último, al valor por defecto.
 *
 * @example localizedField(location, 'name') -> location.name_ca || location.name
 */
function localizedField(obj, field, fallback = '') {
    if (!obj || typeof obj !== 'object' || !field) return fallback;

    const lang = _currentLanguage;
    const pick = (value) => (value !== undefined && value !== null && value !== '' ? value : undefined);

    if (lang !== I18N_DEFAULT_LANGUAGE) {
        const localized = pick(obj[`${field}_${lang}`]);
        if (localized !== undefined) return localized;
    }

    const base = pick(obj[field]);
    if (base !== undefined) return base;

    const esLocalized = pick(obj[`${field}_${I18N_DEFAULT_LANGUAGE}`]);
    if (esLocalized !== undefined) return esLocalized;

    return fallback;
}

function _getI18nAttribute(el, attr) {
    if (!el) return null;
    if (typeof el.getAttribute === 'function') {
        const value = el.getAttribute(attr);
        if (value) return value;
    }
    const datasetKey = attr.replace(/^data-/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    return el.dataset?.[datasetKey] || null;
}

/**
 * Actualiza los textos marcados con data-i18n / data-i18n-aria-label /
 * data-i18n-title dentro de `root` (por defecto, todo el documento).
 * @returns {number} número de nodos actualizados
 */
function applyTranslations(root) {
    const scope = root && typeof root.querySelectorAll === 'function'
        ? root
        : (typeof document !== 'undefined' && document && typeof document.querySelectorAll === 'function' ? document : null);
    if (!scope) return 0;

    let updated = 0;

    scope.querySelectorAll('[data-i18n]').forEach(el => {
        const key = _getI18nAttribute(el, 'data-i18n');
        if (!key) return;
        el.textContent = t(key);
        updated++;
    });

    scope.querySelectorAll('[data-i18n-aria-label]').forEach(el => {
        const key = _getI18nAttribute(el, 'data-i18n-aria-label');
        if (!key || typeof el.setAttribute !== 'function') return;
        el.setAttribute('aria-label', t(key));
        updated++;
    });

    scope.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = _getI18nAttribute(el, 'data-i18n-title');
        if (!key || typeof el.setAttribute !== 'function') return;
        el.setAttribute('title', t(key));
        updated++;
    });

    return updated;
}

// Exponer utilidades para el resto de scripts clásicos y para consola
if (typeof window !== 'undefined') {
    window.I18N = I18N;
    window.I18N_DEFAULT_LANGUAGE = I18N_DEFAULT_LANGUAGE;
    window.normalizeLanguage = normalizeLanguage;
    window.getCurrentLanguage = getCurrentLanguage;
    window.setCurrentLanguage = setCurrentLanguage;
    window.languageToTtsLang = languageToTtsLang;
    window.t = t;
    window.localizedField = localizedField;
    window.applyTranslations = applyTranslations;
}

// Exportar para módulos (tests / bundlers)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        I18N,
        I18N_DEFAULT_LANGUAGE,
        I18N_SUPPORTED_LANGUAGES,
        normalizeLanguage,
        getCurrentLanguage,
        setCurrentLanguage,
        languageToTtsLang,
        t,
        localizedField,
        applyTranslations
    };
}
