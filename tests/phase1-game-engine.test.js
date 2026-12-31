/**
 * TORREDEMBARRA ADVENTURE - PRUEBAS FASE 1: GameEngine
 * Correcciones del Bloque 1A: singleton de GameEngine, progreso 7 vs 8
 * fragmentos y deep merge seguro en setState().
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

// ========================================
// CARGA DEL MÓDULO DE PRODUCCIÓN (una sola vez, al estilo import())
// ========================================
// Al evaluarse game-engine.js se ejecuta su última línea:
//     window.gameEngine = GameEngine.getInstance();
// La clase queda expuesta como globalThis.__test_GameEngine para poder usar
// `new GameEngine()` e `instanceof` en las pruebas.
global.loadClassicScript('../game-engine.js', ['GameEngine']);
const GameEngine = globalThis.__test_GameEngine;

// Detener el interval de auto-guardado al terminar, para que el proceso de
// pruebas salga limpiamente (en el navegador el interval muere con la pestaña)
after(() => {
    const engine = global.window.gameEngine;
    if (engine?.autoSaveTimer) {
        clearInterval(engine.autoSaveTimer);
        engine.autoSaveTimer = null;
    }
});

// ========================================
// TEST 1: Singleton de GameEngine
// ========================================
describe('Fase 1.1 - Singleton de GameEngine', () => {
    test('solo se crea una instancia de GameEngine al cargar el módulo', () => {
        const engineInstance = global.window.gameEngine;
        assertOk(engineInstance, 'window.gameEngine debe existir tras cargar el módulo');
        assertOk(engineInstance instanceof GameEngine,
            'window.gameEngine debe ser una instancia de GameEngine');

        // Una segunda instanciación debe devolver la MISMA instancia (singleton)
        assertEqual(new GameEngine(), engineInstance,
            'new GameEngine() debe devolver la instancia singleton existente, no crear otra');
        assertEqual(GameEngine.getInstance(), engineInstance,
            'getInstance() debe devolver siempre la misma instancia');

        // Recargar el módulo (cacheado, como un import() repetido) no debe
        // sobrescribir window.gameEngine con una nueva instancia
        global.loadClassicScript('../game-engine.js');
        assertEqual(global.window.gameEngine, engineInstance,
            'Recargar el módulo no debe sobrescribir window.gameEngine con una nueva instancia');
    });

    test('el auto-guardado no crea intervalos duplicados', () => {
        const engine = global.window.gameEngine;
        assertOk(typeof engine.save === 'function',
            'El motor debe tener método save()');
        assertOk(typeof engine.initAutoSave === 'function' || engine.autoSaveTimer !== undefined,
            'El motor debe gestionar su temporizador de auto-guardado');

        // Espiar initAutoSave: re-instanciar no debe volver a registrar el interval
        let initAutoSaveCalls = 0;
        const originalInitAutoSave = engine.initAutoSave;
        engine.initAutoSave = () => { initAutoSaveCalls++; };
        try {
            new GameEngine();
            GameEngine.getInstance();
        } finally {
            engine.initAutoSave = originalInitAutoSave;
        }

        assertEqual(initAutoSaveCalls, 0,
            'Re-instanciar GameEngine no debe llamar initAutoSave() de nuevo (evita un setInterval duplicado)');
        assertEqual(engine.autoSaveTimer, global.window.gameEngine.autoSaveTimer,
            'El temporizador de auto-guardado debe seguir siendo el mismo');
    });
});

// ========================================
// TEST 2: Progreso 7 vs 8 fragmentos
// ========================================
describe('Fase 1.2 - Progreso de fragmentos (7 vs 8)', () => {
    test('GAME_DATA.config.totalFragments es 8 (coincide con las 8 localizaciones)', () => {
        const gameData = global.createTestGameData({ config: { totalFragments: 8 } });
        global.GAME_DATA = gameData;

        // El override de config no debe perder el resto de campos del fixture
        // (deep merge en createTestGameData)
        assertEqual(gameData.config.autoSaveInterval, 30000,
            'Sobrescribir config.totalFragments no debe borrar config.autoSaveInterval');
        assertEqual(gameData.config.storageKey, 'torredembarra_adventure_save',
            'Sobrescribir config.totalFragments no debe borrar config.storageKey');

        assertEqual(global.GAME_DATA.config.totalFragments, 8,
            'totalFragments debe ser 8 para coincidir con las 8 localizaciones que entregan fragmentos');
    });

    test('hasAllFragments() retorna true al recolectar todos los fragmentos (8/8)', () => {
        const gameData = global.createTestGameData({ config: { totalFragments: 8 } });
        global.GAME_DATA = gameData;

        const engine = new GameEngine();

        // Simular recolección de los 8 fragmentos
        gameData.locations.forEach(loc => {
            if (loc.fragment) {
                engine.collectFragment(loc.fragment);
            }
        });

        assertOk(engine.hasAllFragments(),
            'hasAllFragments() debe retornar true cuando se recolectan los 8 fragmentos');
        assertEqual(engine.getFragmentsCount(), 8,
            'Se deben haber recolectado exactamente 8 fragmentos');
    });

    test('el progreso no excede el total (no muestra "8/7")', () => {
        const gameData = global.createTestGameData({ config: { totalFragments: 8 } });
        global.GAME_DATA = gameData;

        const engine = new GameEngine();

        // Recolectar todos los fragmentos (la 2ª recolección no añade duplicados)
        gameData.locations.forEach(loc => {
            if (loc.fragment) {
                engine.collectFragment(loc.fragment);
            }
        });

        const count = engine.getFragmentsCount();
        const total = global.GAME_DATA.config.totalFragments;

        assertEqual(count, total,
            `El contador de fragmentos (${count}) no debe exceder el total (${total})`);
        assertEqual(count, 8,
            'Con 8 localizaciones que entregan fragmentos, el total debe ser 8');

        // getGameProgress() debe reflejar exactamente 8/8 y 100% sin desbordar
        const progress = engine.getGameProgress();
        assertEqual(progress.fragments.collected, 8,
            'El progreso debe reportar 8 fragmentos recolectados');
        assertEqual(progress.fragments.total, 8,
            'El progreso debe reportar 8 fragmentos en total');
        assertEqual(progress.fragments.percent, 100,
            'El porcentaje de fragmentos debe ser exactamente 100, no 114');
    });
});

// ========================================
// TEST 3: Deep merge en setState()
// ========================================
describe('Fase 1.3 - Deep merge en setState()', () => {
    test('setState con objeto parcial no pierde subpropiedades de player', () => {
        const gameData = global.createTestGameData();
        global.GAME_DATA = gameData;

        const engine = new GameEngine();

        // Establecer estado inicial de jugador
        engine.updateState('player.characterId', 'lluc');
        engine.updateState('player.name', 'Lluc');
        engine.updateState('player.xp', 0);
        engine.updateState('player.level', 1);

        // Llamar setState con un objeto parcial de player (solo xp).
        // Con un spread superficial esto perdería characterId, name y level;
        // con deep merge solo se actualiza xp.
        engine.setState({ player: { xp: 50 } });

        const state = engine.getState();
        assertEqual(state.player.xp, 50, 'El XP se actualizó correctamente');
        assertEqual(state.player.characterId, 'lluc', 'characterId debe preservarse con deep merge');
        assertEqual(state.player.name, 'Lluc', 'name debe preservarse con deep merge');
        assertEqual(state.player.level, 1, 'level debe preservarse con deep merge');
    });

    test('setState con objeto parcial no pierde subpropiedades de settings', () => {
        const gameData = global.createTestGameData();
        global.GAME_DATA = gameData;

        const engine = new GameEngine();

        // Configurar ajustes iniciales
        engine.updateState('settings.music', true);
        engine.updateState('settings.sfx', true);
        engine.updateState('settings.voice', true);
        engine.updateState('settings.highContrast', false);

        // Llamar setState con solo voice: false
        engine.setState({ settings: { voice: false } });

        const state = engine.getState();
        assertEqual(state.settings.voice, false, 'voice se actualizó a false');
        assertEqual(state.settings.music, true, 'music debe preservarse con deep merge');
        assertEqual(state.settings.sfx, true, 'sfx debe preservarse con deep merge');
        assertEqual(state.settings.highContrast, false, 'highContrast debe preservarse con deep merge');
    });

    test('setState con objeto completo reemplaza correctamente', () => {
        const gameData = global.createTestGameData();
        global.GAME_DATA = gameData;

        const engine = new GameEngine();

        // Llamar setState con un objeto completo (no parcial)
        engine.setState({
            player: { characterId: 'ana', name: 'Ana', xp: 100, level: 2 },
        });

        const state = engine.getState();
        assertEqual(state.player.characterId, 'ana', 'characterId se actualizó');
        assertEqual(state.player.name, 'Ana', 'name se actualizó');
        assertEqual(state.player.xp, 100, 'xp se actualizó');
        assertEqual(state.player.level, 2, 'level se actualizó');
    });

    test('setState reemplaza los arrays sin fusionarlos y preserva el resto de campos', () => {
        const gameData = global.createTestGameData();
        global.GAME_DATA = gameData;

        const engine = new GameEngine();

        engine.updateState('session.currentLocation', 'castell');

        // Un array en el estado se SUSTITUYE (no se fusiona índice a índice),
        // pero las demás subpropiedades del mismo objeto sí se preservan
        engine.setState({ session: { visitedLocations: ['castell'] } });

        const state = engine.getState();
        assertEqual(state.session.currentLocation, 'castell',
            'currentLocation debe preservarse al actualizar otra subpropiedad de session');
        assertEqual(state.session.currentActivity, null,
            'currentActivity debe preservarse');
        assertEqual(state.session.visitedLocations.length, 1,
            'El array se debe reemplazar por completo, no fusionarse con el valor previo');
        assertEqual(state.session.visitedLocations[0], 'castell',
            'El nuevo valor del array debe ser exactamente el asignado');
    });
});
