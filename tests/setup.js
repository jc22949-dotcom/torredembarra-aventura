/**
 * TORREDEMBARRA ADVENTURE - TEST SETUP
 * Mocks del entorno navegador para pruebas unitarias con node:test
 * Se ejecuta ANTES de importar los módulos de producción.
 */

import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// ========================================
// Mock de localStorage
// ========================================
class MockLocalStorage {
    constructor() {
        this.store = {};
    }
    getItem(key) {
        return this.store[key] || null;
    }
    setItem(key, value) {
        this.store[key] = String(value);
    }
    removeItem(key) {
        delete this.store[key];
    }
    clear() {
        this.store = {};
    }
    get length() {
        return Object.keys(this.store).length;
    }
    key(index) {
        const keys = Object.keys(this.store);
        return keys[index] || null;
    }
}

const mockLocalStorage = new MockLocalStorage();

// ========================================
// Mock de window
// ========================================
const mockSpeechSynthesis = {
    voices: [],
    pending: false,
    cancel: () => {},
    speak: () => {},
    pause: () => {},
    resume: () => {},
    onvoiceschanged: null,
    addEventListener: () => {},
    removeEventListener: () => {},
};

const mockWindow = {
    speechSynthesis: mockSpeechSynthesis,
    localStorage: mockLocalStorage,
    sessionStorage: mockLocalStorage,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    setInterval: (...args) => setTimeout(...args),
    clearInterval: () => {},
    setTimeout: (...args) => setTimeout(...args),
    clearTimeout: () => {},
    requestAnimationFrame: (cb) => setTimeout(cb, 16),
    cancelAnimationFrame: () => {},
    location: {
        origin: 'http://localhost:8000',
        hostname: 'localhost',
        protocol: 'http:',
    },
    navigator: {
        userAgent: 'test-agent',
        language: 'es-ES',
    },
    AudioContext: class {
        constructor() { this.state = 'running'; }
        resume() { return Promise.resolve(); }
        createGain() { return { gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} }; }
        createOscillator() { return { type: 'sine', frequency: { value: 0 }, connect: () => {}, start: () => {}, stop: () => {} }; }
        createBufferSource() { return { buffer: null, connect: () => {}, start: () => {} }; }
        createBuffer() { return { getChannelData: () => new Float32Array(1024) }; }
        get currentTime() { return 0; }
        get destination() { return {}; }
    },
    webkitAudioContext: class {
        constructor() { this.state = 'running'; }
        resume() { return Promise.resolve(); }
        createGain() { return { gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} }; }
        createOscillator() { return { type: 'sine', frequency: { value: 0 }, connect: () => {}, start: () => {}, stop: () => {} }; }
        createBufferSource() { return { buffer: null, connect: () => {}, start: () => {} }; }
        createBuffer() { return { getChannelData: () => new Float32Array(1024) }; }
        get currentTime() { return 0; }
        get destination() { return {}; }
    },
    gameEngine: null,
    ui: null,
    tts: null,
    engine: null,
    GAME_DATA: null,
    TORREDEMBARRA_DEBUG: null,
};

// ========================================
// Mock de document
// ========================================
const mockDocument = {
    hidden: false,
    addEventListener: () => {},
    removeEventListener: () => {},
    // Devolver un elemento simulado por id: UIController debe poder
    // construirse y registrar listeners en los tests (Bloque 1B).
    // La resolución es lazy para que createMockHTMLElement ya esté definida.
    getElementById: () => global.createMockHTMLElement(),
    querySelectorAll: () => [],
    querySelector: () => null,
    createElement: () => ({
        addEventListener: () => {},
        removeEventListener: () => {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
        setAttribute: () => {},
        removeAttribute: () => {},
        appendChild: () => {},
        style: {},
    }),
    body: {
        classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
        style: {},
        appendChild: () => {},
        scrollTo: () => {},
    },
    head: {
        appendChild: () => {},
    },
    activeElement: null,
};

// ========================================
// Instalar globales antes de importar módulos
// ========================================
global.window = mockWindow;
global.document = mockDocument;
global.localStorage = mockLocalStorage;
global.sessionStorage = mockLocalStorage;
// En Node 26 algunas propiedades de globalThis solo tienen getter
// (navigator, location, self); asignarlas directamente lanza TypeError.
const defineGlobal = (key, value) => {
    try {
        Object.defineProperty(globalThis, key, {
            value,
            configurable: true,
            writable: true,
        });
    } catch (e) {
        // Si no es redefinible, se conserva el valor nativo del entorno
    }
};

defineGlobal('navigator', mockWindow.navigator);
defineGlobal('location', mockWindow.location);
defineGlobal('self', mockWindow);
global.GAME_DATA = null;

// ========================================
// Helper: crear GAME_DATA mínimo para tests
// ========================================
// Deep merge para overrides de objetos planos (los arrays se sustituyen, no se fusionan)
const deepMergeFixture = (target, source) => {
    const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    if (!isPlain(target) || !isPlain(source)) return source;
    const out = { ...target };
    for (const key of Object.keys(source)) {
        out[key] = isPlain(out[key]) && isPlain(source[key])
            ? deepMergeFixture(out[key], source[key])
            : source[key];
    }
    return out;
};

global.createTestGameData = (overrides = {}) => {
    const base = {
        config: {
            version: '1.0.0',
            totalFragments: 7,
            autoSaveInterval: 30000,
            storageKey: 'torredembarra_adventure_save',
        },
        characters: [
            { id: 'marina', name: 'Marina', avatar: '🧜‍♀️', specialty: 'playa', color: '#4ecdc4' },
            { id: 'lluc', name: 'Lluc', avatar: '🏰', specialty: 'castell', color: '#d4956a' },
            { id: 'ana', name: 'Ana', avatar: '🎨', specialty: 'casco', color: '#9b59b6' },
            { id: 'pol', name: 'Pol', avatar: '🌿', specialty: 'muntanyans', color: '#2ecc71' },
        ],
        locations: [
            {
                id: 'castell',
                name: 'Castillo de Torredembarra',
                shortName: 'Castillo',
                icon: '🏰',
                position: { x: 200, y: 200 },
                unlocked: true,
                completed: false,
                description: 'Test castillo',
                history: 'Test historia castillo',
                curiosities: ['Curiosidad 1'],
                activities: [
                    {
                        id: 'castell-heraldry',
                        type: 'memory',
                        title: 'Escudos Heráldicos',
                        description: 'Test memoria',
                        icon: '🛡️',
                        reward: { type: 'fragment', fragmentId: 'castell', name: 'Fragmento de la Torre', icon: '🏰' },
                        rewardXP: 100,
                        difficulty: 'fácil',
                        config: { pairs: 6, theme: 'heraldry', symbols: ['🦁', '🏰', '⚔️', '👑', '🦅', '🌊', '🌿', '⭐'] },
                    },
                ],
                fragment: { id: 'castell', name: 'Fragmento de la Torre', icon: '🏰', description: 'Test' },
            },
            {
                id: 'iglesia',
                name: 'Iglesia de Sant Pere',
                shortName: 'Iglesia',
                icon: '⛪',
                position: { x: 350, y: 280 },
                unlocked: false,
                completed: false,
                description: 'Test iglesia',
                history: 'Test historia iglesia',
                curiosities: ['Curiosidad 1'],
                activities: [
                    {
                        id: 'iglesia-bell',
                        type: 'sequence',
                        title: 'El Repique de María',
                        description: 'Test secuencia',
                        icon: '🔔',
                        reward: { type: 'fragment', fragmentId: 'iglesia', name: 'Fragmento de la Fe', icon: '⛪' },
                        rewardXP: 100,
                        difficulty: 'medio',
                        config: { initialLength: 3, colors: ['#f9c74f', '#f9844a', '#f94144', '#90be6d', '#43aa8b'], sounds: [261.63, 293.66, 329.63, 349.23, 392.00], showTime: 900, gapTime: 300 },
                    },
                ],
                fragment: { id: 'iglesia', name: 'Fragmento de la Fe', icon: '⛪', description: 'Test' },
            },
            {
                id: 'casco',
                name: 'Casco Antiguo',
                shortName: 'Casco',
                icon: '🏘️',
                position: { x: 480, y: 220 },
                unlocked: false,
                completed: false,
                description: 'Test casco',
                history: 'Test historia casco',
                curiosities: [],
                activities: [],
                fragment: { id: 'casco', name: 'Fragmento del Tiempo', icon: '🏘️', description: 'Test' },
            },
            {
                id: 'mercado',
                name: 'Mercado Municipal',
                shortName: 'Mercado',
                icon: '🏪',
                position: { x: 580, y: 320 },
                unlocked: false,
                completed: false,
                description: 'Test mercado',
                history: 'Test historia mercado',
                curiosities: [],
                activities: [],
                fragment: { id: 'mercado', name: 'Fragmento del Sabor', icon: '🏪', description: 'Test' },
            },
            {
                id: 'puerto',
                name: 'Puerto Deportivo',
                shortName: 'Puerto',
                icon: '⛵',
                position: { x: 750, y: 400 },
                unlocked: false,
                completed: false,
                description: 'Test puerto',
                history: 'Test historia puerto',
                curiosities: [],
                activities: [],
                fragment: { id: 'puerto', name: 'Fragmento del Viento', icon: '⛵', description: 'Test' },
            },
            {
                id: 'playa',
                name: 'Playa del Francés / La Paella',
                shortName: 'Playa',
                icon: '🏖️',
                position: { x: 900, y: 500 },
                unlocked: false,
                completed: false,
                description: 'Test playa',
                history: 'Test historia playa',
                curiosities: [],
                activities: [],
                fragment: { id: 'playa', name: 'Fragmento del Mar', icon: '🏖️', description: 'Test' },
            },
            {
                id: 'muntanyans',
                name: 'Els Muntanyans',
                shortName: 'Muntanyans',
                icon: '🌿',
                position: { x: 650, y: 580 },
                unlocked: false,
                completed: false,
                description: 'Test muntanyans',
                history: 'Test historia muntanyans',
                curiosities: [],
                activities: [],
                fragment: { id: 'muntanyans', name: 'Fragmento de la Naturaleza', icon: '🌿', description: 'Test' },
            },
            {
                id: 'torre',
                name: 'Torre de la Vila',
                shortName: 'Torre Vila',
                icon: '🗼',
                position: { x: 300, y: 450 },
                unlocked: false,
                completed: false,
                description: 'Test torre',
                history: 'Test historia torre',
                curiosities: [],
                activities: [],
                fragment: { id: 'torre', name: 'Fragmento de la Vigilia', icon: '🗼', description: 'Test' },
            },
        ],
        achievements: [
            { id: 'first_step', name: 'Primer Paso', icon: '👣', description: 'Test', condition: 'complete_first_activity', hidden: false },
            { id: 'fragment_collector', name: 'Coleccionista de Fragmentos', icon: '🔑', description: 'Test', condition: 'collect_all_fragments', hidden: false },
            { id: 'completionist', name: 'Guardián Completo', icon: '🌟', description: 'Test', condition: 'unlock_all_achievements', hidden: true },
        ],
        items: [],
        narrative: {
            intro: 'Test',
            fragmentFound: () => 'Test',
            allFragments: 'Los 7 fragmentos brillan juntos.',
            locationUnlocked: () => 'Test',
            achievementUnlocked: () => 'Test',
            itemFound: () => 'Test',
        },
        miniGameConfig: {
            memory: { baseTime: 60, flipBackDelay: 800, maxPairs: 8 },
            trivia: { timePerQuestion: 30, pointsCorrect: 10, pointsWrong: -5 },
            hiddenObject: { timeLimit: 120, hintPenalty: 10 },
            slider: { gridSize: 3, shuffleMoves: 50 },
            sequence: { baseLength: 4, maxLength: 10, showTime: 800, gapTime: 300, difficulties: {} },
        },
    };
    // Deep merge: sobrescribir config.totalFragments no debe borrar el resto
    // de campos de config (autoSaveInterval, storageKey, version, ...)
    return deepMergeFixture(base, overrides);
};

// GAME_DATA por defecto para los tests (cada test puede sobrescribirlo).
// Debe existir ANTES de cargar cualquier script de producción, porque
// game-engine.js se instancia a sí mismo al evaluarse.
global.GAME_DATA = global.createTestGameData();

// ========================================
// Helper: cargar scripts clásicos de navegador en Node
// ========================================
// Los módulos de producción son scripts clásicos (sin `export`, para no romper
// la PWA al cargarlos con <script> en el navegador). En Node se evalúan en
// este contexto con vm.runInThisContext(), donde las globals de los mocks
// (window, document, localStorage, GAME_DATA, ...) están disponibles.
// Las clases indicadas en `expose` quedan accesibles como globalThis.__test_<Nombre>.
// La carga se cachea por ruta (mismo comportamiento que import() en ESM:
// evaluar dos veces el mismo archivo no crea instancias nuevas).
const loadedClassicScripts = new Set();
global.loadClassicScript = (relativePath, expose = []) => {
    if (loadedClassicScripts.has(relativePath)) return;
    loadedClassicScripts.add(relativePath);

    const absolutePath = fileURLToPath(new URL(relativePath, import.meta.url));
    let source = fs.readFileSync(absolutePath, 'utf-8');
    if (expose.length > 0) {
        source += '\n;' + expose.map(name => `globalThis.__test_${name} = ${name};`).join('\n') + '\n';
    }
    vm.runInThisContext(source, { filename: absolutePath });
};

// ========================================
// Helper: crear elementos DOM simulados para mini-juegos
// ========================================
global.createMockHTMLElement = (tagName = 'div') => {
    const el = {
        tagName,
        id: '',
        className: '',
        classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
        dataset: {},
        textContent: '',
        innerHTML: '',
        value: '',
        checked: false,
        disabled: false,
        tabIndex: 0,
        style: {},
        children: [],
        parentNode: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
        click: () => {},
        focus: () => {},
        blur: () => {},
        closest: (selector) => null,
        querySelector: () => null,
        querySelectorAll: () => [],
        getAttribute: () => null,
        setAttribute: () => {},
        removeAttribute: () => {},
        appendChild: (child) => { el.children.push(child); child.parentNode = el; return child; },
        removeChild: () => {},
        insertAdjacentHTML: () => {},
    };
    return el;
};
