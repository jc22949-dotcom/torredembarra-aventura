/**
 * TORREDEMBARRA ADVENTURE - PRUEBAS FASE 4A (Habilidades pasivas de personajes)
 *
 * Verifica:
 * - Que los 4 exploradores de game-data.js tienen un `passiveBonus` estructurado,
 *   equilibrado y explicado en su descripción visible.
 * - Que MiniGames lee el personaje activo (window.gameEngine.state.player.characterId)
 *   y aplica la ventaja correspondiente en cada mini-juego, sin errores si no hay
 *   personaje seleccionado o si el personaje no tiene habilidad.
 * - Que GameEngine aplica el multiplicador de XP y la curiosidad cultural extra.
 * - Que la UI muestra la insignia de habilidad y las bonificaciones en recompensas.
 * - Escalabilidad: nuevos personajes con passiveBonus funcionan sin tocar el código.
 *
 * Mismo patrón que el resto de tests: setup.js define los mocks del navegador y
 * global.loadClassicScript() evalúa los scripts clásicos de producción.
 */

import { test, describe, beforeEach, afterEach, after } from 'node:test';
import { strictEqual, ok, deepStrictEqual, notStrictEqual } from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';

import './setup.js';

// ========================================
// CARGA DE LOS MÓDULOS DE PRODUCCIÓN
// ========================================
global.loadClassicScript('../game-engine.js', ['GameEngine']);
global.loadClassicScript('../mini-games.js', ['MiniGames']);
global.loadClassicScript('../i18n.js', [
    'I18N', 't', 'getCurrentLanguage', 'setCurrentLanguage',
    'localizedField', 'applyTranslations', 'normalizeLanguage', 'languageToTtsLang'
]);
global.loadClassicScript('../ui-controller.js', ['UIController']);
global.loadClassicScript('../tts-service.js', ['TTSService']);

const MiniGames = globalThis.__test_MiniGames;
const UIController = globalThis.__test_UIController;
const I18N = globalThis.__test_I18N;
const t = globalThis.__test_t;
const getCurrentLanguage = globalThis.__test_getCurrentLanguage;
const setCurrentLanguage = globalThis.__test_setCurrentLanguage;
const localizedField = globalThis.__test_localizedField;
const normalizeLanguage = globalThis.__test_normalizeLanguage;
const languageToTtsLang = globalThis.__test_languageToTtsLang;
const engine = global.window.gameEngine;
const fixtureCharacters = global.GAME_DATA.characters;
const fixtureLocations = global.GAME_DATA.locations;

// Personajes reales de game-data.js, evaluados en un contexto aislado para no
// sustituir el GAME_DATA (fixture) que usan el resto de pruebas.
const realGameData = vm.runInNewContext(
    fs.readFileSync(new URL('../game-data.js', import.meta.url), 'utf8') + '\n;GAME_DATA;',
    { console }
);
const realCharacters = JSON.parse(JSON.stringify(realGameData.characters));
const realLocations = JSON.parse(JSON.stringify(realGameData.locations));
const realById = Object.fromEntries(realCharacters.map(c => [c.id, c]));

// Detener el interval de auto-guardado del engine al terminar
after(() => {
    if (engine?.autoSaveTimer) {
        clearInterval(engine.autoSaveTimer);
        engine.autoSaveTimer = null;
    }
    global.GAME_DATA.characters = fixtureCharacters;
    global.GAME_DATA.locations = fixtureLocations;
    if (typeof setCurrentLanguage === 'function') setCurrentLanguage('es');
    if (global.window) global.window.tts = null;
});

// ========================================
// HELPERS DE PRUEBA
// ========================================

const installRealCharacters = () => {
    // Copia profunda: algunos tests añaden o modifican personajes/localizaciones.
    // Se instalan también las localizaciones reales (con sus curiosidades y
    // actividades de 100/75 XP) para probar las habilidades con datos reales.
    global.GAME_DATA.characters = JSON.parse(JSON.stringify(realCharacters));
    global.GAME_DATA.locations = JSON.parse(JSON.stringify(realGameData.locations));
};

const resetEngine = () => {
    engine.state = engine.getInitialState();
    engine._saveErrorNotified = false;
    localStorage.removeItem(global.GAME_DATA.config.storageKey);
    localStorage.removeItem(`${global.GAME_DATA.config.storageKey}_corrupt_backup`);
};

const resetMiniGames = () => {
    MiniGames.destroy();
    MiniGames.isDestroyed = false;
    MiniGames.activePassiveBonus = null;
};

/**
 * Elemento DOM simulado con classList, dataset, listeners y atributos reales.
 */
const makeFakeElement = (extra = {}) => {
    const classes = new Set();
    const listeners = new Map();
    const attrs = new Map();
    return {
        dataset: {},
        style: {},
        textContent: '',
        innerHTML: '',
        className: '',
        disabled: false,
        tabIndex: 0,
        classList: {
            add: (...names) => names.forEach(n => classes.add(n)),
            remove: (...names) => names.forEach(n => classes.delete(n)),
            toggle: (name, force) => {
                const shouldAdd = force === undefined ? !classes.has(name) : !!force;
                if (shouldAdd) classes.add(name);
                else classes.delete(name);
                return shouldAdd;
            },
            contains: (name) => classes.has(name),
        },
        addEventListener: (type, handler) => {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type).push(handler);
        },
        removeEventListener: (type, handler) => {
            const arr = listeners.get(type) || [];
            const idx = arr.indexOf(handler);
            if (idx > -1) arr.splice(idx, 1);
        },
        setAttribute: (name, value) => { attrs.set(name, String(value)); },
        getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
        removeAttribute: (name) => { attrs.delete(name); },
        querySelector: () => null,
        querySelectorAll: () => [],
        closest: () => null,
        click: () => {},
        focus: () => {},
        _classes: classes,
        _attrs: attrs,
        ...extra,
    };
};

let restoreDom = null;

/**
 * Sustituye temporalmente los métodos de búsqueda de document por un mapa de
 * elementos simulados. Devuelve una función para restaurar los originales.
 */
const installFakeDom = ({ ids = {}, selectors = {} } = {}) => {
    const originalGetElementById = document.getElementById;
    const originalQuerySelector = document.querySelector;
    const originalQuerySelectorAll = document.querySelectorAll;

    document.getElementById = (id) => ids[id] || makeFakeElement();
    document.querySelector = (selector) => selectors[selector] ?? null;
    document.querySelectorAll = (selector) => {
        const found = selectors[selector];
        return Array.isArray(found) ? found : [];
    };

    const restore = () => {
        document.getElementById = originalGetElementById;
        document.querySelector = originalQuerySelector;
        document.querySelectorAll = originalQuerySelectorAll;
    };
    restoreDom = restore;
    return restore;
};

/**
 * Creación de un UIController "ligero" (sin constructor ni DOM) para probar
 * métodos concretos de renderizado con prototype.
 */
const makeFakeUi = (overrides = {}) => {
    const ui = Object.create(UIController.prototype);
    ui.engine = engine;
    ui.modalHtml = [];
    ui.showModal = (html) => { ui.modalHtml.push(html); };
    ui.speakMiniGameInstructions = () => {};
    ui.onMiniGameComplete = () => {};
    return Object.assign(ui, overrides);
};

// ========================================
// 1. PERSONAJES Y PASSIVE BONUS EN GAME_DATA
// ========================================
describe('Fase 4A - Personajes: passiveBonus y perfiles temáticos', () => {
    test('los 4 exploradores tienen perfil temático y passiveBonus estructurado', () => {
        strictEqual(realCharacters.length, 4, 'deben existir 4 personajes jugables');

        const expected = {
            marina: { specialty: 'historia', name: 'Memoria del Patrimonio' },
            lluc: { specialty: 'naturaleza', name: 'Instinto del Bosque' },
            ana: { specialty: 'cultura', name: 'Alma Creativa' },
            pol: { specialty: 'logica', name: 'Mente Lógica' },
        };

        const bonusIds = new Set();
        for (const [id, profile] of Object.entries(expected)) {
            const character = realById[id];
            ok(character, `debe existir el personaje ${id}`);
            strictEqual(character.specialty, profile.specialty, `${id} debe tener el perfil temático ${profile.specialty}`);

            const bonus = character.passiveBonus;
            ok(bonus && typeof bonus === 'object' && !Array.isArray(bonus),
                `${id} debe tener un passiveBonus objeto`);

            ok(typeof bonus.id === 'string' && bonus.id.length > 0, `${id}: passiveBonus.id requerido`);
            ok(!bonusIds.has(bonus.id), `passiveBonus.id duplicado: ${bonus.id}`);
            bonusIds.add(bonus.id);

            strictEqual(bonus.name, profile.name, `${id}: nombre de habilidad`);
            ok(typeof bonus.type === 'string' && bonus.type.length > 0, `${id}: passiveBonus.type requerido`);
            ok(Array.isArray(bonus.appliesTo) && bonus.appliesTo.length > 0,
                `${id}: passiveBonus.appliesTo debe ser un array no vacío`);
            ok(typeof bonus.description === 'string' && bonus.description.length > 10,
                `${id}: passiveBonus.description requerida`);
            ok(typeof bonus.badge === 'string' && bonus.badge.length > 0,
                `${id}: texto de insignia requerido`);
            ok(bonus.effects && typeof bonus.effects === 'object' && !Array.isArray(bonus.effects),
                `${id}: passiveBonus.effects debe ser un objeto`);
            ok(Object.keys(bonus.effects).length > 0, `${id}: effects debe tener parámetros`);
        }
    });

    test('la descripción visible de cada personaje explica claramente su habilidad pasiva', () => {
        const checks = {
            marina: ['habilidad pasiva', 'trivia', 'opción incorrecta'],
            lluc: ['habilidad pasiva', 'objeto oculto', 'pareja'],
            ana: ['habilidad pasiva', '15 %', 'curiosidad cultural'],
            pol: ['habilidad pasiva', '15 segundos', 'secuencia'],
        };

        for (const [id, keywords] of Object.entries(checks)) {
            const character = realById[id];
            const description = (character.description || '').toLowerCase();
            ok(description.length > 30, `${id}: descripción visible demasiado corta`);
            for (const keyword of keywords) {
                ok(description.includes(keyword.toLowerCase()),
                    `${id}: la descripción debe mencionar "${keyword}"`);
            }
            ok(typeof character.specialtyLabel === 'string' && character.specialtyLabel.length > 0,
                `${id}: debe tener specialtyLabel visible`);
        }
    });

    test('los parámetros de passiveBonus son coherentes y equilibrados con cada perfil', () => {
        const marina = realById.marina.passiveBonus;
        strictEqual(marina.type, 'trivia');
        deepStrictEqual(marina.appliesTo, ['trivia']);
        strictEqual(marina.effects.eliminateOptions, 1, 'Marina descarta exactamente 1 opción');

        const lluc = realById.lluc.passiveBonus;
        ok(lluc.appliesTo.includes('hiddenObject') && lluc.appliesTo.includes('memory'));
        strictEqual(lluc.effects.highlightObjects, 1, 'Lluc resalta 1 objeto');
        strictEqual(lluc.effects.previewPairs, 1, 'Lluc revela 1 pareja');
        ok(lluc.effects.highlightObjectMs > 0 && lluc.effects.highlightObjectMs <= 3000,
            'el resaltado debe ser breve (≤ 3 s)');
        ok(lluc.effects.previewPairMs > 0 && lluc.effects.previewPairMs <= 3000,
            'la revelación debe ser breve (≤ 3 s)');
        ok(typeof lluc.badges.hiddenObject === 'string' && typeof lluc.badges.memory === 'string',
            'Lluc tiene insignia específica por tipo de mini-juego');

        const ana = realById.ana.passiveBonus;
        strictEqual(ana.type, 'xp');
        deepStrictEqual(ana.appliesTo, ['all'], 'Ana aplica a cualquier actividad');
        strictEqual(ana.effects.xpMultiplier, 1.15, 'Ana otorga +15 % de XP');
        strictEqual(ana.effects.extraCuriosity, true, 'Ana añade curiosidad cultural extra');
        ok(ana.effects.xpMultiplier >= 1.05 && ana.effects.xpMultiplier <= 1.25,
            'el bonus de XP debe ser moderado');

        const pol = realById.pol.passiveBonus;
        ok(pol.appliesTo.includes('slider') && pol.appliesTo.includes('sequence'));
        strictEqual(pol.effects.sliderPerfectTimeBonusMs, 15000, 'Pol concede +15 s en el slider');
        strictEqual(pol.effects.sequenceShowTimeMultiplier, 1.25, 'Pol ralentiza la secuencia un 25 %');
        ok(typeof pol.badges.slider === 'string' && typeof pol.badges.sequence === 'string',
            'Pol tiene insignia específica por tipo de mini-juego');
    });
});

// ========================================
// 2. LECTURA DE HABILIDAD Y SEGURIDAD SIN PERSONAJE
// ========================================
describe('Fase 4A - MiniGames: lectura de habilidad y seguridad sin personaje', () => {
    beforeEach(() => {
        installRealCharacters();
        resetEngine();
        resetMiniGames();
    });

    afterEach(() => {
        if (restoreDom) {
            restoreDom();
            restoreDom = null;
        }
        resetMiniGames();
    });

    test('sin personaje seleccionado no se aplica ninguna habilidad ni se lanza ningún error', () => {
        strictEqual(engine.getActiveCharacter(), null);
        strictEqual(engine.getActivePassiveBonus(), null);
        strictEqual(engine.getXpMultiplier(), 1);
        strictEqual(engine.getPassiveEffectsFor('trivia'), null);
        strictEqual(engine.getBonusCulturalCuriosity('castell'), null);

        strictEqual(MiniGames.getActiveCharacter(), null);
        strictEqual(MiniGames.getPassiveBonusForGame('trivia'), null);
        strictEqual(MiniGames.getPassiveBadgeText('trivia'), '');
        strictEqual(MiniGames.getPassiveBadgeText('memory'), '');

        // Helpers puros: valores por defecto seguros
        const question = { options: ['A', 'B', 'C', 'D'], correct: 1 };
        const buttons = question.options.map(() => makeFakeElement());
        const container = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.trivia-option' ? buttons : [])
        });

        deepStrictEqual(MiniGames.applyTriviaPassive(question, container), [],
            'sin habilidad no se descarta ninguna opción');
        ok(buttons.every(b => !b.disabled && !b.classList.contains('discarded')),
            'ninguna opción debe marcarse como descartada');

        deepStrictEqual(MiniGames.buildSliderResult({ moves: 3, timeMs: 30000 }),
            { moves: 3, time: 30000, perfect: true, perfectTimeMs: 60000 },
            'sin habilidad se mantiene el umbral base de 60 s');
        deepStrictEqual(MiniGames.buildSliderResult({ moves: 3, timeMs: 65000 }),
            { moves: 3, time: 65000, perfect: false, perfectTimeMs: 60000 });
        deepStrictEqual(MiniGames.getSequenceTiming({ showTime: 400, gapTime: 200 }),
            { showTime: 400, gapTime: 200, showTimeMultiplier: 1 },
            'sin habilidad la secuencia no se altera');
        strictEqual(MiniGames.pickHiddenObjectHint([]), -1);
        deepStrictEqual(MiniGames.getMemoryHintPair([]), []);

        // UI: la insignia no se renderiza sin habilidad
        strictEqual(UIController.prototype.renderPassiveBadge.call({}, 'trivia'), '');
    });

    test('MiniGames.init sin personaje seleccionado arranca trivia, hidden-object y memory sin errores ni pistas', () => {
        // --- DOM simulado común ---
        const question = {
            question: '¿Pregunta?',
            options: ['A', 'B', 'C', 'D'],
            correct: 2,
            explanation: 'Explicación'
        };
        const optionEls = question.options.map(() => makeFakeElement());
        const optionsContainer = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.trivia-option' ? optionEls : [])
        });
        const triviaContainer = makeFakeElement();

        const itemEls = [makeFakeElement(), makeFakeElement(), makeFakeElement()];
        const scene = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.hidden-object-item' ? itemEls : [])
        });

        const symbols = ['A', 'B', 'A', 'B'];
        const cardEls = symbols.map(symbol => {
            const el = makeFakeElement();
            el.dataset.symbol = symbol;
            return el;
        });
        const grid = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.memory-card' ? cardEls : [])
        });

        const restore = installFakeDom({
            ids: {
                'trivia-question': makeFakeElement(),
                'trivia-progress-bar': makeFakeElement(),
                'trivia-options': optionsContainer,
                'trivia-feedback': makeFakeElement(),
                'trivia-next': makeFakeElement(),
                'hidden-object-scene': scene,
                'hidden-object-found': makeFakeElement(),
                'memory-grid': grid,
                'memory-moves': makeFakeElement(),
                'memory-pairs': makeFakeElement(),
            },
            selectors: {
                '.trivia-game': triviaContainer,
                '.trivia-counter': makeFakeElement(),
            }
        });

        try {
            MiniGames.init('trivia', { questions: [question] }, { id: 'castell-trivia', type: 'trivia' }, () => {});
            strictEqual(MiniGames.currentGame, 'trivia');
            strictEqual(MiniGames.activePassiveBonus, null);
            ok(optionEls.every(b => !b.disabled && !b.classList.contains('discarded')),
                'sin personaje no se descarta ninguna opción en trivia');

            MiniGames.init('hiddenObject', { objects: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] },
                { id: 'casco-hidden', type: 'hiddenObject' }, () => {});
            strictEqual(MiniGames.currentGame, 'hiddenObject');
            strictEqual(MiniGames.activePassiveBonus, null);
            ok(itemEls.every(item => !item.classList.contains('ability-hint')),
                'sin personaje no se resalta ningún objeto');

            MiniGames.init('memory', { pairs: 2, symbols: ['A', 'B'] },
                { id: 'castell-heraldry', type: 'memory' }, () => {});
            strictEqual(MiniGames.currentGame, 'memory');
            strictEqual(MiniGames.activePassiveBonus, null);
            ok(cardEls.every(card => !card.classList.contains('ability-hint') && !card.classList.contains('flipped')),
                'sin personaje no se revela ninguna pareja');
        } finally {
            restore();
            restoreDom = null;
        }
    });

    test('un personaje sin passiveBonus no rompe nada (compatibilidad con partidas/datos antiguos)', () => {
        // Personajes del fixture de setup.js: no tienen passiveBonus
        global.GAME_DATA.characters = fixtureCharacters;
        strictEqual(engine.selectCharacter('marina'), true);

        ok(engine.getActiveCharacter(), 'el personaje activo se resuelve aunque no tenga habilidad');
        strictEqual(engine.getActiveCharacter().id, 'marina');
        strictEqual(engine.getActivePassiveBonus(), null);
        strictEqual(engine.getXpMultiplier(), 1);
        strictEqual(engine.getPassiveEffectsFor('trivia'), null);
        strictEqual(engine.getBonusCulturalCuriosity('castell'), null);

        strictEqual(MiniGames.getPassiveBonusForGame('trivia'), null);
        strictEqual(MiniGames.getPassiveBadgeText('trivia'), '');

        // Un passiveBonus malformado se ignora sin lanzar errores
        global.GAME_DATA.characters = [
            { ...fixtureCharacters[0], passiveBonus: 'no-es-un-objeto' },
            { ...fixtureCharacters[1], passiveBonus: null },
            { ...fixtureCharacters[2], passiveBonus: [] },
        ];
        strictEqual(engine.selectCharacter('lluc'), true);
        strictEqual(engine.getActivePassiveBonus(), null);
        strictEqual(engine.getXpMultiplier(), 1);
        strictEqual(MiniGames.getPassiveBadgeText('memory'), '');

        // La partida sigue siendo completable con XP base y sin curiosidad extra
        resetEngine();
        global.GAME_DATA.characters = fixtureCharacters;
        engine.selectCharacter('ana');
        const reward = engine.completeActivity('castell', 'castell-heraldry', {});
        strictEqual(engine.getState().player.xp, 100, 'sin passiveBonus el XP es el base');
        strictEqual(reward.xpBonus.multiplier, 1);
        strictEqual(reward.bonusCuriosity, undefined);
    });

    test('un id de personaje desconocido se trata como si no hubiera personaje', () => {
        engine.state.player.characterId = 'personaje-inexistente';

        strictEqual(engine.getActiveCharacter(), null);
        strictEqual(engine.getActivePassiveBonus(), null);
        strictEqual(engine.getXpMultiplier(), 1);
        strictEqual(MiniGames.getActiveCharacter(), null);
        strictEqual(MiniGames.getPassiveBonusForGame('trivia'), null);
        strictEqual(MiniGames.getPassiveBadgeText('trivia'), '');

        const reward = engine.completeActivity('castell', 'castell-heraldry', {});
        strictEqual(engine.getState().player.xp, 100);
        strictEqual(reward.bonusCuriosity, undefined);
    });

    test('escalabilidad: un personaje nuevo con passiveBonus funciona sin cambiar el código', () => {
        global.GAME_DATA.characters.push({
            id: 'nora',
            name: 'Nora',
            avatar: '🧭',
            description: 'Personaje de prueba con habilidad personalizada.',
            specialty: 'logica',
            color: '#333333',
            passiveBonus: {
                id: 'custom-trivia-two',
                type: 'trivia',
                appliesTo: ['trivia'],
                name: 'Ojo Crítico',
                icon: '🔍',
                description: 'Descarta 2 opciones incorrectas en cada pregunta de trivia.',
                badge: '2 opciones descartadas por pregunta',
                effects: { eliminateOptions: 2, xpMultiplier: 1.5 }
            }
        });

        strictEqual(engine.selectCharacter('nora'), true);
        strictEqual(engine.getActiveCharacter().name, 'Nora');
        strictEqual(engine.getXpMultiplier(), 1.5, 'el multiplicador de XP es data-driven');

        strictEqual(MiniGames.getPassiveBadgeText('trivia'),
            '✨ Habilidad de Nora activa: 2 opciones descartadas por pregunta');

        const question = { options: ['A', 'B', 'C', 'D'], correct: 3 };
        const buttons = question.options.map(() => makeFakeElement());
        const container = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.trivia-option' ? buttons : [])
        });

        const discarded = MiniGames.applyTriviaPassive(question, container);
        strictEqual(discarded.length, 2, 'se descartan 2 opciones incorrectas');
        ok(!discarded.includes(3), 'nunca se descarta la opción correcta');
        strictEqual(buttons.filter(b => b.classList.contains('discarded') && b.disabled).length, 2);
        strictEqual(MiniGames.getPassiveBadgeText('memory'), '',
            'la habilidad personalizada no aplica a memory');
    });
});

// ========================================
// 3. APLICACIÓN REAL DE CADA HABILIDAD
// ========================================
describe('Fase 4A - Aplicación de habilidades por personaje', () => {
    beforeEach(() => {
        installRealCharacters();
        resetEngine();
        resetMiniGames();
    });

    afterEach(() => {
        if (restoreDom) {
            restoreDom();
            restoreDom = null;
        }
        resetMiniGames();
    });

    // ----------------------------------------
    // MARINA - TRIVIA (descarta 1 opción incorrecta)
    // ----------------------------------------
    test('Marina: descarta 1 opción incorrecta por pregunta y nunca la correcta', () => {
        engine.selectCharacter('marina');

        const active = MiniGames.getPassiveBonusForGame('trivia');
        ok(active, 'la habilidad de Marina debe aplicar a trivia');
        strictEqual(active.character.id, 'marina');
        strictEqual(MiniGames.getPassiveBonusForGame('memory'), null, 'Marina no aplica a memory');
        strictEqual(MiniGames.getPassiveBadgeText('trivia'),
            '✨ Habilidad de Marina activa: 1 opción descartada por pregunta');

        const question = { options: ['A', 'B', 'C', 'D'], correct: 2 };

        // Con cualquier semilla aleatoria: siempre 1 descarte, nunca la correcta
        for (let i = 0; i < 100; i++) {
            const indexes = MiniGames.pickTriviaDiscards(question, 1);
            strictEqual(indexes.length, 1);
            ok(indexes[0] >= 0 && indexes[0] < 4);
            ok(indexes[0] !== question.correct, 'la opción correcta nunca se descarta');
        }

        // También con la opción correcta en cualquier posición
        for (let correct = 0; correct < 4; correct++) {
            const q = { options: ['A', 'B', 'C', 'D'], correct };
            for (let i = 0; i < 20; i++) {
                const [index] = MiniGames.pickTriviaDiscards(q, 1);
                ok(index !== correct, `correct=${correct}: no debe descartar la correcta`);
            }
        }

        // Aplicación sobre botones renderizados
        const buttons = question.options.map(() => makeFakeElement());
        const container = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.trivia-option' ? buttons : [])
        });
        const discarded = MiniGames.applyTriviaPassive(question, container);
        strictEqual(discarded.length, 1);
        strictEqual(buttons[discarded[0]].disabled, true);
        strictEqual(buttons[discarded[0]].classList.contains('discarded'), true);
        strictEqual(buttons[discarded[0]].getAttribute('aria-disabled'), 'true');
        ok(String(buttons[discarded[0]].getAttribute('title')).includes('Marina'));
        strictEqual(buttons.filter(b => b.disabled).length, 1, 'solo una opción queda deshabilitada');
    });

    test('Marina: no descarta si solo hay 2 opciones y su habilidad no afecta a otros personajes', () => {
        engine.selectCharacter('marina');

        // Pregunta con 2 opciones: descartar dejaría 1 sola opción
        const twoOptions = { options: ['Sí', 'No'], correct: 0 };
        strictEqual(MiniGames.pickTriviaDiscards(twoOptions, 1).length, 0);
        const twoButtons = twoOptions.options.map(() => makeFakeElement());
        const twoContainer = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.trivia-option' ? twoButtons : [])
        });
        deepStrictEqual(MiniGames.applyTriviaPassive(twoOptions, twoContainer), []);
        ok(twoButtons.every(b => !b.disabled));

        // Pregunta con 3 opciones: descarta 1 y quedan 2 jugables
        const threeOptions = { options: ['A', 'B', 'C'], correct: 1 };
        const threeButtons = threeOptions.options.map(() => makeFakeElement());
        const threeContainer = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.trivia-option' ? threeButtons : [])
        });
        const discarded = MiniGames.applyTriviaPassive(threeOptions, threeContainer);
        strictEqual(discarded.length, 1);
        ok(discarded[0] !== 1);
        strictEqual(threeButtons.filter(b => !b.disabled).length, 2);

        // Pregunta malformada: no rompe
        deepStrictEqual(MiniGames.pickTriviaDiscards(null, 1), []);
        deepStrictEqual(MiniGames.pickTriviaDiscards({ options: ['A'], correct: 0 }, 1), []);
        deepStrictEqual(MiniGames.pickTriviaDiscards({ options: ['A', 'B'], correct: 9 }, 1), []);

        // Ana (habilidad universal de XP) no descarta opciones
        engine.selectCharacter('ana');
        const buttons = threeOptions.options.map(() => makeFakeElement());
        const container = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.trivia-option' ? buttons : [])
        });
        deepStrictEqual(MiniGames.applyTriviaPassive(threeOptions, container), []);
        ok(buttons.every(b => !b.disabled));

        // Pol no aplica a trivia
        engine.selectCharacter('pol');
        strictEqual(MiniGames.getPassiveBonusForGame('trivia'), null);
    });

    test('Marina: initTrivia descarta automáticamente una opción al cargar la pregunta', () => {
        engine.selectCharacter('marina');

        const question = {
            question: '¿En qué siglo se construyó el castillo?',
            options: ['XIV', 'XV', 'XVI', 'XVII'],
            correct: 2,
            explanation: 'En el siglo XVI.'
        };
        const optionEls = question.options.map(() => makeFakeElement());
        const optionsContainer = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.trivia-option' ? optionEls : [])
        });
        const restore = installFakeDom({
            ids: {
                'trivia-question': makeFakeElement(),
                'trivia-progress-bar': makeFakeElement(),
                'trivia-options': optionsContainer,
                'trivia-feedback': makeFakeElement(),
                'trivia-next': makeFakeElement(),
            },
            selectors: {
                '.trivia-game': makeFakeElement(),
                '.trivia-counter': makeFakeElement(),
            }
        });

        try {
            MiniGames.init('trivia', { questions: [question] },
                { id: 'castell-trivia', type: 'trivia' }, () => {});

            strictEqual(MiniGames.currentGame, 'trivia');
            strictEqual(MiniGames.activePassiveBonus?.character?.id, 'marina');

            const discarded = optionEls
                .map((el, i) => (el.classList.contains('discarded') ? i : -1))
                .filter(i => i >= 0);
            strictEqual(discarded.length, 1, 'debe descartarse exactamente 1 opción');
            ok(discarded[0] !== question.correct, 'la opción correcta sigue disponible');
            strictEqual(optionEls[discarded[0]].disabled, true);
            strictEqual(optionEls.filter(el => !el.disabled).length, 3);
        } finally {
            restore();
            restoreDom = null;
        }
    });

    // ----------------------------------------
    // LLUC - HIDDEN OBJECT / MEMORY (pista visual al inicio)
    // ----------------------------------------
    test('Lluc: obtiene pistas visuales válidas para hidden-object y memory', () => {
        engine.selectCharacter('lluc');

        ok(MiniGames.getPassiveBonusForGame('hiddenObject'));
        ok(MiniGames.getPassiveBonusForGame('memory'));
        strictEqual(MiniGames.getPassiveBonusForGame('trivia'), null, 'Lluc no aplica a trivia');
        strictEqual(MiniGames.getPassiveBonusForGame('slider'), null, 'Lluc no aplica a slider');
        strictEqual(MiniGames.getPassiveBadgeText('hiddenObject'),
            '✨ Habilidad de Lluc activa: 1 objeto resaltado al inicio');
        strictEqual(MiniGames.getPassiveBadgeText('memory'),
            '✨ Habilidad de Lluc activa: 1 pareja revelada al inicio');

        const objects = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
        strictEqual(MiniGames.pickHiddenObjectHint(objects, () => 0), 0);
        strictEqual(MiniGames.pickHiddenObjectHint(objects, () => 0.5), 1);
        strictEqual(MiniGames.pickHiddenObjectHint(objects, () => 0.999999), 2);
        strictEqual(MiniGames.pickHiddenObjectHint(objects, () => 1), 2, 'clampea rng=1');
        strictEqual(MiniGames.pickHiddenObjectHint(null), -1);
        strictEqual(MiniGames.pickHiddenObjectHint([]), -1);

        const cards = [
            { dataset: { symbol: 'A' } },
            { dataset: { symbol: 'B' } },
            { dataset: { symbol: 'A' } },
            { dataset: { symbol: 'B' } },
        ];
        deepStrictEqual(MiniGames.getMemoryHintPair(cards), [0, 2], 'debe devolver la primera pareja');
        deepStrictEqual(MiniGames.getMemoryHintPair([
            { dataset: { symbol: 'A' } }, { dataset: { symbol: 'B' } }, { dataset: { symbol: 'C' } }
        ]), [], 'sin parejas devuelve array vacío');
        deepStrictEqual(MiniGames.getMemoryHintPair([null, {}, { dataset: {} }]), []);
        deepStrictEqual(MiniGames.getMemoryHintPair(null), []);
    });

    test('Lluc: initHiddenObject resalta 1 objeto e initMemory revela brevemente 1 pareja', () => {
        engine.selectCharacter('lluc');

        const objects = [
            { id: 'concha', name: 'Concha', icon: '🐚', x: 10, y: 20 },
            { id: 'llave', name: 'Llave', icon: '🔑', x: 40, y: 60 },
            { id: 'estrella', name: 'Estrella', icon: '⭐', x: 70, y: 30 },
        ];
        const itemEls = objects.map(obj => {
            const el = makeFakeElement();
            el.dataset.id = obj.id;
            return el;
        });
        const scene = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.hidden-object-item' ? itemEls : [])
        });

        const symbols = ['A', 'B', 'A', 'B'];
        const cardEls = symbols.map(symbol => {
            const el = makeFakeElement();
            el.dataset.symbol = symbol;
            return el;
        });
        const grid = makeFakeElement({
            querySelectorAll: (sel) => (sel === '.memory-card' ? cardEls : [])
        });

        const restore = installFakeDom({
            ids: {
                'hidden-object-scene': scene,
                'hidden-object-found': makeFakeElement(),
                'memory-grid': grid,
                'memory-moves': makeFakeElement(),
                'memory-pairs': makeFakeElement(),
            }
        });

        try {
            // --- Búsqueda de objetos ---
            MiniGames.init('hiddenObject', { objects },
                { id: 'casco-hidden', type: 'hiddenObject' }, () => {});
            strictEqual(MiniGames.activePassiveBonus?.character?.id, 'lluc');

            const highlighted = itemEls
                .map((el, i) => (el.classList.contains('ability-hint') ? i : -1))
                .filter(i => i >= 0);
            strictEqual(highlighted.length, 1, 'debe resaltarse exactamente 1 objeto al iniciar');
            const highlightedId = itemEls[highlighted[0]].dataset.id;
            ok(objects.some(obj => obj.id === highlightedId));

            // --- Memoria ---
            MiniGames.init('memory', { pairs: 2, symbols: ['A', 'B'] },
                { id: 'castell-heraldry', type: 'memory' }, () => {});
            strictEqual(MiniGames.activePassiveBonus?.character?.id, 'lluc');

            const hinted = cardEls
                .map((el, i) => (el.classList.contains('ability-hint') ? i : -1))
                .filter(i => i >= 0);
            strictEqual(hinted.length, 2, 'debe revelarse exactamente 1 pareja (2 cartas)');
            ok(hinted[0] !== hinted[1]);
            strictEqual(symbols[hinted[0]], symbols[hinted[1]], 'las dos cartas reveladas deben coincidir');
            ok(hinted.every(i => cardEls[i].classList.contains('flipped')),
                'la pareja debe mostrarse boca arriba durante la revelación');
            strictEqual(cardEls.filter(el => el.classList.contains('flipped')).length, 2,
                'solo la pareja revelada debe estar volteada');
        } finally {
            restore();
            restoreDom = null;
        }
    });

    // ----------------------------------------
    // ANA - +15 % XP Y CURIOSIDAD CULTURAL EXTRA
    // ----------------------------------------
    test('Ana: otorga +15 % de XP y añade una curiosidad cultural a la recompensa', () => {
        engine.selectCharacter('ana');

        strictEqual(engine.getXpMultiplier(), 1.15);
        const active = MiniGames.getPassiveBonusForGame('trivia');
        ok(active, 'la habilidad de Ana aplica a cualquier actividad');
        strictEqual(active.character.id, 'ana');
        strictEqual(MiniGames.getPassiveBadgeText('trivia'),
            '✨ Habilidad de Ana activa: +15 % de XP y una curiosidad cultural extra');
        strictEqual(MiniGames.getPassiveBadgeText('slider'),
            '✨ Habilidad de Ana activa: +15 % de XP y una curiosidad cultural extra');

        const activity = engine.getActivity('castell', 'castell-heraldry');
        strictEqual(activity.rewardXP, 100);

        const reward = engine.completeActivity('castell', 'castell-heraldry', { perfect: true });

        // XP: 100 base * 1.15 = 115
        strictEqual(engine.getState().player.xp, 115, 'Ana debe otorgar 115 XP por una actividad de 100');
        deepStrictEqual(reward.xpBonus, { base: 100, gained: 115, multiplier: 1.15, bonus: 15 });

        // Curiosidad cultural extra
        const castell = realGameData.locations.find(l => l.id === 'castell');
        ok(reward.bonusCuriosity, 'la recompensa debe incluir una curiosidad cultural extra');
        strictEqual(reward.bonusCuriosity.locationId, 'castell');
        ok(castell.curiosities.includes(reward.bonusCuriosity.text),
            'la curiosidad debe proceder de la localización completada');
        ok(reward.bonusCuriosity.title.toLowerCase().includes('curiosidad cultural'));

        // La recompensa devuelta es una copia: GAME_DATA no se contamina
        notStrictEqual(reward, activity.reward, 'no debe devolverse el objeto original de GAME_DATA');
        strictEqual(activity.reward.bonusCuriosity, undefined, 'GAME_DATA no debe mutarse');
        strictEqual(activity.reward.xpBonus, undefined, 'GAME_DATA no debe mutarse');

        // El progreso real sí se registra
        const state = engine.getState();
        strictEqual(state.locations.castell.activities['castell-heraldry'].completed, true);
        const storedFragments = Object.values(state.fragments);
        ok(storedFragments.length >= 1, 'la recompensa de tipo fragmento debe registrarse en el progreso');
        ok(storedFragments.every(f => !('bonusCuriosity' in f)),
            'la curiosidad extra no debe persistirse dentro del fragmento');
        ok(storedFragments.every(f => !('xpBonus' in f)),
            'el bonus de XP no debe persistirse dentro del fragmento');
    });

    test('Ana: redondea el XP de forma segura y solo bonifica cuando ella está activa', () => {
        engine.selectCharacter('ana');

        // Segunda actividad del castillo: 75 XP * 1.15 = 86.25 -> 86
        const reward2 = engine.completeActivity('castell', 'castell-trivia', { correct: 4, total: 4 });
        strictEqual(engine.getState().player.xp, 86, '75 * 1.15 redondeado a 86');
        deepStrictEqual(reward2.xpBonus, { base: 75, gained: 86, multiplier: 1.15, bonus: 11 });
        ok(reward2.bonusCuriosity, 'cada actividad completada añade curiosidad cultural');

        // La curiosidad rota entre las curiosidades de la localización
        const castell = realGameData.locations.find(l => l.id === 'castell');
        ok(castell.curiosities.includes(reward2.bonusCuriosity.text));

        // Con otro personaje (Marina) no hay bonus de XP ni curiosidad extra
        resetEngine();
        engine.selectCharacter('marina');
        const marinaReward = engine.completeActivity('castell', 'castell-heraldry', {});
        strictEqual(engine.getState().player.xp, 100, 'Marina no tiene bonus de XP');
        deepStrictEqual(marinaReward.xpBonus, { base: 100, gained: 100, multiplier: 1, bonus: 0 });
        strictEqual(marinaReward.bonusCuriosity, undefined, 'Marina no añade curiosidad cultural');

        // Sin personaje tampoco
        resetEngine();
        const plainReward = engine.completeActivity('castell', 'castell-heraldry', {});
        strictEqual(engine.getState().player.xp, 100);
        deepStrictEqual(plainReward.xpBonus, { base: 100, gained: 100, multiplier: 1, bonus: 0 });
        strictEqual(plainReward.bonusCuriosity, undefined);
    });

    test('Ana: usa una curiosidad cultural de reserva si la localización no tiene curiosidades', () => {
        engine.selectCharacter('ana');
        global.GAME_DATA.locations.find(l => l.id === 'castell').curiosities = [];

        const reward = engine.completeActivity('castell', 'castell-heraldry', {});
        ok(reward.bonusCuriosity, 'debe añadir una curiosidad aunque la localización no tenga');
        ok(typeof reward.bonusCuriosity.text === 'string' && reward.bonusCuriosity.text.length > 20);
        ok(reward.bonusCuriosity.text.includes('Torredembarra'));
        strictEqual(reward.bonusCuriosity.locationId, 'castell');
        ok(reward.bonusCuriosity.title.toLowerCase().includes('curiosidad cultural'));
    });

    // ----------------------------------------
    // POL - SLIDER / SEQUENCE (margen extra y secuencia más lenta)
    // ----------------------------------------
    test('Pol: amplía 15 s el margen de "perfecto" en el puzzle deslizante', () => {
        engine.selectCharacter('pol');

        ok(MiniGames.getPassiveBonusForGame('slider'));
        ok(MiniGames.getPassiveBonusForGame('sequence'));
        strictEqual(MiniGames.getPassiveBonusForGame('trivia'), null, 'Pol no aplica a trivia');
        strictEqual(MiniGames.getPassiveBonusForGame('hiddenObject'), null, 'Pol no aplica a hidden-object');
        strictEqual(MiniGames.getPassiveBadgeText('slider'),
            '✨ Habilidad de Pol activa: +15 s de margen para el reto perfecto');

        const effects = MiniGames.getPassiveBonusForGame('slider').effects;
        strictEqual(MiniGames.getSliderPerfectTimeMs(), 60000, 'valor base sin habilidad');
        strictEqual(MiniGames.getSliderPerfectTimeMs(effects), 75000, 'Pol amplía el margen a 75 s');
        strictEqual(MiniGames.getSliderPerfectTimeMs({ sliderPerfectTimeBonusMs: -500 }), 60000,
            'un bonus inválido no reduce el margen base');
        strictEqual(MiniGames.getSliderPerfectTimeMs({ sliderPerfectTimeBonusMs: 'mucho' }), 60000);

        // 65 s: sin habilidad no es perfecto, con Pol sí
        deepStrictEqual(MiniGames.buildSliderResult({ moves: 18, timeMs: 65000 }),
            { moves: 18, time: 65000, perfect: false, perfectTimeMs: 60000 });
        deepStrictEqual(MiniGames.buildSliderResult({ moves: 18, timeMs: 65000 }, effects),
            { moves: 18, time: 65000, perfect: true, perfectTimeMs: 75000 });

        // 76 s: con Pol ya no es perfecto
        deepStrictEqual(MiniGames.buildSliderResult({ moves: 18, timeMs: 76000 }, effects),
            { moves: 18, time: 76000, perfect: false, perfectTimeMs: 75000 });

        // Límite exacto: 75000 ms no es estrictamente menor que el umbral
        strictEqual(MiniGames.buildSliderResult({ moves: 1, timeMs: 75000 }, effects).perfect, false);
        strictEqual(MiniGames.buildSliderResult({ moves: 1, timeMs: 74999 }, effects).perfect, true);
    });

    test('Pol: ralentiza un 25 % la reproducción de la secuencia', () => {
        engine.selectCharacter('pol');
        strictEqual(MiniGames.getPassiveBadgeText('sequence'),
            '✨ Habilidad de Pol activa: secuencia un 25 % más lenta');

        const effects = MiniGames.getPassiveBonusForGame('sequence').effects;

        // Valores base sin habilidad
        deepStrictEqual(MiniGames.getSequenceTiming({ showTime: 700, gapTime: 250 }),
            { showTime: 700, gapTime: 250, showTimeMultiplier: 1 });

        // Con Pol: 700 * 1.25 = 875 ms por paso; 250 * 1.25 = 312.5 -> 313 ms de pausa
        deepStrictEqual(MiniGames.getSequenceTiming({ showTime: 700, gapTime: 250 }, effects),
            { showTime: 875, gapTime: 313, showTimeMultiplier: 1.25 });

        // Funciona con configuraciones de dificultad personalizadas
        deepStrictEqual(MiniGames.getSequenceTiming({ showTime: 500, gapTime: 200 }, effects),
            { showTime: 625, gapTime: 250, showTimeMultiplier: 1.25 });

        // Sin config o con valores inválidos usa los valores base del juego
        deepStrictEqual(MiniGames.getSequenceTiming({}, effects),
            { showTime: 875, gapTime: 313, showTimeMultiplier: 1.25 });
        deepStrictEqual(MiniGames.getSequenceTiming({ showTime: 700, gapTime: 250 }, { sequenceShowTimeMultiplier: -1 }),
            { showTime: 700, gapTime: 250, showTimeMultiplier: 1 });
        deepStrictEqual(MiniGames.getSequenceTiming({ showTime: 700, gapTime: 250 }, { sequenceShowTimeMultiplier: 'lento' }),
            { showTime: 700, gapTime: 250, showTimeMultiplier: 1 });
    });
});

// ========================================
// 4. INTEGRACIÓN EN LA UI
// ========================================
describe('Fase 4A - Integración en la UI: tarjetas, insignia y recompensas', () => {
    beforeEach(() => {
        installRealCharacters();
        resetEngine();
        resetMiniGames();
    });

    afterEach(() => {
        if (restoreDom) {
            restoreDom();
            restoreDom = null;
        }
        resetMiniGames();
    });

    test('renderCharacterSelection muestra especialidad, habilidad y descripción de los 4 personajes', () => {
        const container = { innerHTML: '', querySelectorAll: () => [] };
        UIController.prototype.renderCharacterSelection.call({
            startElements: { charactersContainer: container }
        });

        const html = container.innerHTML;
        for (const character of realCharacters) {
            ok(html.includes(`data-character-id="${character.id}"`), `debe renderizar a ${character.name}`);
            ok(html.includes(character.name));
            ok(html.includes(character.specialtyLabel), 'debe mostrar la especialidad temática');
            ok(html.includes(character.passiveBonus.name), 'debe mostrar el nombre de la habilidad');
            ok(html.includes(character.passiveBonus.description),
                'debe mostrar la descripción de la habilidad en la tarjeta');
            ok(html.includes(character.description), 'debe mostrar la descripción visible del personaje');
        }
        ok(html.includes('character-card'));
        ok(html.includes('character-desc'));
        ok(html.includes('character-ability'));
        ok(html.includes('aria-label="Seleccionar Marina.'));
    });

    test('launchMiniGame inserta la insignia de habilidad activa en la cabecera del mini-juego', () => {
        const activity = engine.getActivity('castell', 'castell-trivia');
        ok(activity, 'la actividad de trivia del castillo debe existir');

        const originalInit = MiniGames.init;
        MiniGames.init = () => {};

        try {
            // --- Con Marina seleccionada ---
            engine.selectCharacter('marina');
            const ui = makeFakeUi();
            ui.launchMiniGame('castell', 'castell-trivia', activity, activity.config);

            strictEqual(ui.modalHtml.length, 1);
            let html = ui.modalHtml[0];
            ok(html.includes('class="ability-badge"'), 'debe incluir la insignia en la cabecera');
            ok(html.includes('Habilidad de Marina activa: 1 opción descartada por pregunta'));
            ok(html.includes('aria-live="polite"'));
            ok(html.includes('title="Descarta automáticamente 1 opción incorrecta'),
                'la insignia debe explicar la habilidad en el tooltip');
            ok(html.includes('mini-game-title'), 'la insignia va dentro del bloque de título');

            // --- Con Pol seleccionado en un slider ---
            const sliderActivity = engine.getActivity('iglesia', 'iglesia-architecture');
            engine.selectCharacter('pol');
            const sliderUi = makeFakeUi();
            sliderUi.launchMiniGame('iglesia', 'iglesia-architecture', sliderActivity, sliderActivity.config);
            html = sliderUi.modalHtml[0];
            ok(html.includes('Habilidad de Pol activa: +15 s de margen para el reto perfecto'));

            // --- Sin personaje seleccionado: no hay insignia ni errores ---
            resetEngine();
            const plainUi = makeFakeUi();
            plainUi.launchMiniGame('castell', 'castell-trivia', activity, activity.config);
            html = plainUi.modalHtml[0];
            ok(html.includes('mini-game-header'));
            ok(html.includes('trivia-game'));
            ok(!html.includes('ability-badge'), 'sin personaje no debe mostrarse insignia de habilidad');
            ok(!html.includes('Habilidad de'));
        } finally {
            MiniGames.init = originalInit;
        }
    });

    test('showCompletionModal muestra el XP extra y la curiosidad cultural de Ana', () => {
        engine.selectCharacter('ana');
        const reward = engine.completeActivity('castell', 'castell-heraldry', { perfect: true });

        const ui = makeFakeUi();
        ui.showCompletionModal('castell', 'castell-heraldry', reward);
        strictEqual(ui.modalHtml.length, 1);
        const html = ui.modalHtml[0];

        ok(html.includes('completion-xp-bonus'), 'debe mostrar el bloque de XP extra');
        ok(html.includes('+115 XP'));
        ok(html.includes('base 100 + 15 extra'));
        ok(html.includes('bonus-curiosity'), 'debe mostrar la curiosidad cultural extra');
        ok(html.includes('Curiosidad cultural extra'));
        ok(html.includes(reward.bonusCuriosity.text), 'debe incluir el texto de la curiosidad');

        // Sin bonificaciones (p. ej. Marina) no se muestran esos bloques
        resetEngine();
        engine.selectCharacter('marina');
        const plainReward = engine.completeActivity('castell', 'castell-heraldry', {});
        const plainUi = makeFakeUi();
        plainUi.showCompletionModal('castell', 'castell-heraldry', plainReward);
        const plainHtml = plainUi.modalHtml[0];
        ok(plainHtml.includes('¡Actividad Completada!'));
        ok(!plainHtml.includes('completion-xp-bonus'));
        ok(!plainHtml.includes('bonus-curiosity'));
    });
});

// ========================================
// 5. FASE 4B - REGISTRO EXTENSIBLE DE MINI-JUEGOS
// ========================================
describe('Fase 4B - Registro extensible de mini-juegos (Open/Closed)', () => {
    const createdKeys = [];
    const createdAliases = [];

    beforeEach(() => {
        installRealCharacters();
        resetEngine();
        resetMiniGames();
    });

    afterEach(() => {
        while (createdKeys.length) delete MiniGames.registry[createdKeys.pop()];
        while (createdAliases.length) delete MiniGames.typeAliases[createdAliases.pop()];
        if (restoreDom) {
            restoreDom();
            restoreDom = null;
        }
        resetMiniGames();
    });

    test('los 5 mini-juegos base están registrados, con alias hidden-object y dificultad declarada', () => {
        const types = MiniGames.getRegisteredTypes();
        deepStrictEqual([...types].sort(), ['hiddenObject', 'memory', 'sequence', 'slider', 'trivia']);

        for (const type of ['memory', 'trivia', 'hiddenObject', 'slider', 'sequence']) {
            strictEqual(MiniGames.has(type), true, `${type} debe estar registrado`);
            ok(typeof MiniGames.getDefinition(type)?.render === 'function');
            ok(typeof MiniGames.getDefinition(type)?.init === 'function');
            ok(typeof MiniGames.getDefinition(type)?.labelKey === 'string');
        }

        strictEqual(MiniGames.has('hidden-object'), true, 'el alias hidden-object debe estar registrado');
        strictEqual(MiniGames.normalizeType('hidden-object'), 'hiddenObject');
        strictEqual(MiniGames.has('no-existe'), false);

        // render() despacha a través del registro (alias == canónico)
        const config = { objects: [{ id: 'a', name: 'Concha', icon: '🐚', x: 10, y: 20 }] };
        const viaAlias = MiniGames.render('hidden-object', config);
        const viaCanonical = MiniGames.render('hiddenObject', config);
        strictEqual(viaAlias, viaCanonical);
        ok(viaCanonical.includes('hidden-object-scene'));

        // La UI puede saber si un mini-juego requiere selector de dificultad sin mirar el tipo
        strictEqual(MiniGames.getDifficultyKey('sequence'), 'sequence');
        strictEqual(MiniGames.getDifficultyKey('trivia'), null);
        strictEqual(MiniGames.getDifficultyKey('hidden-object'), null);
    });

    test('MiniGames.register añade un 6º mini-juego en runtime y render/init lo usan sin tocar el controlador', () => {
        const calls = [];
        const definition = {
            labelKey: 'minigame.custom',
            instructionKey: 'tts.minigame.generic',
            difficulty: 'custom-difficulty',
            aliases: ['custom-alias'],
            render(config) { return `<div class="custom-game">${config?.label || ''}</div>`; },
            init(config, callback, activity) {
                calls.push({ config, callback, activity });
            }
        };

        strictEqual(MiniGames.register('custom', definition), true);
        createdKeys.push('custom');
        createdAliases.push('custom-alias');

        strictEqual(MiniGames.has('custom'), true);
        strictEqual(MiniGames.has('custom-alias'), true, 'los alias declarados deben resolverse');
        strictEqual(MiniGames.normalizeType('custom-alias'), 'custom');
        strictEqual(MiniGames.getDifficultyKey('custom'), 'custom-difficulty');
        ok(MiniGames.getRegisteredTypes().includes('custom'));

        strictEqual(MiniGames.render('custom', { label: 'Reto' }), '<div class="custom-game">Reto</div>');
        strictEqual(MiniGames.render('custom-alias', { label: 'Alias' }), '<div class="custom-game">Alias</div>');

        const activity = { id: 'custom-act', type: 'custom' };
        let received = null;
        const result = MiniGames.init('custom', { a: 1 }, activity, (r) => { received = r; });
        strictEqual(result, true);
        strictEqual(MiniGames.currentGame, 'custom');
        strictEqual(calls.length, 1);
        deepStrictEqual(calls[0].config, { a: 1 });
        deepStrictEqual(calls[0].activity, activity);
        ok(typeof calls[0].callback === 'function');
        calls[0].callback('ok');
        strictEqual(received, 'ok');

        // El alias también enruta init al tipo canónico
        MiniGames.init('custom-alias', { b: 2 }, activity, () => {});
        strictEqual(calls.length, 2);
        strictEqual(MiniGames.currentGame, 'custom');

        // Registros inválidos se rechazan sin lanzar errores
        strictEqual(MiniGames.register('roto', { render: () => '' }), false);
        strictEqual(MiniGames.register('roto', { init: () => {} }), false);
        strictEqual(MiniGames.register('', definition), false);
        strictEqual(MiniGames.register('roto', null), false);
        strictEqual(MiniGames.has('roto'), false);

        // Tipo no registrado: render seguro e init no-op
        strictEqual(MiniGames.has('desconocido'), false);
        strictEqual(MiniGames.render('desconocido', {}), '<p>Mini-juego no disponible</p>');
        strictEqual(MiniGames.init('desconocido', {}, {}, () => {}), false);
        strictEqual(MiniGames.getDifficultyKey('desconocido'), null);
    });

    test('startMiniGame delega en el registro: rechaza no registrados, pide dificultad según el registro y lanza el 6º juego', () => {
        // --- Tipo no registrado: aviso y no se inicia nada ---
        const toasts = [];
        let started = 0;
        let launched = 0;
        let selectorCalls = 0;
        const ui = makeFakeUi({
            engine: {
                getActivity: () => ({ id: 'x', type: 'no-existe', config: {} }),
                startActivity: () => { started++; }
            },
            showToast: (msg, type, icon) => toasts.push({ msg, type, icon }),
            launchMiniGame: () => { launched++; },
            showDifficultySelector: () => { selectorCalls++; }
        });
        ui.startMiniGame('castell', 'x');
        strictEqual(started, 0, 'un mini-juego no registrado no debe iniciar la actividad');
        strictEqual(launched, 0);
        strictEqual(selectorCalls, 0);
        strictEqual(toasts.length, 1);
        strictEqual(toasts[0].msg, 'Mini-juego no disponible');

        // --- sequence: el registro declara difficulty='sequence' y la UI muestra el selector ---
        resetEngine();
        const selectorArgs = [];
        const realUi = makeFakeUi({
            showDifficultySelector: (...args) => selectorArgs.push(args),
            launchMiniGame: () => { launched++; }
        });
        realUi.startMiniGame('iglesia', 'iglesia-bell');
        strictEqual(selectorArgs.length, 1, 'sequence debe abrir el selector de dificultad');
        strictEqual(selectorArgs[0][0], 'iglesia');
        strictEqual(selectorArgs[0][1], 'iglesia-bell');
        strictEqual(selectorArgs[0][2].type, 'sequence');
        strictEqual(selectorArgs[0][3], 'sequence', 'la clave de dificultad sale del registro');
        strictEqual(engine.getState().session.currentActivity, 'iglesia-bell');

        // --- trivia (sin dificultad) se lanza directamente ---
        resetEngine();
        const launchedArgs = [];
        const triviaUi = makeFakeUi({
            launchMiniGame: (...args) => launchedArgs.push(args),
            showDifficultySelector: () => { selectorCalls++; }
        });
        triviaUi.startMiniGame('castell', 'castell-trivia');
        strictEqual(launchedArgs.length, 1);
        strictEqual(launchedArgs[0][2].type, 'trivia');
        strictEqual(selectorCalls, 0);

        // --- Un 6º mini-juego registrado se lanza sin cambios en ui-controller ---
        strictEqual(MiniGames.register('custom-ui', {
            labelKey: 'custom.label',
            render: (config) => `<div class="custom-ui-game">${config.value}</div>`,
            init: (config, callback) => { /* no-op */ }
        }), true);
        createdKeys.push('custom-ui');

        const customActivity = {
            id: 'custom-act', type: 'custom-ui', title: 'Reto Custom', icon: '🧩',
            description: 'Prueba', config: { value: 'listo' }
        };
        const customLaunches = [];
        const customUi = makeFakeUi({
            engine: {
                getActivity: () => customActivity,
                startActivity: () => { started++; }
            },
            launchMiniGame: (...args) => customLaunches.push(args)
        });
        customUi.startMiniGame('castell', 'custom-act');
        strictEqual(customLaunches.length, 1);
        strictEqual(customLaunches[0][2], customActivity);
        deepStrictEqual(customLaunches[0][3], { value: 'listo' });

        // --- showDifficultySelector usa la configuración de dificultad recibida ---
        const originalDifficulties = GAME_DATA.miniGameConfig.sequence.difficulties;
        GAME_DATA.miniGameConfig.sequence.difficulties = JSON.parse(JSON.stringify(realGameData.miniGameConfig.sequence.difficulties));
        try {
            const modalUi = makeFakeUi();
            modalUi.showDifficultySelector('iglesia', 'iglesia-bell', engine.getActivity('iglesia', 'iglesia-bell'), 'sequence');
            strictEqual(modalUi.modalHtml.length, 1);
            const html = modalUi.modalHtml[0];
            ok(html.includes('data-difficulty="facil"'));
            ok(html.includes('Fácil 🟢'));
            ok(html.includes('Elige la dificultad:'));
            ok(html.includes('Inicio: 2 campanadas'));
            ok(html.includes('Velocidad: 1200ms'));
            ok(html.includes('Rondas máx: 7'));
        } finally {
            GAME_DATA.miniGameConfig.sequence.difficulties = originalDifficulties;
        }
    });
});

// ========================================
// 6. FASE 4B - DESBLOQUEO Y PROGRESO DATA-DRIVEN
// ========================================
describe('Fase 4B - Desbloqueo y progreso data-driven desde GAME_DATA', () => {
    beforeEach(() => {
        installRealCharacters();
        resetEngine();
        resetMiniGames();
    });

    afterEach(() => {
        if (restoreDom) {
            restoreDom();
            restoreDom = null;
        }
    });

    test('las 8 localizaciones reales declaran order y unlockAfter en cadena', () => {
        strictEqual(realLocations.length, 8);
        realLocations.forEach((loc, index) => {
            strictEqual(loc.order, index + 1, `${loc.id}: order`);
            strictEqual(loc.unlockAfter, index === 0 ? null : realLocations[index - 1].id,
                `${loc.id}: unlockAfter`);
            ok(typeof loc.name_ca === 'string' && loc.name_ca.length > 0, `${loc.id}: name_ca`);
            ok(typeof loc.description_ca === 'string' && loc.description_ca.length > 0, `${loc.id}: description_ca`);
        });

        deepStrictEqual(engine.getUnlockOrder(), realLocations.map(l => l.id));
        strictEqual(engine.getNextLocationId('castell'), 'iglesia');
        strictEqual(engine.getNextLocationId('torre'), null);
        strictEqual(engine.getNextLocationId('inexistente'), null);
    });

    test('añadir una 9ª localización en GAME_DATA la desbloquea al completar la 8ª y cuenta 9 fragmentos sin tocar el motor', () => {
        const ninth = {
            id: 'nueva',
            order: 9,
            unlockAfter: 'torre',
            name: 'Nueva Localización de Prueba',
            shortName: 'Nueva',
            icon: '✨',
            unlocked: false,
            description: 'Localización añadida solo en datos.',
            history: 'Historia de prueba.',
            curiosities: ['Curiosidad de prueba'],
            activities: [
                {
                    id: 'nueva-reto',
                    type: 'trivia',
                    title: 'Reto Nuevo',
                    description: 'Actividad de prueba',
                    icon: '❓',
                    reward: { type: 'fragment', fragmentId: 'nueva', name: 'Fragmento Nuevo', icon: '✨', description: 'Nuevo' },
                    rewardXP: 50,
                    config: { questions: [] }
                }
            ],
            fragment: { id: 'nueva', name: 'Fragmento Nuevo', icon: '✨', description: 'Nuevo' }
        };
        global.GAME_DATA.locations.push(ninth);
        resetEngine();

        strictEqual(engine.getTotalFragments(), 9, 'el total de fragmentos se calcula desde GAME_DATA.locations');
        strictEqual(engine.getNextLocationId('torre'), 'nueva');
        strictEqual(engine.getNextLocationId('nueva'), null);
        deepStrictEqual(engine.getUnlockOrder(), [...realLocations.map(l => l.id), 'nueva']);
        strictEqual(engine.isLocationUnlocked('nueva'), false);

        // Recorrer la cadena completa: cada localización debe estar desbloqueada
        // al llegar a ella y completarla desbloquea la siguiente.
        for (const loc of realLocations) {
            strictEqual(engine.isLocationUnlocked(loc.id), true, `${loc.id} debe estar desbloqueada en su turno`);
            for (const activity of loc.activities) {
                engine.completeActivity(loc.id, activity.id, {});
            }
            strictEqual(engine.isLocationCompleted(loc.id), true, `${loc.id} debe quedar completada`);
        }

        strictEqual(engine.isLocationUnlocked('nueva'), true,
            'completar la 8ª localización (torre) debe desbloquear la 9ª automáticamente');
        strictEqual(engine.getFragmentsCount(), 8);

        engine.completeActivity('nueva', 'nueva-reto', {});
        strictEqual(engine.isLocationCompleted('nueva'), true);
        strictEqual(engine.getFragmentsCount(), 9);
        strictEqual(engine.hasAllFragments(), true, 'hasAllFragments usa el total dinámico (9)');
        strictEqual(engine.getTotalFragments(), 9);

        const progress = engine.getGameProgress();
        strictEqual(progress.fragments.total, 9);
        strictEqual(progress.fragments.collected, 9);
        strictEqual(progress.fragments.percent, 100);
        strictEqual(progress.locations.total, 9);
        strictEqual(progress.locations.completed, 9);
        strictEqual(progress.locations.percent, 100);
    });

    test('fallback seguro sin order/unlockAfter ni fragmentos: usa orden del array y config.totalFragments', () => {
        // Fixture de setup.js: 8 localizaciones sin order/unlockAfter (array order)
        global.GAME_DATA.locations = JSON.parse(JSON.stringify(fixtureLocations));
        if (restoreDom) { restoreDom(); restoreDom = null; }
        resetEngine();

        deepStrictEqual(engine.getUnlockOrder(), fixtureLocations.map(l => l.id),
            'sin metadatos de orden se usa el orden del array');
        strictEqual(engine.getNextLocationId('castell'), 'iglesia');
        strictEqual(engine.getTotalFragments(), 8,
            'el total se calcula contando fragmentos de las localizaciones (no el config.totalFragments=7 del fixture)');

        // Sin order definido, completar la primera desbloquea la siguiente por orden de array
        engine.completeActivity('castell', 'castell-heraldry', {});
        strictEqual(engine.isLocationCompleted('castell'), true);
        strictEqual(engine.isLocationUnlocked('iglesia'), true,
            'completar castell desbloquea iglesia (siguiente en el array)');

        // Sin fragmentos en localizaciones/actividades: fallback a config.totalFragments
        global.GAME_DATA.locations = fixtureLocations.map(loc => ({
            ...JSON.parse(JSON.stringify(loc)),
            fragment: undefined,
            activities: (loc.activities || []).map(activity => ({
                ...JSON.parse(JSON.stringify(activity)),
                reward: { ...JSON.parse(JSON.stringify(activity.reward)), type: 'item' }
            }))
        }));
        resetEngine();
        strictEqual(engine.getTotalFragments(), 7, 'sin fragmentos usa config.totalFragments');

        const originalTotal = global.GAME_DATA.config.totalFragments;
        delete global.GAME_DATA.config.totalFragments;
        try {
            strictEqual(engine.getTotalFragments(), 8, 'último fallback seguro: 8');
        } finally {
            global.GAME_DATA.config.totalFragments = originalTotal;
        }

        // Datos ausentes o vacíos: no lanza errores
        global.GAME_DATA.locations = [];
        resetEngine();
        deepStrictEqual(engine.getUnlockOrder(), []);
        strictEqual(engine.getNextLocationId('castell'), null);
        strictEqual(engine.getTotalFragments(), 7);
        global.GAME_DATA.locations = fixtureLocations;
    });
});

// ========================================
// 7. FASE 4B - I18N ES / CA
// ========================================
describe('Fase 4B - Capa bilingüe ES / CA', () => {
    let previousDocumentElement;

    beforeEach(() => {
        previousDocumentElement = document.documentElement;
        document.documentElement = { lang: 'es' };
        installRealCharacters();
        resetEngine();
        resetMiniGames();
        setCurrentLanguage('es');
    });

    afterEach(() => {
        setCurrentLanguage('es');
        if (previousDocumentElement === undefined) delete document.documentElement;
        else document.documentElement = previousDocumentElement;
        if (restoreDom) {
            restoreDom();
            restoreDom = null;
        }
        global.GAME_DATA.characters = fixtureCharacters;
        global.GAME_DATA.locations = fixtureLocations;
    });

    test('t() traduce ES<->CA, interpola variables y hace fallback a español si falta la clave catalana', () => {
        strictEqual(getCurrentLanguage(), 'es');
        strictEqual(t('settings.title'), '⚙️ Ajustes');
        strictEqual(t('footer.hintProgress', { count: 3, total: 8 }),
            '🔑 Tienes 3/8 fragmentos. Sigue explorando para completar la Llave Maestra.');

        setCurrentLanguage('ca');
        strictEqual(getCurrentLanguage(), 'ca');
        strictEqual(document.documentElement.lang, 'ca', 'setCurrentLanguage sincroniza <html lang>');
        strictEqual(t('settings.title'), '⚙️ Configuració');
        strictEqual(t('footer.hintProgress', { count: 3, total: 8 }),
            '🔑 Tens 3/8 fragments. Segueix explorant per completar la Clau Mestra.');
        strictEqual(t('start.startButton'), 'Començar Aventura');

        // Fallback CA -> ES cuando falta la clave en catalán
        strictEqual(Object.prototype.hasOwnProperty.call(I18N.ca, 'legacy.onlySpanish'), false);
        strictEqual(t('legacy.onlySpanish'), 'Texto disponible solo en español');

        // Clave inexistente: fallback manual o la propia clave
        strictEqual(t('clave.inexistente', null, 'Fallback manual'), 'Fallback manual');
        strictEqual(t('clave.inexistente'), 'clave.inexistente');
        strictEqual(t(''), '');

        // Normalización de idioma y código BCP-47 para TTS
        strictEqual(normalizeLanguage('ca-ES'), 'ca');
        strictEqual(normalizeLanguage('ca_ES'), 'ca');
        strictEqual(normalizeLanguage('es-ES'), 'es');
        strictEqual(normalizeLanguage('fr'), 'es');
        strictEqual(normalizeLanguage(null), 'es');
        strictEqual(languageToTtsLang('es'), 'es-ES');
        strictEqual(languageToTtsLang('ca'), 'ca-ES');
        strictEqual(languageToTtsLang('ca-ES'), 'ca-ES');
        strictEqual(languageToTtsLang('desconocido'), 'es-ES');

        // Paridad de claves: todo el diccionario ES (salvo la clave de prueba) está en CA
        const missingInCa = Object.keys(I18N.es).filter(k => k !== 'legacy.onlySpanish' && I18N.ca[k] === undefined);
        deepStrictEqual(missingInCa, [], 'faltan claves catalanas en I18N');

        setCurrentLanguage('ca-ES');
        strictEqual(getCurrentLanguage(), 'ca');
    });

    test('localizedField elige el campo _ca, cae al español y devuelve el fallback indicado', () => {
        const obj = { name: 'Castillo', name_ca: 'Castell', description_ca: 'Descripció' };

        setCurrentLanguage('ca');
        strictEqual(localizedField(obj, 'name'), 'Castell');
        strictEqual(localizedField(obj, 'description'), 'Descripció');
        strictEqual(localizedField(obj, 'shortName', 'Por defecto'), 'Por defecto',
            'sin campo localizado ni base usa el fallback');

        setCurrentLanguage('es');
        strictEqual(localizedField(obj, 'name'), 'Castillo');
        strictEqual(localizedField(obj, 'description', 'Sin descripción'), 'Sin descripción');

        // Datos reales de game-data.js
        const castell = realLocations.find(l => l.id === 'castell');
        setCurrentLanguage('ca');
        strictEqual(localizedField(castell, 'name'), 'Castell de Torredembarra');
        ok(localizedField(castell, 'description').includes('segle XVI'));
        strictEqual(localizedField(castell, 'shortName'), 'Castell');
        setCurrentLanguage('es');
        strictEqual(localizedField(castell, 'name'), 'Castillo de Torredembarra');

        // Objetos ausentes o campos vacíos no rompen
        strictEqual(localizedField(null, 'name', 'x'), 'x');
        strictEqual(localizedField({ name_ca: '' }, 'name', 'x'), 'x');
    });

    test('TTSService.setLanguage sincroniza config.lang y elige la voz automática del idioma sin pisar la voz fijada', () => {
        const tts = global.window.tts;
        ok(tts, 'tts-service.js debe exponer window.tts');
        const original = {
            voices: tts.voices,
            voiceId: tts.voiceId,
            voice: tts.voice,
            lang: tts.config.lang
        };

        try {
            tts.voices = [
                { name: 'Mónica', lang: 'es-ES', voiceURI: 'es-monica', localService: true },
                { name: 'Joana', lang: 'ca-ES', voiceURI: 'ca-joana', localService: true }
            ];
            tts.voiceId = null;
            tts.setVoice(null);

            strictEqual(tts.setLanguage('ca'), 'ca-ES');
            strictEqual(tts.config.lang, 'ca-ES');
            strictEqual(tts.voice?.voiceURI, 'ca-joana', 'en modo automático elige la voz catalana');

            strictEqual(tts.setLanguage('es'), 'es-ES');
            strictEqual(tts.config.lang, 'es-ES');
            strictEqual(tts.voice?.voiceURI, 'es-monica');

            strictEqual(tts.setLanguage('ca-ES'), 'ca-ES');
            strictEqual(tts.config.lang, 'ca-ES');
            strictEqual(tts.setLanguage('ca_ES'), 'ca-ES');

            // Idioma desconocido: cae a español
            strictEqual(tts.setLanguage('fr'), 'es-ES');
            strictEqual(tts.config.lang, 'es-ES');

            // Con una voz fijada por el usuario no se cambia la voz, solo el idioma
            tts.setVoice('es-monica');
            strictEqual(tts.voiceId, 'es-monica');
            strictEqual(tts.setLanguage('ca'), 'ca-ES');
            strictEqual(tts.config.lang, 'ca-ES');
            strictEqual(tts.voiceId, 'es-monica');
            strictEqual(tts.voice?.voiceURI, 'es-monica');
        } finally {
            tts.voices = original.voices;
            tts.voiceId = original.voiceId;
            tts.voice = original.voice;
            tts.setConfig({ lang: original.lang });
        }
    });

    test('changeLanguage actualiza estado, <html lang>, TTS, textos data-i18n y vuelve a renderizar', () => {
        const settingsTitleNode = {
            textContent: '',
            getAttribute: (name) => (name === 'data-i18n' ? 'settings.title' : null)
        };
        const legendNode = {
            textContent: '',
            getAttribute: (name) => (name === 'data-i18n' ? 'map.legendCompleted' : null)
        };
        const ariaNode = {
            attrs: {},
            getAttribute(name) { return name === 'data-i18n-aria-label' ? 'settings.languageAria' : null; },
            setAttribute(name, value) { this.attrs[name] = String(value); }
        };
        const titleNode = {
            attrs: {},
            getAttribute(name) { return name === 'data-i18n-title' ? 'header.settingsTitle' : null; },
            setAttribute(name, value) { this.attrs[name] = String(value); }
        };

        const restore = installFakeDom({
            selectors: {
                '[data-i18n]': [settingsTitleNode, legendNode],
                '[data-i18n-aria-label]': [ariaNode],
                '[data-i18n-title]': [titleNode]
            }
        });

        const originalTts = global.window.tts;
        const ttsCalls = [];
        global.window.tts = { setLanguage: (lang) => { ttsCalls.push(lang); } };

        try {
            let renderCalls = 0;
            const ui = makeFakeUi({
                voiceElements: {},
                views: { location: { classList: { contains: () => false } } },
                render: () => { renderCalls++; }
            });

            strictEqual(ui.changeLanguage('ca'), 'ca');
            strictEqual(engine.getState().settings.language, 'ca', 'el idioma se persiste en settings.language');
            strictEqual(getCurrentLanguage(), 'ca');
            strictEqual(document.documentElement.lang, 'ca');
            deepStrictEqual(ttsCalls, ['ca-ES'], 'el narrador se sincroniza con ca-ES');
            strictEqual(renderCalls, 1, 'se vuelve a renderizar la interfaz');
            strictEqual(settingsTitleNode.textContent, '⚙️ Configuració');
            strictEqual(legendNode.textContent, 'Completat');
            strictEqual(ariaNode.attrs['aria-label'], 'Seleccionar idioma de la interfície');
            strictEqual(titleNode.attrs.title, 'Configuració');
            strictEqual(document.title, "Torredembarra: L'Aventura del Guardià");

            strictEqual(ui.changeLanguage('es'), 'es');
            strictEqual(engine.getState().settings.language, 'es');
            strictEqual(document.documentElement.lang, 'es');
            deepStrictEqual(ttsCalls, ['ca-ES', 'es-ES']);
            strictEqual(settingsTitleNode.textContent, '⚙️ Ajustes');
            strictEqual(legendNode.textContent, 'Completado');
            strictEqual(ariaNode.attrs['aria-label'], 'Seleccionar idioma');
            strictEqual(titleNode.attrs.title, 'Ajustes');

            // Idioma desconocido cae a español
            strictEqual(ui.changeLanguage('fr'), 'es');
            strictEqual(engine.getState().settings.language, 'es');

            // applySettings (carga/reinicio) aplica el idioma guardado
            engine.setLanguage('ca');
            ui.applySettings();
            strictEqual(document.documentElement.lang, 'ca');
            strictEqual(getCurrentLanguage(), 'ca');
            strictEqual(ttsCalls[ttsCalls.length - 1], 'ca-ES');

            // renderSettings sincroniza el selector de idioma
            const languageSelect = makeFakeElement();
            ui.settingsElements = {
                musicToggle: makeFakeElement(),
                sfxToggle: makeFakeElement(),
                voiceToggle: makeFakeElement(),
                highContrastToggle: makeFakeElement(),
                reducedMotionToggle: makeFakeElement(),
                dyslexicFontToggle: makeFakeElement(),
                languageSelect
            };
            ui.renderSettings();
            strictEqual(languageSelect.value, 'ca');
            engine.setLanguage('es');
            ui.renderSettings();
            strictEqual(languageSelect.value, 'es');
        } finally {
            global.window.tts = originalTts;
            restore();
            restoreDom = null;
        }
    });

    test('personajes y localizaciones usan campos _ca con fallback a español', () => {
        setCurrentLanguage('ca');

        // Personajes reales + un personaje sin campos _ca para comprobar el fallback
        global.GAME_DATA.characters = JSON.parse(JSON.stringify(realCharacters));
        global.GAME_DATA.characters.push({
            id: 'nora', name: 'Nora', avatar: '🧭',
            description: 'Descripción solo en español', specialty: 'logica',
            specialtyLabel: 'Lógica', color: '#333333'
        });
        const container = { innerHTML: '', querySelectorAll: () => [] };
        UIController.prototype.renderCharacterSelection.call({
            startElements: { charactersContainer: container }
        });
        const cardsHtml = container.innerHTML;
        ok(cardsHtml.includes('Historiadora del patrimoni de Torredembarra'), 'description_ca de Marina');
        ok(cardsHtml.includes('Memòria del Patrimoni'), 'name_ca de la habilidad de Marina');
        ok(cardsHtml.includes('Història i Patrimoni'), 'specialtyLabel_ca de Marina');
        ok(cardsHtml.includes('Descarta automàticament 1 opció incorrecta'),
            'description_ca de la habilidad de Marina');
        ok(cardsHtml.includes('Descripción solo en español'), 'fallback a español si falta description_ca');
        ok(cardsHtml.includes('aria-label="Seleccionar Marina.'), 'aria-label traducido/accesible');

        // Localización real: name_ca, description_ca y UI catalana; actividades sin _ca caen a español
        const castell = realLocations.find(l => l.id === 'castell');
        global.GAME_DATA.locations = JSON.parse(JSON.stringify(realLocations));
        resetEngine();
        const content = { innerHTML: '', querySelectorAll: () => [] };
        const ui = makeFakeUi({
            locationElements: { title: makeFakeElement(), desc: makeFakeElement(), content },
            headerElements: { currentLocationName: makeFakeElement() },
            updateLocationTTSButton: () => {}
        });
        ui.renderLocation(castell);
        strictEqual(ui.locationElements.title.textContent, 'Castell de Torredembarra');
        strictEqual(ui.headerElements.currentLocationName.textContent, 'Castell de Torredembarra');
        ok(ui.locationElements.desc.textContent.includes('segle XVI'), 'description_ca');
        ok(content.innerHTML.includes('📜 Història i Curiositats'));
        ok(content.innerHTML.includes('Jugar'));
        ok(content.innerHTML.includes(castell.activities[0].title_ca),
            'el título de la actividad se localiza (title_ca)');
        ok(content.innerHTML.includes('va manar construir el 1565'),
            'history_ca se usa cuando existe');
        ok(!content.innerHTML.includes('piratas'), 'no quedan datos históricos inventados');

        // En español vuelven los textos base
        setCurrentLanguage('es');
        ui.renderLocation(castell);
        strictEqual(ui.locationElements.title.textContent, 'Castillo de Torredembarra');
        ok(ui.locationElements.desc.textContent.includes('siglo XVI'));
        ok(content.innerHTML.includes('📜 Historia y Curiosidades'));
        ok(content.innerHTML.includes('Jugar'));
    });

    test('persistencia: language por defecto es "es", valida es/ca y migra partidas antiguas', () => {
        strictEqual(engine.getInitialState().settings.language, 'es');

        resetEngine();
        strictEqual(engine.getState().settings.language, 'es');

        strictEqual(engine.setLanguage('ca-ES'), 'ca');
        strictEqual(engine.getState().settings.language, 'ca');
        strictEqual(engine.setLanguage('fr'), 'es');
        strictEqual(engine.getState().settings.language, 'es');

        // Round-trip de guardado con idioma catalán
        resetEngine();
        engine.setLanguage('ca');
        ok(engine.saveState());
        engine.state = engine.getInitialState();
        strictEqual(engine.loadState(), true);
        strictEqual(engine.getState().settings.language, 'ca');

        // isValidSave rechaza idiomas no soportados
        const validSave = JSON.parse(JSON.stringify(engine.getState()));
        strictEqual(engine.isValidSave(validSave), true);
        strictEqual(engine.isValidSave({ ...validSave, settings: { ...validSave.settings, language: 'fr' } }), false);
        strictEqual(engine.isValidSave({ ...validSave, settings: { ...validSave.settings, language: 123 } }), false);

        // Partida antigua sin idioma: se añade 'es' por defecto
        const oldSave = JSON.parse(JSON.stringify(validSave));
        delete oldSave.schemaVersion;
        delete oldSave.settings.language;
        strictEqual(engine.isValidSave(oldSave), true);
        localStorage.setItem(global.GAME_DATA.config.storageKey, JSON.stringify(oldSave));
        engine.state = engine.getInitialState();
        strictEqual(engine.loadState(), true);
        strictEqual(engine.getState().settings.language, 'es');
    });

    test('index.html y sw.js integran i18n.js (antes de ui-controller), el selector de idioma y la caché v7', () => {
        const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
        const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

        const i18nPos = html.indexOf('src="./i18n.js"');
        const controllerPos = html.indexOf('src="./ui-controller.js"');
        ok(i18nPos > -1, 'index.html debe cargar i18n.js');
        ok(controllerPos > -1 && i18nPos < controllerPos, 'i18n.js debe cargarse antes de ui-controller.js');

        ok(html.includes('id="language-select"'), 'debe existir el selector de idioma');
        ok(html.includes('value="es"') && html.includes('value="ca"'), 'opciones ES y CA');
        ok(html.includes('data-i18n="settings.title"'));

        // Todas las claves data-i18n* del HTML existen en ES y CA
        const keys = [...html.matchAll(/data-i18n(?:-aria-label|-title)?="([^"]+)"/g)].map(m => m[1]);
        ok(keys.length >= 30, 'los textos principales deben estar marcados con data-i18n');
        for (const key of keys) {
            ok(Object.prototype.hasOwnProperty.call(I18N.es, key), `falta clave ES para data-i18n: ${key}`);
            ok(Object.prototype.hasOwnProperty.call(I18N.ca, key), `falta clave CA para data-i18n: ${key}`);
        }

        ok(sw.includes("torredembarra-v8"), 'la caché debe subir a torredembarra-v8');
        ok(/['"]\.\/i18n\.js['"]/.test(sw), 'i18n.js debe estar en STATIC_ASSETS del service worker');
        ok(sw.includes("'./i18n.js'"));
        ok(sw.includes("'./portada-sant-pere.jpg'"), 'la portada real debe estar precacheada para uso offline');
    });
});
