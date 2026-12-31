/**
 * TORREDEMBARRA ADVENTURE - MOTOR DEL JUEGO
 * Gestión de estado, guardado/carga, progresión, lógica de juego
 * Fase 3B: persistencia versionada, validación de partidas y avisos de almacenamiento
 */

// Versión del esquema de guardado (se incrementa cuando cambia la forma del estado)
const SCHEMA_VERSION = 2;

// Mensajes de aviso de almacenamiento que la UI muestra como toast
const STORAGE_MESSAGES = {
    quota: 'No se pudo guardar el progreso (modo privado o almacenamiento lleno)',
    corrupt: 'No se pudo cargar la partida guardada. Se ha iniciado una partida nueva.'
};

// Curiosidad de reserva para la habilidad de Ana si una localización no tiene curiosidades
const CULTURAL_CURIOSITY_FALLBACK = 'Torredembarra es un pueblo marinero con siglos de historia: cada calle y cada plaza guardan una pequeña leyenda por descubrir.';

// Mantener GAME_DATA.config sincronizado con la versión de esquema del motor
if (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.config) {
    GAME_DATA.config.schemaVersion = SCHEMA_VERSION;
}

class GameEngine {
    constructor() {
        // Patrón singleton: reutilizar la instancia existente si ya fue creada
        if (GameEngine._instance) {
            return GameEngine._instance;
        }
        this.state = this.getInitialState();
        this.listeners = new Map();
        this.autoSaveTimer = null;
        this._saveErrorNotified = false; // aviso de error de guardado: una vez por sesión
        this.initAutoSave();
        GameEngine._instance = this;
    }

    static getInstance() {
        if (!GameEngine._instance) {
            GameEngine._instance = new GameEngine();
        }
        return GameEngine._instance;
    }

    // ========================================
    // ESTADO INICIAL
    // ========================================

    getInitialState() {
        // Asegurar que GAME_DATA.config también refleja la versión actual del esquema
        if (typeof GAME_DATA !== 'undefined' && GAME_DATA && GAME_DATA.config) {
            GAME_DATA.config.schemaVersion = SCHEMA_VERSION;
        }

        // Inicializar localizaciones desde los datos del juego
        const initialLocations = {};
        GAME_DATA.locations.forEach(loc => {
            initialLocations[loc.id] = {
                unlocked: loc.unlocked === true,
                completed: false,
                activities: {}
            };
        });

        return {
            // Meta
            schemaVersion: SCHEMA_VERSION,
            version: GAME_DATA.config.version,
            createdAt: Date.now(),
            lastPlayed: Date.now(),
            playTime: 0,
            sessionStart: Date.now(),

            // Jugador
            player: {
                characterId: null,
                name: "",
                xp: 0,
                level: 1
            },

            // Progreso de localizaciones (inicializado desde GAME_DATA)
            locations: initialLocations,

            // Fragmentos coleccionados
            fragments: {},

            // Inventario
            inventory: {},

            // Logros
            achievements: {},

            // Estadísticas
            stats: {
                activitiesCompleted: 0,
                triviaAnswered: 0,
                triviaCorrect: 0,
                memoryGamesPlayed: 0,
                perfectMemoryGames: 0,
                sliderBestTime: null,
                sequenceBestLength: 0,
                hiddenObjectsFound: 0
            },

            // Configuración
            settings: {
                music: true,
                sfx: true,
                voice: true,
                voiceId: null,
                highContrast: false,
                reducedMotion: false,
                dyslexicFont: false,
                language: 'es'
            },

            // Sesión actual
            session: {
                currentLocation: null,
                currentActivity: null,
                visitedLocations: []
            }
        };
    }

    // ========================================
    // GESTIÓN DE ESTADO
    // ========================================

    getState() {
        return JSON.parse(JSON.stringify(this.state));
    }

    setState(newState) {
        if (this.isPlainObject(newState)) {
            this.state = this.deepMerge(this.state, newState);
        }
        this.emit('stateChange', this.getState());
        this.save();
    }

    updateState(path, value) {
        const keys = path.split('.');
        let obj = this.state;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!obj[keys[i]]) obj[keys[i]] = {};
            obj = obj[keys[i]];
        }
        obj[keys[keys.length - 1]] = value;
        this.emit('stateChange', this.getState());
    }

    // ========================================
    // EVENTOS
    // ========================================

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
        return () => this.off(event, callback);
    }

    off(event, callback) {
        if (!this.listeners.has(event)) return;
        const callbacks = this.listeners.get(event);
        const index = callbacks.indexOf(callback);
        if (index > -1) callbacks.splice(index, 1);
    }

    emit(event, data) {
        if (!this.listeners.has(event)) return;
        this.listeners.get(event).forEach(cb => {
            try { cb(data); } catch (e) { console.error(`Error en listener ${event}:`, e); }
        });
    }

    // ========================================
    // PERSISTENCIA (localStorage)
    // ========================================

    /**
     * Valida estrictamente que una partida guardada sea un objeto plano con
     * las secciones esperadas: player, settings y progreso.
     *
     * El progreso puede venir como bloque `progress` o mediante las secciones
     * clásicas del estado del juego (`locations`, `fragments`, `inventory`,
     * `achievements`, `stats`), que es como se serializa realmente.
     */
    isValidSave(data) {
        if (!this.isPlainObject(data)) return false;
        if (!this.isPlainObject(data.player) || !this.isPlainObject(data.settings)) return false;

        // Secciones de progreso aceptadas
        const hasProgressBlock = this.isPlainObject(data.progress);
        const hasProgressSections = this.isPlainObject(data.locations) &&
            (this.isPlainObject(data.fragments) ||
             this.isPlainObject(data.stats) ||
             this.isPlainObject(data.achievements));
        if (!hasProgressBlock && !hasProgressSections) return false;

        // Cualquier sección conocida presente debe ser un objeto plano
        const objectSections = [
            'progress', 'locations', 'fragments', 'inventory',
            'achievements', 'stats', 'session'
        ];
        for (const key of objectSections) {
            if (data[key] !== undefined && !this.isPlainObject(data[key])) return false;
        }

        // Tipo de schemaVersion (si existe): entero positivo
        if (data.schemaVersion !== undefined) {
            if (!Number.isInteger(data.schemaVersion) || data.schemaVersion < 1) return false;
        }

        // Campos críticos del jugador y ajustes (si existen) con tipos válidos
        const { player, settings } = data;
        if (player.xp !== undefined && (typeof player.xp !== 'number' || !Number.isFinite(player.xp) || player.xp < 0)) return false;
        if (player.level !== undefined && (typeof player.level !== 'number' || !Number.isFinite(player.level) || player.level < 1)) return false;
        if (player.characterId !== undefined && player.characterId !== null && typeof player.characterId !== 'string') return false;
        if (settings.voiceId !== undefined && settings.voiceId !== null && typeof settings.voiceId !== 'string') return false;

        const booleanSettings = ['music', 'sfx', 'voice', 'highContrast', 'reducedMotion', 'dyslexicFont'];
        for (const key of booleanSettings) {
            if (settings[key] !== undefined && typeof settings[key] !== 'boolean') return false;
        }

        // Idioma de la interfaz (Fase 4B): si existe, debe ser 'es' o 'ca'
        if (settings.language !== undefined && settings.language !== 'es' && settings.language !== 'ca') return false;

        return true;
    }

    /**
     * Guarda la partida. Captura QuotaExceededError o bloqueos de almacenamiento
     * (modo incógnito/privado) sin lanzar excepciones y avisa una única vez por sesión.
     * @returns {boolean} true si se guardó correctamente
     */
    saveState() {
        try {
            this.state.lastPlayed = Date.now();
            this.state.playTime += Date.now() - this.state.sessionStart;
            this.state.sessionStart = Date.now();
            localStorage.setItem(GAME_DATA.config.storageKey, JSON.stringify(this.state));
            return true;
        } catch (error) {
            const classification = this.classifyStorageError(error);
            const detail = {
                operation: 'save',
                storageKey: GAME_DATA.config.storageKey,
                reason: classification.reason,
                quotaExceeded: classification.quotaExceeded,
                error: error?.name || String(error),
                message: STORAGE_MESSAGES.quota
            };

            console.warn('[GameEngine] No se pudo guardar la partida:', error);

            // Notificar una única vez por sesión (evento + toast)
            if (!this._saveErrorNotified) {
                this._saveErrorNotified = true;
                this.emit('saveError', detail);
                this.emit('storageWarning', detail);
                this.notifyStorageWarning(STORAGE_MESSAGES.quota, 'warning', '💾');
            }
            return false;
        }
    }

    /**
     * Clasifica un error de almacenamiento (cuota llena, almacenamiento bloqueado...).
     */
    classifyStorageError(error) {
        const name = error?.name || '';
        const message = String(error?.message || '');
        const code = error?.code;
        const quotaExceeded = name === 'QuotaExceededError' ||
            name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
            code === 22 ||
            code === 1014 ||
            /quota/i.test(name) ||
            /quota/i.test(message);

        if (quotaExceeded) return { reason: 'quota-exceeded', quotaExceeded: true };
        if (name === 'SecurityError' || name === 'NotAllowedError' || name === 'InvalidStateError') {
            return { reason: 'storage-blocked', quotaExceeded: false };
        }
        return { reason: 'storage-error', quotaExceeded: false };
    }

    isQuotaExceededError(error) {
        return this.classifyStorageError(error).quotaExceeded;
    }

    /**
     * Avisa al usuario (toast de la UI) sin acoplar el motor a UIController.
     */
    notifyStorageWarning(message, type = 'warning', icon = '⚠️') {
        const deliver = () => {
            try {
                if (typeof window !== 'undefined' && window.ui && typeof window.ui.showToast === 'function') {
                    window.ui.showToast(message, type, icon);
                    return true;
                }
            } catch (e) {
                console.warn('[GameEngine] No se pudo mostrar el aviso de almacenamiento:', e);
            }
            return false;
        };

        // Si la UI ya está lista, avisar de inmediato; si no, reintentar en el
        // siguiente turno para no perder el aviso durante el arranque.
        if (!deliver() && typeof setTimeout === 'function') {
            setTimeout(deliver, 0);
        }
    }

    /**
     * Gestiona una partida corrupta o con estructura inválida:
     * conserva un respaldo en `${storageKey}_corrupt_backup`, arranca con estado
     * limpio y avisa a la UI.
     * @returns {boolean} Siempre false (no se cargó nada)
     */
    handleCorruptSave(rawSaved, error) {
        const storageKey = GAME_DATA.config.storageKey;
        const backupKey = `${storageKey}_corrupt_backup`;

        // 1) Conservar el contenido corrupto tal cual (aunque no sea JSON válido)
        let backupSaved = false;
        try {
            localStorage.setItem(backupKey, rawSaved);
            backupSaved = true;
        } catch (backupError) {
            console.warn('[GameEngine] No se pudo guardar la copia de la partida corrupta:', backupError);
        }

        // 2) Si hay respaldo, retirar el guardado corrupto para no repetir el error
        if (backupSaved) {
            try { localStorage.removeItem(storageKey); } catch (e) { /* ignorar */ }
        }

        // 3) Estado limpio con los valores por defecto actuales
        this.state = this.getInitialState();
        this.applySettings();

        const detail = {
            operation: 'load',
            storageKey,
            backupKey,
            backupSaved,
            reason: 'corrupt-save',
            error: error?.message || String(error),
            message: STORAGE_MESSAGES.corrupt
        };

        console.warn(`[GameEngine] Partida corrupta o inválida. Se inicia con estado limpio (respaldo: ${backupKey}).`, error);

        this.emit('corruptSave', detail);
        this.emit('storageWarning', detail);
        this.notifyStorageWarning(STORAGE_MESSAGES.corrupt, 'warning', '⚠️');
        return false;
    }

    /**
     * Carga la partida guardada de forma segura y versionada.
     * @returns {boolean} true si se cargó y migró una partida válida
     */
    loadState() {
        const storageKey = GAME_DATA.config.storageKey;

        let saved;
        try {
            saved = localStorage.getItem(storageKey);
        } catch (error) {
            // Almacenamiento bloqueado (modo privado estricto, permisos...)
            console.warn('[GameEngine] No se pudo acceder al almacenamiento para cargar:', error);
            this.emit('storageError', {
                operation: 'load',
                reason: 'storage-unavailable',
                error: error?.name || String(error)
            });
            return false;
        }

        if (!saved) return false;

        let parsed;
        try {
            parsed = JSON.parse(saved);
        } catch (error) {
            return this.handleCorruptSave(saved, error);
        }

        if (!this.isValidSave(parsed)) {
            return this.handleCorruptSave(saved, new Error('Estructura de partida inválida'));
        }

        try {
            this.state = this.migrateState(parsed);
            this.applySettings();
            this.emit('load', this.getState());
            return true;
        } catch (error) {
            return this.handleCorruptSave(saved, error);
        }
    }

    // Alias retrocompatibles usados por main.js y el auto-guardado
    save() {
        return this.saveState();
    }

    load() {
        return this.loadState();
    }

    /**
     * Migra partidas antiguas (schemaVersion ausente o < 2) preservando el
     * progreso del jugador y aplicando los valores por defecto nuevos.
     */
    migrateState(saved) {
        const initial = this.getInitialState();
        const source = this.isPlainObject(saved) ? saved : {};
        const progressBlock = this.isPlainObject(source.progress) ? source.progress : {};

        // Fusionar defaults actuales con lo guardado (sin duplicar "progress")
        const savedData = { ...source };
        delete savedData.progress;
        const merged = this.deepMerge(initial, savedData);

        // Compatibilidad: si el progreso venía agrupado en "progress",
        // integrar sus secciones conocidas cuando no estén en la raíz
        ['locations', 'fragments', 'inventory', 'achievements', 'stats', 'session'].forEach(key => {
            if (this.isPlainObject(progressBlock[key]) && !this.isPlainObject(source[key])) {
                merged[key] = this.deepMerge(initial[key], progressBlock[key]);
            }
        });

        // Asegurar que todas las localizaciones de GAME_DATA existan en el estado
        // (para partidas guardadas antiguas o si se añaden nuevas localizaciones)
        GAME_DATA.locations.forEach(loc => {
            if (!this.isPlainObject(merged.locations)) merged.locations = {};
            const savedLoc = merged.locations[loc.id];

            if (!this.isPlainObject(savedLoc)) {
                merged.locations[loc.id] = {
                    unlocked: loc.unlocked === true,
                    completed: false,
                    activities: {}
                };
            } else {
                // Preservar progreso guardado pero asegurar campos requeridos
                merged.locations[loc.id] = {
                    unlocked: typeof savedLoc.unlocked === 'boolean' ? savedLoc.unlocked : (loc.unlocked === true),
                    completed: savedLoc.completed === true,
                    activities: this.isPlainObject(savedLoc.activities) ? savedLoc.activities : {}
                };
            }
        });

        // Valores por defecto nuevos y versión de esquema actual
        merged.schemaVersion = SCHEMA_VERSION;
        if (!this.isPlainObject(merged.player)) merged.player = { ...initial.player };
        if (!this.isPlainObject(merged.settings)) merged.settings = { ...initial.settings };
        if (typeof merged.settings.voiceId !== 'string' || !merged.settings.voiceId) {
            merged.settings.voiceId = null;
        }
        if (merged.settings.language !== 'es' && merged.settings.language !== 'ca') {
            merged.settings.language = 'es';
        }
        if (!this.isPlainObject(merged.stats)) merged.stats = { ...initial.stats };
        if (!this.isPlainObject(merged.session)) merged.session = { ...initial.session };

        return merged;
    }

    isPlainObject(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    /**
     * Deep merge seguro: solo fusiona objetos planos recurseivamente.
     * Los arrays y valores primitivos se sustituyen (no se fusionan).
     */
    deepMerge(target, source) {
        const result = this.isPlainObject(target) ? { ...target } : {};
        if (!this.isPlainObject(source)) return result;

        for (const key of Object.keys(source)) {
            const sourceVal = source[key];
            const targetVal = result[key];

            if (this.isPlainObject(sourceVal)) {
                result[key] = this.isPlainObject(targetVal)
                    ? this.deepMerge(targetVal, sourceVal)
                    : this.deepMerge({}, sourceVal);
            } else {
                // Primitivos, arrays, null, etc. se asignan tal cual
                result[key] = sourceVal;
            }
        }
        return result;
    }

    reset() {
        try {
            localStorage.removeItem(GAME_DATA.config.storageKey);
        } catch (e) {
            console.warn('[GameEngine] No se pudo limpiar la partida guardada:', e);
        }
        this.state = this.getInitialState();
        this.emit('reset', this.getState());
    }

    // ========================================
    // AUTO-GUARDADO
    // ========================================

    initAutoSave() {
        this.autoSaveTimer = setInterval(() => this.saveState(), GAME_DATA.config.autoSaveInterval);
        window.addEventListener('beforeunload', () => this.saveState());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.saveState();
        });
    }

    // ========================================
    // APLICAR AJUSTES
    // ========================================

    applySettings() {
        const s = this.state.settings;
        document.body.classList.toggle('high-contrast', s.highContrast);
        document.body.classList.toggle('reduced-motion', s.reducedMotion);
        document.body.classList.toggle('dyslexic-font', s.dyslexicFont);
    }

    updateSetting(key, value) {
        this.updateState(`settings.${key}`, value);
        this.applySettings();
    }

    /**
     * Cambia el idioma de la interfaz ('es' | 'ca') y lo persiste en el estado.
     * @returns {'es'|'ca'} idioma normalizado aplicado
     */
    setLanguage(language) {
        const normalized = String(language || '').trim().toLowerCase().replace(/_/g, '-').split('-')[0] === 'ca'
            ? 'ca'
            : 'es';
        this.updateSetting('language', normalized);
        return normalized;
    }

    // ========================================
    // SELECCIÓN DE PERSONAJE
    // ========================================

    selectCharacter(characterId) {
        const character = GAME_DATA.characters.find(c => c.id === characterId);
        if (!character) return false;

        this.updateState('player.characterId', characterId);
        this.updateState('player.name', character.name);
        this.emit('characterSelected', character);
        return true;
    }

    // ========================================
    // HABILIDADES PASIVAS DE PERSONAJES (Fase 4A)
    // ========================================

    /**
     * Devuelve el personaje activo (o null si no hay ninguno seleccionado
     * o el id guardado ya no existe en GAME_DATA.characters).
     */
    getActiveCharacter() {
        const characterId = this.state?.player?.characterId;
        if (!characterId) return null;
        const characters = (typeof GAME_DATA !== 'undefined' && GAME_DATA?.characters) || [];
        return characters.find(c => c.id === characterId) || null;
    }

    /**
     * Devuelve { character, bonus } del personaje activo si tiene una
     * habilidad pasiva válida; en caso contrario, null.
     */
    getActivePassiveBonus() {
        const character = this.getActiveCharacter();
        const bonus = character?.passiveBonus;
        if (!bonus || typeof bonus !== 'object' || Array.isArray(bonus)) return null;
        return { character, bonus };
    }

    /**
     * Devuelve los efectos numéricos de la habilidad pasiva activa si se
     * aplica al tipo indicado ('trivia', 'memory', 'hiddenObject', 'slider',
     * 'sequence' o 'all'). Si no hay personaje o no aplica, devuelve null.
     */
    getPassiveEffectsFor(type) {
        const active = this.getActivePassiveBonus();
        if (!active) return null;

        const { bonus } = active;
        const scopes = Array.isArray(bonus.appliesTo)
            ? bonus.appliesTo
            : (bonus.type ? [bonus.type] : []);
        const isUniversal = bonus.type === 'all' || scopes.includes('all');
        if (type && !isUniversal && !scopes.includes(type)) return null;

        return (bonus.effects && typeof bonus.effects === 'object') ? bonus.effects : {};
    }

    /**
     * Multiplicador de XP del personaje activo (1 si no tiene bonificación).
     */
    getXpMultiplier() {
        const multiplier = Number(this.getActivePassiveBonus()?.bonus?.effects?.xpMultiplier);
        return Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
    }

    /**
     * Curiosidad cultural extra que la habilidad de Ana añade a las recompensas.
     * Elige una curiosidad de la localización de forma rotatoria según las
     * actividades completadas; si la localización no tiene, usa una de reserva.
     */
    getBonusCulturalCuriosity(locationId) {
        const active = this.getActivePassiveBonus();
        if (!active || active.bonus.effects?.extraCuriosity !== true) return null;

        const location = this.getLocationData(locationId);
        const curiosities = Array.isArray(location?.curiosities) ? location.curiosities : [];
        const completed = this.state?.stats?.activitiesCompleted || 0;
        const text = curiosities.length > 0
            ? curiosities[completed % curiosities.length]
            : CULTURAL_CURIOSITY_FALLBACK;

        return {
            locationId: locationId || null,
            locationName: location?.name || 'Torredembarra',
            title: `Curiosidad cultural de ${location?.shortName || location?.name || 'Torredembarra'}`,
            text
        };
    }

    // ========================================
    // GESTIÓN DE LOCALIZACIONES
    // ========================================

    getLocationData(locationId) {
        return GAME_DATA.locations.find(l => l.id === locationId);
    }

    isLocationUnlocked(locationId) {
        const locState = this.state.locations[locationId];
        if (!locState) return false;
        return locState.unlocked === true;
    }

    unlockLocation(locationId) {
        if (!this.state.locations[locationId]) {
            this.state.locations[locationId] = { unlocked: false, completed: false, activities: {} };
        }
        this.state.locations[locationId].unlocked = true;
        this.emit('locationUnlocked', locationId);
        this.checkLocationUnlocks();
        this.save();
    }

    isLocationCompleted(locationId) {
        const locState = this.state.locations[locationId];
        return locState?.completed === true;
    }

    getLocationProgress(locationId) {
        const location = this.getLocationData(locationId);
        const locState = this.state.locations[locationId];
        if (!location || !locState) return { total: 0, completed: 0 };

        const total = location.activities.length;
        const completed = Object.values(locState.activities || {}).filter(a => a.completed).length;
        return { total, completed };
    }

    /**
     * Localizaciones de GAME_DATA ordenadas por `order` (estable; las que no
     * tienen orden numérico conservan su posición original al final).
     */
    getSortedLocations() {
        const locations = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA?.locations))
            ? GAME_DATA.locations
            : [];

        const orderOf = (loc) => {
            const raw = loc?.order;
            if (raw === null || raw === undefined || raw === '') return Number.POSITIVE_INFINITY;
            const num = Number(raw);
            return Number.isFinite(num) ? num : Number.POSITIVE_INFINITY;
        };

        return locations
            .map((location, index) => ({ location, index }))
            .filter(entry => entry.location && typeof entry.location.id === 'string' && entry.location.id)
            .sort((a, b) => {
                const diff = orderOf(a.location) - orderOf(b.location);
                return diff !== 0 && !Number.isNaN(diff) ? diff : a.index - b.index;
            })
            .map(entry => entry.location);
    }

    /**
     * Cadena de desbloqueo calculada dinámicamente desde GAME_DATA.locations.
     * - Si las localizaciones definen `unlockAfter`, se sigue esa cadena.
     * - Si no hay `unlockAfter`, se usa el orden (`order` o posición en el array).
     * Devuelve solo ids; nunca lanza si faltan datos.
     */
    getUnlockOrder() {
        const sorted = this.getSortedLocations();
        if (sorted.length === 0) return [];

        const ids = sorted.map(loc => loc.id);
        const hasUnlockAfter = sorted.some(loc => typeof loc.unlockAfter === 'string' && loc.unlockAfter);
        if (!hasUnlockAfter) return ids;

        const byId = new Map(sorted.map(loc => [loc.id, loc]));
        const nextOf = new Map();
        sorted.forEach(loc => {
            const parent = typeof loc.unlockAfter === 'string' ? loc.unlockAfter : null;
            if (parent && byId.has(parent) && parent !== loc.id && !nextOf.has(parent)) {
                nextOf.set(parent, loc.id);
            }
        });

        const chain = [];
        const visited = new Set();
        const visit = (id) => {
            if (visited.has(id) || !byId.has(id)) return;
            visited.add(id);
            chain.push(id);
            const nextId = nextOf.get(id);
            if (nextId !== undefined) visit(nextId);
        };

        // Raíces: localizaciones sin unlockAfter válido (o con padre inexistente)
        sorted.forEach(loc => {
            const parent = typeof loc.unlockAfter === 'string' ? loc.unlockAfter : null;
            if (!parent || !byId.has(parent) || parent === loc.id) visit(loc.id);
        });
        // Resto (ciclos o ramas huérfanas): se añaden al final sin perder ninguna
        sorted.forEach(loc => visit(loc.id));

        return chain;
    }

    /**
     * Id de la localización que se desbloquea al completar `locationId`,
     * o null si es la última / no existe.
     */
    getNextLocationId(locationId) {
        const chain = this.getUnlockOrder();
        const index = chain.indexOf(locationId);
        return index >= 0 && index < chain.length - 1 ? chain[index + 1] : null;
    }

    /**
     * Total de fragmentos calculado dinámicamente a partir de GAME_DATA.locations
     * (fragmentos únicos entregados por localizaciones/actividades). Si faltan
     * datos, usa config.totalFragments y, en último caso, 8.
     */
    getTotalFragments() {
        const locations = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA?.locations))
            ? GAME_DATA.locations
            : [];
        const fragments = new Set();

        locations.forEach(loc => {
            if (!loc || typeof loc !== 'object') return;

            if (loc.fragment && typeof loc.fragment === 'object') {
                const id = loc.fragment.id || loc.fragment.fragmentId || loc.id;
                if (id) fragments.add(`fragment:${id}`);
            }

            if (Array.isArray(loc.activities)) {
                loc.activities.forEach(activity => {
                    const reward = activity?.reward;
                    if (reward && reward.type === 'fragment') {
                        const id = reward.fragmentId || reward.id || `${loc.id}:${activity.id || 'activity'}`;
                        if (id) fragments.add(`fragment:${id}`);
                    }
                });
            }
        });

        if (fragments.size > 0) return fragments.size;

        const fallback = Number(GAME_DATA?.config?.totalFragments);
        return Number.isFinite(fallback) && fallback > 0 ? fallback : 8;
    }

    checkLocationUnlocks() {
        // Evitar reentrancia: unlockLocation() vuelve a llamar a este método
        if (this._checkingUnlocks) return;
        this._checkingUnlocks = true;
        try {
            // Lógica de desbloqueo data-driven: completar una localización
            // desbloquea la siguiente según GAME_DATA (unlockAfter / order)
            const order = this.getUnlockOrder();
            for (let i = 0; i < order.length - 1; i++) {
                if (this.isLocationCompleted(order[i]) && !this.isLocationUnlocked(order[i + 1])) {
                    this.unlockLocation(order[i + 1]);
                }
            }
        } finally {
            this._checkingUnlocks = false;
        }
    }

    // ========================================
    // ACTIVIDADES
    // ========================================

    startActivity(locationId, activityId) {
        const location = this.getLocationData(locationId);
        const activity = location?.activities.find(a => a.id === activityId);
        if (!activity) return null;

        this.updateState('session.currentLocation', locationId);
        this.updateState('session.currentActivity', activityId);

        // Registrar visita
        if (!this.state.session.visitedLocations.includes(locationId)) {
            this.state.session.visitedLocations.push(locationId);
        }

        this.emit('activityStart', { locationId, activityId, activity });
        return activity;
    }

    completeActivity(locationId, activityId, result = {}) {
        // Marcar actividad completada
        if (!this.state.locations[locationId]) {
            this.state.locations[locationId] = { unlocked: true, completed: false, activities: {} };
        }
        if (!this.state.locations[locationId].activities) {
            this.state.locations[locationId].activities = {};
        }

        this.state.locations[locationId].activities[activityId] = {
            completed: true,
            completedAt: Date.now(),
            result: result
        };

        // Actualizar stats
        this.updateState('stats.activitiesCompleted', this.state.stats.activitiesCompleted + 1);

        // Dar recompensas (siempre con los datos originales de GAME_DATA)
        const activity = this.getActivity(locationId, activityId);
        if (activity?.reward) {
            this.grantReward(activity.reward);
        }

        // Habilidad pasiva (Fase 4A): multiplicador de XP del personaje activo
        const xpMultiplier = this.getXpMultiplier();
        let xpBonus = null;
        if (activity?.rewardXP) {
            const base = activity.rewardXP;
            const gained = Math.round(base * xpMultiplier);
            this.addXP(gained);
            xpBonus = { base, gained, multiplier: xpMultiplier, bonus: gained - base };
        }

        // Curiosidad cultural extra (habilidad de Ana): se calcula siempre y se
        // adjunta a una copia de la recompensa para no modificar GAME_DATA
        const bonusCuriosity = this.getBonusCulturalCuriosity(locationId);
        const reward = activity?.reward ? { ...activity.reward } : null;
        if (reward) {
            if (xpBonus) reward.xpBonus = xpBonus;
            if (bonusCuriosity) reward.bonusCuriosity = bonusCuriosity;
        }

        // Verificar si la localización se completa
        this.checkLocationCompletion(locationId);

        // Logros
        this.checkAchievements('activityComplete', { locationId, activityId });

        this.emit('activityComplete', {
            locationId,
            activityId,
            reward,
            xpMultiplier,
            xpBonus,
            bonusCuriosity
        });
        this.save();

        return reward;
    }

    getActivity(locationId, activityId) {
        const location = this.getLocationData(locationId);
        return location?.activities.find(a => a.id === activityId);
    }

    isActivityCompleted(locationId, activityId) {
        return this.state.locations[locationId]?.activities?.[activityId]?.completed === true;
    }

    checkLocationCompletion(locationId) {
        const location = this.getLocationData(locationId);
        const locState = this.state.locations[locationId];
        if (!location || !locState) return;

        const allCompleted = location.activities.every(a => 
            locState.activities[a.id]?.completed === true
        );

        if (allCompleted && !locState.completed) {
            locState.completed = true;
            locState.completedAt = Date.now();

            // Dar fragmento de la localización
            if (location.fragment) {
                this.collectFragment(location.fragment);
            }

            this.emit('locationComplete', locationId);
            this.checkAchievements('locationComplete', { locationId });
            
            // Desbloquear siguiente localización en la secuencia
            this.checkLocationUnlocks();
        }
    }

    // ========================================
    // FRAGMENTOS
    // ========================================

    collectFragment(fragment) {
        if (!fragment || typeof fragment !== 'object') return false;

        // Las recompensas de actividad usan `fragmentId`; las localizaciones
        // usan `id`. Normalizamos para que ambos caminos apunten al mismo
        // fragmento y no se dupliquen (Fase 4B, total dinámico).
        const fragmentId = fragment.id || fragment.fragmentId || fragment.fragment_id;
        if (!fragmentId) return false;
        if (this.state.fragments[fragmentId]) return false; // Ya lo tiene

        const stored = {
            ...fragment,
            id: fragmentId,
            collectedAt: Date.now()
        };
        this.state.fragments[fragmentId] = stored;

        this.emit('fragmentCollected', stored);
        this.checkAchievements('fragmentCollected', { fragment: stored });
        return true;
    }

    hasFragment(fragmentId) {
        return !!this.state.fragments[fragmentId];
    }

    getFragmentsCount() {
        return Object.keys(this.state.fragments).length;
    }

    hasAllFragments() {
        return this.getFragmentsCount() >= this.getTotalFragments();
    }

    // ========================================
    // INVENTARIO
    // ========================================

    grantReward(reward) {
        if (!reward) return;

        if (reward.type === 'fragment') {
            this.collectFragment(reward);
        } else if (reward.type === 'item') {
            this.addItem(reward.itemId || reward.id);
        }
    }

    addItem(itemId) {
        const itemData = GAME_DATA.items.find(i => i.id === itemId);
        if (!itemData) return false;

        if (this.state.inventory[itemId]) {
            this.state.inventory[itemId].count = (this.state.inventory[itemId].count || 1) + 1;
        } else {
            this.state.inventory[itemId] = {
                ...itemData,
                obtainedAt: Date.now(),
                count: 1
            };
        }

        this.emit('itemObtained', this.state.inventory[itemId]);
        this.checkAchievements('itemObtained', { itemId });
        return true;
    }

    getInventory() {
        return Object.values(this.state.inventory);
    }

    // ========================================
    // EXPERIENCIA Y NIVEL
    // ========================================

    addXP(amount) {
        this.updateState('player.xp', this.state.player.xp + amount);
        this.checkLevelUp();
    }

    checkLevelUp() {
        const xp = this.state.player.xp;
        const newLevel = Math.floor(Math.sqrt(xp / 100)) + 1;
        if (newLevel > this.state.player.level) {
            this.updateState('player.level', newLevel);
            this.emit('levelUp', newLevel);
        }
    }

    // ========================================
    // LOGROS
    // ========================================

    unlockAchievement(achievementId) {
        if (this.state.achievements[achievementId]?.unlocked) return false;

        this.state.achievements[achievementId] = {
            unlocked: true,
            unlockedAt: Date.now()
        };

        const achievement = GAME_DATA.achievements.find(a => a.id === achievementId);
        this.emit('achievementUnlocked', achievement);
        return true;
    }

    isAchievementUnlocked(achievementId) {
        return this.state.achievements[achievementId]?.unlocked === true;
    }

    getUnlockedAchievementsCount() {
        return Object.values(this.state.achievements).filter(a => a.unlocked).length;
    }

    checkAchievements(trigger, data) {
        GAME_DATA.achievements.forEach(achievement => {
            if (this.isAchievementUnlocked(achievement.id)) return;

            const condition = achievement.condition;
            let shouldUnlock = false;

            switch (condition) {
                case 'complete_first_activity':
                    shouldUnlock = this.state.stats.activitiesCompleted >= 1;
                    break;
                case 'collect_all_fragments':
                    shouldUnlock = this.hasAllFragments();
                    break;
                case 'unlock_all_achievements':
                    shouldUnlock = this.getUnlockedAchievementsCount() >= GAME_DATA.achievements.length - 1;
                    break;
                default:
                    // Condiciones con parámetros: "complete_location:castell"
                    if (condition.startsWith('complete_location:')) {
                        const locId = condition.split(':')[1];
                        shouldUnlock = this.isLocationCompleted(locId);
                    } else if (condition.startsWith('trivia_correct:')) {
                        const target = parseInt(condition.split(':')[1]);
                        shouldUnlock = this.state.stats.triviaCorrect >= target;
                    } else if (condition.startsWith('perfect_memory:')) {
                        const target = parseInt(condition.split(':')[1]);
                        shouldUnlock = this.state.stats.perfectMemoryGames >= target;
                    } else if (condition === 'slider_under_60') {
                        shouldUnlock = this.state.stats.sliderBestTime !== null && this.state.stats.sliderBestTime < 60000;
                    } else if (condition.startsWith('sequence_best:')) {
                        const target = parseInt(condition.split(':')[1]);
                        shouldUnlock = this.state.stats.sequenceBestLength >= target;
                    } else if (condition === 'play_after_22') {
                        shouldUnlock = new Date().getHours() >= 22;
                    } else if (condition === 'play_before_8') {
                        shouldUnlock = new Date().getHours() < 8;
                    }
            }

            if (shouldUnlock) {
                this.unlockAchievement(achievement.id);
            }
        });
    }

    // ========================================
    // ACTUALIZACIÓN DE STATS ESPECÍFICAS
    // ========================================

    recordTriviaAnswer(correct) {
        this.updateState('stats.triviaAnswered', this.state.stats.triviaAnswered + 1);
        if (correct) {
            this.updateState('stats.triviaCorrect', this.state.stats.triviaCorrect + 1);
        }
        this.checkAchievements('triviaAnswered', { correct });
    }

    recordMemoryGame(perfect) {
        this.updateState('stats.memoryGamesPlayed', this.state.stats.memoryGamesPlayed + 1);
        if (perfect) {
            this.updateState('stats.perfectMemoryGames', this.state.stats.perfectMemoryGames + 1);
        }
        this.checkAchievements('memoryGame', { perfect });
    }

    recordSliderTime(timeMs) {
        const currentBest = this.state.stats.sliderBestTime;
        if (!currentBest || timeMs < currentBest) {
            this.updateState('stats.sliderBestTime', timeMs);
        }
        this.checkAchievements('sliderComplete', { timeMs });
    }

    recordSequenceLength(length) {
        if (length > this.state.stats.sequenceBestLength) {
            this.updateState('stats.sequenceBestLength', length);
        }
        this.checkAchievements('sequenceComplete', { length });
    }

    recordHiddenObjectsFound(count) {
        this.updateState('stats.hiddenObjectsFound', this.state.stats.hiddenObjectsFound + count);
    }

    // ========================================
    // UTILIDADES
    // ========================================

    getGameProgress() {
        const totalLocations = GAME_DATA.locations.length;
        const completedLocations = GAME_DATA.locations.filter(l => this.isLocationCompleted(l.id)).length;
        const fragments = this.getFragmentsCount();
        const totalFragments = this.getTotalFragments();
        const achievements = this.getUnlockedAchievementsCount();
        const totalAchievements = GAME_DATA.achievements.length;
        const toPercent = (value, total) => total > 0 ? Math.min(100, Math.round(value / total * 100)) : 0;

        return {
            locations: { completed: completedLocations, total: totalLocations, percent: toPercent(completedLocations, totalLocations) },
            fragments: { collected: fragments, total: totalFragments, percent: toPercent(fragments, totalFragments) },
            achievements: { unlocked: achievements, total: totalAchievements, percent: toPercent(achievements, totalAchievements) },
            level: this.state.player.level,
            xp: this.state.player.xp
        };
    }

    formatPlayTime(ms = null) {
        const time = ms || this.state.playTime + (Date.now() - this.state.sessionStart);
        const hours = Math.floor(time / 3600000);
        const minutes = Math.floor((time % 3600000) / 60000);
        if (hours > 0) return `${hours}h ${minutes}m`;
        return `${minutes}m`;
    }
}

// Instancia global única (singleton)
window.gameEngine = GameEngine.getInstance();

// Exportar para módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameEngine;
}