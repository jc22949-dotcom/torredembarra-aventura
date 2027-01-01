/**
 * TORREDEMBARRA ADVENTURE - MINI-JUEGO DE SECUENCIA ("Repique de Sant Pere")
 * Verifica:
 *  - Fallar la primera secuencia NO completa el mini-juego (no llama callback).
 *  - Completar todas las rondas requeridas SÍ llama al callback de éxito.
 *  - La secuencia espera a las instrucciones TTS o al botón "¡Escuchar secuencia!".
 */

import { test, describe, afterEach } from 'node:test';
import { strictEqual, ok } from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';

import './setup.js';

global.loadClassicScript('../i18n.js', ['t', 'setCurrentLanguage', 'getCurrentLanguage']);
global.loadClassicScript('../mini-games.js', ['MiniGames']);

const MiniGames = globalThis.__test_MiniGames;
const setCurrentLanguage = globalThis.__test_setCurrentLanguage;

const realGameData = vm.runInNewContext(
    fs.readFileSync(new URL('../game-data.js', import.meta.url), 'utf8') + '\n;GAME_DATA;',
    { console }
);

// El mock de AudioContext de setup.js no implementa el encadenado de connect()
// que usa la síntesis de campanas; el audio no es objeto de estas pruebas.
MiniGames.playBellTone = () => {};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const waitFor = async (predicate, timeoutMs = 2500, label = 'condición') => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        if (predicate()) return true;
        await sleep(25);
    }
    throw new Error(`Tiempo agotado esperando: ${label}`);
};

const makeElement = (extra = {}) => {
    const classes = new Set();
    const listeners = new Map();
    const attrs = new Map();
    return {
        textContent: '',
        innerHTML: '',
        disabled: false,
        hidden: false,
        style: {},
        classList: {
            add: (...names) => names.forEach(n => classes.add(n)),
            remove: (...names) => names.forEach(n => classes.delete(n)),
            toggle: (name, force) => {
                const add = force === undefined ? !classes.has(name) : !!force;
                if (add) classes.add(name);
                else classes.delete(name);
                return add;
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
        click() {
            (listeners.get('click') || []).slice().forEach(handler => handler({ target: this }));
        },
        _classes: classes,
        ...extra,
    };
};

let restoreDom = null;
let originalRandom = null;

const installSequenceDom = (buttonCount = 5) => {
    const buttons = Array.from({ length: buttonCount }, () => makeElement());
    const statusEl = makeElement();
    const roundEl = makeElement();
    const totalEl = makeElement();
    const bestEl = makeElement();
    const startBtn = makeElement();
    const ids = {
        'sequence-status': statusEl,
        'sequence-round': roundEl,
        'sequence-total': totalEl,
        'sequence-best': bestEl,
        'sequence-start': startBtn,
    };

    const original = {
        getElementById: document.getElementById,
        querySelectorAll: document.querySelectorAll,
    };
    document.getElementById = (id) => ids[id] || makeElement();
    document.querySelectorAll = (selector) => (selector === '.sequence-btn' ? buttons : []);

    restoreDom = () => {
        document.getElementById = original.getElementById;
        document.querySelectorAll = original.querySelectorAll;
    };

    return { buttons, statusEl, roundEl, totalEl, bestEl, startBtn };
};

afterEach(() => {
    MiniGames.destroy();
    MiniGames.isDestroyed = false;
    if (restoreDom) {
        restoreDom();
        restoreDom = null;
    }
    if (originalRandom) {
        Math.random = originalRandom;
        originalRandom = null;
    }
    global.window.tts = null;
    setCurrentLanguage('es');
});

describe('Mini-juego de secuencia - condición de victoria y TTS', () => {
    test('fallar la primera secuencia NO completa el mini-juego', async () => {
        const { buttons, statusEl } = installSequenceDom();
        originalRandom = Math.random;
        Math.random = () => 0; // secuencia determinista: siempre botón 0

        let completed = 0;
        let result = null;

        MiniGames.initSequence(
            { initialLength: 1, maxRounds: 1, showTime: 1, gapTime: 1 },
            (r) => { completed++; result = r; }
        );

        // Esperar a que la primera secuencia termine de reproducirse
        await waitFor(() => !buttons[0].disabled, 2500, 'turno del jugador');

        // Pulsar un panel incorrecto (índice 1)
        buttons[1].click();

        ok(String(statusEl.textContent).includes('Fallaste'),
            'debe mostrar feedback claro de error');
        strictEqual(completed, 0, 'fallar no debe llamar al callback de éxito');

        // Esperar a que se repita la ronda: el callback sigue sin dispararse
        await waitFor(() => !buttons[0].disabled, 2500, 'repetición de la ronda');
        strictEqual(completed, 0, 'tras fallar la primera secuencia el juego no se completa');
        strictEqual(result, null, 'no debe emitirse resultado de victoria');
    });

    test('completar todas las rondas requeridas llama al callback de éxito', async () => {
        const { buttons, roundEl } = installSequenceDom();
        originalRandom = Math.random;
        Math.random = () => 0; // secuencia determinista: siempre botón 0

        let completed = 0;
        let result = null;

        MiniGames.initSequence(
            { initialLength: 1, maxRounds: 2, showTime: 1, gapTime: 1 },
            (r) => { completed++; result = r; }
        );

        // Ronda 1
        await waitFor(() => !buttons[0].disabled, 2500, 'turno ronda 1');
        buttons[0].click();

        // Esperar a la ronda 2 (tras el flash verde y la nueva reproducción)
        await waitFor(
            () => String(roundEl.textContent) === '2' && !buttons[0].disabled,
            3500,
            'turno ronda 2'
        );

        // Ronda 2 (última requerida): la secuencia tiene 2 pasos (todos 0)
        buttons[0].click();
        buttons[0].click();
        await waitFor(() => completed === 1, 2500, 'callback de victoria');

        strictEqual(completed, 1, 'debe llamar al callback exactamente una vez');
        strictEqual(result.completed, true);
        strictEqual(result.success, true);
        strictEqual(result.round, 2);
        strictEqual(result.maxRounds, 2);
    });

    test('la secuencia espera a que termine la locución de instrucciones (TTS)', async () => {
        const { buttons, statusEl } = installSequenceDom();
        originalRandom = Math.random;
        Math.random = () => 0;

        let resolveInstructions;
        const instructionsPromise = new Promise(resolve => { resolveInstructions = resolve; });
        let completed = 0;

        MiniGames.initSequence(
            { initialLength: 1, maxRounds: 1, showTime: 1, gapTime: 1 },
            () => { completed++; },
            null,
            instructionsPromise
        );

        await sleep(100);
        ok(String(statusEl.textContent).includes('Escuchar secuencia'),
            'mientras dura el TTS debe indicar que pulse el botón o espere');
        strictEqual(buttons[0].disabled, true,
            'los paneles siguen deshabilitados mientras habla el narrador');

        resolveInstructions();
        await waitFor(() => !buttons[0].disabled, 2500, 'inicio tras terminar el TTS');

        buttons[0].click();
        await waitFor(() => completed === 1, 2500, 'victoria tras completar la ronda');
        strictEqual(completed, 1);
    });

    test('el botón "¡Escuchar secuencia!" detiene el TTS y arranca la primera ronda', async () => {
        const { buttons, startBtn, statusEl } = installSequenceDom();
        originalRandom = Math.random;
        Math.random = () => 0;

        let stops = 0;
        global.window.tts = {
            stop() { stops++; },
        };

        // Promesa que no resuelve: solo el botón debe desbloquear el inicio
        const neverEndingInstructions = new Promise(() => {});
        let completed = 0;

        MiniGames.initSequence(
            { initialLength: 1, maxRounds: 1, showTime: 1, gapTime: 1 },
            () => { completed++; },
            null,
            neverEndingInstructions
        );

        await sleep(50);
        strictEqual(buttons[0].disabled, true);

        startBtn.click();
        strictEqual(stops, 1, 'debe detener la locución con window.tts.stop()');
        ok(String(statusEl.textContent).length > 0);

        await waitFor(() => !buttons[0].disabled, 2500, 'inicio tras pulsar el botón');
        buttons[0].click();
        await waitFor(() => completed === 1, 2500, 'victoria tras pulsar el botón');
        strictEqual(completed, 1);
    });

    test('game-data.js configura exactamente 7 rondas para todas las dificultades', () => {
        const difficulties = realGameData.miniGameConfig.sequence.difficulties;
        for (const key of ['facil', 'medio', 'dificil']) {
            strictEqual(difficulties[key].maxRounds, 7, `${key} debe requerir 7 rondas`);
        }
        const iglesia = realGameData.locations.find(l => l.id === 'iglesia');
        const bell = iglesia.activities.find(a => a.id === 'iglesia-bell');
        strictEqual(bell.config.maxRounds, 7, 'la actividad iglesia-bell declara maxRounds: 7');
    });

    test('renderSequence muestra el progreso Ronda 1 / 7 en español y catalán', () => {
        setCurrentLanguage('es');
        let html = MiniGames.renderSequence({ maxRounds: 7 });
        ok(html.includes('id="sequence-round">1</span> / <span id="sequence-total">7</span>'),
            'ES debe mostrar Ronda 1 / 7');
        ok(html.includes('Ronda'));
        ok(html.includes('¡Escuchar secuencia!'));

        setCurrentLanguage('ca');
        html = MiniGames.renderSequence({ maxRounds: 7 });
        ok(html.includes('id="sequence-round">1</span> / <span id="sequence-total">7</span>'),
            'CA debe mostrar Ronda 1 / 7');
        ok(html.includes('Ronda'));
        ok(html.includes('Rècord'));
        ok(html.includes('¡Escolta la seqüència!'));
        ok(html.includes('Memoritza la seqüència'));
    });

    test('la victoria se alcanza exactamente en la ronda 7', async () => {
        const { buttons, roundEl, totalEl } = installSequenceDom();
        originalRandom = Math.random;
        Math.random = () => 0; // todos los pasos son el panel 0

        let completed = 0;
        let result = null;

        MiniGames.initSequence(
            { initialLength: 1, maxRounds: 7, showTime: 1, gapTime: 1 },
            (r) => { completed++; result = r; }
        );

        for (let round = 1; round <= 7; round++) {
            await waitFor(() => !buttons[0].disabled, 3500, `turno ronda ${round}`);
            strictEqual(String(roundEl.textContent), String(round), `debe mostrar la ronda ${round}`);
            strictEqual(String(totalEl.textContent), '7', 'debe mostrar el total de 7 rondas');

            for (let step = 0; step < round; step++) {
                buttons[0].click();
            }

            if (round < 7) {
                await waitFor(
                    () => String(roundEl.textContent) === String(round + 1) && !buttons[0].disabled,
                    3500,
                    `turno ronda ${round + 1}`
                );
                strictEqual(completed, 0, `no debe completarse en la ronda ${round}`);
            }
        }

        await waitFor(() => completed === 1, 2500, 'callback de victoria en la ronda 7');
        strictEqual(completed, 1, 'debe llamar al callback exactamente una vez');
        strictEqual(result.round, 7);
        strictEqual(result.maxRounds, 7);
        strictEqual(result.completed, true);
        strictEqual(result.success, true);
    });
});
