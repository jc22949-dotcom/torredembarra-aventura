/**
 * TORREDEMBARRA ADVENTURE - PRUEBAS FASE 3 (Bloques 3A y 3B)
 * - TTSService: selección inteligente de voz (scoreVoice), soporte ES/CA y
 *   fallback híbrido de audio pregrabado (audioUrl) a speechSynthesis.
 * - GameEngine: persistencia versionada (schemaVersion 2), carga segura de
 *   partidas corruptas con respaldo, migración de partidas antiguas y manejo
 *   de QuotaExceededError / almacenamiento bloqueado.
 *
 * Mismo patrón que el resto de tests: setup.js define los mocks del navegador
 * y global.loadClassicScript() evalúa los scripts clásicos de producción.
 */

import { test, describe, beforeEach, afterEach, after } from 'node:test';
import { strictEqual, ok } from 'node:assert';

import './setup.js';

// ========================================
// CARGA DE LOS MÓDULOS DE PRODUCCIÓN
// ========================================
global.loadClassicScript('../game-engine.js', ['GameEngine']);
global.loadClassicScript('../tts-service.js', ['TTSService']);

const GameEngine = globalThis.__test_GameEngine;
const engine = global.window.gameEngine;
const tts = global.window.tts;
const synth = global.window.speechSynthesis;
const defaultGameData = global.GAME_DATA;

const makeVoice = (name, lang, voiceURI = name, localService = true) => ({
    name,
    lang,
    voiceURI,
    localService,
    default: false
});

// Detener el interval de auto-guardado del engine al terminar
after(() => {
    if (engine?.autoSaveTimer) {
        clearInterval(engine.autoSaveTimer);
        engine.autoSaveTimer = null;
    }
});

// ========================================
// TTS: SELECCIÓN INTELIGENTE DE VOZ
// ========================================
describe('Fase 3 - TTSService.scoreVoice(): prioridad de voces naturales ES/CA', () => {
    beforeEach(() => {
        tts.voices = [];
        tts.voice = null;
        tts.voiceId = null;
        tts.queue = [];
        tts.isSpeaking = false;
        tts.isPaused = false;
        tts.currentUtterance = null;
        tts.currentAudio = null;
        tts.onNoVoice = null;
        tts.onSpeakStart = null;
        tts.onSpeakEnd = null;
        tts.onPause = null;
        tts.onResume = null;
    });

    test('prioriza voces neuronales/naturales en español (+100 por palabra clave)', () => {
        const natural = makeVoice('Microsoft Helena Online (Natural) - Spanish (Spain)', 'es-ES');
        const google = makeVoice('Google español', 'es-ES');
        const monica = makeVoice('Mónica', 'es-ES');
        const generic = makeVoice('Voz Genérica', 'es-ES');

        ok(tts.scoreVoice(natural, 'es-ES') >= 300, 'Natural + Online + Microsoft Helena deben sumar al menos 300');
        strictEqual(tts.scoreVoice(google, 'es-ES'), 100, 'Google suma +100');
        strictEqual(tts.scoreVoice(monica, 'es-ES'), 100, 'Mónica suma +100');
        strictEqual(tts.scoreVoice(generic, 'es-ES'), 0, 'una voz genérica sin palabras clave puntúa 0');

        ok(tts.scoreVoice(natural, 'es-ES') > tts.scoreVoice(google, 'es-ES'),
            'la voz natural online debe superar a Google');
        ok(tts.scoreVoice(google, 'es-ES') > tts.scoreVoice(generic, 'es-ES'),
            'una voz moderna debe superar a una genérica');

        const keywordVoices = [
            'Natural Voice', 'Online Voice', 'Neural Voice', 'Google español',
            'Enhanced Voice', 'Premium Voice', 'Microsoft Helena', 'Microsoft Alvaro',
            'Microsoft Elvira', 'Mónica', 'Jorge', 'Paulina', 'Luciana'
        ];
        for (const name of keywordVoices) {
            strictEqual(tts.scoreVoice(makeVoice(name, 'es-ES'), 'es-ES'), 100,
                `${name} debe puntuar 100 por palabra clave`);
        }
    });

    test('penaliza con -50 las voces robóticas antiguas (eSpeak, Festival, Microsoft Sabina)', () => {
        const generic = makeVoice('Voz Genérica', 'es-ES');

        for (const name of ['eSpeak Spanish', 'Festival Spanish', 'Microsoft Sabina']) {
            const voice = makeVoice(name, 'es-ES');
            strictEqual(tts.scoreVoice(voice, 'es-ES'), -50, `${name} debe penalizar -50`);
            ok(tts.scoreVoice(voice, 'es-ES') < tts.scoreVoice(generic, 'es-ES'),
                `${name} debe quedar por debajo de una voz genérica`);
        }

        ok(tts.scoreVoice(makeVoice('Google español', 'es-ES'), 'es-ES') >
            tts.scoreVoice(makeVoice('Microsoft Sabina', 'es-ES'), 'es-ES'),
            'una voz moderna debe ganar a Microsoft Sabina');
    });

    test('descarta voces de otros idiomas y voces inexistentes (-Infinity)', () => {
        strictEqual(tts.scoreVoice(makeVoice('Google US English', 'en-US'), 'es-ES'), -Infinity);
        strictEqual(tts.scoreVoice(makeVoice('Microsoft Hazel', 'en-GB'), 'es-ES'), -Infinity);
        strictEqual(tts.scoreVoice(makeVoice('Thomas', 'fr-FR'), 'es-ES'), -Infinity);
        strictEqual(tts.scoreVoice(makeVoice('Anna', 'de-DE'), 'ca-ES'), -Infinity);
        strictEqual(tts.scoreVoice(null, 'es-ES'), -Infinity);
    });

    test('soporta catalán (ca-ES / Català / Joana) sin mezclarlo con español', () => {
        const joana = makeVoice('Joana', 'ca-ES');
        const googleCa = makeVoice('Google català', 'ca-ES');
        const montse = makeVoice('Montse', 'ca-ES');
        const googleEs = makeVoice('Google español', 'es-ES');

        ok(tts.scoreVoice(joana, 'ca-ES') >= 100, 'Joana debe destacar en catalán');
        strictEqual(tts.scoreVoice(googleCa, 'ca-ES'), 200, 'Google + català suman 200');
        strictEqual(tts.scoreVoice(montse, 'ca-ES'), 0, 'Montse es una voz catalana genérica');
        ok(tts.scoreVoice(joana, 'ca-ES') > tts.scoreVoice(montse, 'ca-ES'),
            'Joana debe superar a una voz catalana genérica');

        // Separación estricta entre idiomas
        strictEqual(tts.scoreVoice(joana, 'es-ES'), -Infinity, 'Joana no debe elegirse en español');
        strictEqual(tts.scoreVoice(googleCa, 'es-ES'), -Infinity, 'Català no debe elegirse en español');
        strictEqual(tts.scoreVoice(googleEs, 'ca-ES'), -Infinity, 'Español no debe elegirse en catalán');
    });

    test('loadVoices elige automáticamente la voz más natural y getAvailableVoices solo lista ES/CA', () => {
        const originalGetVoices = synth.getVoices;
        synth.getVoices = () => [
            makeVoice('eSpeak Spanish', 'es-ES'),
            makeVoice('Microsoft Sabina', 'es-ES'),
            makeVoice('Voz Genérica', 'es-ES'),
            makeVoice('Google español', 'es-ES'),
            makeVoice('Microsoft Helena Online (Natural) - Spanish (Spain)', 'es-ES', 'helena-natural', false),
            makeVoice('Google US English', 'en-US'),
            makeVoice('Joana', 'ca-ES')
        ];

        try {
            tts.loadVoices();

            strictEqual(tts.voice?.voiceURI, 'helena-natural',
                'debe elegir la voz natural online por delante de Sabina/eSpeak/genéricas');

            const available = tts.getAvailableVoices();
            strictEqual(available[0].voiceURI, 'helena-natural', 'la mejor voz ES va primera');
            ok(available.some(v => v.voiceURI === 'Joana'), 'debe incluir las voces catalanas');
            ok(!available.some(v => v.voiceURI === 'Google US English'), 'no debe incluir voces de otros idiomas');
            strictEqual(available[available.length - 1].voiceURI, 'Joana',
                'las voces catalanas se listan después de las españolas');
        } finally {
            synth.getVoices = originalGetVoices;
        }
    });

    test('setVoice selecciona una voz concreta y vuelve al modo automático con null', () => {
        const originalGetVoices = synth.getVoices;
        synth.getVoices = () => [
            makeVoice('Microsoft Helena Online (Natural)', 'es-ES', 'helena-natural'),
            makeVoice('Joana', 'ca-ES', 'joana')
        ];

        try {
            tts.loadVoices();
            strictEqual(tts.voice.voiceURI, 'helena-natural');

            tts.setVoice('joana');
            strictEqual(tts.voice.voiceURI, 'joana', 'setVoice debe aplicar la voz indicada');
            strictEqual(tts.voiceId, 'joana', 'setVoice debe recordar la elección explícita');

            tts.setVoice(null);
            strictEqual(tts.voice.voiceURI, 'helena-natural', 'null vuelve a la mejor voz automática');
            strictEqual(tts.voiceId, null);
        } finally {
            synth.getVoices = originalGetVoices;
        }
    });
});

// ========================================
// TTS: FALLBACK DE VOZ ca-ES -> es-ES
// ========================================
describe('Fase 3 - TTSService: fallback automático de voz ca-ES -> es-ES', () => {
    let originalGetVoices;
    let originalSpeak;
    let originalLang;
    let originalUtteranceGlobal;
    let originalUtteranceWindow;
    let speakCalls = [];

    class FakeUtterance {
        constructor(text) {
            this.text = text;
            this.voice = null;
            this.lang = '';
            this.rate = 1;
            this.pitch = 1;
            this.volume = 1;
        }
    }

    beforeEach(() => {
        originalGetVoices = synth.getVoices;
        originalSpeak = synth.speak;
        originalLang = tts.config.lang;
        originalUtteranceGlobal = global.SpeechSynthesisUtterance;
        originalUtteranceWindow = global.window.SpeechSynthesisUtterance;

        global.SpeechSynthesisUtterance = FakeUtterance;
        global.window.SpeechSynthesisUtterance = FakeUtterance;

        speakCalls = [];
        synth.speak = (utterance) => { speakCalls.push(utterance); };

        tts.stop();
        tts.voices = [];
        tts.voice = null;
        tts.voiceId = null;
        tts.enabled = true;
        tts.onNoVoice = null;
        tts.onFallbackVoice = null;
        tts.onSpeakStart = null;
        tts.onSpeakEnd = null;
        tts._fallbackVoiceNotified = false;
        tts._lastFallbackVoice = null;
        tts.config.lang = 'es-ES';
    });

    afterEach(() => {
        tts.stop();
        tts.voices = [];
        tts.voice = null;
        tts.voiceId = null;
        tts.onNoVoice = null;
        tts.onFallbackVoice = null;
        tts._fallbackVoiceNotified = false;
        tts._lastFallbackVoice = null;
        tts.config.lang = originalLang;
        synth.getVoices = originalGetVoices;
        synth.speak = originalSpeak;

        const restore = (target, key, value) => {
            if (value === undefined) {
                try { delete target[key]; } catch (e) { /* ignorar */ }
            } else {
                target[key] = value;
            }
        };
        restore(global, 'SpeechSynthesisUtterance', originalUtteranceGlobal);
        restore(global.window, 'SpeechSynthesisUtterance', originalUtteranceWindow);
    });

    test('sin voces ca-* usa la mejor voz es-ES, avisa una sola vez y sigue narrando', () => {
        synth.getVoices = () => [
            makeVoice('eSpeak Spanish', 'es-ES', 'espeak-es'),
            makeVoice('Google español', 'es-ES', 'google-es'),
            makeVoice('Microsoft Helena Online (Natural)', 'es-ES', 'helena-natural', false),
            makeVoice('Google US English', 'en-US', 'en-us')
        ];

        const fallbackEvents = [];
        const noVoiceReasons = [];
        tts.onFallbackVoice = (info) => fallbackEvents.push(info);
        tts.onNoVoice = (reason) => noVoiceReasons.push(reason);

        // En español no hay fallback: se elige la mejor voz es-ES
        tts.loadVoices();
        strictEqual(tts.voice?.voiceURI, 'helena-natural');
        strictEqual(fallbackEvents.length, 0, 'en español no debe emitirse aviso de fallback');

        // Cambio a catalán sin voces ca-*: fallback a la mejor voz es-ES
        tts.setLanguage('ca');
        strictEqual(tts.config.lang, 'ca-ES');
        strictEqual(tts.voice?.voiceURI, 'helena-natural',
            'sin voces ca-* debe usar la mejor voz disponible en es-ES');
        strictEqual(tts.voice?.lang, 'es-ES');
        strictEqual(fallbackEvents.length, 1, 'onFallbackVoice debe emitirse una vez');
        strictEqual(fallbackEvents[0].requestedLang, 'ca-ES');
        strictEqual(fallbackEvents[0].fallbackLang, 'es-ES');
        strictEqual(fallbackEvents[0].voiceURI, 'helena-natural');
        strictEqual(fallbackEvents[0].voiceName, 'Microsoft Helena Online (Natural)');
        strictEqual(tts._lastFallbackVoice?.voiceURI, 'helena-natural');

        // La narración continúa con la voz alternativa (no se queda mudo)
        tts.speak('Hola, benvinguts a Torredembarra');
        strictEqual(speakCalls.length, 1, 'debe sintetizar con la voz alternativa');
        strictEqual(speakCalls[0].voice.voiceURI, 'helena-natural');
        strictEqual(noVoiceReasons.length, 0,
            'no debe emitir onNoVoice si hay una voz española alternativa');
        tts.stop();

        // Voces asíncronas que llegan tarde: mantiene el fallback sin repetir aviso
        tts.voices = [];
        tts.voice = null;
        tts.loadVoices();
        strictEqual(tts.voice?.voiceURI, 'helena-natural');
        strictEqual(fallbackEvents.length, 1, 'el aviso debe emitirse una sola vez por sesión');

        // Volver a ES y a CA o reiniciar la voz automática tampoco repite el aviso
        tts.setLanguage('es');
        strictEqual(tts.voice?.voiceURI, 'helena-natural');
        tts.setLanguage('ca');
        strictEqual(tts.voice?.voiceURI, 'helena-natural');
        tts.setVoice(null);
        strictEqual(tts.voice?.voiceURI, 'helena-natural');
        strictEqual(fallbackEvents.length, 1);

        // Si más tarde hay una voz catalana instalada, se prefiere a la española
        synth.getVoices = () => [
            makeVoice('Microsoft Helena Online (Natural)', 'es-ES', 'helena-natural', false),
            makeVoice('Joana', 'ca-ES', 'joana')
        ];
        tts.loadVoices();
        strictEqual(tts.voice?.voiceURI, 'joana', 'con voz catalana disponible debe usarse la catalana');
        strictEqual(fallbackEvents.length, 1, 'no se repite el aviso de fallback');
    });

    test('si no hay voces ca-* ni es-* mantiene el aviso de voz no disponible (no usa otros idiomas)', () => {
        synth.getVoices = () => [
            makeVoice('Google US English', 'en-US', 'en-us'),
            makeVoice('Thomas', 'fr-FR', 'thomas')
        ];

        let fallbackCalls = 0;
        const noVoiceReasons = [];
        tts.onFallbackVoice = () => { fallbackCalls++; };
        tts.onNoVoice = (reason) => noVoiceReasons.push(reason);

        tts.setLanguage('ca');
        tts.loadVoices();

        strictEqual(tts.voice, null, 'no debe usar voces de otros idiomas como fallback');
        strictEqual(fallbackCalls, 0, 'sin voz española no hay fallback ca -> es');

        tts.speak('Text en català');
        ok(noVoiceReasons.includes('no-voice'),
            'debe mantenerse el aviso de voz no disponible si tampoco hay español');
        strictEqual(speakCalls.length, 0);
        tts.stop();
    });
});

// ========================================
// TTS: FALLBACK HÍBRIDO AUDIO -> VOZ SINTÉTICA
// ========================================
describe('Fase 3 - TTSService: fallback híbrido de audioUrl a speechSynthesis', () => {
    let originalUtteranceGlobal;
    let originalUtteranceWindow;
    let originalAudioGlobal;
    let originalAudioWindow;
    let originalGetVoices;
    let originalSpeak;

    let speakCalls = [];
    let audioInstances = [];
    let audioMode = 'ok'; // 'ok' | 'error' | 'reject'

    class FakeUtterance {
        constructor(text) {
            this.text = text;
            this.voice = null;
            this.lang = '';
            this.rate = 1;
            this.pitch = 1;
            this.volume = 1;
        }
    }

    class FakeAudio {
        constructor() {
            this.src = '';
            this.preload = '';
            this.volume = 1;
            this.paused = true;
            this.currentTime = 0;
            audioInstances.push(this);
        }
        play() {
            if (audioMode === 'reject') return Promise.reject(new Error('NotAllowedError'));
            if (audioMode === 'error') {
                if (this.onerror) this.onerror();
                return Promise.resolve();
            }
            this.paused = false;
            if (this.onplaying) this.onplaying();
            return Promise.resolve();
        }
        pause() { this.paused = true; }
        removeAttribute() {}
        load() {}
    }

    const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

    beforeEach(() => {
        originalUtteranceGlobal = global.SpeechSynthesisUtterance;
        originalUtteranceWindow = global.window.SpeechSynthesisUtterance;
        originalAudioGlobal = global.Audio;
        originalAudioWindow = global.window.Audio;
        originalGetVoices = synth.getVoices;
        originalSpeak = synth.speak;

        global.SpeechSynthesisUtterance = FakeUtterance;
        global.window.SpeechSynthesisUtterance = FakeUtterance;
        global.Audio = FakeAudio;
        global.window.Audio = FakeAudio;

        speakCalls = [];
        audioInstances = [];
        audioMode = 'ok';

        synth.getVoices = () => [
            makeVoice('Microsoft Helena Online (Natural)', 'es-ES', 'helena-natural', false),
            makeVoice('Google español', 'es-ES', 'google-es')
        ];
        synth.speak = (utterance) => { speakCalls.push(utterance); };

        // Estado limpio del servicio TTS
        tts.stop();
        tts.voices = [];
        tts.voice = null;
        tts.voiceId = null;
        tts.enabled = true;
        tts.onNoVoice = null;
        tts.onSpeakStart = null;
        tts.onSpeakEnd = null;
        tts.onPause = null;
        tts.onResume = null;
        tts.loadVoices();
    });

    afterEach(() => {
        tts.stop();

        const restore = (target, key, value) => {
            if (value === undefined) {
                try { delete target[key]; } catch (e) { /* ignorar */ }
            } else {
                target[key] = value;
            }
        };

        restore(global, 'SpeechSynthesisUtterance', originalUtteranceGlobal);
        restore(global.window, 'SpeechSynthesisUtterance', originalUtteranceWindow);
        restore(global, 'Audio', originalAudioGlobal);
        restore(global.window, 'Audio', originalAudioWindow);
        synth.getVoices = originalGetVoices;
        synth.speak = originalSpeak;
    });

    test('si falla la carga del audio pregrabado, hace fallback a speechSynthesis con el texto normalizado', async () => {
        audioMode = 'error';

        const promise = tts.speak('Hola...\nMundo', { audioUrl: 'audio/castell.mp3' });
        await tick();

        strictEqual(audioInstances.length, 1, 'debe intentar primero el audio pregrabado');
        strictEqual(audioInstances[0].src, 'audio/castell.mp3');
        strictEqual(speakCalls.length, 1, 'debe recurrir a la voz sintética');
        strictEqual(speakCalls[0].text, 'Hola. Mundo', 'el texto se normaliza antes de locutar');
        strictEqual(speakCalls[0].voice?.voiceURI, 'helena-natural', 'usa la mejor voz disponible');
        strictEqual(speakCalls[0].lang, 'es-ES');

        speakCalls[0].onstart();
        strictEqual(tts.isSpeaking, true);
        speakCalls[0].onend();
        await promise;

        strictEqual(tts.isSpeaking, false);
        strictEqual(tts.currentUtterance, null);
    });

    test('si play() es rechazado (offline/autoplay), hace fallback a speechSynthesis', async () => {
        audioMode = 'reject';

        const promise = tts.speak('Texto de respaldo', { audioUrl: 'audio/offline.mp3' });
        await new Promise((resolve) => setTimeout(resolve, 10));

        strictEqual(audioInstances.length, 1);
        strictEqual(speakCalls.length, 1, 'el rechazo de play() debe provocar el fallback');
        strictEqual(speakCalls[0].text, 'Texto de respaldo');

        speakCalls[0].onend();
        await promise;
        strictEqual(tts.isSpeaking, false);
    });

    test('si el audio pregrabado funciona, no llama a speechSynthesis y stop() detiene el <audio>', async () => {
        const starts = [];
        tts.onSpeakStart = () => starts.push('start');

        const promise = tts.speak('Texto con audio', { audioUrl: 'audio/bienvenida.mp3' });
        await tick();

        strictEqual(audioInstances.length, 1);
        strictEqual(audioInstances[0].src, 'audio/bienvenida.mp3');
        strictEqual(audioInstances[0].paused, false);
        strictEqual(speakCalls.length, 0, 'no debe llamar a speechSynthesis si el audio funciona');
        strictEqual(starts.length, 1, 'debe notificar el inicio de reproducción');
        strictEqual(tts.isSpeaking, true);

        tts.stop();
        strictEqual(audioInstances[0].paused, true, 'stop() debe pausar el audio activo');
        strictEqual(tts.currentAudio, null);
        strictEqual(tts.isSpeaking, false);

        await promise; // la promesa pendiente debe resolverse al detener
    });

    test('sin voz y con audio fallido dispara onNoVoice y resuelve la promesa', async () => {
        synth.getVoices = () => [makeVoice('Google US English', 'en-US')];
        tts.voices = [];
        tts.voice = null;
        tts.voiceId = null;
        tts.loadVoices();
        strictEqual(tts.voice, null, 'no debe usar una voz en inglés como fallback');

        audioMode = 'error';
        const reasons = [];
        tts.onNoVoice = (reason) => reasons.push(reason);

        const promise = tts.speak('Sin voz', { audioUrl: 'audio/no-disponible.mp3' });
        await tick();
        await promise;

        ok(reasons.length >= 1, 'onNoVoice debe dispararse si no hay audio ni voz');
        strictEqual(reasons[0], 'no-voice');
        strictEqual(speakCalls.length, 0, 'no debe sintetizar sin voz disponible');
    });

    test('sin voz y sin audioUrl también dispara onNoVoice (no falla en silencio)', async () => {
        synth.getVoices = () => [];
        tts.voices = [];
        tts.voice = null;
        tts.voiceId = null;
        tts.loadVoices();

        const reasons = [];
        tts.onNoVoice = (reason) => reasons.push(reason);

        await tts.speak('Hola a todos');

        ok(reasons.includes('no-voice'), 'debe avisar mediante onNoVoice');
        strictEqual(speakCalls.length, 0);
    });
});

// ========================================
// GAME ENGINE: PERSISTENCIA VERSIONADA Y BLINDADA
// ========================================
describe('Fase 3 - GameEngine: persistencia robusta, versión 2 y almacenamiento', () => {
    let toastCalls = [];
    let cleanup = [];

    const storageKey = () => global.GAME_DATA.config.storageKey;
    const backupKey = () => `${storageKey()}_corrupt_backup`;

    const setToastSpy = () => {
        toastCalls = [];
        global.window.ui = {
            showToast: (message, type, icon) => {
                toastCalls.push({ message, type, icon });
            }
        };
    };

    const listen = (event, handler) => {
        const off = engine.on(event, handler);
        cleanup.push(off);
        return off;
    };

    beforeEach(() => {
        global.GAME_DATA = defaultGameData;
        localStorage.removeItem(storageKey());
        localStorage.removeItem(backupKey());
        engine.state = engine.getInitialState();
        engine._saveErrorNotified = false;
        global.window.ui = null;
        toastCalls = [];
        cleanup = [];
    });

    afterEach(() => {
        cleanup.forEach((off) => {
            try { off(); } catch (e) { /* ignorar */ }
        });
        cleanup = [];
        global.window.ui = null;
    });

    test('expone schemaVersion 2 en el estado inicial y en GAME_DATA.config', () => {
        strictEqual(engine.getInitialState().schemaVersion, 2, 'el estado inicial debe tener schemaVersion 2');
        strictEqual(global.GAME_DATA.config.schemaVersion, 2, 'GAME_DATA.config debe tener schemaVersion 2');

        // También con un GAME_DATA nuevo (fixture) al inicializar el estado
        const freshData = global.createTestGameData();
        global.GAME_DATA = freshData;
        const initial = engine.getInitialState();
        strictEqual(initial.schemaVersion, 2);
        strictEqual(freshData.config.schemaVersion, 2);
        strictEqual(initial.settings.voiceId, null, 'settings.voiceId por defecto es null');
    });

    test('loadState() con JSON corrupto guarda respaldo, inicia estado limpio y avisa a la UI', () => {
        const raw = '{"schemaVersion":2,"player":{"xp":50';
        localStorage.setItem(storageKey(), raw);
        setToastSpy();

        const events = [];
        listen('corruptSave', (detail) => events.push(detail));

        const result = engine.loadState();

        strictEqual(result, false, 'no debe cargar una partida corrupta');
        strictEqual(localStorage.getItem(backupKey()), raw, 'el contenido corrupto se conserva en el respaldo');
        strictEqual(localStorage.getItem(storageKey()), null, 'el guardado corrupto se retira tras respaldarlo');
        strictEqual(events.length, 1, 'debe emitir el evento corruptSave');
        strictEqual(events[0].backupKey, backupKey());
        strictEqual(events[0].backupSaved, true);
        strictEqual(toastCalls.length, 1, 'debe mostrar un toast informativo');
        strictEqual(toastCalls[0].type, 'warning');

        const state = engine.getState();
        strictEqual(state.schemaVersion, 2, 'el estado limpio usa el esquema actual');
        strictEqual(state.player.xp, 0);
        strictEqual(state.player.characterId, null);
        strictEqual(state.locations.castell.completed, false);
        strictEqual(state.locations.castell.unlocked, true);
        strictEqual(state.settings.voice, true);
        strictEqual(state.settings.voiceId, null);
    });

    test('loadState() rechaza JSON válido con estructura inválida y lo respalda', () => {
        const invalidSaves = [
            JSON.stringify({ player: {}, settings: {} }), // sin sección de progreso
            JSON.stringify({ player: 'no-es-objeto', settings: {}, locations: {}, fragments: {} }),
            JSON.stringify({ settings: {}, locations: {}, fragments: {} }), // sin player
            JSON.stringify({ player: {}, locations: {}, fragments: {} }), // sin settings
            JSON.stringify({ player: {}, settings: {}, locations: [] }), // locations no es objeto plano
            JSON.stringify({ player: { xp: 'mucho' }, settings: {}, locations: {}, fragments: {} }),
            JSON.stringify({ player: {}, settings: { voice: 'sí' }, locations: {}, fragments: {} }),
            JSON.stringify([]),
            JSON.stringify(null),
            '42',
            '"texto"'
        ];
        setToastSpy();

        for (const raw of invalidSaves) {
            localStorage.removeItem(backupKey());
            localStorage.setItem(storageKey(), raw);

            strictEqual(engine.loadState(), false, `debe rechazar: ${raw.slice(0, 50)}`);
            strictEqual(localStorage.getItem(backupKey()), raw, 'debe respaldar el contenido inválido');
            strictEqual(localStorage.getItem(storageKey()), null, 'debe retirar el guardado inválido');
            strictEqual(engine.getState().schemaVersion, 2);
            strictEqual(engine.getState().player.xp, 0, 'el estado debe quedar limpio');
        }

        strictEqual(toastCalls.length, invalidSaves.length, 'un aviso por cada carga corrupta');
    });

    test('migra partidas antiguas sin schemaVersion preservando el progreso y añadiendo defaults nuevos', () => {
        const legacySave = {
            version: '1.0.0',
            player: { characterId: 'lluc', name: 'Lluc', xp: 250, level: 2 },
            settings: { music: false, sfx: true, voice: false, highContrast: true },
            locations: {
                castell: {
                    unlocked: true,
                    completed: true,
                    activities: { 'castell-heraldry': { completed: true, completedAt: 1234, result: { perfect: true } } }
                },
                iglesia: { unlocked: true, completed: false, activities: {} }
            },
            fragments: { castell: { id: 'castell', name: 'Fragmento de la Torre', icon: '🏰', collectedAt: 111 } },
            stats: { activitiesCompleted: 3, triviaAnswered: 5, triviaCorrect: 4 },
            achievements: { first_step: { unlocked: true, unlockedAt: 222 } }
        };
        localStorage.setItem(storageKey(), JSON.stringify(legacySave));
        setToastSpy();

        const result = engine.loadState();

        strictEqual(result, true, 'una partida antigua válida debe cargarse');
        const state = engine.getState();

        strictEqual(state.schemaVersion, 2, 'se actualiza la versión de esquema');
        strictEqual(state.player.characterId, 'lluc');
        strictEqual(state.player.name, 'Lluc');
        strictEqual(state.player.xp, 250, 'se preserva la experiencia');
        strictEqual(state.player.level, 2);

        strictEqual(state.locations.castell.completed, true, 'se preserva la localización completada');
        strictEqual(state.locations.castell.activities['castell-heraldry'].completed, true);
        strictEqual(state.locations.iglesia.unlocked, true);
        ok(state.locations.torre, 'las localizaciones nuevas se añaden con valores por defecto');
        strictEqual(state.locations.torre.unlocked, false);

        strictEqual(state.stats.activitiesCompleted, 3);
        strictEqual(state.achievements.first_step.unlocked, true);
        strictEqual(state.fragments.castell.name, 'Fragmento de la Torre');

        // Ajustes antiguos preservados + defaults nuevos
        strictEqual(state.settings.music, false);
        strictEqual(state.settings.highContrast, true);
        strictEqual(state.settings.reducedMotion, false, 'ajuste nuevo con valor por defecto');
        strictEqual(state.settings.dyslexicFont, false, 'ajuste nuevo con valor por defecto');
        strictEqual(state.settings.voiceId, null, 'settings.voiceId se añade con null');

        // Una partida antigua válida no es corrupción
        strictEqual(localStorage.getItem(backupKey()), null);
        strictEqual(toastCalls.length, 0);
    });

    test('migra partidas con schemaVersion 1 a schemaVersion 2', () => {
        const oldSave = {
            schemaVersion: 1,
            player: { characterId: 'ana', name: 'Ana', xp: 80, level: 1 },
            settings: { voice: true, voiceId: 'voz-antigua' },
            locations: { castell: { unlocked: true, completed: false, activities: {} } },
            fragments: {},
            stats: { activitiesCompleted: 1 }
        };
        localStorage.setItem(storageKey(), JSON.stringify(oldSave));

        strictEqual(engine.loadState(), true);
        const state = engine.getState();

        strictEqual(state.schemaVersion, 2);
        strictEqual(state.player.characterId, 'ana');
        strictEqual(state.player.xp, 80);
        strictEqual(state.settings.voiceId, 'voz-antigua', 'conserva la voz guardada válida');
        strictEqual(state.stats.activitiesCompleted, 1);
        strictEqual(state.stats.triviaAnswered, 0, 'estadísticas nuevas con valor por defecto');
        strictEqual(state.stats.sequenceBestLength, 0);
    });

    test('acepta un bloque "progress" y lo integra en el estado del juego', () => {
        const progressSave = {
            schemaVersion: 2,
            player: { characterId: 'pol', name: 'Pol', xp: 420, level: 3 },
            settings: { voice: true, voiceId: 'google-es' },
            progress: {
                locations: {
                    castell: { unlocked: true, completed: true, activities: { 'castell-heraldry': { completed: true } } }
                },
                fragments: { castell: { id: 'castell', name: 'Fragmento de la Torre', icon: '🏰' } },
                stats: { activitiesCompleted: 2 }
            }
        };
        localStorage.setItem(storageKey(), JSON.stringify(progressSave));

        strictEqual(engine.loadState(), true);
        const state = engine.getState();

        strictEqual(state.schemaVersion, 2);
        strictEqual(state.player.xp, 420);
        strictEqual(state.settings.voiceId, 'google-es');
        strictEqual(state.locations.castell.completed, true);
        strictEqual(state.fragments.castell.id, 'castell');
        strictEqual(state.stats.activitiesCompleted, 2);
        strictEqual(state.locations.iglesia.unlocked, false, 'el resto de localizaciones quedan por defecto');
    });

    test('saveState()/loadState() (y alias save()/load()) hacen round-trip con schemaVersion 2', () => {
        setToastSpy();
        engine.updateState('player.characterId', 'marina');
        engine.updateState('player.name', 'Marina');
        engine.updateState('player.xp', 150);
        engine.updateState('settings.voiceId', 'google-es');

        strictEqual(engine.saveState(), true, 'saveState debe devolver true si guarda');
        strictEqual(toastCalls.length, 0);

        const stored = JSON.parse(localStorage.getItem(storageKey()));
        strictEqual(stored.schemaVersion, 2, 'la partida serializada incluye schemaVersion 2');

        engine.state = engine.getInitialState();
        strictEqual(engine.load(), true, 'el alias load() debe cargar la partida');
        strictEqual(engine.getState().player.characterId, 'marina');
        strictEqual(engine.getState().player.xp, 150);
        strictEqual(engine.getState().settings.voiceId, 'google-es');
        strictEqual(engine.save(), true, 'el alias save() debe seguir funcionando');
    });

    test('saveState() captura QuotaExceededError, no lanza y avisa una única vez por sesión', () => {
        const key = storageKey();
        localStorage.setItem = function (k, v) {
            if (k === key) {
                const error = new Error('QuotaExceededError');
                error.name = 'QuotaExceededError';
                error.code = 22;
                throw error;
            }
            return Object.getPrototypeOf(localStorage).setItem.call(this, k, v);
        };

        setToastSpy();
        const saveErrors = [];
        listen('saveError', (detail) => saveErrors.push(detail));

        try {
            engine.updateState('player.xp', 10);

            let threw = false;
            let firstResult;
            try {
                firstResult = engine.saveState();
            } catch (e) {
                threw = true;
            }

            strictEqual(threw, false, 'saveState() no debe lanzar excepciones no controladas');
            strictEqual(firstResult, false, 'saveState() devuelve false si no puede guardar');
            strictEqual(toastCalls.length, 1, 'debe mostrar un toast de aviso');
            strictEqual(toastCalls[0].message,
                'No se pudo guardar el progreso (modo privado o almacenamiento lleno)');
            strictEqual(toastCalls[0].type, 'warning');
            strictEqual(saveErrors.length, 1, 'debe emitir el evento saveError');
            strictEqual(saveErrors[0].quotaExceeded, true);
            strictEqual(saveErrors[0].reason, 'quota-exceeded');

            // Nuevos intentos en la misma sesión: no lanzan y no repiten el aviso
            strictEqual(engine.saveState(), false);
            strictEqual(engine.save(), false);

            threw = false;
            try {
                engine.setState({ settings: { voice: false } });
            } catch (e) {
                threw = true;
            }
            strictEqual(threw, false, 'setState() tampoco debe lanzar si falla el guardado');

            strictEqual(toastCalls.length, 1, 'el toast solo se muestra una vez por sesión');
            strictEqual(saveErrors.length, 1, 'el evento saveError tampoco se repite');
            strictEqual(engine.isQuotaExceededError({ name: 'QuotaExceededError', code: 22 }), true);
            strictEqual(engine.isQuotaExceededError({ name: 'SecurityError' }), false);
        } finally {
            delete localStorage.setItem;
        }
    });

    test('saveState() captura el bloqueo de almacenamiento en modo privado (SecurityError)', () => {
        setToastSpy();
        const warnings = [];
        listen('storageWarning', (detail) => warnings.push(detail));

        localStorage.setItem = function () {
            const error = new Error('The operation is insecure.');
            error.name = 'SecurityError';
            throw error;
        };

        try {
            let threw = false;
            let result;
            try {
                result = engine.saveState();
            } catch (e) {
                threw = true;
            }

            strictEqual(threw, false, 'un bloqueo de almacenamiento no debe romper la app');
            strictEqual(result, false);
            strictEqual(toastCalls.length, 1);
            strictEqual(toastCalls[0].message,
                'No se pudo guardar el progreso (modo privado o almacenamiento lleno)');
            strictEqual(warnings.length, 1);
            strictEqual(warnings[0].reason, 'storage-blocked');
            strictEqual(warnings[0].quotaExceeded, false);
        } finally {
            delete localStorage.setItem;
        }
    });

    test('loadState() no rompe si localStorage.getItem lanza (almacenamiento bloqueado)', () => {
        const originalGetItem = localStorage.getItem;
        const errors = [];
        listen('storageError', (detail) => errors.push(detail));

        localStorage.getItem = function () {
            const error = new Error('Access denied');
            error.name = 'SecurityError';
            throw error;
        };

        try {
            let threw = false;
            let result;
            try {
                result = engine.loadState();
            } catch (e) {
                threw = true;
            }

            strictEqual(threw, false, 'loadState() no debe lanzar si el almacenamiento está bloqueado');
            strictEqual(result, false);
            strictEqual(errors.length, 1, 'debe emitir storageError');
            strictEqual(errors[0].operation, 'load');
            strictEqual(engine.getState().player.xp, 0, 'la app sigue usable con estado limpio');
        } finally {
            delete localStorage.getItem;
            if (localStorage.getItem !== originalGetItem) {
                localStorage.getItem = originalGetItem;
            }
        }
    });
});
