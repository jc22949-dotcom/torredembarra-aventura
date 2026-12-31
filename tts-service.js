/**
 * TORREDEMBARRA ADVENTURE - SERVICIO DE TEXTO A VOZ (TTS)
 * Fase 3A: narrador natural, selección inteligente de voz, soporte híbrido
 * de audio pregrabado (MP3/OGG) con fallback a Web Speech API.
 *
 * Controles: play, pause, resume, stop, volume, rate, pitch
 * Voces: español (es-*) y catalán (ca-* / Català / Joana) para futuro bilingüe
 */

// Palabras clave de voces neuronales / modernas (se comparan en minúsculas y sin acentos)
const PREMIUM_VOICE_KEYWORDS = [
    'natural',
    'online',
    'neural',
    'google',
    'enhanced',
    'premium',
    'microsoft helena',
    'microsoft alvaro',
    'microsoft elvira',
    'monica',
    'jorge',
    'paulina',
    'luciana',
    // Catalán (futuro bilingüe)
    'catala',
    'joana'
];

// Voces robóticas / antiguas que queremos evitar siempre que haya alternativa
const ROBOTIC_VOICE_KEYWORDS = [
    'espeak',
    'festival',
    'microsoft sabina'
];

class TTSService {
    constructor() {
        this.synth = (typeof window !== 'undefined' && window.speechSynthesis) || null;
        this.enabled = true;
        this.voice = null;
        this.voiceId = null;          // voiceURI elegido por el usuario (null = automático)
        this.voices = [];
        this.queue = [];
        this.isSpeaking = false;
        this.isPaused = false;
        this.currentUtterance = null;
        this.currentAudio = null;
        this._pendingResolve = null;

        // Callbacks que consume la UI
        this.onSpeakStart = null;
        this.onSpeakEnd = null;
        this.onPause = null;
        this.onResume = null;
        this.onVoicesChanged = null;
        this.onNoVoice = null;
        this.onFallbackVoice = null;

        // Fallback de voz ca-ES -> es-ES: se avisa una sola vez por sesión
        this._fallbackVoiceNotified = false;
        this._lastFallbackVoice = null;

        // Configuración de voz cálida y natural para narración infantil
        this.config = {
            rate: 0.96,     // Velocidad ligeramente pausada = más natural
            pitch: 1.04,    // Tono ligeramente cálido
            volume: 1.0,
            lang: 'es-ES'
        };

        this.init();
    }

    init() {
        if (this.synth) {
            // Carga asíncrona de voces: algunos navegadores las entregan
            // después del primer getVoices() y avisan mediante onvoiceschanged
            if ('onvoiceschanged' in this.synth) {
                this.synth.onvoiceschanged = () => this.loadVoices();
            } else if (typeof this.synth.addEventListener === 'function') {
                this.synth.addEventListener('voiceschanged', () => this.loadVoices());
            }
        }

        this.loadVoices();

        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            // Verificar si el usuario ya interactuó (necesario en algunos navegadores)
            document.addEventListener('click', () => this.unlockAudio(), { once: true });
            document.addEventListener('keydown', () => this.unlockAudio(), { once: true });

            // Reanudar si se pausa por cambio de pestaña
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && this.isPaused) {
                    this.resume();
                }
            });
        }
    }

    // ========================================
    // SELECCIÓN INTELIGENTE DE VOZ
    // ========================================

    /**
     * Normaliza un idioma a formato BCP-47 en minúsculas (es_ES -> es-es).
     */
    _normalizeLang(lang) {
        return String(lang || '').trim().toLowerCase().replace(/_/g, '-');
    }

    /**
     * Minúsculas y sin acentos, para comparar nombres de voz con robustez
     * ("Mónica" == "monica", "Català" == "catala").
     */
    _stripAccents(value) {
        const str = String(value ?? '');
        return typeof str.normalize === 'function'
            ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            : str;
    }

    /**
     * Evalúa y puntúa una voz según su naturalidad para el idioma objetivo.
     * - +100 por cada palabra clave de voz neuronal/moderna.
     * - -50 por cada palabra clave de voz robótica/antigua.
     * - -Infinity si la voz no pertenece al idioma objetivo.
     *
     * @param {SpeechSynthesisVoice} voice
     * @param {string} [targetLang='es-ES'] Idioma objetivo ('es-ES', 'ca-ES', ...)
     * @returns {number} Puntuación de naturalidad
     */
    scoreVoice(voice, targetLang = this.config.lang) {
        if (!voice) return -Infinity;

        const target = this._normalizeLang(targetLang) || 'es-es';
        const targetBase = target.split('-')[0];
        const lang = this._normalizeLang(voice.lang);
        const langBase = lang.split('-')[0] || '';
        const name = this._stripAccents(voice.name).toLowerCase();

        // Detección de idioma: por código BCP-47 y, como refuerzo, por nombre
        // (Català / Joana para catalán; Español / Spanish para español)
        const nameSaysCatalan = /(catala|joana)/.test(name);
        const nameSaysSpanish = /(espanol|spanish)/.test(name);
        const nameSaysKnownSpanish = /(helena|alvaro|elvira|sabina|monica|jorge|paulina|luciana|pablo)/.test(name);

        const looksCatalan = langBase === 'ca'
            || (!langBase && nameSaysCatalan)
            || (langBase !== '' && langBase !== 'es' && langBase !== 'en' && nameSaysCatalan);
        const looksSpanish = langBase
            ? (langBase === 'es' || (langBase !== 'ca' && nameSaysSpanish))
            : (nameSaysSpanish || nameSaysKnownSpanish);

        let matchesLanguage;
        if (!langBase) {
            // Voz sin código de idioma: decidimos por el nombre; si no es
            // concluyente, asumimos que pertenece al idioma objetivo
            if (targetBase === 'ca') matchesLanguage = looksCatalan || !looksSpanish;
            else if (targetBase === 'es') matchesLanguage = looksSpanish || !looksCatalan;
            else matchesLanguage = true;
        } else if (targetBase === 'ca') {
            matchesLanguage = looksCatalan;
        } else if (targetBase === 'es') {
            // Una voz catalana no debe colarse como voz española
            matchesLanguage = looksSpanish && !(looksCatalan && langBase !== 'es');
        } else {
            matchesLanguage = langBase === targetBase;
        }
        if (!matchesLanguage) return -Infinity;

        let score = 0;
        for (const keyword of PREMIUM_VOICE_KEYWORDS) {
            if (name.includes(keyword)) score += 100;
        }
        for (const keyword of ROBOTIC_VOICE_KEYWORDS) {
            if (name.includes(keyword)) score -= 50;
        }

        return score;
    }

    /**
     * Ordena una lista de voces de mayor a menor naturalidad para el idioma
     * objetivo. En empate, prioriza la variante regional exacta (es-ES, ca-ES).
     */
    _sortVoicesByNaturalness(voices, targetLang) {
        const target = this._normalizeLang(targetLang);
        const safeScore = (voice) => {
            const score = this.scoreVoice(voice, targetLang);
            return Number.isFinite(score) ? score : -1000;
        };

        return voices
            .map((voice, index) => ({ voice, index, score: safeScore(voice) }))
            .sort((a, b) => {
                if (b.score !== a.score) return b.score - a.score;
                const aExact = this._normalizeLang(a.voice.lang) === target ? 1 : 0;
                const bExact = this._normalizeLang(b.voice.lang) === target ? 1 : 0;
                if (bExact !== aExact) return bExact - aExact;
                return a.index - b.index;
            })
            .map(entry => entry.voice);
    }

    /**
     * Elige la voz más natural disponible para el idioma objetivo.
     * Devuelve null si no hay ninguna voz en ese idioma (para no leer en otro idioma).
     */
    pickBestVoice(targetLang = this.config.lang) {
        if (!this.voices.length) return null;

        const eligible = this.voices.filter(v => Number.isFinite(this.scoreVoice(v, targetLang)));
        if (!eligible.length) return null;

        return this._sortVoicesByNaturalness(eligible, targetLang)[0] || null;
    }

    /**
     * Elige la voz automática para el idioma objetivo aplicando el fallback
     * ca-ES -> es-ES cuando no hay ninguna voz catalana instalada.
     * Si tampoco hay voces en español devuelve voice=null (se mantiene el
     * aviso de "voz no disponible").
     *
     * @param {string} [targetLang=this.config.lang]
     * @returns {{ voice: object|null, fallbackUsed: boolean, requestedLang: string, fallbackLang: string|null }}
     */
    _resolveAutomaticVoice(targetLang = this.config.lang) {
        const requested = this._normalizeLang(targetLang) || 'es-es';
        const requestedBase = requested.split('-')[0];
        let voice = this.pickBestVoice(targetLang);
        let fallbackUsed = false;
        let fallbackLang = null;

        // Solo tiene sentido el fallback si ya hay voces cargadas (si aún no
        // han llegado, no es que falte catalán: es que no hay nada todavía).
        if (!voice && requestedBase === 'ca' && this.voices.length > 0) {
            const spanishVoice = this.pickBestVoice('es-ES');
            if (spanishVoice) {
                voice = spanishVoice;
                fallbackUsed = true;
                fallbackLang = spanishVoice.lang || 'es-ES';
            }
        }

        return { voice, fallbackUsed, requestedLang: targetLang || this.config.lang, fallbackLang };
    }

    /**
     * Aplica la voz automática y, si se ha usado el fallback ca -> es,
     * emite onFallbackVoice / evento 'tts:fallbackvoice' una sola vez por sesión.
     */
    _applyAutomaticVoice(targetLang = this.config.lang) {
        const resolved = this._resolveAutomaticVoice(targetLang);
        this.voice = resolved.voice || null;

        if (resolved.fallbackUsed) {
            this._notifyFallbackVoice(resolved);
        }
        return this.voice;
    }

    _notifyFallbackVoice(resolved) {
        if (this._fallbackVoiceNotified) return;

        this._fallbackVoiceNotified = true;
        const detail = {
            requestedLang: resolved?.requestedLang || 'ca-ES',
            fallbackLang: resolved?.fallbackLang || 'es-ES',
            voiceName: resolved?.voice?.name || null,
            voiceURI: resolved?.voice?.voiceURI || null
        };
        this._lastFallbackVoice = detail;

        console.info('[TTS] Voz no disponible en', detail.requestedLang,
            '; usando voz alternativa:', detail.voiceName || detail.fallbackLang);

        this._notify(this.onFallbackVoice, detail);

        // Evento opcional para módulos que prefieran escuchar en vez de usar callback
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try {
                const event = (typeof CustomEvent !== 'undefined')
                    ? new CustomEvent('tts:fallbackvoice', { detail })
                    : new Event('tts:fallbackvoice');
                window.dispatchEvent(event);
            } catch (e) {
                // Entorno sin soporte de eventos: el callback ya ha avisado
            }
        }
    }

    _getSynthVoices() {
        if (!this.synth || typeof this.synth.getVoices !== 'function') return [];
        try {
            return Array.from(this.synth.getVoices() || []);
        } catch (e) {
            console.warn('[TTS] No se pudieron obtener las voces:', e);
            return [];
        }
    }

    _isSpanishOrCatalanVoice(voice) {
        if (!voice) return false;
        const langBase = this._normalizeLang(voice.lang).split('-')[0];
        const name = this._stripAccents(voice.name).toLowerCase();
        if (langBase) {
            return langBase === 'es' || langBase === 'ca' || /(catala|joana|espanol|spanish)/.test(name);
        }
        return /(catala|joana|espanol|spanish|helena|alvaro|elvira|sabina|monica|jorge|paulina|luciana|pablo)/.test(name);
    }

    loadVoices() {
        this.voices = this._getSynthVoices();

        let selected = null;

        // 1) Respetar la voz elegida por el usuario (si sigue disponible)
        if (this.voiceId) {
            selected = this.voices.find(v => v.voiceURI === this.voiceId) || null;
            // Si ya hay voces cargadas y la voz guardada no existe en este
            // dispositivo, volvemos al modo automático
            if (!selected && this.voices.length > 0) {
                this.voiceId = null;
            }
        }

        // 2) Automático: la voz más natural en el idioma configurado
        //    (con fallback ca-ES -> es-ES si no hay voces catalanas)
        if (!selected) {
            selected = this._applyAutomaticVoice(this.config.lang);
        }

        this.voice = selected || null;

        if (this.voice) {
            console.log('[TTS] Voz seleccionada:', this.voice.name, this.voice.lang, this.voice.localService ? '(local)' : '(online)');
        } else if (this.voices.length === 0) {
            console.log('[TTS] Voces aún no disponibles');
        } else {
            console.warn('[TTS] No hay voces en español/catalán disponibles');
        }

        // La UI repuebla el selector y refleja la voz efectiva
        this._notify(this.onVoicesChanged, this.getAvailableVoices(), this.voice);
    }

    unlockAudio() {
        if (this.synth && this.synth.pending) {
            this.synth.resume();
        }
    }

    setEnabled(enabled) {
        this.enabled = enabled;
        if (!enabled) {
            this.stop();
        }
    }

    /**
     * Selecciona una voz concreta por su voiceURI. Sin argumento (o null/'')
     * vuelve al modo automático (mejor voz disponible).
     */
    setVoice(voiceURI) {
        if (!voiceURI) {
            this.voiceId = null;
            return this._applyAutomaticVoice(this.config.lang);
        }

        this.voiceId = voiceURI;
        const voices = this.voices.length ? this.voices : this._getSynthVoices();
        const match = voices.find(v => v.voiceURI === voiceURI) || null;
        if (match) {
            this.voice = match;
        } else if (!this.voice) {
            this.voice = this._applyAutomaticVoice(this.config.lang);
        }
        return this.voice;
    }

    setConfig(config) {
        this.config = { ...this.config, ...config };

        // Si cambia el idioma objetivo y no hay voz fijada, recalcular automática
        // (con fallback ca-ES -> es-ES si faltan voces catalanas)
        if (config && Object.prototype.hasOwnProperty.call(config, 'lang') && !this.voiceId) {
            this._applyAutomaticVoice(this.config.lang);
        }

        // Aplicar volumen en vivo si hay un audio pregrabado sonando
        if (config && config.volume != null && this.currentAudio) {
            const vol = Number(config.volume);
            if (Number.isFinite(vol)) {
                try { this.currentAudio.volume = Math.max(0, Math.min(1, vol)); } catch (e) { /* ignorar */ }
            }
        }
    }

    /**
     * Sincroniza el idioma de narración con el idioma de la interfaz (Fase 4B).
     * Acepta 'es', 'ca' o códigos BCP-47 ('es-ES', 'ca-ES', 'ca_ES'...).
     * Cualquier valor desconocido cae a español.
     * @param {string} lang
     * @returns {string} código BCP-47 aplicado ('es-ES' | 'ca-ES')
     */
    setLanguage(lang) {
        const base = String(lang || '').trim().toLowerCase().replace(/_/g, '-').split('-')[0];
        const target = base === 'ca' ? 'ca-ES' : 'es-ES';
        this.setConfig({ lang: target });
        return target;
    }

    /**
     * Voces disponibles en español y catalán, ordenadas por naturalidad.
     */
    getAvailableVoices() {
        const valid = this.voices.filter(v => this._isSpanishOrCatalanVoice(v));
        // Ordenar cada idioma por su propia naturalidad (ES con es-ES, CA con ca-ES)
        const spanish = valid.filter(v => Number.isFinite(this.scoreVoice(v, 'es-ES')));
        const catalan = valid.filter(v => !spanish.includes(v) && Number.isFinite(this.scoreVoice(v, 'ca-ES')));

        return [
            ...this._sortVoicesByNaturalness(spanish, 'es-ES'),
            ...this._sortVoicesByNaturalness(catalan, 'ca-ES')
        ].map(v => ({
            name: v.name,
            lang: v.lang,
            localService: v.localService,
            voiceURI: v.voiceURI,
            isCurrent: v === this.voice,
            score: this.scoreVoice(v, this.config.lang)
        }));
    }

    // ========================================
    // NORMALIZACIÓN DE TEXTO (PAUSAS NATURALES)
    // ========================================

    /**
     * Prepara el texto antes de locutarlo para que el narrador "respire":
     * - Saltos de línea -> punto y espacio (o simple espacio si ya hay puntuación).
     * - Puntos suspensivos (… o ...) -> pausa con punto.
     * - Limpia espacios duplicados y puntuación duplicada.
     */
    normalizeText(text) {
        if (text == null) return '';

        let result = String(text).replace(/\r\n?/g, '\n');

        // Saltos de línea -> pausa natural
        result = result.replace(/[ \t]*\n+[ \t]*/g, (match, offset, str) => {
            const prev = offset > 0 ? str[offset - 1] : '';
            return /[.!?…:;]/.test(prev) ? ' ' : '. ';
        });

        // Puntos suspensivos -> pausa con punto (salvo que ya les siga puntuación)
        result = result.replace(/…+|\.{3,}/g, (match, offset, str) => {
            const next = str[offset + match.length] || '';
            return /[.!?,;:¿¡]/.test(next) ? '' : '. ';
        });

        return result
            .replace(/[ \t]+([,.;:!?])/g, '$1')                 // sin espacio antes de signos
            .replace(/\.{2,}/g, '.')                             // sin puntos duplicados
            .replace(/([.!?])(?=[A-ZÁÉÍÓÚÜÑ¿¡])/g, '$1 ')       // espacio tras fin de frase
            .replace(/[ \t]{2,}/g, ' ')                          // espacios múltiples
            .replace(/^[\s.]+/, '')                              // sin puntuación inicial sobrante
            .trim();
    }

    // ========================================
    // REPRODUCCIÓN (AUDIO PREGRABADO + SÍNTESIS)
    // ========================================

    _getAudioConstructor() {
        if (typeof Audio !== 'undefined') return Audio;
        if (typeof window !== 'undefined' && typeof window.Audio !== 'undefined') return window.Audio;
        return null;
    }

    _getUtteranceConstructor() {
        if (typeof SpeechSynthesisUtterance !== 'undefined') return SpeechSynthesisUtterance;
        if (typeof window !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined') {
            return window.SpeechSynthesisUtterance;
        }
        return null;
    }

    _supportsAudio() {
        return !!this._getAudioConstructor();
    }

    _notify(callback, ...args) {
        if (typeof callback !== 'function') return;
        try {
            callback.apply(this, args);
        } catch (e) {
            console.warn('[TTS] Error en callback:', e);
        }
    }

    _settlePending() {
        const resolve = this._pendingResolve;
        this._pendingResolve = null;
        if (resolve) {
            try { resolve(); } catch (e) { /* ignorar */ }
        }
    }

    _notifyNoVoice(reason = 'no-voice') {
        console.warn('[TTS] Voz no disponible en este dispositivo:', reason);
        this._notify(this.onNoVoice, reason);

        // Evento opcional por si algún módulo prefiere escuchar en vez de usar callback
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try {
                const event = (typeof CustomEvent !== 'undefined')
                    ? new CustomEvent('tts:novoice', { detail: { reason } })
                    : new Event('tts:novoice');
                window.dispatchEvent(event);
            } catch (e) {
                // Entorno sin soporte de eventos: el callback ya ha avisado
            }
        }
    }

    /**
     * Reproduce texto con voz sintética (Web Speech API).
     * Si no hay voz disponible, avisa mediante onNoVoice en lugar de fallar en silencio.
     */
    _speakWithSynth(text, options = {}) {
        if (!text) {
            this._finishSilently();
            return;
        }

        const Utterance = this._getUtteranceConstructor();
        if (!this.synth || typeof this.synth.speak !== 'function' || !Utterance) {
            this._finishWithoutVoice('unsupported');
            return;
        }

        // Reintento por si las voces se cargaron de forma asíncrona tarde
        if (!this.voice) {
            this.loadVoices();
        }
        if (!this.voice) {
            this._finishWithoutVoice('no-voice');
            return;
        }

        const utterance = new Utterance(text);
        utterance.voice = this.voice;
        utterance.lang = options.lang || this.voice.lang || this.config.lang;
        utterance.rate = options.rate ?? this.config.rate;
        utterance.pitch = options.pitch ?? this.config.pitch;
        utterance.volume = options.volume ?? this.config.volume;

        // Los handlers de una utterance antigua (cancelada) se ignoran para no
        // pisar el estado de la reproducción actual
        const isCurrent = () => this.currentUtterance === utterance;

        utterance.onstart = () => {
            if (!isCurrent()) return;
            this.isSpeaking = true;
            this.isPaused = false;
            this._notify(this.onSpeakStart);
        };

        utterance.onend = () => {
            if (!isCurrent()) return;
            this._finalizePlayback();
        };

        utterance.onerror = (event) => {
            if (!isCurrent()) return;
            const error = event?.error || 'unknown';
            if (error !== 'canceled' && error !== 'interrupted') {
                console.warn('[TTS] Error de síntesis de voz:', error);
            }
            this._finalizePlayback();
        };

        utterance.onpause = () => {
            if (!isCurrent()) return;
            if (!this.isPaused) {
                this.isPaused = true;
                this._notify(this.onPause);
            }
        };

        utterance.onresume = () => {
            if (!isCurrent()) return;
            if (this.isPaused) {
                this.isPaused = false;
                this._notify(this.onResume);
            }
        };

        this.currentUtterance = utterance;
        try {
            this.synth.speak(utterance);
        } catch (e) {
            console.warn('[TTS] No se pudo iniciar la síntesis de voz:', e);
            this.currentUtterance = null;
            this._finishWithoutVoice('speak-failed');
        }
    }

    /**
     * Intenta reproducir un audio pregrabado (MP3/OGG). Si falla (archivo no
     * disponible offline, error de red, autoplay bloqueado...), hace fallback
     * automático a la voz sintética con el mismo texto.
     */
    _playAudio(audioUrl, text, options = {}) {
        const AudioCtor = this._getAudioConstructor();
        if (!AudioCtor) {
            this._fallbackToSynth(text, options);
            return;
        }

        let audio;
        try {
            audio = new AudioCtor();
            audio.preload = 'auto';
            audio.src = audioUrl;
            const volume = Number(options.volume ?? this.config.volume);
            if (Number.isFinite(volume)) {
                audio.volume = Math.max(0, Math.min(1, volume));
            }
        } catch (e) {
            console.warn('[TTS] No se pudo crear el reproductor de audio:', e);
            this._fallbackToSynth(text, options);
            return;
        }

        this.currentAudio = audio;
        let finished = false;

        const releaseAudio = () => {
            audio.onplaying = null;
            audio.onended = null;
            audio.onerror = null;
        };

        const markStarted = () => {
            if (finished || this.currentAudio !== audio) return;
            if (!this.isSpeaking) {
                this.isSpeaking = true;
                this.isPaused = false;
                this._notify(this.onSpeakStart);
            }
        };

        const fallback = (reason) => {
            if (finished || this.currentAudio !== audio) return;
            finished = true;
            releaseAudio();
            this.currentAudio = null;
            this.isSpeaking = false;
            this.isPaused = false;
            try { audio.pause(); } catch (e) { /* ignorar */ }
            try {
                audio.removeAttribute('src');
                if (typeof audio.load === 'function') audio.load();
            } catch (e) { /* ignorar */ }
            console.warn(`[TTS] Audio pregrabado no disponible (${reason}); usando voz sintética.`);
            this._fallbackToSynth(text, options);
        };

        audio.onplaying = () => markStarted();

        audio.onended = () => {
            if (finished || this.currentAudio !== audio) return;
            finished = true;
            releaseAudio();
            this._finalizePlayback();
        };

        audio.onerror = () => fallback('error de carga');

        try {
            const playResult = audio.play();
            if (playResult && typeof playResult.then === 'function') {
                playResult.then(() => markStarted())
                    .catch((error) => fallback(error?.name || 'reproducción rechazada'));
            }
        } catch (e) {
            fallback(e?.name || 'excepción al reproducir');
        }
    }

    _fallbackToSynth(text, options = {}) {
        if (!text) {
            this._finishSilently();
            return;
        }
        this._speakWithSynth(text, options);
    }

    /**
     * Detiene la reproducción activa (audio o síntesis) sin tocar la cola.
     */
    _stopCurrentPlayback() {
        // 1) Audio pregrabado activo
        if (this.currentAudio) {
            const audio = this.currentAudio;
            this.currentAudio = null;
            audio.onplaying = null;
            audio.onended = null;
            audio.onerror = null;
            try { audio.pause(); } catch (e) { /* ignorar */ }
            try { audio.currentTime = 0; } catch (e) { /* ignorar */ }
        }

        // 2) Síntesis de voz activa
        this.currentUtterance = null;
        if (this.synth && typeof this.synth.cancel === 'function') {
            try { this.synth.cancel(); } catch (e) { /* ignorar */ }
        }

        this.isSpeaking = false;
        this.isPaused = false;
    }

    /**
     * Finaliza la reproducción actual con éxito/error de la voz: avisa a la UI,
     * resuelve la promesa pendiente y continúa con la cola.
     */
    _finalizePlayback() {
        this.currentUtterance = null;
        this.currentAudio = null;
        this.isSpeaking = false;
        this.isPaused = false;
        this._notify(this.onSpeakEnd);
        this._settlePending();
        this.processQueue();
    }

    /**
     * Finaliza sin locutar (p. ej. audio pregrabado sin texto de respaldo).
     */
    _finishSilently() {
        this.currentUtterance = null;
        this.currentAudio = null;
        this.isSpeaking = false;
        this.isPaused = false;
        this._settlePending();
        this.processQueue();
    }

    /**
     * No hay voz disponible ni audio que reproducir: notifica onNoVoice.
     */
    _finishWithoutVoice(reason) {
        this.currentUtterance = null;
        this.currentAudio = null;
        this.isSpeaking = false;
        this.isPaused = false;
        this._notifyNoVoice(reason);
        this._settlePending();
        this.processQueue();
    }

    /**
     * Punto de entrada híbrido:
     * - Si options.audioUrl existe y el navegador soporta audio, intenta
     *   reproducir el archivo pregrabado y, si falla, hace fallback a la voz.
     * - Si no hay audioUrl, locuta con speechSynthesis.
     *
     * @param {string} text Texto a locutar (respaldo del audio pregrabado)
     * @param {object} [options] { audioUrl, lang, rate, pitch, volume }
     * @returns {Promise<void>}
     */
    speak(text, options = {}) {
        if (!this.enabled) return Promise.resolve();

        const safeOptions = options || {};
        const normalizedText = this.normalizeText(text);
        const audioUrl = typeof safeOptions.audioUrl === 'string' ? safeOptions.audioUrl.trim() : '';

        if (!normalizedText && !audioUrl) return Promise.resolve();

        return new Promise((resolve) => {
            // Cancelar cualquier reproducción anterior y resolver su promesa
            this._stopCurrentPlayback();
            this._settlePending();
            this._pendingResolve = resolve;

            if (audioUrl && this._supportsAudio()) {
                this._playAudio(audioUrl, normalizedText, safeOptions);
                return;
            }

            this._speakWithSynth(normalizedText, safeOptions);
        });
    }

    /**
     * Alias explícito del modo híbrido: audio pregrabado primero, voz después.
     */
    playAudioOrSpeak(text, options = {}) {
        return this.speak(text, options);
    }

    queueSpeak(text, options = {}) {
        this.queue.push({ text, options });
        this.processQueue();
    }

    processQueue() {
        if (this.queue.length === 0) return;
        if (this.isSpeaking || this.currentUtterance || this.currentAudio) return;

        const next = this.queue.shift();
        this.speak(next.text, next.options);
    }

    stop() {
        this._stopCurrentPlayback();
        this.queue = [];
        this._settlePending();
    }

    pause() {
        if (!this.isSpeaking || this.isPaused) return;

        if (this.currentAudio) {
            try { this.currentAudio.pause(); } catch (e) { return; }
            this.isPaused = true;
            this._notify(this.onPause);
        } else if (this.currentUtterance && this.synth) {
            this.isPaused = true;
            this._notify(this.onPause);
            try { this.synth.pause(); } catch (e) { /* ignorar */ }
        }
    }

    resume() {
        if (!this.isPaused) return;

        if (this.currentAudio) {
            this.isPaused = false;
            this._notify(this.onResume);
            try {
                const playResult = this.currentAudio.play();
                if (playResult && typeof playResult.catch === 'function') {
                    playResult.catch(() => {
                        if (this.currentAudio) {
                            this.isPaused = true;
                        }
                    });
                }
            } catch (e) {
                this.isPaused = true;
            }
        } else if (this.currentUtterance && this.synth) {
            this.isPaused = false;
            this._notify(this.onResume);
            try { this.synth.resume(); } catch (e) { /* ignorar */ }
        } else {
            this.isPaused = false;
        }
    }

    togglePause() {
        if (this.isSpeaking && !this.isPaused) {
            this.pause();
        } else if (this.isPaused) {
            this.resume();
        }
    }

    // ========================================
    // LOCUCIONES DEL JUEGO
    // ========================================

    // Campo localizado opcional (Fase 4B) con fallback al español si i18n no está
    _localized(obj, field, fallback = '') {
        if (!obj || typeof obj !== 'object') return fallback;
        if (typeof localizedField === 'function') return localizedField(obj, field, fallback);
        const base = obj[field];
        return base !== undefined && base !== null && base !== '' ? base : fallback;
    }

    _label(key, vars, fallback) {
        return typeof t === 'function' ? t(key, vars, fallback) : fallback;
    }

    // Leer descripción completa de una localización
    speakLocation(location) {
        if (!location) return;

        const parts = [
            this._localized(location, 'name'),
            this._localized(location, 'description'),
            this._localized(location, 'history'),
            ...(location.curiosities || []).map(c =>
                this._label('tts.curiosity', { text: c }, `Dato curioso: ${c}`))
        ];

        // Si la localización tiene audio pregrabado, se intenta primero
        const options = location.audioUrl ? { audioUrl: location.audioUrl } : {};
        this.queueSpeak(parts.join('. '), options);
    }

    // Leer solo curiosidades
    speakCuriosities(location) {
        if (!location?.curiosities?.length) return;

        const text = location.curiosities.map((c, i) =>
            this._label('tts.curiosityNumbered', { index: i + 1, text: c },
                `Curiosidad ${i + 1}: ${c}`)
        ).join('. ');

        this.queueSpeak(text);
    }

    // Leer resultado de actividad completada
    speakCompletion(activity, location, reward) {
        const activityTitle = this._localized(activity, 'title');
        const locationName = this._localized(location, 'name');
        const rewardName = this._localized(reward, 'name');
        const intro = this._label('tts.completion.intro',
            { activity: activityTitle, location: locationName },
            `¡Actividad completada! ${activityTitle} en ${locationName}.`);
        const rewardText = this._label('tts.completion.reward',
            { reward: rewardName },
            `Has conseguido: ${rewardName}.`);
        const parts = [
            intro,
            rewardText,
            this._localized(reward, 'description')
        ];

        this.queueSpeak(parts.join(' '));
    }

    // Leer instrucciones de mini-juego
    speakInstructions(instructions) {
        this.queueSpeak(instructions);
    }
}

// Instancia global
if (typeof window !== 'undefined') {
    window.tts = new TTSService();
}

// Exportar
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TTSService;
}
