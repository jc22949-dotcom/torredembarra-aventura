/**
 * TORREDEMBARRA ADVENTURE - PRUEBAS FASE 1: MiniGames y TTS (Bloque 1B)
 * Correcciones: MiniGames.destroy() con bandera isDestroyed y limpieza de
 * recursos (temporizadores, bucles async, listeners), y detención automática
 * de TTS en las transiciones de la UI.
 *
 * Nota de carga de módulos: los archivos de producción son scripts clásicos
 * de navegador (sin `export`, para no romper la PWA). En Node se cargan con
 * global.loadClassicScript() (definido en setup.js), que evalúa el código
 * con vm.runInThisContext() y expone las clases indicadas como
 * globalThis.__test_<Nombre>. La carga se cachea por ruta, igual que la
 * caché de módulos de import() en ESM.
 */

import { test, describe, after } from 'node:test';
import { strictEqual, ok } from 'node:assert';

// Cargar setup (mocks de entorno) — se ejecuta antes que el resto del módulo
import './setup.js';

const assertEqual = (actual, expected, message) => {
    strictEqual(actual, expected, message);
};

const assertOk = (value, message) => {
    ok(value, message);
};

const assertNotOk = (value, message) => {
    ok(!value, message);
};

// ========================================
// CARGA DE LOS MÓDULOS DE PRODUCCIÓN (una sola vez, al estilo import())
// ========================================
global.loadClassicScript('../game-engine.js', ['GameEngine']);
global.loadClassicScript('../mini-games.js', ['MiniGames']);
global.loadClassicScript('../ui-controller.js', ['UIController']);

const MiniGames = globalThis.__test_MiniGames;
const UIController = globalThis.__test_UIController;

// Detener el interval de auto-guardado del engine al terminar, para que el
// proceso de pruebas salga limpiamente
after(() => {
    const engine = global.window.gameEngine;
    if (engine?.autoSaveTimer) {
        clearInterval(engine.autoSaveTimer);
        engine.autoSaveTimer = null;
    }
});

// ========================================
// TEST 4: MiniGames.destroy() con bandera isDestroyed
// ========================================
describe('Fase 1.4 - MiniGames.destroy() y limpieza de recursos', () => {
    test('MiniGames tiene una propiedad isDestroyed inicializada en false', () => {
        assertOk('isDestroyed' in MiniGames,
            'MiniGames debe tener una propiedad isDestroyed');
        assertEqual(MiniGames.isDestroyed, false,
            'isDestroyed debe ser false inicialmente');
    });

    test('MiniGames.destroy() establece isDestroyed en true', () => {
        assertOk(typeof MiniGames.destroy === 'function',
            'MiniGames debe tener un método destroy()');

        MiniGames.destroy();

        assertEqual(MiniGames.isDestroyed, true,
            'Después de destroy(), isDestroyed debe ser true');
    });

    test('Los callbacks de setTimeout no se ejecutan tras destroy()', async () => {
        let callbackExecuted = false;

        // Simular un setTimeout pendiente (como los de memory/hidden-object)
        MiniGames.isDestroyed = false;
        MiniGames.setTimeout(() => { callbackExecuted = true; }, 50);

        MiniGames.destroy();

        // Esperar más del delay del timeout para verificar que no se ejecuta
        await new Promise(resolve => setTimeout(resolve, 150));

        assertNotOk(callbackExecuted,
            'El callback de setTimeout no debe ejecutarse tras destroy()');
    });

    test('El temporizador del interval (slider) se limpia tras destroy()', async () => {
        assertOk(typeof MiniGames.destroy === 'function',
            'MiniGames.destroy() debe existir para limpiar temporizadores');

        let ticks = 0;
        MiniGames.isDestroyed = false;
        MiniGames.setInterval(() => { ticks++; }, 20);

        MiniGames.destroy();

        // Esperar para verificar que el interval quedó detenido
        await new Promise(resolve => setTimeout(resolve, 100));

        assertEqual(MiniGames.isDestroyed, true,
            'isDestroyed debe ser true tras destruir MiniGames');
        assertEqual(ticks, 0,
            'El interval no debe volver a dispararse tras destroy()');
    });

    test('currentGame, currentConfig, currentActivity, currentCallback se resetean tras destroy()', () => {
        // Establecer estado simulado
        MiniGames.isDestroyed = false;
        MiniGames.currentGame = 'memory';
        MiniGames.currentConfig = { pairs: 6 };
        MiniGames.currentActivity = { id: 'test', type: 'memory' };
        MiniGames.currentCallback = () => {};

        MiniGames.destroy();

        assertEqual(MiniGames.currentGame, null,
            'currentGame debe resetearse a null tras destroy()');
        assertEqual(MiniGames.currentConfig, null,
            'currentConfig debe resetearse a null tras destroy()');
        assertEqual(MiniGames.currentActivity, null,
            'currentActivity debe resetearse a null tras destroy()');
        assertEqual(MiniGames.currentCallback, null,
            'currentCallback debe resetearse a null tras destroy()');
    });

    test('Los listeners del contenedor se retiran tras destroy()', () => {
        // Elemento con registro real de listeners para poder verificar la retirada
        const listeners = new Map();
        const element = {
            addEventListener: (type, handler) => {
                if (!listeners.has(type)) listeners.set(type, []);
                listeners.get(type).push(handler);
            },
            removeEventListener: (type, handler) => {
                const arr = listeners.get(type) || [];
                const idx = arr.indexOf(handler);
                if (idx > -1) arr.splice(idx, 1);
            },
            click: () => (listeners.get('click') || []).forEach(h => h()),
        };

        let clicks = 0;
        const handler = () => { clicks++; };

        MiniGames.isDestroyed = false;
        MiniGames.addListener(element, 'click', handler);
        element.click();
        assertEqual(clicks, 1, 'Antes de destroy() el listener debe responder');

        MiniGames.destroy();
        element.click();
        assertEqual(clicks, 1,
            'Tras destroy() los listeners del contenedor deben estar retirados');
    });
});

// ========================================
// TEST 5: Detención automática de TTS
// ========================================
describe('Fase 1.5 - Detención automática de TTS en transiciones de UI', () => {
    const makeTtsMock = () => {
        const mock = {
            stops: 0,
            stop() { this.stops++; },
            isSpeaking: false,
            queue: [],
            enabled: true,
        };
        return mock;
    };

    test('window.tts.stop() se llama al cambiar de vista (switchView)', () => {
        const ttsMock = makeTtsMock();
        global.window.tts = ttsMock;

        const engine = global.window.gameEngine;
        const ui = new UIController(engine);

        // Simular un cambio de vista
        try {
            ui.switchView('map');
        } catch (e) {
            // Puede fallar por mocks de DOM incompletos, pero tts.stop() debe haberse llamado
        }

        assertOk(ttsMock.stops >= 1,
            'window.tts.stop() debe llamarse al cambiar de vista en switchView()');
    });

    test('window.tts.stop() se llama al cerrar modales (closeModal)', () => {
        const ttsMock = makeTtsMock();
        global.window.tts = ttsMock;

        const engine = global.window.gameEngine;
        const ui = new UIController(engine);

        // Simular cierre de modal
        try {
            ui.closeModal();
        } catch (e) {
            // Puede fallar por mocks de DOM incompletos
        }

        assertOk(ttsMock.stops >= 1,
            'window.tts.stop() debe llamarse al cerrar modales en closeModal()');
    });

    test('window.tts.stop() se llama al completar un mini-juego (onMiniGameComplete)', () => {
        const ttsMock = makeTtsMock();
        global.window.tts = ttsMock;

        const engine = global.window.gameEngine;
        const ui = new UIController(engine);

        // Simular completación de mini-juego
        try {
            ui.onMiniGameComplete('castell', 'castell-heraldry', { perfect: true });
        } catch (e) {
            // Puede fallar por mocks de DOM incompletos
        }

        assertOk(ttsMock.stops >= 1,
            'window.tts.stop() debe llamarse al completar un mini-juego en onMiniGameComplete()');
    });

    test('window.tts?.stop() no lanza error si tts es null o undefined', () => {
        // Verificar que el optional chaining protege contra tts no existente
        global.window.tts = null;
        let threw = false;
        try { window.tts?.stop(); } catch { threw = true; }
        assertNotOk(threw, 'window.tts?.stop() no debe lanzar error si tts es null');

        global.window.tts = undefined;
        threw = false;
        try { window.tts?.stop(); } catch { threw = true; }
        assertNotOk(threw, 'window.tts?.stop() no debe lanzar error si tts es undefined');
    });
});
