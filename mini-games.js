/**
 * TORREDEMBARRA ADVENTURE - MINI-JUEGOS
 * Implementación de todos los tipos de mini-juegos
 */

/**
 * Escapa caracteres HTML para prevenir XSS al interpolar texto dinámico
 * en innerHTML. Escapa & < > " y '.
 */
function escapeHtml(text) {
    if (text == null) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Traduce una clave de i18n con fallback al texto indicado e interpolación
 * simple de variables cuando i18n.js no está cargado (tests aislados).
 */
function mgText(key, vars, fallback) {
    if (typeof t === 'function') {
        const translated = t(key, vars, fallback);
        if (translated !== undefined && translated !== null) return translated;
    }
    let text = typeof fallback === 'string' ? fallback : key;
    if (vars && typeof vars === 'object') {
        text = String(text).replace(/\{(\w+)\}/g, (match, name) => (
            Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
        ));
    }
    return text;
}

// Imagen real de la portada renacentista de la Iglesia de Sant Pere
const SLIDER_IMAGE_URL = './portada-sant-pere.jpg';
const SLIDER_REGION_FALLBACKS = [
    'esquina superior izquierda',
    'parte superior central',
    'esquina superior derecha',
    'parte central izquierda',
    'centro de la portada',
    'parte central derecha',
    'esquina inferior izquierda',
    'parte inferior central',
    'esquina inferior derecha'
];

// Valores base de los mini-juegos (Fase 4A: las habilidades pasivas los modifican)
const MINIGAME_BALANCE = {
    sliderPerfectTimeMs: 60000,
    sequenceShowTimeMs: 700,
    sequenceGapTimeMs: 250,
    memoryPreviewMs: 1000,
    hiddenObjectHighlightMs: 1500
};

const MiniGames = {
    // Estado actual del mini-juego activo
    currentGame: null,
    currentConfig: null,
    currentActivity: null,
    currentCallback: null,
    activePassiveBonus: null, // { character, bonus, effects } del personaje activo (Fase 4A)
    pendingInstructionsPromise: null, // Promesa de locución de instrucciones (sincronía TTS)

    // Registro extensible de mini-juegos (Fase 4B): { tipo: { type, labelKey, instructionKey, render, init } }
    registry: {},
    typeAliases: {},

    // Ciclo de vida del mini-juego activo (Bloque 1B)
    isDestroyed: false,
    timers: [],      // ids de setTimeout/setInterval pendientes
    listeners: [],   // listeners añadidos por el mini-juego activo

    // ========================================
    // CICLO DE VIDA (Bloque 1B)
    // ========================================

    // setTimeout rastreado: si el mini-juego se destruye antes de que
    // dispare, el callback no se ejecuta
    setTimeout(fn, delay) {
        const id = setTimeout(() => {
            const idx = this.timers.indexOf(id);
            if (idx > -1) this.timers.splice(idx, 1);
            if (this.isDestroyed) return; // no ejecutar callbacks tras destroy()
            fn();
        }, delay);
        this.timers.push(id);
        return id;
    },

    // setInterval rastreado: se detiene solo en cuanto se destruye el juego
    setInterval(fn, delay) {
        const id = setInterval(() => {
            if (this.isDestroyed) {
                this.clearTimer(id);
                return;
            }
            fn();
        }, delay);
        this.timers.push(id);
        return id;
    },

    clearTimer(id) {
        clearTimeout(id);
        clearInterval(id);
        const idx = this.timers.indexOf(id);
        if (idx > -1) this.timers.splice(idx, 1);
    },

    // addEventListener rastreado para poder retirarlo en destroy()
    addListener(element, type, handler) {
        element.addEventListener(type, handler);
        this.listeners.push({ element, type, handler });
    },

    // Limpiar todos los temporizadores y listeners del mini-juego activo
    cleanup() {
        this.timers.forEach(id => {
            clearTimeout(id);
            clearInterval(id);
        });
        this.timers = [];
        this.listeners.forEach(({ element, type, handler }) => {
            element.removeEventListener(type, handler);
        });
        this.listeners = [];
    },

    // Destruir el mini-juego activo (al cerrar el modal o cambiar de vista):
    // detiene temporizadores, bucles async (playSequence) y listeners
    destroy() {
        this.isDestroyed = true;
        this.cleanup();
        this.currentGame = null;
        this.currentConfig = null;
        this.currentActivity = null;
        this.currentCallback = null;
        this.activePassiveBonus = null;
        this.pendingInstructionsPromise = null;
    },

    // ========================================
    // REGISTRO EXTENSIBLE DE MINI-JUEGOS (Fase 4B - Open/Closed)
    // ========================================

    /**
     * Resuelve alias de tipo ('hidden-object' -> 'hiddenObject').
     */
    normalizeType(type) {
        const key = String(type ?? '');
        return this.typeAliases[key] || key;
    },

    /**
     * Registra un mini-juego en el registro extensible.
     * Añadir un mini-juego nuevo no requiere tocar ui-controller.js.
     *
     * @param {string} type identificador del mini-juego
     * @param {{ render: Function, init: Function, labelKey?: string, instructionKey?: string, aliases?: string[] }} definition
     * @returns {boolean} true si se registró correctamente
     */
    register(type, definition = {}) {
        const key = typeof type === 'string' ? type.trim() : '';
        if (!key || !definition || typeof definition !== 'object' || Array.isArray(definition)) return false;

        const render = definition.render;
        const init = definition.init;
        if (typeof render !== 'function' || typeof init !== 'function') return false;

        this.registry[key] = {
            type: key,
            labelKey: typeof definition.labelKey === 'string' && definition.labelKey ? definition.labelKey : null,
            instructionKey: typeof definition.instructionKey === 'string' && definition.instructionKey ? definition.instructionKey : null,
            difficulty: typeof definition.difficulty === 'string' && definition.difficulty ? definition.difficulty : null,
            render,
            init
        };

        if (Array.isArray(definition.aliases)) {
            definition.aliases.forEach(alias => {
                const aliasKey = typeof alias === 'string' ? alias.trim() : '';
                if (aliasKey && aliasKey !== key) {
                    this.typeAliases[aliasKey] = key;
                }
            });
        }

        return true;
    },

    /**
     * Indica si un tipo de mini-juego está registrado.
     */
    has(type) {
        return !!this.getDefinition(type);
    },

    /**
     * Devuelve la definición registrada para un tipo (o null).
     */
    getDefinition(type) {
        return this.registry[this.normalizeType(type)] || null;
    },

    /**
     * Tipos canónicos registrados (sin contar alias).
     */
    getRegisteredTypes() {
        return Object.keys(this.registry);
    },

    /**
     * Clave de la configuración de dificultad asociada a un tipo de mini-juego
     * (p. ej. 'sequence'), o null si el mini-juego no usa selector de dificultad.
     * Permite a la UI decidir sin condiciones rígidas por tipo.
     */
    getDifficultyKey(type) {
        const definition = this.getDefinition(type);
        return definition?.difficulty || null;
    },

    /**
     * Texto visible/etiqueta de un mini-juego registrado (usa labelKey si existe).
     */
    getLabel(type) {
        const definition = this.getDefinition(type);
        if (!definition) return '';
        if (definition.labelKey) {
            const translated = (typeof t === 'function')
                ? t(definition.labelKey, null, '')
                : '';
            if (translated && translated !== definition.labelKey) return translated;
        }
        return definition.labelKey || definition.type;
    },

    // ========================================
    // HABILIDADES PASIVAS DE PERSONAJES (Fase 4A)
    // ========================================

    /**
     * Campo localizado opcional (p. ej. badges_ca) con fallback al campo base.
     */
    _localizedValue(obj, field) {
        if (!obj || typeof obj !== 'object') return undefined;
        const lang = (typeof getCurrentLanguage === 'function') ? getCurrentLanguage() : 'es';
        if (lang && lang !== 'es') {
            const localized = obj[`${field}_${lang}`];
            if (localized !== undefined && localized !== null && localized !== '') return localized;
        }
        return obj[field];
    },

    /**
     * Lee el personaje activo desde window.gameEngine y GAME_DATA.characters.
     * Devuelve el personaje o null (sin personaje seleccionado / id desconocido).
     */
    getActiveCharacter() {
        try {
            const engine = typeof window !== 'undefined' ? window.gameEngine : null;
            const characterId = engine?.state?.player?.characterId
                ?? engine?.getState?.()?.player?.characterId
                ?? null;
            if (!characterId) return null;

            const characters = (typeof GAME_DATA !== 'undefined' && GAME_DATA?.characters) || [];
            return characters.find(c => c.id === characterId) || null;
        } catch (error) {
            return null;
        }
    },

    /**
     * Devuelve { character, bonus, effects } si la habilidad pasiva del
     * personaje activo aplica al tipo de mini-juego indicado; si no, null.
     */
    getPassiveBonusForGame(type = null) {
        const character = this.getActiveCharacter();
        const bonus = character?.passiveBonus;
        if (!bonus || typeof bonus !== 'object' || Array.isArray(bonus)) return null;

        // Normalizar alias ('hidden-object' -> 'hiddenObject') para appliesTo
        const gameType = type ? this.normalizeType(type) : type;
        const scopes = Array.isArray(bonus.appliesTo)
            ? bonus.appliesTo
            : (bonus.type ? [bonus.type] : []);
        const isUniversal = bonus.type === 'all' || scopes.includes('all');
        if (gameType && !isUniversal && !scopes.includes(gameType)) return null;

        const effects = (bonus.effects && typeof bonus.effects === 'object' && !Array.isArray(bonus.effects))
            ? bonus.effects
            : {};

        return { character, bonus, effects };
    },

    /**
     * Texto de la insignia de habilidad activa para la cabecera del mini-juego.
     * Ej.: "✨ Habilidad de Marina activa: 1 opción descartada por pregunta".
     */
    getPassiveBadgeText(type) {
        const gameType = this.normalizeType(type);
        const active = this.getPassiveBonusForGame(gameType);
        if (!active) return '';

        const { character, bonus } = active;
        const badges = this._localizedValue(bonus, 'badges');
        const badgeByType = (badges && typeof badges === 'object') ? badges[gameType] : null;
        const detail = badgeByType
            || this._localizedValue(bonus, 'badge')
            || this._localizedValue(bonus, 'description')
            || (typeof t === 'function' ? t('minigame.unavailable', null, 'habilidad activa') : 'habilidad activa');

        const fallback = `✨ Habilidad de ${character.name} activa: ${detail}`;
        return (typeof t === 'function')
            ? t('passive.badge', { name: character.name, detail }, fallback)
            : fallback;
    },

    /**
     * Elige índices de opciones incorrectas a descartar en una pregunta de
     * trivia. Nunca descarta la opción correcta ni deja menos de 2 opciones.
     */
    pickTriviaDiscards(question, count = 1, rng = Math.random) {
        const options = Array.isArray(question?.options) ? question.options : [];
        const correct = question?.correct;
        if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) return [];

        const maxDiscard = Math.max(0, Math.min(count, options.length - 2));
        if (maxDiscard <= 0) return [];

        const wrong = options.map((_, i) => i).filter(i => i !== correct);
        const chosen = [];
        for (let n = 0; n < maxDiscard && wrong.length > 0; n++) {
            const raw = Math.floor(rng() * wrong.length);
            const idx = Math.min(wrong.length - 1, Math.max(0, raw));
            chosen.push(wrong.splice(idx, 1)[0]);
        }
        return chosen;
    },

    /**
     * Aplica la habilidad de trivia (Marina) sobre las opciones ya renderizadas:
     * marca como descartadas las opciones incorrectas indicadas.
     */
    applyTriviaPassive(question, optionsContainer) {
        const active = this.getPassiveBonusForGame('trivia');
        const discardCount = Number(active?.effects?.eliminateOptions) || 0;
        if (discardCount <= 0 || !optionsContainer) return [];

        const indexes = this.pickTriviaDiscards(question, discardCount);
        if (indexes.length === 0) return [];

        const buttons = (typeof optionsContainer.querySelectorAll === 'function')
            ? Array.from(optionsContainer.querySelectorAll('.trivia-option'))
            : [];

        indexes.forEach(i => {
            const btn = buttons[i];
            if (!btn) return;
            btn.classList.add('discarded');
            btn.disabled = true;
            btn.tabIndex = -1;
            if (typeof btn.setAttribute === 'function') {
                btn.setAttribute('aria-disabled', 'true');
                btn.setAttribute('title', `Opción descartada por ${active.character.name}`);
            }
        });

        return indexes;
    },

    /**
     * Busca la primera pareja de cartas con el mismo símbolo para revelarla
     * brevemente al iniciar la partida de memoria (Lluc).
     */
    getMemoryHintPair(cards) {
        const list = Array.from(cards || []);
        const seen = new Map();
        for (let i = 0; i < list.length; i++) {
            const symbol = list[i]?.dataset?.symbol;
            if (symbol === undefined || symbol === null || symbol === '') continue;
            if (seen.has(symbol)) return [seen.get(symbol), i];
            seen.set(symbol, i);
        }
        return [];
    },

    /**
     * Elige el índice de un objeto oculto para resaltarlo al iniciar la
     * búsqueda (Lluc). Devuelve -1 si no hay objetos.
     */
    pickHiddenObjectHint(objects, rng = Math.random) {
        const count = Array.isArray(objects) ? objects.length : 0;
        if (count <= 0) return -1;
        const raw = Math.floor(rng() * count);
        return Math.min(count - 1, Math.max(0, raw));
    },

    /**
     * Tiempos de visualización de la secuencia ajustados por la habilidad de
     * Pol (multiplicador > 1 = reproducción más lenta).
     */
    getSequenceTiming(config = {}, effects = {}) {
        const baseShowTime = Number(config?.showTime) > 0 ? Number(config.showTime) : MINIGAME_BALANCE.sequenceShowTimeMs;
        const baseGapTime = Number(config?.gapTime) > 0 ? Number(config.gapTime) : MINIGAME_BALANCE.sequenceGapTimeMs;
        const rawMultiplier = Number(effects?.sequenceShowTimeMultiplier);
        const multiplier = Number.isFinite(rawMultiplier) && rawMultiplier > 0 ? rawMultiplier : 1;

        return {
            showTime: Math.round(baseShowTime * multiplier),
            gapTime: Math.round(baseGapTime * multiplier),
            showTimeMultiplier: multiplier
        };
    },

    /**
     * Tiempo máximo para conseguir el resultado "perfecto" en el puzzle
     * deslizante, con el margen extra de la habilidad de Pol.
     */
    getSliderPerfectTimeMs(effects = {}) {
        const bonusMs = Number(effects?.sliderPerfectTimeBonusMs);
        return MINIGAME_BALANCE.sliderPerfectTimeMs + (Number.isFinite(bonusMs) && bonusMs > 0 ? bonusMs : 0);
    },

    /**
     * Construye el resultado del puzzle deslizante aplicando el margen de tiempo.
     */
    buildSliderResult({ moves = 0, timeMs = 0 } = {}, effects = {}) {
        const perfectTimeMs = this.getSliderPerfectTimeMs(effects);
        return {
            moves,
            time: timeMs,
            perfect: timeMs < perfectTimeMs,
            perfectTimeMs
        };
    },

    // ========================================
    // RENDERIZADO
    // ========================================

    render(type, config, activity) {
        const unavailable = (typeof t === 'function')
            ? t('minigame.unavailable', null, 'Mini-juego no disponible')
            : 'Mini-juego no disponible';
        const definition = this.getDefinition(type);
        if (!definition || typeof definition.render !== 'function') {
            return `<p>${escapeHtml(unavailable)}</p>`;
        }

        try {
            return definition.render.call(this, config, activity);
        } catch (error) {
            console.error(`[MiniGames] Error al renderizar "${type}":`, error);
            return `<p>${escapeHtml(unavailable)}</p>`;
        }
    },

    // MEMORY
    renderMemory(config) {
        const pairs = config.pairs || 6;
        const symbols = config.symbols || ['🦁', '🏰', '⚔️', '👑', '🦅', '🌊', '🌿', '⭐'];
        const selected = symbols.slice(0, pairs);
        const cards = [...selected, ...selected].sort(() => Math.random() - 0.5);

        const movesLabel = mgText('minigame.memory.moves', null, 'Movimientos:');
        const pairsLabel = mgText('minigame.memory.pairs', null, 'Parejas:');
        const gridLabel = mgText('minigame.memory.gridLabel', null, 'Juego de memoria');

        return `
            <div class="memory-game">
                <div class="memory-stats">
                    <span>${escapeHtml(movesLabel)} <span id="memory-moves">0</span></span>
                    <span>${escapeHtml(pairsLabel)} <span id="memory-pairs">0</span>/${pairs}</span>
                </div>
                <div class="memory-grid" id="memory-grid" role="grid" aria-label="${escapeHtml(gridLabel)}">
                    ${cards.map((symbol, i) => `
                        <button class="memory-card" data-index="${i}" data-symbol="${symbol}" role="gridcell" tabindex="0" aria-label="${escapeHtml(mgText('minigame.memory.cardAria', { n: i + 1 }, `Carta ${i + 1}`))}">
                            <span class="card-front">?</span>
                            <span class="card-back">${symbol}</span>
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    },

    // TRIVIA
    renderTrivia(config) {
        const questions = config.questions || [];
        const first = questions[0] || {};
        const questionText = this._localizedValue(first, 'question') || '';
        const options = this._localizedValue(first, 'options') || [];
        const counter = mgText('minigame.trivia.counter', { n: 1, total: questions.length }, `Pregunta 1 de ${questions.length}`);
        const optionsAria = mgText('minigame.trivia.optionsAria', null, 'Opciones de respuesta');
        const nextLabel = mgText('minigame.trivia.next', null, 'Siguiente');
        return `
            <div class="trivia-game" data-question-index="0">
                <div class="trivia-progress">
                    <div class="trivia-progress-bar" id="trivia-progress-bar" style="width: ${100/questions.length}%"></div>
                </div>
                <p class="trivia-counter">${escapeHtml(counter)}</p>
                <h3 class="trivia-question" id="trivia-question">${escapeHtml(questionText)}</h3>
                <div class="trivia-options" id="trivia-options" role="radiogroup" aria-label="${escapeHtml(optionsAria)}">
                    ${options.map((opt, i) => `
                        <button class="trivia-option" data-index="${i}" role="radio" aria-checked="false">${escapeHtml(opt)}</button>
                    `).join('')}
                </div>
                <div class="trivia-feedback" id="trivia-feedback" role="status" aria-live="polite"></div>
                <button class="btn btn-primary trivia-next" id="trivia-next" style="display:none;">${escapeHtml(nextLabel)}</button>
            </div>
        `;
    },

    // HIDDEN OBJECT
    renderHiddenObject(config) {
        const objects = config.objects || [];
        const instruction = mgText('minigame.hiddenObject.instruction', { count: objects.length }, `Encuentra los ${objects.length} objetos ocultos en la escena:`);
        const sceneAria = mgText('minigame.hiddenObject.sceneAria', null, 'Escena de búsqueda');
        const listAria = mgText('minigame.hiddenObject.foundAria', null, 'Objetos por encontrar');
        const foundLabel = mgText('minigame.hiddenObject.found', { found: 0, total: objects.length }, `Encontrados: 0/${objects.length}`);
        return `
            <div class="hidden-object-game">
                <p class="hidden-object-instruction">${escapeHtml(instruction)}</p>
                <div class="hidden-object-scene" id="hidden-object-scene" role="img" aria-label="${escapeHtml(sceneAria)}">
                    <div class="hidden-object-bg" style="background: linear-gradient(135deg, #e0f7fa 0%, #f4e4c1 100%);"></div>
                    ${objects.map((obj, i) => `
                        <button class="hidden-object-item"
                                data-id="${obj.id}"
                                data-index="${i}"
                                style="left: ${obj.x}%; top: ${obj.y}%;"
                                aria-label="${escapeHtml(this._localizedValue(obj, 'name') || obj.name || '')}"
                                tabindex="0">
                            ${obj.icon}
                        </button>
                    `).join('')}
                </div>
                <div class="hidden-object-list" id="hidden-object-list" role="list" aria-label="${escapeHtml(listAria)}">
                    ${objects.map(obj => `
                        <div class="hidden-object-target" data-target="${obj.id}" role="listitem">
                            <span class="target-icon">${obj.icon}</span>
                            <span>${escapeHtml(this._localizedValue(obj, 'name') || obj.name || '')}</span>
                        </div>
                    `).join('')}
                </div>
                <p class="hidden-object-found" id="hidden-object-found">${escapeHtml(foundLabel)}</p>
            </div>
        `;
    },

    // SLIDER PUZZLE
    renderSlider(config = {}) {
        const size = config.gridSize || 3;
        const total = size * size;
        const imageUrl = config.imageUrl || SLIDER_IMAGE_URL;
        const pieces = Array.from({ length: total - 1 }, (_, i) => i); // piezas 0..7 (posición original)
        pieces.push(null); // hueco vacío (ficha 8)

        const gridLabel = mgText('minigame.slider.gridLabel', null, 'Puzle deslizante de la portada renacentista');
        const instruction = mgText(
            'minigame.slider.instruction',
            null,
            'Desliza las piezas para recomponer la portada renacentista. El espacio vacío se mueve al hacer clic en una pieza adyacente.'
        );
        const previewShow = mgText('minigame.slider.previewShow', null, '👁️ Ver portada completa');
        const previewAlt = mgText(
            'minigame.slider.previewAlt',
            null,
            'Portada renacentista de la Iglesia de Sant Pere de Torredembarra'
        );
        const emptyLabel = mgText('minigame.slider.empty', null, 'Hueco vacío');
        const movesLabel = mgText('minigame.slider.moves', null, 'Movimientos:');
        const timeLabel = mgText('minigame.slider.time', null, 'Tiempo:');

        const tileStyle = (piece) => {
            const col = piece % size;
            const row = Math.floor(piece / size);
            const posX = size > 1 ? (col * 100) / (size - 1) : 0;
            const posY = size > 1 ? (row * 100) / (size - 1) : 0;
            return `background-image: url('${imageUrl}'); background-size: ${size * 100}% ${size * 100}%; background-position: ${posX}% ${posY}%; background-repeat: no-repeat;`;
        };

        const tileAria = (piece) => {
            const region = mgText(
                `minigame.slider.region.${piece}`,
                null,
                SLIDER_REGION_FALLBACKS[piece] || `posición ${piece + 1}`
            );
            return mgText(
                'minigame.slider.pieceAria',
                { piece: piece + 1, total: total - 1, region, target: piece + 1 },
                `Pieza ${piece + 1} de ${total - 1}: ${region}. Objetivo: posición ${piece + 1}.`
            );
        };

        return `
            <div class="slider-game">
                <p class="slider-instruction">${escapeHtml(instruction)}</p>
                <button type="button" class="btn btn-secondary slider-preview-btn" id="slider-preview-btn" aria-pressed="false" aria-controls="slider-preview" aria-label="${escapeHtml(previewShow)}">${escapeHtml(previewShow)}</button>
                <div class="slider-stage">
                    <div class="slider-puzzle" id="slider-puzzle" style="grid-template-columns: repeat(${size}, 1fr); grid-template-rows: repeat(${size}, 1fr);" role="grid" aria-label="${escapeHtml(gridLabel)}">
                        ${pieces.map((piece, i) => (
                            piece === null
                                ? `<button class="slider-tile empty"
                                        type="button"
                                        data-index="${i}"
                                        data-value="null"
                                        aria-hidden="true"
                                        aria-label="${escapeHtml(emptyLabel)}"
                                        tabindex="-1"></button>`
                                : `<button class="slider-tile"
                                        type="button"
                                        data-index="${i}"
                                        data-value="${piece}"
                                        tabindex="0"
                                        style="${tileStyle(piece)}"
                                        aria-label="${escapeHtml(tileAria(piece))}"></button>`
                        )).join('')}
                    </div>
                    <div class="slider-preview" id="slider-preview" hidden>
                        <img src="${imageUrl}" alt="${escapeHtml(previewAlt)}" class="slider-preview-img">
                    </div>
                </div>
                <div class="slider-stats">
                    <span><span class="slider-stat-label">${escapeHtml(movesLabel)}</span> <span id="slider-moves">0</span></span>
                    <span><span class="slider-stat-label">${escapeHtml(timeLabel)}</span> <span id="slider-time">0:00</span></span>
                </div>
            </div>
        `;
    },

    // SEQUENCE
    renderSequence(config = {}) {
        const colors = config.colors || ['#ff6b6b', '#4ecdc4', '#f9c74f', '#9b59b6'];
        const configuredRounds = Number(config.maxRounds);
        const maxRounds = configuredRounds > 0 ? Math.floor(configuredRounds) : 7;
        const instruction = mgText('minigame.sequence.instruction', null, 'Memoriza la secuencia y repítela. Cada ronda añade un paso.');
        const startHint = mgText('minigame.sequence.startHint', null, 'Pulsa ¡Escuchar secuencia! para comenzar');
        const startLabel = mgText('minigame.sequence.start', null, '🔔 ¡Escuchar secuencia!');
        const startAria = mgText('minigame.sequence.startAria', null, 'Comenzar: ¡Escuchar secuencia!');
        const gridLabel = mgText('minigame.sequence.gridLabel', null, 'Juego de secuencia');
        const roundLabel = mgText('minigame.sequence.round', null, 'Ronda');
        const bestLabel = mgText('minigame.sequence.best', null, 'Récord');

        return `
            <div class="sequence-game" data-max-rounds="${maxRounds}">
                <p class="sequence-instruction">${escapeHtml(instruction)}</p>
                <div class="sequence-status" id="sequence-status" role="status" aria-live="polite">${escapeHtml(startHint)}</div>
                <button type="button" class="btn btn-primary sequence-start-btn" id="sequence-start" aria-label="${escapeHtml(startAria)}">${escapeHtml(startLabel)}</button>
                <div class="sequence-grid" id="sequence-grid" role="grid" aria-label="${escapeHtml(gridLabel)}">
                    ${colors.map((color, i) => `
                        <button class="sequence-btn" 
                                type="button"
                                data-index="${i}" 
                                style="background: ${color};"
                                tabindex="0"
                                aria-label="${escapeHtml(mgText('minigame.sequence.padAria', { number: i + 1 }, `Botón ${i + 1}`))}">
                        </button>
                    `).join('')}
                </div>
                <div class="sequence-info">
                    <span><span class="sequence-round-label">${escapeHtml(roundLabel)}</span> <span id="sequence-round">1</span> / <span id="sequence-total">${maxRounds}</span></span>
                    <span><span class="sequence-best-label">${escapeHtml(bestLabel)}</span> <span id="sequence-best">0</span></span>
                </div>
            </div>
        `;
    },

    // ========================================
    // INICIALIZACIÓN
    // ========================================

    init(type, config, activity, callback) {
        // Al iniciar cada mini-juego: limpiar los recursos de la partida
        // anterior y reactivar el ciclo de vida
        this.cleanup();
        this.isDestroyed = false;
        const canonicalType = this.normalizeType(type);
        this.currentGame = canonicalType;
        this.currentConfig = config;
        this.currentActivity = activity;
        this.currentCallback = callback;
        this.activePassiveBonus = this.getPassiveBonusForGame(canonicalType);

        const definition = this.getDefinition(canonicalType);
        if (!definition || typeof definition.init !== 'function') {
            console.warn(`[MiniGames] Mini-juego no registrado: "${type}"`);
            return false;
        }

        // Promesa de locución de instrucciones (p. ej. sequence la espera antes
        // de reproducir la primera ronda). Se consume una sola vez.
        const pendingInstructionsPromise = this.pendingInstructionsPromise;
        this.pendingInstructionsPromise = null;

        try {
            definition.init.call(this, config, callback, activity, pendingInstructionsPromise);
            return true;
        } catch (error) {
            console.error(`[MiniGames] Error al iniciar "${type}":`, error);
            return false;
        }
    },

    // ========================================
    // MEMORY GAME
    // ========================================

    initMemory(config, callback) {
        const grid = document.getElementById('memory-grid');
        const movesEl = document.getElementById('memory-moves');
        const pairsEl = document.getElementById('memory-pairs');
        const totalPairs = config.pairs || 6;

        let flippedCards = [];
        let matchedPairs = 0;
        let moves = 0;
        let lockBoard = false;

        const updateStats = () => {
            movesEl.textContent = moves;
            pairsEl.textContent = matchedPairs;
        };

        const checkMatch = () => {
            const [card1, card2] = flippedCards;
            const isMatch = card1.dataset.symbol === card2.dataset.symbol;

            if (isMatch) {
                card1.classList.add('matched');
                card2.classList.add('matched');
                card1.disabled = true;
                card2.disabled = true;
                matchedPairs++;
                updateStats();

                if (matchedPairs === totalPairs) {
                    this.setTimeout(() => {
                        callback({ perfect: moves === totalPairs, moves, time: Date.now() - startTime });
                    }, 500);
                }
            } else {
                lockBoard = true;
                this.setTimeout(() => {
                    card1.classList.remove('flipped');
                    card2.classList.remove('flipped');
                    lockBoard = false;
                }, 800);
            }
            flippedCards = [];
        };

        const startTime = Date.now();

        this.addListener(grid, 'click', (e) => {
            const card = e.target.closest('.memory-card');
            if (!card || lockBoard || card.classList.contains('flipped') || card.classList.contains('matched')) return;
            if (flippedCards.length >= 2) return;

            card.classList.add('flipped');
            flippedCards.push(card);

            if (flippedCards.length === 2) {
                moves++;
                updateStats();
                checkMatch();
            }
        });

        // Teclado
        this.addListener(grid, 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const target = e.target.closest('.memory-card');
                if (target) target.click();
            }
        });

        // Habilidad pasiva (Fase 4A): Lluc revela brevemente 1 pareja al iniciar
        const passive = this.activePassiveBonus;
        const previewPairs = Number(passive?.effects?.previewPairs) || 0;
        if (previewPairs > 0 && typeof grid.querySelectorAll === 'function') {
            const cards = Array.from(grid.querySelectorAll('.memory-card'));
            const pair = this.getMemoryHintPair(cards);
            const hinted = pair.map(i => cards[i]).filter(Boolean);
            if (hinted.length === 2) {
                lockBoard = true;
                hinted.forEach(card => card.classList.add('ability-hint', 'flipped'));
                this.setTimeout(() => {
                    hinted.forEach(card => card.classList.remove('ability-hint', 'flipped'));
                    lockBoard = false;
                }, Number(passive.effects.previewPairMs) || MINIGAME_BALANCE.memoryPreviewMs);
            }
        }
    },

    // ========================================
    // TRIVIA
    // ========================================

    initTrivia(config, callback) {
        const questions = config.questions || [];
        let currentQuestion = 0;
        let correctAnswers = 0;
        const container = document.querySelector('.trivia-game');

        const loadQuestion = (index) => {
            const q = questions[index];
            if (!q) return finish();

            const questionText = this._localizedValue(q, 'question') ?? q.question ?? '';
            const options = this._localizedValue(q, 'options') ?? q.options ?? [];

            container.dataset.questionIndex = index;
            document.getElementById('trivia-question').textContent = questionText;
            document.querySelector('.trivia-counter').textContent = mgText(
                'minigame.trivia.counter',
                { n: index + 1, total: questions.length },
                `Pregunta ${index + 1} de ${questions.length}`
            );
            document.getElementById('trivia-progress-bar').style.width = `${((index + 1) / questions.length) * 100}%`;

            const optionsContainer = document.getElementById('trivia-options');
            optionsContainer.innerHTML = options.map((opt, i) => `
                <button class="trivia-option" data-index="${i}" role="radio" aria-checked="false">${escapeHtml(opt)}</button>
            `).join('');

            // Habilidad pasiva (Fase 4A): Marina descarta 1 opción incorrecta
            this.applyTriviaPassive(q, optionsContainer);

            document.getElementById('trivia-feedback').className = 'trivia-feedback';
            document.getElementById('trivia-feedback').textContent = '';
            document.getElementById('trivia-next').style.display = 'none';
        };

        const finish = () => {
            callback({ correct: correctAnswers, total: questions.length, perfect: correctAnswers === questions.length });
        };

        container.addEventListener('click', (e) => {
            const option = e.target.closest('.trivia-option');
            const nextBtn = e.target.closest('#trivia-next');

            if (option && !option.disabled && !option.classList.contains('discarded') && !option.classList.contains('selected')) {
                const q = questions[currentQuestion];
                const selected = parseInt(option.dataset.index);
                const isCorrect = selected === q.correct;

                // Marcar todas
                container.querySelectorAll('.trivia-option').forEach((opt, i) => {
                    opt.classList.toggle('correct', i === q.correct);
                    opt.classList.toggle('incorrect', i === selected && !isCorrect);
                    opt.disabled = true;
                    // Lectores de pantalla: indicar cuál opción está seleccionada
                    opt.setAttribute('aria-checked', i === selected ? 'true' : 'false');
                });

                option.classList.add('selected');
                option.setAttribute('aria-checked', 'true');

                // Feedback
                const feedback = document.getElementById('trivia-feedback');
                const explanation = this._localizedValue(q, 'explanation') ?? q.explanation ?? '';
                feedback.className = `trivia-feedback show ${isCorrect ? 'correct' : 'incorrect'}`;
                feedback.textContent = isCorrect
                    ? `${mgText('minigame.trivia.correct', null, '¡Correcto!')} ${explanation}`
                    : `${mgText('minigame.trivia.incorrect', null, 'Incorrecto.')} ${explanation}`;

                if (isCorrect) correctAnswers++;

                document.getElementById('trivia-next').style.display = 'flex';
            }

            // Teclado en opciones de respuesta (Enter / Espacio)
            this.addListener(container, 'keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const target = e.target.closest('.trivia-option');
                    if (target) target.click();
                }
            });

            if (nextBtn) {
                currentQuestion++;
                if (currentQuestion < questions.length) {
                    loadQuestion(currentQuestion);
                } else {
                    finish();
                }
            }
        });

        loadQuestion(0);
    },

    // ========================================
    // HIDDEN OBJECT
    // ========================================

    initHiddenObject(config, callback) {
        const objects = config.objects || [];
        let found = 0;
        const scene = document.getElementById('hidden-object-scene');
        const foundEl = document.getElementById('hidden-object-found');

        const updateFound = () => {
            foundEl.textContent = mgText(
                'minigame.hiddenObject.found',
                { found, total: objects.length },
                `Encontrados: ${found}/${objects.length}`
            );
        };

        this.addListener(scene, 'click', (e) => {
            const item = e.target.closest('.hidden-object-item');
            if (!item || item.classList.contains('found')) return;

            const id = item.dataset.id;
            item.classList.add('found');
            item.disabled = true;

            // Marcar en lista
            const target = document.querySelector(`.hidden-object-target[data-target="${id}"]`);
            if (target) target.classList.add('found');

            found++;
            updateFound();

            if (found === objects.length) {
                this.setTimeout(() => callback({ found, total: objects.length }), 500);
            }
        });

        // Teclado
        this.addListener(scene, 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const target = e.target.closest('.hidden-object-item');
                if (target) target.click();
            }
        });

        // Habilidad pasiva (Fase 4A): Lluc resalta brevemente 1 objeto al iniciar
        const passive = this.activePassiveBonus;
        const highlightObjects = Number(passive?.effects?.highlightObjects) || 0;
        if (highlightObjects > 0 && objects.length > 0 && typeof scene.querySelectorAll === 'function') {
            const items = Array.from(scene.querySelectorAll('.hidden-object-item'));
            const duration = Number(passive.effects.highlightObjectMs) || MINIGAME_BALANCE.hiddenObjectHighlightMs;
            const used = new Set();

            for (let n = 0; n < highlightObjects; n++) {
                const idx = this.pickHiddenObjectHint(objects);
                if (idx < 0 || used.has(idx)) continue;
                used.add(idx);

                const item = items[idx];
                if (!item) continue;
                item.classList.add('ability-hint');
                this.setTimeout(() => item.classList.remove('ability-hint'), duration);
            }
        }
    },

    // ========================================
    // SLIDER PUZZLE
    // ========================================

    initSlider(config, callback) {
        const size = config.gridSize || 3;
        const imageUrl = config.imageUrl || SLIDER_IMAGE_URL;
        const puzzle = document.getElementById('slider-puzzle');
        const movesEl = document.getElementById('slider-moves');
        const timeEl = document.getElementById('slider-time');
        const previewBtn = document.getElementById('slider-preview-btn');
        const previewPanel = document.getElementById('slider-preview');
        const tiles = Array.from(puzzle.querySelectorAll('.slider-tile'));

        let moves = 0;
        let startTime = Date.now();
        let timerInterval;
        let solved = false;

        // Mezclar
        const shuffle = () => {
            for (let i = 0; i < 100; i++) {
                const emptyIdx = tiles.findIndex(t => t.classList.contains('empty'));
                const neighbors = this.getNeighbors(emptyIdx, size);
                if (neighbors.length === 0) break;
                const swapIdx = neighbors[Math.floor(Math.random() * neighbors.length)];
                this.swapTiles(tiles, emptyIdx, swapIdx, size, imageUrl);
            }
        };

        const updateTimer = () => {
            const elapsed = Math.floor((Date.now() - startTime) / 1000);
            const mins = Math.floor(elapsed / 60);
            const secs = elapsed % 60;
            timeEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        };

        const checkSolved = () => {
            return tiles.every((tile, i) => {
                const val = tile.dataset.value;
                return val === 'null' ? i === tiles.length - 1 : parseInt(val, 10) === i;
            });
        };

        // Habilidad pasiva (Fase 4A): Pol amplía el margen para el reto perfecto
        const sliderEffects = this.activePassiveBonus?.effects || {};

        const finish = () => {
            this.clearTimer(timerInterval);
            const timeMs = Date.now() - startTime;
            callback(this.buildSliderResult({ moves, timeMs }, sliderEffects));
        };

        timerInterval = this.setInterval(updateTimer, 1000);
        // Sincronizar estilos/etiquetas iniciales con el estado de cada ficha
        tiles.forEach(tile => this.updateSliderTile(tile, tile.dataset.value, size, imageUrl));
        shuffle();

        // Vista previa de la portada completa (superpuesta al puzle, sin scroll)
        if (previewBtn && previewPanel) {
            const showLabel = mgText('minigame.slider.previewShow', null, '👁️ Ver portada completa');
            const hideLabel = mgText('minigame.slider.previewHide', null, 'Ocultar vista previa');
            this.addListener(previewBtn, 'click', () => {
                const isPressed = previewBtn.getAttribute?.('aria-pressed') === 'true';
                const show = !isPressed;
                previewPanel.hidden = !show;
                previewPanel.classList?.toggle('visible', show);
                previewBtn.setAttribute('aria-pressed', String(show));
                const label = show ? hideLabel : showLabel;
                previewBtn.textContent = label;
                previewBtn.setAttribute('aria-label', label);
            });
        }

        this.addListener(puzzle, 'click', (e) => {
            if (solved) return;
            const tile = e.target.closest('.slider-tile:not(.empty)');
            if (!tile) return;

            const tileIdx = parseInt(tile.dataset.index, 10);
            const emptyIdx = tiles.findIndex(t => t.classList.contains('empty'));
            const neighbors = this.getNeighbors(emptyIdx, size);

            if (neighbors.includes(tileIdx)) {
                this.swapTiles(tiles, emptyIdx, tileIdx, size, imageUrl);
                moves++;
                movesEl.textContent = moves;

                if (checkSolved()) {
                    solved = true;
                    tiles.forEach(t => t.classList.add('correct'));
                    this.setTimeout(finish, 300);
                }
            }
        });

        // Teclado: Enter/Espacio para mover la pieza con foco; flechas para
        // desplazar la pieza adyacente hacia el hueco vacío
        this.addListener(puzzle, 'keydown', (e) => {
            if (solved) return;

            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const tile = e.target.closest('.slider-tile:not(.empty)');
                if (tile) tile.click();
                return;
            }

            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                const emptyIdx = tiles.findIndex(t => t.classList.contains('empty'));
                if (emptyIdx === -1) return;

                const emptyRow = Math.floor(emptyIdx / size);
                const emptyCol = emptyIdx % size;
                let targetIdx = -1;
                if (e.key === 'ArrowUp') targetIdx = emptyIdx - size;
                else if (e.key === 'ArrowDown') targetIdx = emptyIdx + size;
                else if (e.key === 'ArrowLeft') targetIdx = emptyIdx - 1;
                else if (e.key === 'ArrowRight') targetIdx = emptyIdx + 1;

                if (targetIdx < 0 || targetIdx >= tiles.length) return;
                const targetRow = Math.floor(targetIdx / size);
                const targetCol = targetIdx % size;
                const isAdjacent = (Math.abs(targetRow - emptyRow) === 1 && targetCol === emptyCol) ||
                                   (Math.abs(targetCol - emptyCol) === 1 && targetRow === emptyRow);
                if (!isAdjacent) return;

                const tile = tiles[targetIdx];
                if (tile.classList.contains('empty')) return;

                this.swapTiles(tiles, emptyIdx, targetIdx, size, imageUrl);
                moves++;
                movesEl.textContent = moves;

                if (checkSolved()) {
                    solved = true;
                    tiles.forEach(t => t.classList.add('correct'));
                    this.setTimeout(finish, 300);
                }
            }
        });
    },

    /**
     * Aplica el estado visual de una ficha del puzle deslizante:
     * recorte de la fotografía real (piezas 0..7) o hueco vacío (ficha 8).
     */
    updateSliderTile(tile, rawValue, size = 3, imageUrl = SLIDER_IMAGE_URL) {
        if (!tile) return;
        const total = size * size;
        const isEmpty = rawValue === 'null' || rawValue === null || rawValue === undefined || rawValue === '';

        if (isEmpty) {
            tile.classList.add('empty');
            tile.classList.remove('correct');
            tile.dataset.value = 'null';
            tile.textContent = '';
            tile.style.backgroundImage = '';
            tile.style.backgroundSize = '';
            tile.style.backgroundPosition = '';
            tile.tabIndex = -1;
            tile.setAttribute('aria-hidden', 'true');
            tile.setAttribute('aria-label', mgText('minigame.slider.empty', null, 'Hueco vacío'));
            return;
        }

        const piece = parseInt(rawValue, 10);
        if (!Number.isFinite(piece)) return;

        tile.classList.remove('empty');
        tile.dataset.value = String(piece);
        tile.textContent = '';
        tile.tabIndex = 0;
        tile.removeAttribute('aria-hidden');

        const col = piece % size;
        const row = Math.floor(piece / size);
        const posX = size > 1 ? (col * 100) / (size - 1) : 0;
        const posY = size > 1 ? (row * 100) / (size - 1) : 0;
        tile.style.backgroundImage = `url('${imageUrl}')`;
        tile.style.backgroundSize = `${size * 100}% ${size * 100}%`;
        tile.style.backgroundPosition = `${posX}% ${posY}%`;
        tile.style.backgroundRepeat = 'no-repeat';

        const region = mgText(
            `minigame.slider.region.${piece}`,
            null,
            SLIDER_REGION_FALLBACKS[piece] || `posición ${piece + 1}`
        );
        tile.setAttribute('aria-label', mgText(
            'minigame.slider.pieceAria',
            { piece: piece + 1, total: total - 1, region, target: piece + 1 },
            `Pieza ${piece + 1} de ${total - 1}: ${region}. Objetivo: posición ${piece + 1}.`
        ));
    },

    getNeighbors(index, size) {
        const row = Math.floor(index / size);
        const col = index % size;
        const neighbors = [];
        if (row > 0) neighbors.push(index - size);
        if (row < size - 1) neighbors.push(index + size);
        if (col > 0) neighbors.push(index - 1);
        if (col < size - 1) neighbors.push(index + 1);
        return neighbors;
    },

    swapTiles(tiles, i, j, size = 3, imageUrl = SLIDER_IMAGE_URL) {
        const tileI = tiles[i];
        const tileJ = tiles[j];
        if (!tileI || !tileJ) return;
        const valI = tileI.dataset.value;
        const valJ = tileJ.dataset.value;

        this.updateSliderTile(tileI, valJ, size, imageUrl);
        this.updateSliderTile(tileJ, valI, size, imageUrl);
    },

    // ========================================
    // SISTEMA DE SONIDO - CAMPANAS REALISTAS (Web Audio API)
    // ========================================
    audioContext: null,
    
    initAudio() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        return this.audioContext;
    },

    // Generar sonido de campana realista con síntesis aditiva
    playBellTone(frequency, duration = 800) {
        const ctx = this.initAudio();
        if (ctx.state === 'suspended') ctx.resume();
        
        const now = ctx.currentTime;
        const gain = ctx.createGain();
        gain.connect(ctx.destination);
        
        // Envelope de campana: ataque rápido, decaimiento largo con armónicos
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + duration / 1000);
        
        // Fundamental
        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = frequency;
        osc1.connect(gain);
        
        // Armónicos característicos de campana (frecuencias no armónicas = timbre metálico)
        const partials = [
            { freq: frequency * 2,    gain: 0.5,  type: 'sine' },
            { freq: frequency * 2.5,  gain: 0.3,  type: 'sine' },
            { freq: frequency * 3.5,  gain: 0.2,  type: 'sine' },
            { freq: frequency * 4.2,  gain: 0.15, type: 'sine' },
            { freq: frequency * 5.5,  gain: 0.1,  type: 'sine' },
            { freq: frequency * 6.8,  gain: 0.08, type: 'sine' },
        ];
        
        const oscillators = [osc1];
        partials.forEach(p => {
            const osc = ctx.createOscillator();
            osc.type = p.type;
            osc.frequency.value = p.freq;
            const pgain = ctx.createGain();
            pgain.gain.value = p.gain;
            osc.connect(pgain).connect(gain);
            oscillators.push(osc);
        });
        
        oscillators.forEach(osc => {
            osc.start(now);
            osc.stop(now + duration / 1000 + 0.1);
        });
        
        // Ruido breve al ataque (golpe del badajo)
        const noise = ctx.createBufferSource();
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.02, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < buffer.length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        noise.buffer = buffer;
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.1, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        noise.connect(noiseGain).connect(gain);
        noise.start(now);
    },

    // ========================================
    // SEQUENCE GAME - CON SONIDOS DE CAMPANAS REALES
    // ========================================

    initSequence(config, callback, activity, pendingInstructionsPromise) {
        const colors = config.colors || ['#ff6b6b', '#4ecdc4', '#f9c74f', '#9b59b6'];
        const buttons = Array.from(document.querySelectorAll('.sequence-btn'));
        const statusEl = document.getElementById('sequence-status');
        const roundEl = document.getElementById('sequence-round');
        const totalEl = document.getElementById('sequence-total');
        const bestEl = document.getElementById('sequence-best');
        const startBtn = document.getElementById('sequence-start');

        // Promesa de locución de instrucciones: la secuencia no arranca hasta
        // que termine el narrador (o hasta que el jugador pulse el botón, que
        // detiene el TTS antes de empezar).
        const instructionPromise = pendingInstructionsPromise
            ?? this.pendingInstructionsPromise
            ?? null;
        if (this.pendingInstructionsPromise) this.pendingInstructionsPromise = null;

        // Frecuencias de campanas reales (escala diatónica Do mayor)
        // Do4, Re4, Mi4, Fa4, Sol4, La4, Si4, Do5
        const bellFrequencies = config.sounds || [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];
        
        // Configuración de dificultad: empezar con 3 en lugar de 1
        const initialLength = config.initialLength || 3;
        // Número de rondas requeridas para superar la prueba (config de dificultad)
        const configuredRounds = Number(config.maxRounds);
        const fallbackRounds = Number(
            typeof GAME_DATA !== 'undefined'
                ? GAME_DATA?.miniGameConfig?.sequence?.difficulties?.medio?.maxRounds
                : 0
        );
        const maxRounds = configuredRounds > 0
            ? Math.floor(configuredRounds)
            : (fallbackRounds > 0 ? Math.floor(fallbackRounds) : 7);
        // Habilidad pasiva (Fase 4A): Pol ralentiza ligeramente la reproducción
        const sequenceTiming = this.getSequenceTiming(
            { showTime: config.showTime, gapTime: config.gapTime },
            this.activePassiveBonus?.effects || {}
        );
        const showTime = sequenceTiming.showTime;
        const gapTime = sequenceTiming.gapTime;

        let sequence = [];
        let playerSequence = [];
        let round = 1;
        let best = 0;
        let acceptingInput = false;
        let gameOver = false;
        let started = false;
        let soundEnabled = window.gameEngine?.getState?.()?.settings?.sfx !== false;

        const updateStatus = (text) => {
            statusEl.textContent = text;
        };

        const updateRound = () => {
            roundEl.textContent = round;
            if (totalEl) totalEl.textContent = maxRounds;
        };
        updateRound();

        const playBell = (index) => {
            if (soundEnabled && bellFrequencies[index] !== undefined) {
                this.playBellTone(bellFrequencies[index], 900);
            }
        };

        const playErrorTone = () => {
            if (!soundEnabled) return;
            try {
                this.playBellTone(155, 300);
            } catch (error) {
                // El audio es opcional: el feedback visual y textual sigue activo
            }
        };

        const setButtonsEnabled = (enabled) => {
            buttons.forEach(btn => {
                btn.disabled = !enabled;
                btn.classList.toggle('disabled', !enabled);
            });
        };

        const playSequence = async () => {
            if (this.isDestroyed || gameOver) return;   // guard Bloque 1B
            acceptingInput = false;
            setButtonsEnabled(false);  // Deshabilitar durante reproducción
            updateStatus(mgText('minigame.sequence.watch', null, 'Observa la secuencia...'));

            // 🔆 FLASH INICIAL: todos los botones parpadean para avisar "empieza"
            buttons.forEach(btn => btn.classList.add('active'));
            await sleep(200);
            if (this.isDestroyed || gameOver) return;   // guard tras await
            buttons.forEach(btn => btn.classList.remove('active'));
            await sleep(300);
            if (this.isDestroyed || gameOver) return;   // guard tras await

            for (let i = 0; i < sequence.length; i++) {
                if (this.isDestroyed || gameOver) return;
                const btn = buttons[sequence[i]];
                btn.classList.add('active');
                playBell(sequence[i]);
                await sleep(showTime);
                if (this.isDestroyed || gameOver) return;   // guard tras await
                btn.classList.remove('active');
                // Pausa entre botones (excepto al final)
                if (i < sequence.length - 1) {
                    await sleep(gapTime);
                    if (this.isDestroyed || gameOver) return;   // guard tras await
                }
            }

            if (this.isDestroyed || gameOver) return;   // guard tras los awaits
            acceptingInput = true;
            setButtonsEnabled(true);  // ¡Habilitar para el jugador!
            updateStatus(mgText('minigame.sequence.yourTurn', null, '¡Tu turno! Repite la secuencia'));
        };

        const startGame = () => {
            if (started || this.isDestroyed || gameOver) return;
            started = true;

            // Detener la locución de instrucciones antes de la primera ronda
            try {
                window.tts?.stop?.();
            } catch (error) {
                // El TTS es opcional
            }

            if (startBtn) {
                startBtn.disabled = true;
                startBtn.hidden = true;
                startBtn.setAttribute?.('aria-hidden', 'true');
                startBtn.classList?.add('hidden');
            }

            playSequence();
        };

        const nextRound = () => {
            if (this.isDestroyed || gameOver) return;
            round++;
            if (round > best) best = round;
            bestEl.textContent = best;
            updateRound();
            
            // Añadir nuevo paso
            sequence.push(Math.floor(Math.random() * buttons.length));
            playerSequence = [];
            playSequence();
        };

        const handleInput = (index) => {
            if (!acceptingInput || gameOver || this.isDestroyed || !started) return;   // guard Bloque 1B

            const btn = buttons[index];
            if (!btn) return;

            btn.classList.add('active');
            playBell(index);
            this.setTimeout(() => btn.classList.remove('active'), 150);

            playerSequence.push(index);

            if (playerSequence[playerSequence.length - 1] !== sequence[playerSequence.length - 1]) {
                // ❌ ERROR: feedback claro, repetir la ronda actual.
                // NO se llama al callback de éxito: la actividad no se completa.
                acceptingInput = false;
                setButtonsEnabled(false);
                buttons.forEach(b => b.classList.remove('shake'));
                btn.classList.add('shake');
                playErrorTone();
                updateStatus(mgText(
                    'minigame.sequence.failed',
                    { round },
                    `¡Fallaste! Repite la ronda ${round}`
                ));
                this.setTimeout(() => {
                    btn.classList.remove('shake');
                    if (this.isDestroyed || gameOver) return;
                    playerSequence = [];
                    playSequence();
                }, 900);
                return;
            }

            if (playerSequence.length === sequence.length) {
                // ✅ ACIERTO: flash verde en todos los botones
                acceptingInput = false;
                setButtonsEnabled(false);
                buttons.forEach(b => b.classList.add('success'));
                best = Math.max(best, round);
                bestEl.textContent = best;

                if (round >= maxRounds) {
                    // 🏆 Todas las rondas completadas sin fallar la final
                    gameOver = true;
                    updateStatus(mgText('minigame.sequence.completed', null, '¡Secuencia completada!'));
                    this.setTimeout(() => {
                        buttons.forEach(b => b.classList.remove('success'));
                        if (this.isDestroyed) return;
                        callback({ round, best, maxRounds, completed: true, success: true });
                    }, 800);
                } else {
                    updateStatus(mgText('minigame.sequence.correct', null, '¡Correcto! Siguiente ronda...'));
                    this.setTimeout(() => {
                        buttons.forEach(b => b.classList.remove('success'));
                        if (this.isDestroyed || gameOver) return;
                        nextRound();
                    }, 800);
                }
            }
        };

        buttons.forEach((btn, i) => {
            this.addListener(btn, 'click', () => handleInput(i));
            this.addListener(btn, 'keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleInput(i);
                }
            });
        });

        if (startBtn) {
            this.addListener(startBtn, 'click', () => startGame());
            updateStatus(mgText('minigame.sequence.startHint', null, 'Pulsa ¡Escuchar secuencia! para comenzar'));
        }
        updateRound();
        setButtonsEnabled(false);

        // Iniciar con longitud inicial configurable (default 3)
        for (let i = 0; i < initialLength; i++) {
            sequence.push(Math.floor(Math.random() * buttons.length));
        }

        // La primera ronda espera a que acabe el narrador (si hay TTS activo)
        const startWhenReady = async () => {
            if (!instructionPromise) {
                startGame();
                return;
            }
            try {
                await instructionPromise;
            } catch (error) {
                // Si falla el TTS, no bloquear el mini-juego
            }
            if (this.isDestroyed || gameOver) return;
            startGame();
        };
        startWhenReady();
    }
};

// ========================================
// REGISTRO DE LOS 5 MINI-JUEGOS BASE (Fase 4B)
// ========================================
MiniGames.register('memory', {
    labelKey: 'minigame.memory',
    instructionKey: 'tts.minigame.memory',
    render(config) { return MiniGames.renderMemory(config); },
    init(config, callback) { MiniGames.initMemory(config, callback); }
});

MiniGames.register('trivia', {
    labelKey: 'minigame.trivia',
    instructionKey: 'tts.minigame.trivia',
    render(config) { return MiniGames.renderTrivia(config); },
    init(config, callback) { MiniGames.initTrivia(config, callback); }
});

MiniGames.register('hiddenObject', {
    aliases: ['hidden-object'],
    labelKey: 'minigame.hiddenObject',
    instructionKey: 'tts.minigame.hiddenObject',
    render(config) { return MiniGames.renderHiddenObject(config); },
    init(config, callback) { MiniGames.initHiddenObject(config, callback); }
});

MiniGames.register('slider', {
    labelKey: 'minigame.slider',
    instructionKey: 'tts.minigame.slider',
    render(config) { return MiniGames.renderSlider(config); },
    init(config, callback) { MiniGames.initSlider(config, callback); }
});

MiniGames.register('sequence', {
    labelKey: 'minigame.sequence',
    instructionKey: 'tts.minigame.sequence',
    difficulty: 'sequence',
    render(config) { return MiniGames.renderSequence(config); },
    init(config, callback, activity, pendingInstructionsPromise) {
        MiniGames.initSequence(config, callback, activity, pendingInstructionsPromise);
    }
});

// Utilidad sleep
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Exportar
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MiniGames;
}