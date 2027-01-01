/**
 * TORREDEMBARRA ADVENTURE - CONTROLADOR DE UI
 * Manejo de vistas, renderizado, interacciones de usuario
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

// Frase de bienvenida para el botón "Probar voz" (Fase 3A)
const TTS_TEST_PHRASE = '¡Hola! Te damos la bienvenida a Torredembarra, un pueblo con mucha historia y magia junto al mar Mediterráneo.';

// ========================================
// HELPERS I18N (Fase 4B)
// ========================================

/**
 * Traduce una clave de interfaz con fallback al texto en español indicado.
 * Si i18n.js no está cargado (p. ej. tests aislados), devuelve el fallback.
 */
function uiText(key, vars, fallback) {
    if (typeof t === 'function') {
        const translated = t(key, vars, fallback);
        if (translated !== undefined && translated !== null) return translated;
    }
    return typeof fallback === 'string' && fallback ? fallback : key;
}

/**
 * Campo localizado opcional de GAME_DATA (`campo_ca`, `description_ca`...)
 * con caída al campo base en español.
 */
function uiLocalized(obj, field, fallback = '') {
    if (typeof localizedField === 'function') return localizedField(obj, field, fallback);
    if (!obj || typeof obj !== 'object') return fallback;
    const value = obj[field];
    return value !== undefined && value !== null && value !== '' ? value : fallback;
}

/**
 * Lista localizada opcional (`curiosities_ca`) con caída a la lista base.
 */
function uiLocalizedList(obj, field) {
    if (!obj || typeof obj !== 'object') return [];
    const lang = (typeof getCurrentLanguage === 'function') ? getCurrentLanguage() : 'es';
    if (lang !== 'es') {
        const localized = obj[`${field}_${lang}`];
        if (Array.isArray(localized) && localized.length) return localized;
    }
    return Array.isArray(obj[field]) ? obj[field] : [];
}

class UIController {
    constructor(gameEngine) {
        this.engine = gameEngine;
        this.currentView = 'map';
        this.activeModal = null;
        this.lastFocusedElement = null;
        this._onModalKeydown = null;
        this.toastQueue = [];
        this.isProcessingToast = false;

        this.cacheElements();
        this.bindEvents();
        this.setupEngineListeners();
        this.setupTTS();
    }

    // ========================================
    // CACHE DE ELEMENTOS DOM
    // ========================================

    cacheElements() {
        // Pantallas
        this.screens = {
            loading: document.getElementById('loading-screen'),
            start: document.getElementById('start-screen'),
            game: document.getElementById('game-screen')
        };

        // Vistas del juego
        this.views = {
            map: document.getElementById('map-view'),
            location: document.getElementById('location-view'),
            inventory: document.getElementById('inventory-view'),
            achievements: document.getElementById('achievements-view'),
            settings: document.getElementById('settings-view')
        };

        // Header del juego
        this.headerElements = {
            avatarDisplay: document.getElementById('avatar-display'),
            playerName: document.getElementById('player-name'),
            fragmentsCount: document.getElementById('fragments-count'),
            currentLocationName: document.getElementById('current-location-name'),
            inventoryBadge: document.getElementById('inventory-badge'),
            achievementsBadge: document.getElementById('achievements-badge')
        };

        // Botones de navegación
        this.navButtons = {
            inventory: document.getElementById('inventory-btn'),
            achievements: document.getElementById('achievements-btn'),
            map: document.getElementById('map-btn'),
            settings: document.getElementById('settings-btn')
        };

        // Botones de inicio
        this.startElements = {
            charactersContainer: document.getElementById('characters-container'),
            startBtn: document.getElementById('start-btn'),
            creditsBtn: document.getElementById('credits-btn'),
            newGameBtn: document.getElementById('new-game-btn')
        };

        // Vista de localización
        this.locationElements = {
            backBtn: document.getElementById('back-to-map'),
            title: document.getElementById('location-title'),
            desc: document.getElementById('location-desc'),
            content: document.getElementById('location-content')
        };

        // Inventario y logros
        this.inventoryGrid = document.getElementById('inventory-grid');
        this.inventoryEmpty = document.getElementById('inventory-empty');
        this.achievementsGrid = document.getElementById('achievements-grid');

        // Ajustes
        this.settingsElements = {
            musicToggle: document.getElementById('music-toggle'),
            sfxToggle: document.getElementById('sfx-toggle'),
            voiceToggle: document.getElementById('voice-toggle'),
            highContrastToggle: document.getElementById('high-contrast-toggle'),
            reducedMotionToggle: document.getElementById('reduced-motion-toggle'),
            dyslexicFontToggle: document.getElementById('dyslexic-font-toggle'),
            languageSelect: document.getElementById('language-select'),
            changeExplorer: document.getElementById('change-explorer'),
            resetProgress: document.getElementById('reset-progress')
        };

        // Voz del narrador (Fase 3A)
        this.voiceElements = {
            select: document.getElementById('tts-voice-select'),
            testBtn: document.getElementById('tts-test-voice'),
            rate: document.getElementById('tts-rate'),
            rateValue: document.getElementById('tts-rate-value'),
            pitch: document.getElementById('tts-pitch'),
            pitchValue: document.getElementById('tts-pitch-value')
        };

        // Modal y toasts
        this.modalOverlay = document.getElementById('modal-overlay');
        this.modal = document.getElementById('modal');
        this.modalContent = document.getElementById('modal-content');
        this.modalClose = document.getElementById('modal-close');
        this.toastContainer = document.getElementById('toast-container');

        // Footer hint
        this.footerHint = document.getElementById('footer-hint');

        // Mapa: rutas SVG + pins HTML (mismo marco 1000 x 625)
        this.mapRoutes = document.getElementById('map-routes');
        this.mapLocations = document.getElementById('map-locations');
        this.mapHint = document.getElementById('map-hint');
    }

    // ========================================
    // EVENT LISTENERS
    // ========================================

    bindEvents() {
        // Selección de personaje
        this.startElements.charactersContainer.addEventListener('click', (e) => {
            const card = e.target.closest('.character-card');
            if (card) this.selectCharacter(card.dataset.characterId);
        });

        // Botón comenzar
        this.startElements.startBtn.addEventListener('click', () => this.startGame());

        // Botón créditos
        this.startElements.creditsBtn.addEventListener('click', () => this.showCredits());

        // Botón nueva partida
        this.startElements.newGameBtn.addEventListener('click', () => this.confirmNewGame());

        // Navegación principal
        Object.entries(this.navButtons).forEach(([view, btn]) => {
            btn.addEventListener('click', () => this.switchView(view));
        });

        // Volver al mapa
        this.locationElements.backBtn.addEventListener('click', () => this.switchView('map'));

        // Ajustes
        Object.entries(this.settingsElements).forEach(([key, el]) => {
            if (el && key !== 'resetProgress' && key !== 'languageSelect' && key !== 'changeExplorer') {
                el.addEventListener('change', () => this.engine.updateSetting(key.replace('Toggle', '').toLowerCase(), el.checked));
            }
        });
        if (this.settingsElements.languageSelect) {
            this.settingsElements.languageSelect.addEventListener('change', (e) => {
                this.changeLanguage(e?.target?.value);
            });
        }
        if (this.settingsElements.resetProgress) {
            this.settingsElements.resetProgress.addEventListener('click', () => this.confirmReset());
        }
        if (this.settingsElements.changeExplorer) {
            this.settingsElements.changeExplorer.addEventListener('click', () => this.changeExplorer());
        }

        // Voz del narrador (Fase 3A)
        this.bindVoiceEvents();

        // Modal
        this.modalClose.addEventListener('click', () => this.closeModal());
        this.modalOverlay.addEventListener('click', (e) => {
            if (e.target === this.modalOverlay) this.closeModal();
        });

        // Teclado
        document.addEventListener('keydown', (e) => this.handleKeydown(e));

        // Mapa - delegación de eventos en los pins HTML
        if (this.mapLocations) {
            this.mapLocations.addEventListener('click', (e) => this.handleMapClick(e));
        }

        // Prevenir zoom en doble tap en móviles
        document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
    }

    setupEngineListeners() {
        this.engine.on('stateChange', () => this.render());
        this.engine.on('characterSelected', (char) => this.onCharacterSelected(char));
        this.engine.on('locationUnlocked', (locId) => this.onLocationUnlocked(locId));
        this.engine.on('locationComplete', (locId) => this.onLocationComplete(locId));
        this.engine.on('activityStart', (data) => this.onActivityStart(data));
        this.engine.on('activityComplete', (data) => this.onActivityComplete(data));
        this.engine.on('fragmentCollected', (fragment) => this.onFragmentCollected(fragment));
        this.engine.on('itemObtained', (item) => this.onItemObtained(item));
        this.engine.on('achievementUnlocked', (achievement) => this.onAchievementUnlocked(achievement));
        this.engine.on('levelUp', (level) => this.showToast(
            uiText('toast.levelUp', { level }, `¡Subiste al nivel ${level}!`), 'success', '⬆️'));
        this.engine.on('load', () => this.onGameLoad());
        this.engine.on('reset', () => this.onGameReset());
    }

    setupTTS() {
        if (!window.tts) return;
        
        window.tts.onSpeakStart = () => {
            const btn = document.querySelector('.location-tts-btn');
            if (btn) btn.classList.add('speaking');
            this.showTTSControls(true);
        };
        
        window.tts.onSpeakEnd = () => {
            const btn = document.querySelector('.location-tts-btn');
            if (btn) btn.classList.remove('speaking');
            // Ocultar controles tras un delay si no hay cola
            setTimeout(() => {
                if (!window.tts.isSpeaking && window.tts.queue.length === 0) {
                    this.showTTSControls(false);
                }
            }, 500);
        };
        
        window.tts.onPause = () => {
            this.updateTTSControlsState('paused');
        };
        
        window.tts.onResume = () => {
            this.updateTTSControlsState('playing');
        };

        // Fase 3A: las voces pueden cargarse de forma asíncrona; repoblar el selector
        window.tts.onVoicesChanged = () => {
            this.populateVoiceSelect();
        };

        // Fase 3A: avisar al usuario si el dispositivo no tiene voz disponible
        window.tts.onNoVoice = () => this.handleNoVoice();

        // Fallback ca-ES -> es-ES: aviso discreto una sola vez por sesión
        window.tts.onFallbackVoice = () => this.handleFallbackVoice();

        // Poblar el selector con las voces ya disponibles y restaurar la voz guardada
        this.applyVoiceSetting();
    }

    // ========================================
    // VOZ DEL NARRADOR (FASE 3A)
    // ========================================

    bindVoiceEvents() {
        const { select, testBtn, rate, pitch } = this.voiceElements;

        if (select) {
            select.addEventListener('change', () => this.onVoiceSelectChange());
        }

        if (testBtn) {
            testBtn.addEventListener('click', () => this.handleVoiceTest());
        }

        if (rate) {
            rate.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                if (!Number.isFinite(value)) return;
                window.tts?.setConfig({ rate: value });
                if (this.voiceElements.rateValue) {
                    this.voiceElements.rateValue.textContent = `${this.formatVoiceAdjustment(value)}x`;
                }
            });
        }

        if (pitch) {
            pitch.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                if (!Number.isFinite(value)) return;
                window.tts?.setConfig({ pitch: value });
                if (this.voiceElements.pitchValue) {
                    this.voiceElements.pitchValue.textContent = `${this.formatVoiceAdjustment(value)}x`;
                }
            });
        }
    }

    formatVoiceAdjustment(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return '';
        return num.toFixed(2).replace(/0$/, '');
    }

    /**
     * Puebla <select id="tts-voice-select"> con la opción automática y las
     * voces disponibles en español (ES) y catalán (CA), agrupadas por idioma.
     */
    populateVoiceSelect() {
        const select = this.voiceElements.select;
        if (!select) return;

        const tts = window.tts;
        const voices = (tts && typeof tts.getAvailableVoices === 'function')
            ? tts.getAvailableVoices()
            : [];
        const selectedVoiceId = tts?.voiceId || null;

        const langOf = (voice) => String(voice.lang || '').toLowerCase();
        const spanish = voices.filter(v => langOf(v).startsWith('es'));
        const catalan = voices.filter(v => langOf(v).startsWith('ca'));
        const other = voices.filter(v => !spanish.includes(v) && !catalan.includes(v));

        const renderOptions = (list) => list.map(v => {
            const label = v.lang ? `${v.name} (${v.lang})` : v.name;
            return `<option value="${escapeHtml(v.voiceURI)}">${escapeHtml(label)}</option>`;
        }).join('');

        const autoLabel = uiText('settings.voiceAuto', null, 'Automática (Mejor voz disponible)');
        let html = `<option value="">${escapeHtml(autoLabel)}</option>`;
        if (spanish.length) html += `<optgroup label="${escapeHtml(uiText('settings.voiceGroupEs', null, 'Español'))}">${renderOptions(spanish)}</optgroup>`;
        if (catalan.length) html += `<optgroup label="${escapeHtml(uiText('settings.voiceGroupCa', null, 'Català'))}">${renderOptions(catalan)}</optgroup>`;
        if (other.length) html += `<optgroup label="${escapeHtml(uiText('settings.voiceGroupOther', null, 'Otras'))}">${renderOptions(other)}</optgroup>`;

        select.innerHTML = html;

        // Mantener la voz elegida por el usuario si sigue disponible
        const hasSelected = selectedVoiceId && voices.some(v => v.voiceURI === selectedVoiceId);
        select.value = hasSelected ? selectedVoiceId : '';

        // Pista visual de la voz automática efectiva (sin alterar el texto de la opción)
        if (!hasSelected && tts?.voice) {
            select.title = uiText('settings.voiceAutoTitle',
                { name: tts.voice.name, lang: tts.voice.lang },
                `Voz automática actual: ${tts.voice.name} (${tts.voice.lang})`);
        } else {
            select.title = '';
        }
    }

    /**
     * Restaura la voz guardada en el estado (settings.voiceId) y sincroniza el selector.
     */
    applyVoiceSetting() {
        const settings = this.engine?.getState?.()?.settings || {};
        const savedVoiceId = typeof settings.voiceId === 'string' && settings.voiceId
            ? settings.voiceId
            : null;

        if (window.tts && typeof window.tts.setVoice === 'function') {
            window.tts.setVoice(savedVoiceId);
        }
        this.populateVoiceSelect();
    }

    onVoiceSelectChange() {
        const select = this.voiceElements.select;
        if (!select) return;

        const voiceId = select.value || null;

        if (window.tts && typeof window.tts.setVoice === 'function') {
            window.tts.setVoice(voiceId);
        }
        if (this.engine && typeof this.engine.setState === 'function') {
            this.engine.setState({ settings: { voiceId } });
        }

        // Refrescar la pista de la voz automática si se ha vuelto a "Automática"
        this.populateVoiceSelect();
    }

    /**
     * Reproduce una frase corta de bienvenida con la voz seleccionada.
     */
    handleVoiceTest() {
        if (!window.tts || typeof window.tts.speak !== 'function') {
            this.handleNoVoice();
            return;
        }
        window.tts.stop();
        window.tts.speak(uiText('tts.testPhrase', null, TTS_TEST_PHRASE));
    }

    /**
     * Aviso (toast) cuando no hay voces disponibles. Se limita la frecuencia
     * para no repetir el aviso si hay varias locuciones en cola.
     */
    handleNoVoice() {
        const now = Date.now();
        if (this._lastNoVoiceToastAt && now - this._lastNoVoiceToastAt < 4000) return;
        this._lastNoVoiceToastAt = now;
        this.showToast(uiText('tts.noVoice', null, 'Voz no disponible en este dispositivo'), 'warning', '🔇');
    }

    /**
     * Aviso discreto cuando el idioma es catalán pero el dispositivo no
     * tiene voces ca-* y TTS usa la mejor voz española como alternativa.
     * Se muestra una sola vez por sesión.
     */
    handleFallbackVoice() {
        if (this._fallbackVoiceToastShown) return;
        this._fallbackVoiceToastShown = true;
        this.showToast(
            uiText('tts.fallbackVoice', null,
                "Veu en català no instal·lada en aquest dispositiu; s'usa veu alternativa"),
            'info', '🔈');
    }

    /**
     * Sincroniza selector y sliders de voz con la configuración actual de TTS.
     */
    syncVoiceControls() {
        const config = window.tts?.config || {};

        if (this.voiceElements.rate && typeof config.rate === 'number') {
            this.voiceElements.rate.value = String(config.rate);
            if (this.voiceElements.rateValue) {
                this.voiceElements.rateValue.textContent = `${this.formatVoiceAdjustment(config.rate)}x`;
            }
        }

        if (this.voiceElements.pitch && typeof config.pitch === 'number') {
            this.voiceElements.pitch.value = String(config.pitch);
            if (this.voiceElements.pitchValue) {
                this.voiceElements.pitchValue.textContent = `${this.formatVoiceAdjustment(config.pitch)}x`;
            }
        }

        this.populateVoiceSelect();
    }

    showTTSControls(show) {
        let panel = document.getElementById('tts-control-panel');
        if (show) {
            if (!panel) {
                panel = this.createTTSControlPanel();
                document.body.appendChild(panel);
            }
            panel.classList.add('visible');
        } else if (panel) {
            panel.classList.remove('visible');
        }
    }

    createTTSControlPanel() {
        const panel = document.createElement('div');
        panel.id = 'tts-control-panel';
        panel.className = 'tts-control-panel';
        const pauseLabel = escapeHtml(uiText('tts.controls.pause', null, 'Pausar'));
        const stopLabel = escapeHtml(uiText('tts.controls.stop', null, 'Detener'));
        panel.innerHTML = `
            <div class="tts-panel-content">
                <div class="tts-status">
                    <span class="tts-icon">🔊</span>
                    <span class="tts-state">${escapeHtml(uiText('tts.controls.reading', null, 'Leyendo...'))}</span>
                </div>
                <div class="tts-controls">
                    <button class="tts-btn" id="tts-pause-btn" title="${pauseLabel}" aria-label="${pauseLabel}">
                        ⏸️
                    </button>
                    <button class="tts-btn" id="tts-stop-btn" title="${stopLabel}" aria-label="${stopLabel}">
                        ⏹️
                    </button>
                </div>
                <div class="tts-volume">
                    <label for="tts-volume">${escapeHtml(uiText('tts.controls.volume', null, 'Volumen'))}</label>
                    <input type="range" id="tts-volume" min="0" max="1" step="0.1" value="1">
                </div>
            </div>
        `;
        
        // Event listeners
        panel.querySelector('#tts-pause-btn').addEventListener('click', () => this.toggleTTSPause());
        panel.querySelector('#tts-stop-btn').addEventListener('click', () => this.stopTTS());
        panel.querySelector('#tts-volume').addEventListener('input', (e) => {
            window.tts.setConfig({ volume: parseFloat(e.target.value) });
        });
        
        return panel;
    }

    updateTTSControlsState(state) {
        const panel = document.getElementById('tts-control-panel');
        if (!panel) return;
        
        const statusEl = panel.querySelector('.tts-state');
        const pauseBtn = panel.querySelector('#tts-pause-btn');
        
        if (state === 'paused') {
            statusEl.textContent = uiText('tts.controls.paused', null, 'Pausado');
            pauseBtn.textContent = '▶️';
            pauseBtn.title = uiText('tts.controls.resume', null, 'Reanudar');
        } else {
            statusEl.textContent = uiText('tts.controls.reading', null, 'Leyendo...');
            pauseBtn.textContent = '⏸️';
            pauseBtn.title = uiText('tts.controls.pause', null, 'Pausar');
        }
    }

    toggleTTSPause() {
        if (window.tts) {
            window.tts.togglePause();
        }
    }

    stopTTS() {
        if (window.tts) {
            window.tts.stop();
            this.showTTSControls(false);
        }
    }

    // ========================================
    // MANEJO DE PANTALLAS
    // ========================================

    /**
     * Comprueba que la partida tenga un explorador seleccionado y válido.
     * Sin él, la interfaz siempre debe pasar por la pantalla de bienvenida.
     */
    hasSelectedCharacter() {
        const characterId = this.engine?.getState?.()?.player?.characterId;
        if (!characterId) return false;
        const characters = Array.isArray(GAME_DATA?.characters) ? GAME_DATA.characters : [];
        return characters.length === 0 || characters.some(c => c.id === characterId);
    }

    showScreen(screenName) {
        // Sin explorador seleccionado nunca se muestra la pantalla de juego:
        // siempre se vuelve a la bienvenida con la selección de personaje.
        if (screenName === 'game' && !this.hasSelectedCharacter()) {
            screenName = 'start';
            this.renderCharacterSelection();
        }
        Object.values(this.screens).forEach(s => s?.classList.remove('active'));
        this.screens[screenName]?.classList.add('active');
    }

    switchView(viewName) {
        // Bloque 1B: detener narraciones y destruir el mini-juego activo
        // antes de cualquier otra lógica de la vista
        window.tts?.stop();
        MiniGames.destroy();

        // Sin explorador seleccionado no se puede acceder al mapa ni a las vistas del juego
        if (!this.hasSelectedCharacter()) {
            this.currentView = null;
            this.showScreen('start');
            this.renderCharacterSelection();
            return;
        }

        if (!this.views[viewName]) return;

        Object.entries(this.views).forEach(([name, view]) => {
            view.classList.toggle('active', name === viewName);
        });

        Object.entries(this.navButtons).forEach(([name, btn]) => {
            btn.classList.toggle('active', name === viewName);
        });

        this.currentView = viewName;

        // Renderizar vista específica
        switch (viewName) {
            case 'map': this.renderMap(); break;
            case 'inventory': this.renderInventory(); break;
            case 'achievements': this.renderAchievements(); break;
            case 'settings': this.renderSettings(); break;
        }

        // Scroll al top
        document.querySelector('.game-main')?.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // ========================================
    // RENDERIZADO GENERAL
    // ========================================

    render() {
        this.renderHeader();
        this.renderCurrentView();
        this.updateFooterHint();
    }

    renderHeader() {
        const state = this.engine.getState();
        const player = state.player;

        // Avatar
        const character = GAME_DATA.characters.find(c => c.id === player.characterId);
        if (character && this.headerElements.avatarDisplay) {
            this.headerElements.avatarDisplay.textContent = character.avatar;
            this.headerElements.avatarDisplay.style.background = `linear-gradient(135deg, ${character.color}DD, ${character.color})`;
        }

        // Nombre
        if (this.headerElements.playerName) {
            this.headerElements.playerName.textContent = player.name || uiText('header.explorer', null, 'Explorador');
        }

        // Fragmentos (total calculado dinámicamente por el motor, Fase 4B)
        if (this.headerElements.fragmentsCount) {
            const count = this.engine.getFragmentsCount();
            const total = typeof this.engine.getTotalFragments === 'function'
                ? this.engine.getTotalFragments()
                : GAME_DATA.config.totalFragments;
            this.headerElements.fragmentsCount.textContent = `${count}/${total}`;
        }

        // Badges
        if (this.headerElements.inventoryBadge) {
            const invCount = Object.keys(state.inventory).length;
            this.headerElements.inventoryBadge.textContent = invCount;
            this.headerElements.inventoryBadge.style.display = invCount > 0 ? 'flex' : 'none';
        }

        if (this.headerElements.achievementsBadge) {
            const achCount = this.engine.getUnlockedAchievementsCount();
            this.headerElements.achievementsBadge.textContent = achCount;
            this.headerElements.achievementsBadge.style.display = achCount > 0 ? 'flex' : 'none';
        }
    }

    renderCurrentView() {
        switch (this.currentView) {
            case 'map': this.renderMap(); break;
            case 'inventory': this.renderInventory(); break;
            case 'achievements': this.renderAchievements(); break;
        }
    }

    // ========================================
    // PANTALLA DE INICIO
    // ========================================

    renderCharacterSelection() {
        const container = this.startElements?.charactersContainer;
        if (!container) return;
        container.innerHTML = GAME_DATA.characters.map(char => {
            const bonus = char.passiveBonus;
            const name = uiLocalized(char, 'name', char.name);
            const descriptionText = uiLocalized(char, 'description', char.description || '');
            const specialtyText = uiLocalized(char, 'specialtyLabel', char.specialtyLabel || '');
            const bonusName = bonus ? uiLocalized(bonus, 'name', bonus.name || '') : '';
            const bonusDescription = bonus ? uiLocalized(bonus, 'description', bonus.description || '') : '';
            const specialty = specialtyText
                ? `<div class="character-specialty">${escapeHtml(specialtyText)}</div>`
                : '';
            const ability = bonusName
                ? `<div class="character-ability" title="${escapeHtml(bonusDescription)}">
                        <span class="ability-name">${escapeHtml(bonus.icon || '✨')} ${escapeHtml(bonusName)}</span>
                        ${bonusDescription ? `<span class="ability-desc">${escapeHtml(bonusDescription)}</span>` : ''}
                    </div>`
                : '';
            const description = descriptionText
                ? `<div class="character-desc">${escapeHtml(descriptionText)}</div>`
                : '';
            // El nombre accesible incluye TODO el texto visible de la tarjeta
            // (label-content-name-mismatch): prefijo "Seleccionar <nombre>." +
            // avatar, nombre, especialidad, habilidad y descripción.
            const ariaPrefix = uiText('character.selectAria',
                { name, description: '' },
                `Seleccionar ${char.name}. `);
            const visibleParts = [
                char.avatar,
                name,
                specialtyText,
                bonus ? `${bonus.icon || '✨'} ${bonusName}` : '',
                bonusDescription,
                descriptionText
            ].filter(Boolean);
            const ariaLabel = `${ariaPrefix}${visibleParts.join(' ')}`;
            return `
            <div class="character-card" data-character-id="${escapeHtml(char.id)}" role="button" tabindex="0" aria-label="${escapeHtml(ariaLabel)}">
                <div class="character-avatar">${escapeHtml(char.avatar)}</div>
                <div class="character-name">${escapeHtml(name)}</div>
                ${specialty}
                ${ability}
                ${description}
            </div>
        `;
        }).join('');

        // Navegación por teclado
        if (typeof container.querySelectorAll === 'function') {
            container.querySelectorAll('.character-card').forEach(card => {
                card.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        this.selectCharacter(card.dataset.characterId);
                    }
                });
            });
        }
    }

    /**
     * Insignia discreta con la habilidad pasiva activa (Fase 4A).
     * Devuelve '' si no hay personaje seleccionado o su habilidad no aplica.
     */
    renderPassiveBadge(type) {
        if (typeof MiniGames === 'undefined' || typeof MiniGames.getPassiveBadgeText !== 'function') return '';
        const text = MiniGames.getPassiveBadgeText(type);
        if (!text) return '';

        const active = typeof MiniGames.getPassiveBonusForGame === 'function'
            ? MiniGames.getPassiveBonusForGame(type)
            : null;
        const description = active?.bonus
            ? uiLocalized(active.bonus, 'description', active.bonus.description || '')
            : '';

        return `<div class="ability-badge" role="status" aria-live="polite" title="${escapeHtml(description)}">${escapeHtml(text)}</div>`;
    }

    // ========================================
    // IDIOMA (Fase 4B)
    // ========================================

    /**
     * Aplica el idioma guardado en el estado a la interfaz, <html lang>,
     * textos data-i18n y narrador TTS.
     * @returns {'es'|'ca'} idioma aplicado
     */
    applyLanguage() {
        const settings = this.engine?.getState?.()?.settings || {};
        const lang = (typeof normalizeLanguage === 'function')
            ? normalizeLanguage(settings.language)
            : (settings.language === 'ca' ? 'ca' : 'es');

        if (typeof setCurrentLanguage === 'function') {
            setCurrentLanguage(lang);
        }
        if (typeof document !== 'undefined' && document.documentElement) {
            document.documentElement.lang = lang;
        }
        if (typeof applyTranslations === 'function') {
            applyTranslations(document);
        }
        if (document && typeof t === 'function') {
            const title = t('app.title', null, '');
            if (title) document.title = title;
        }
        if (window.tts && typeof window.tts.setLanguage === 'function') {
            window.tts.setLanguage(lang === 'ca' ? 'ca-ES' : 'es-ES');
        }
        return lang;
    }

    /**
     * Cambia el idioma de la interfaz ('es' | 'ca'): persiste en ajustes,
     * actualiza textos, <html lang>, TTS y vuelve a renderizar.
     * @returns {'es'|'ca'} idioma aplicado
     */
    changeLanguage(lang) {
        const normalized = (typeof normalizeLanguage === 'function')
            ? normalizeLanguage(lang)
            : (String(lang || '').toLowerCase().startsWith('ca') ? 'ca' : 'es');

        if (this.engine && typeof this.engine.setLanguage === 'function') {
            this.engine.setLanguage(normalized);
        } else if (this.engine && typeof this.engine.updateSetting === 'function') {
            this.engine.updateSetting('language', normalized);
        }

        this.applyLanguage();

        if (typeof this.populateVoiceSelect === 'function') {
            this.populateVoiceSelect();
        }
        if (typeof this.render === 'function') {
            this.render();
        }
        // Si hay una localización abierta, re-renderizar sus textos localizados
        if (this.views?.location?.classList?.contains?.('active')) {
            const currentLocationId = this.engine?.getState?.()?.session?.currentLocation;
            const location = GAME_DATA.locations.find(l => l.id === currentLocationId);
            if (location && typeof this.renderLocation === 'function') {
                this.renderLocation(location);
            }
        }
        return normalized;
    }

    selectCharacter(characterId) {
        // Actualizar UI
        const container = this.startElements?.charactersContainer;
        if (typeof container?.querySelectorAll === 'function') {
            container.querySelectorAll('.character-card').forEach(card => {
                card.classList.toggle('selected', card.dataset.characterId === characterId);
            });
        }

        // Seleccionar en motor (solo cambia el personaje activo; el progreso se conserva)
        const selected = this.engine.selectCharacter(characterId);
        if (selected === false) return;

        // Habilitar botón
        if (this.startElements?.startBtn) {
            this.startElements.startBtn.disabled = false;
        }
    }

    startGame() {
        // Sin explorador válido siempre se muestra la bienvenida antes del mapa
        if (!this.hasSelectedCharacter()) {
            this.showScreen('start');
            return;
        }

        this.showScreen('game');
        this.switchView('map');
        this.showToast(
            uiText('toast.welcome', null, '¡Bienvenido a Torredembarra! Explora el mapa para comenzar.'),
            'info', '🗺️');
    }

    /**
     * Vuelve a la pantalla de bienvenida y selección de explorador SIN tocar el
     * progreso: las localizaciones desbloqueadas, fragmentos, objetos y logros
     * se conservan; solo cambia el personaje activo si el jugador elige otro.
     */
    changeExplorer() {
        window.tts?.stop();
        if (typeof MiniGames !== 'undefined') MiniGames.destroy();

        this.currentView = null;
        this.renderCharacterSelection();

        // Preseleccionar al explorador actual (si es válido) para poder confirmarlo o elegir otro
        const currentId = this.hasSelectedCharacter()
            ? this.engine.getState().player.characterId
            : null;
        const container = this.startElements?.charactersContainer;
        if (typeof container?.querySelectorAll === 'function') {
            container.querySelectorAll('.character-card').forEach(card => {
                card.classList.toggle('selected', card.dataset.characterId === currentId);
            });
        }
        if (this.startElements?.startBtn) {
            this.startElements.startBtn.disabled = !currentId;
        }

        this.showScreen('start');
    }

    showCredits() {
        this.showModal(`
            <div class="credits-modal">
                <h2>${escapeHtml(uiText('credits.title', null, '🏆 Créditos'))}</h2>
                <div class="credits-section">
                    <h3>${escapeHtml(uiText('credits.development', null, 'Desarrollo'))}</h3>
                    <p>${escapeHtml(uiText('credits.developmentText', null, 'Juego educativo creado para los niños y niñas de Torredembarra'))}</p>
                </div>
                <div class="credits-section">
                    <h3>${escapeHtml(uiText('credits.inspiration', null, 'Inspiración'))}</h3>
                    <p>${escapeHtml(uiText('credits.inspirationText', null, 'Historia, cultura y lugares reales de Torredembarra (Tarragona)'))}</p>
                </div>
                <div class="credits-section">
                    <h3>${escapeHtml(uiText('credits.technologies', null, 'Tecnologías'))}</h3>
                    <p>${escapeHtml(uiText('credits.technologiesText', null, 'HTML5, CSS3, JavaScript ES6+ — Sin frameworks, 100% vanilla'))}</p>
                </div>
                <div class="credits-section">
                    <h3>${escapeHtml(uiText('credits.fonts', null, 'Fuentes'))}</h3>
                    <p>${escapeHtml(uiText('credits.fontsText', null, 'Fuentes del sistema (sin peticiones externas)'))}</p>
                </div>
                <div class="credits-section">
                    <h3>${escapeHtml(uiText('credits.accessibility', null, 'Accesibilidad'))}</h3>
                    <p>${escapeHtml(uiText('credits.accessibilityText', null, 'Alto contraste, reducción de movimiento, fuente dislexia-friendly, navegación por teclado'))}</p>
                </div>
                <button class="btn btn-primary" onclick="ui.closeModal()">${escapeHtml(uiText('credits.close', null, 'Cerrar'))}</button>
            </div>
        `);
    }

    // ========================================
    // VISTA DEL MAPA
    // ========================================

    /**
     * Dibuja las rutas entre localizaciones en el SVG (viewBox 0 0 1000 625).
     * GAME_DATA guarda posiciones en porcentaje (0-100) sobre el marco 16:10:
     *   x_svg = x * 10        y_svg = y * 6.25 (625 / 100)
     * La ruta va del lugar `unlockAfter` (o el anterior por `order`) al lugar actual.
     */
    renderMapRoutes(state = this.engine.getState()) {
        if (!this.mapRoutes || typeof document.createElementNS !== 'function') return;

        const SVG_NS = 'http://www.w3.org/2000/svg';
        const locations = [...GAME_DATA.locations].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        const byId = new Map(locations.map(loc => [loc.id, loc]));

        // Limpiar rutas previas
        while (this.mapRoutes.firstChild) {
            this.mapRoutes.removeChild(this.mapRoutes.firstChild);
        }

        locations.forEach((location, index) => {
            if (index === 0 || !location.position) return;
            const from = (location.unlockAfter && byId.get(location.unlockAfter)) || locations[index - 1];
            if (!from || !from.position) return;

            const targetState = state.locations?.[location.id];
            const isCompleted = targetState?.completed === true;
            const isUnlocked = targetState?.unlocked === true;

            const line = document.createElementNS(SVG_NS, 'line');
            // Conversión al vuelo de porcentaje (0-100) al viewBox 1000 x 625
            line.setAttribute('x1', (Number(from.position.x) * 10).toFixed(2));
            line.setAttribute('y1', (Number(from.position.y) * 6.25).toFixed(2));
            line.setAttribute('x2', (Number(location.position.x) * 10).toFixed(2));
            line.setAttribute('y2', (Number(location.position.y) * 6.25).toFixed(2));
            line.setAttribute('class', `map-route ${isCompleted ? 'completed' : (isUnlocked ? 'available' : 'locked')}`);
            line.dataset.from = from.id;
            line.dataset.to = location.id;
            this.mapRoutes.appendChild(line);
        });
    }

    renderMap() {
        const state = this.engine.getState();

        // 1. Rutas SVG dinámicas entre localizaciones
        this.renderMapRoutes(state);

        // 2. Pins HTML sobre el mismo marco (posiciones en % de GAME_DATA)
        if (!this.mapLocations) return;

        const statusText = {
            completed: uiText('map.tooltipCompleted', null, 'Completado'),
            available: uiText('map.tooltipAvailable', null, 'Disponible para explorar'),
            locked: uiText('map.tooltipLocked', null, 'Bloqueado — completa la ubicación anterior')
        };
        const locations = [...GAME_DATA.locations].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

        this.mapLocations.innerHTML = locations.map(location => {
            const locState = state.locations?.[location.id];
            const isUnlocked = locState?.unlocked === true;
            const isCompleted = locState?.completed === true;
            const statusClass = isCompleted ? 'completed' : (isUnlocked ? 'available' : 'locked');

            const shortName = uiLocalized(location, 'shortName', location.shortName || location.name || '');
            const fullName = uiLocalized(location, 'name', location.name || shortName);
            const labelText = isCompleted ? `${shortName} ✓` : (isUnlocked ? shortName : '???');
            // Tooltip accesible (title + aria-label + burbuja visible): nombre localizado y estado
            const statusLabel = statusText[statusClass];
            const tooltipText = `${fullName} (${statusLabel})`;
            const icon = location.icon || '📍';
            const pinIcon = isUnlocked ? icon : '🔒';
            const x = Number(location.position?.x) || 0;
            const y = Number(location.position?.y) || 0;
            // Colocación de la burbuja para que no se salga del mapa:
            //  - tooltip-below: pins de la banda superior (la burbuja se muestra debajo)
            //  - tooltip-left / tooltip-right: pins junto a los bordes laterales
            const tooltipPlacement = [
                y < 36 ? 'tooltip-below' : '',
                x < 24 ? 'tooltip-left' : (x > 76 ? 'tooltip-right' : '')
            ].filter(Boolean).join(' ');

            return `
                <button type="button"
                    class="location-group ${statusClass}${tooltipPlacement ? ` ${tooltipPlacement}` : ''}"
                    id="loc-${escapeHtml(location.id)}"
                    data-location-id="${escapeHtml(location.id)}"
                    style="left: ${x}%; top: ${y}%;"
                    title="${escapeHtml(tooltipText)}"
                    aria-label="${escapeHtml(tooltipText)}"
                    aria-disabled="${isUnlocked ? 'false' : 'true'}">
                    <span class="location-pulse" aria-hidden="true"></span>
                    <span class="location-pin" aria-hidden="true">${escapeHtml(pinIcon)}</span>
                    <span class="location-label">${escapeHtml(labelText)}</span>
                    <span class="location-tooltip" aria-hidden="true">
                        <span class="location-tooltip-name">${escapeHtml(fullName)}</span>
                        <span class="location-tooltip-status">${escapeHtml(statusLabel)}</span>
                    </span>
                </button>`;
        }).join('');
    }

    handleMapClick(e) {
        const group = e.target.closest('.location-group');
        if (!group) return;

        const locationId = group.dataset?.locationId || group.id.replace('loc-', '');
        const location = GAME_DATA.locations.find(l => l.id === locationId);
        if (!location) return;

        const state = this.engine.getState();
        const locState = state.locations[locationId];

        if (!locState?.unlocked) {
            this.showToast(
                uiText('location.lockedToast', null, 'Este lugar aún no está disponible. Completa otros para desbloquearlo.'),
                'warning', '🔒');
            return;
        }

        this.openLocation(locationId);
    }

    openLocation(locationId) {
        const location = GAME_DATA.locations.find(l => l.id === locationId);
        if (!location) return;

        this.engine.updateState('session.currentLocation', locationId);
        this.switchView('location');
        this.renderLocation(location);
        
        // Leer descripción en voz alta si está activado
        this.speakLocationIntro(location);
    }

    speakLocationIntro(location) {
        const state = this.engine.getState();
        if (!state.settings.voice) return;
        
        // Pequeña pausa para que el usuario vea la UI primero
        setTimeout(() => {
            if (window.tts) {
                window.tts.speakLocation(location);
            }
        }, 800);
    }

    // ========================================
    // VISTA DE LOCALIZACIÓN
    // ========================================

    renderLocation(location) {
        const state = this.engine.getState();
        const locState = state.locations[location.id];
        const locationName = uiLocalized(location, 'name', location.name || '');
        const locationDescription = uiLocalized(location, 'description', location.description || '');
        const locationHistory = uiLocalized(location, 'history', location.history || '');
        const curiosities = uiLocalizedList(location, 'curiosities');

        // Header
        this.locationElements.title.textContent = locationName;
        this.locationElements.desc.textContent = locationDescription;
        this.headerElements.currentLocationName.textContent = locationName;
        
        // Botón TTS en header de localización
        this.updateLocationTTSButton(location, state.settings.voice);

        // Contenido: historia + actividades
        const completedLabel = uiText('location.completed', null, 'Completado');
        const playLabel = uiText('location.play', null, 'Jugar');

        let html = `
            <div class="location-history">
                <h3>${escapeHtml(uiText('location.historyTitle', null, '📜 Historia y Curiosidades'))}</h3>
                <p>${escapeHtml(locationHistory)}</p>
                <ul class="curiosities-list">
                    ${curiosities.map(c => `<li>${escapeHtml(c)}</li>`).join('')}
                </ul>
            </div>
        `;

        // Actividades
        (location.activities || []).forEach(activity => {
            const isCompleted = locState?.activities?.[activity.id]?.completed;
            const activityTitle = uiLocalized(activity, 'title', activity.title || '');
            const activityDescription = uiLocalized(activity, 'description', activity.description || '');
            const reward = activity.reward || {};
            const rewardName = uiLocalized(reward, 'name', reward.name || '');

            html += `
                <article class="activity-card ${isCompleted ? 'completed' : ''}" data-activity-id="${escapeHtml(activity.id)}">
                    <header class="activity-header ${isCompleted ? 'completed' : ''}">
                        <span class="activity-icon">${escapeHtml(activity.icon)}</span>
                        <h3>${escapeHtml(activityTitle)}</h3>
                    </header>
                    <div class="activity-body">
                        <p class="activity-desc">${escapeHtml(activityDescription)}</p>
                        <span class="activity-reward">
                            ${escapeHtml(reward.icon)} ${escapeHtml(rewardName)} • +${activity.rewardXP} XP
                        </span>
                        ${isCompleted ? 
                            `<button class="btn btn-secondary" disabled><span class="btn-icon">✓</span> ${escapeHtml(completedLabel)}</button>` :
                            `<button class="btn btn-primary activity-btn" data-location="${escapeHtml(location.id)}" data-activity="${escapeHtml(activity.id)}"><span class="btn-icon">🎮</span> ${escapeHtml(playLabel)}</button>`
                        }
                    </div>
                </article>
            `;
        });

        this.locationElements.content.innerHTML = html;

        // Bind botones de actividad
        this.locationElements.content.querySelectorAll('.activity-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const locationId = btn.dataset.location;
                const activityId = btn.dataset.activity;
                this.startMiniGame(locationId, activityId);
            });
        });
    }

    updateLocationTTSButton(location, voiceEnabled) {
        const header = this.locationElements.title?.parentElement;
        if (!header) return;
        
        // Buscar o crear botón TTS
        let ttsBtn = header.querySelector('.location-tts-btn');
        if (!ttsBtn) {
            ttsBtn = document.createElement('button');
            ttsBtn.className = 'location-tts-btn';
            ttsBtn.setAttribute('aria-label', uiText('location.ttsRead', null, 'Leer descripción en voz alta'));
            ttsBtn.innerHTML = '🔊';
            header.style.position = 'relative';
            header.appendChild(ttsBtn);
            
            ttsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (window.tts) {
                    window.tts.speakLocation(location);
                }
            });
        }
        
        ttsBtn.style.display = voiceEnabled ? 'flex' : 'none';
        ttsBtn.setAttribute('aria-label', uiText('location.ttsRead', null, 'Leer descripción en voz alta'));
        ttsBtn.title = voiceEnabled
            ? uiText('location.ttsReadTitle', null, 'Leer en voz alta')
            : uiText('location.ttsDisabledTitle', null, 'Voz desactivada en ajustes');
    }

    // ========================================
    // MINI-JUEGOS
    // ========================================

    startMiniGame(locationId, activityId) {
        const activity = this.engine.getActivity(locationId, activityId);
        if (!activity) return;

        // Registro extensible (Fase 4B): cualquier mini-juego no registrado
        // se rechaza con un aviso, sin lógica rígida por tipo
        if (typeof MiniGames !== 'undefined' && typeof MiniGames.has === 'function' && !MiniGames.has(activity.type)) {
            this.showToast(uiText('toast.minigameUnavailable', null, 'Mini-juego no disponible'), 'warning', '⚠️');
            return;
        }

        this.engine.startActivity(locationId, activityId);

        // El propio registro declara si el mini-juego necesita selector de
        // dificultad (p. ej. sequence); la UI no pregunta por el tipo
        const difficultyKey = (typeof MiniGames.getDifficultyKey === 'function')
            ? MiniGames.getDifficultyKey(activity.type)
            : null;

        if (difficultyKey) {
            this.showDifficultySelector(locationId, activityId, activity, difficultyKey);
        } else {
            this.launchMiniGame(locationId, activityId, activity, activity.config);
        }
    }

    showDifficultySelector(locationId, activityId, activity, difficultyKey = 'sequence') {
        const diffConfig = GAME_DATA.miniGameConfig?.[difficultyKey]?.difficulties || {};
        const activityTitle = uiLocalized(activity, 'title', activity.title || '');
        const difficultyHtml = Object.entries(diffConfig).map(([key, diff]) => {
            const label = uiLocalized(diff, 'label', diff.label || key);
            return `
            <button class="difficulty-btn" data-difficulty="${escapeHtml(key)}" onclick="ui.launchMiniGameWithDifficulty('${escapeHtml(locationId)}', '${escapeHtml(activityId)}', '${escapeHtml(key)}', '${escapeHtml(difficultyKey)}')">
                <div class="diff-label">${escapeHtml(label)}</div>
                <div class="diff-details">
                    <span>${escapeHtml(uiText('minigame.difficulty.start', { count: diff.initialLength }, `Inicio: ${diff.initialLength} campanadas`))}</span>
                    <span>${escapeHtml(uiText('minigame.difficulty.speed', { ms: diff.showTime }, `Velocidad: ${diff.showTime}ms`))}</span>
                    <span>${escapeHtml(uiText('minigame.difficulty.rounds', { rounds: diff.maxRounds }, `Rondas máx: ${diff.maxRounds}`))}</span>
                    <span>${escapeHtml(uiText('minigame.difficulty.xp', { multiplier: diff.xpMultiplier }, `XP: ×${diff.xpMultiplier}`))}</span>
                </div>
            </button>
        `;
        }).join('');

        const abilityBadge = this.renderPassiveBadge(activity.type);
        const closeLabel = uiText('common.close', null, 'Cerrar');

        this.showModal(`
            <div class="difficulty-selector-modal">
                <div class="mini-game-header">
                    <div class="mini-game-title">
                        <h3>${escapeHtml(activity.icon)} ${escapeHtml(activityTitle)}</h3>
                        ${abilityBadge}
                    </div>
                    <button class="mini-game-close" aria-label="${escapeHtml(closeLabel)}" onclick="ui.closeModal()">×</button>
                </div>
                <div class="difficulty-selector">
                    <p class="difficulty-intro">${escapeHtml(uiText('minigame.difficulty.intro', null, 'Elige la dificultad:'))}</p>
                    <div class="difficulty-options">
                        ${difficultyHtml}
                    </div>
                </div>
            </div>
        `);
    }

    launchMiniGameWithDifficulty(locationId, activityId, difficultyKey, configKey = 'sequence') {
        const activity = this.engine.getActivity(locationId, activityId);
        if (!activity) return;
        const diffConfig = GAME_DATA.miniGameConfig?.[configKey]?.difficulties?.[difficultyKey] || {};
        
        // Combinar config base con dificultad
        const mergedConfig = {
            ...activity.config,
            ...diffConfig,
            // Mantener colores y sonidos originales
            colors: activity.config.colors,
            sounds: activity.config.sounds
        };

        this.closeModal();
        this.launchMiniGame(locationId, activityId, activity, mergedConfig);
    }

    launchMiniGame(locationId, activityId, activity, config) {
        if (typeof MiniGames !== 'undefined' && typeof MiniGames.has === 'function' && !MiniGames.has(activity.type)) {
            this.showToast(uiText('toast.minigameUnavailable', null, 'Mini-juego no disponible'), 'warning', '⚠️');
            return;
        }

        const gameHtml = MiniGames.render(activity.type, config, activity);
        const abilityBadge = this.renderPassiveBadge(activity.type);
        const activityTitle = uiLocalized(activity, 'title', activity.title || '');
        const closeLabel = uiText('common.close', null, 'Cerrar');
        this.showModal(`
            <div class="mini-game-modal">
                <div class="mini-game-header">
                    <div class="mini-game-title">
                        <h3>${escapeHtml(activity.icon)} ${escapeHtml(activityTitle)}</h3>
                        ${abilityBadge}
                    </div>
                    <button class="mini-game-close" aria-label="${escapeHtml(closeLabel)}" onclick="ui.closeModal()">×</button>
                </div>
                <div class="mini-game-container">
                    ${gameHtml}
                </div>
            </div>
        `, true);

        // Leer instrucciones del mini-juego en voz alta. La promesa permite a
        // los mini-games (p. ej. sequence) esperar a que termine el narrador.
        const instructionsPromise = this.speakMiniGameInstructions(activity.type, activityTitle);
        if (typeof MiniGames !== 'undefined') {
            MiniGames.pendingInstructionsPromise = (instructionsPromise && typeof instructionsPromise.then === 'function')
                ? instructionsPromise
                : null;
        }

        MiniGames.init(activity.type, config, activity, (result) => {
            // Aplicar multiplicador de XP según dificultad
            if (config.xpMultiplier && result.round !== undefined) {
                result.xpMultiplier = config.xpMultiplier;
            }
            this.onMiniGameComplete(locationId, activityId, result);
        });
    }

    speakMiniGameInstructions(type, title) {
        const state = this.engine.getState();
        if (!state.settings.voice || !window.tts) return Promise.resolve();

        // Las instrucciones salen del registro del mini-juego (Open/Closed)
        const definition = (typeof MiniGames !== 'undefined' && typeof MiniGames.getDefinition === 'function')
            ? MiniGames.getDefinition(type)
            : null;
        const instructionKey = definition?.instructionKey || 'tts.minigame.generic';
        const instruction = uiText(instructionKey, { title }, `Inicia el juego: ${title}.`);

        if (typeof window.tts.speak === 'function') {
            try {
                return Promise.resolve(window.tts.speak(instruction)).catch(() => {});
            } catch (error) {
                return Promise.resolve();
            }
        }
        if (typeof window.tts.queueSpeak === 'function') {
            window.tts.queueSpeak(instruction);
        }
        return Promise.resolve();
    }

    onMiniGameComplete(locationId, activityId, result) {
        // Un resultado explícitamente fallido nunca debe marcar la actividad
        // como completada (defensa adicional además del propio mini-juego).
        if (result && (result.success === false || result.completed === false)) {
            window.tts?.stop();
            if (typeof this.showToast === 'function') {
                this.showToast(uiText('toast.minigameFailed', null, 'Inténtalo de nuevo'), 'warning', '⚠️');
            }
            return;
        }

        // Bloque 1B: cortar cualquier narración previa antes de anunciar el resultado
        window.tts?.stop();

        const reward = this.engine.completeActivity(locationId, activityId, result);
        this.closeModal();

        // Volver a renderizar la localización
        const location = GAME_DATA.locations.find(l => l.id === locationId);
        if (location) this.renderLocation(location);

        // Leer resultado en voz alta
        this.speakCompletion(locationId, activityId, reward);

        // Mostrar recompensa si hay
        if (reward) {
            this.showCompletionModal(locationId, activityId, reward);
        }
    }

    speakCompletion(locationId, activityId, reward) {
        const state = this.engine.getState();
        if (!state.settings.voice) return;
        
        const activity = this.engine.getActivity(locationId, activityId);
        const location = GAME_DATA.locations.find(l => l.id === locationId);
        
        if (window.tts && activity && location && reward) {
            window.tts.speakCompletion(activity, location, reward);
        }
    }

    showCompletionModal(locationId, activityId, reward) {
        const activity = this.engine.getActivity(locationId, activityId);
        const location = GAME_DATA.locations.find(l => l.id === locationId);

        let rewardHtml = '';
        const rewardName = uiLocalized(reward, 'name', reward.name || '');
        const rewardLabel = reward.type === 'fragment'
            ? uiText('common.fragment', null, 'Fragmento')
            : uiText('common.item', null, 'Objeto');
        if (reward.type === 'fragment' || reward.type === 'item') {
            rewardHtml = `
                <div class="reward-display">
                    <div class="reward-item">
                        <div class="reward-icon">${escapeHtml(reward.icon)}</div>
                        <div class="reward-label">${escapeHtml(rewardLabel)}</div>
                        <div class="reward-value">${escapeHtml(rewardName)}</div>
                    </div>
                </div>
            `;
        }

        // Bonificaciones de la habilidad pasiva (Fase 4A)
        let bonusHtml = '';
        const xpBonus = reward?.xpBonus;
        if (xpBonus && xpBonus.bonus > 0) {
            const baseText = uiText(
                'completion.xpBase',
                { base: xpBonus.base, bonus: xpBonus.bonus },
                `(base ${xpBonus.base} + ${xpBonus.bonus} extra)`
            );
            bonusHtml += `
                <div class="completion-xp-bonus">
                    <span>⭐ +${escapeHtml(String(xpBonus.gained))} XP</span>
                    <span class="xp-base">${escapeHtml(baseText)}</span>
                </div>
            `;
        }
        if (reward?.bonusCuriosity) {
            bonusHtml += `
                <div class="bonus-curiosity" role="note">
                    <div class="bonus-curiosity-title">${escapeHtml(uiText('completion.bonusCuriosity', null, '🏛️ Curiosidad cultural extra'))}</div>
                    <p>${escapeHtml(reward.bonusCuriosity.text)}</p>
                </div>
            `;
        }

        const activityTitle = uiLocalized(activity, 'title', activity.title || '');
        const locationName = uiLocalized(location, 'name', location.name || '');
        const completionSentence = uiText(
            'completion.sentence',
            { activity: `<strong>${escapeHtml(activityTitle)}</strong>`, location: escapeHtml(locationName) },
            `Has superado <strong>${escapeHtml(activityTitle)}</strong> en ${escapeHtml(locationName)}.`
        );

        this.showModal(`
            <div class="completion-modal">
                <div class="completion-icon">🎉</div>
                <h2>${escapeHtml(uiText('completion.title', null, '¡Actividad Completada!'))}</h2>
                <p>${completionSentence}</p>
                ${rewardHtml}
                ${bonusHtml}
                <button class="btn btn-primary" onclick="ui.closeModal()">${escapeHtml(uiText('common.continue', null, 'Continuar'))}</button>
            </div>
        `);
    }

    // ========================================
    // INVENTARIO
    // ========================================

    renderInventory() {
        const inventory = this.engine.getInventory();

        if (inventory.length === 0) {
            this.inventoryGrid.innerHTML = '';
            this.inventoryEmpty.style.display = 'block';
            return;
        }

        this.inventoryEmpty.style.display = 'none';
        this.inventoryGrid.innerHTML = inventory.map(item => {
            const itemName = uiLocalized(item, 'name', item.name || '');
            const itemDescription = uiLocalized(item, 'description', item.description || '');
            return `
            <div class="inventory-item unlocked" title="${escapeHtml(itemDescription)}">
                <span class="item-icon">${escapeHtml(item.icon)}</span>
                <div class="item-name">${escapeHtml(itemName)}</div>
                <div class="item-desc">${escapeHtml(itemDescription)}</div>
                ${item.count > 1 ? `<div class="item-count">×${item.count}</div>` : ''}
            </div>
        `;
        }).join('');
    }

    // ========================================
    // LOGROS
    // ========================================

    renderAchievements() {
        const lockedHint = uiText('achievements.lockedHint', null, 'Completa el reto para desbloquear');
        this.achievementsGrid.innerHTML = GAME_DATA.achievements.map(achievement => {
            const unlocked = this.engine.isAchievementUnlocked(achievement.id);
            const name = uiLocalized(achievement, 'name', achievement.name || '');
            const description = uiLocalized(achievement, 'description', achievement.description || '');
            return `
                <article class="achievement-card ${unlocked ? 'unlocked' : 'locked'}" title="${escapeHtml(description)}">
                    <div class="achievement-icon">${escapeHtml(achievement.icon)}</div>
                    <div class="achievement-info">
                        <h4>${unlocked ? escapeHtml(name) : '???'}</h4>
                        <p>${unlocked ? escapeHtml(description) : escapeHtml(lockedHint)}</p>
                    </div>
                    ${unlocked ? '<span class="achievement-unlocked">✓</span>' : ''}
                </article>
            `;
        }).join('');
    }

    // ========================================
    // AJUSTES
    // ========================================

    renderSettings() {
        const s = this.engine.getState().settings;
        this.settingsElements.musicToggle.checked = s.music;
        this.settingsElements.sfxToggle.checked = s.sfx;
        this.settingsElements.voiceToggle.checked = s.voice;
        this.settingsElements.highContrastToggle.checked = s.highContrast;
        this.settingsElements.reducedMotionToggle.checked = s.reducedMotion;
        this.settingsElements.dyslexicFontToggle.checked = s.dyslexicFont;
        if (this.settingsElements.languageSelect) {
            this.settingsElements.languageSelect.value = s.language === 'ca' ? 'ca' : 'es';
        }
        this.syncVoiceControls();
    }

    confirmReset() {
        if (confirm(uiText('confirm.reset', null, '¿Estás seguro? Se borrará TODO tu progreso permanentemente.'))) {
            this.engine.reset();
            this.showScreen('start');
            this.renderCharacterSelection();
            this.showToast(uiText('toast.gameReset', null, 'Partida reiniciada'), 'info', '🔄');
        }
    }

    confirmNewGame() {
        if (confirm(uiText('confirm.newGame', null, '¿Empezar una partida nueva? Se borrará tu progreso actual.'))) {
            this.engine.reset();
            this.showScreen('start');
            this.renderCharacterSelection();
            this.showToast(uiText('toast.newGame', null, 'Nueva partida iniciada'), 'success', '🆕');
        }
    }

    // ========================================
    // MODAL
    // ========================================

    showModal(content, noCloseOnEscape = false) {
        // Guardar el elemento con foco antes de abrir el modal
        this.lastFocusedElement = document.activeElement;

        this.modalContent.innerHTML = content;
        this.modalOverlay.classList.add('active');
        this.activeModal = noCloseOnEscape;
        document.body.style.overflow = 'hidden';

        // Mover el foco al primer elemento enfocable dentro del modal
        const focusable = this.modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (focusable.length) focusable[0].focus();

        // Trampa de foco: retener Tab / Shift+Tab dentro del modal
        this._onModalKeydown = (e) => {
            if (e.key !== 'Tab') return;
            const focusables = this.modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
            if (!focusables.length) return;
            e.preventDefault();
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const focusedInside = [...focusables].includes(document.activeElement);
            if (e.shiftKey) {
                if (focusedInside && document.activeElement === first) last.focus();
                else if (!focusedInside) last.focus();
            } else {
                if (focusedInside && document.activeElement === last) first.focus();
                else if (!focusedInside) first.focus();
            }
        };
        this.modal.addEventListener('keydown', this._onModalKeydown);
    }

    closeModal() {
        // Bloque 1B: detener narraciones y destruir el mini-juego activo
        window.tts?.stop();
        MiniGames.destroy();

        // Retirar trampa de foco
        if (this._onModalKeydown) {
            this.modal.removeEventListener('keydown', this._onModalKeydown);
            this._onModalKeydown = null;
        }

        this.modalOverlay.classList.remove('active');
        this.activeModal = null;
        document.body.style.overflow = '';

        // Devolver el foco al elemento que lo tenía antes de abrir el modal
        if (this.lastFocusedElement && document.contains(this.lastFocusedElement)) {
            this.lastFocusedElement.focus();
        }
        this.lastFocusedElement = null;
    }

    // ========================================
    // TOASTS
    // ========================================

    showToast(message, type = 'info', icon = 'ℹ️') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.innerHTML = `
            <span class="toast-icon">${escapeHtml(icon)}</span>
            <span class="toast-message">${escapeHtml(message)}</span>
            <button class="toast-close" aria-label="${escapeHtml(uiText('common.close', null, 'Cerrar'))}">×</button>
        `;

        toast.querySelector('.toast-close').addEventListener('click', () => this.removeToast(toast));
        this.toastContainer.appendChild(toast);

        // Auto-remove
        setTimeout(() => this.removeToast(toast), 5000);
    }

    removeToast(toast) {
        toast.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }

    // ========================================
    // FOOTER HINT
    // ========================================

    updateFooterHint() {
        const state = this.engine.getState();
        const fragments = this.engine.getFragmentsCount();
        const total = typeof this.engine.getTotalFragments === 'function'
            ? this.engine.getTotalFragments()
            : GAME_DATA.config.totalFragments;

        if (fragments === 0) {
            this.footerHint.textContent = uiText(
                'footer.hintEmpty', null,
                '💡 Haz clic en los marcadores brillantes del mapa para explorar');
        } else if (fragments < total) {
            this.footerHint.textContent = uiText(
                'footer.hintProgress',
                { count: fragments, total },
                `🔑 Tienes ${fragments}/${total} fragmentos. Sigue explorando para completar la Llave Maestra.`);
        } else {
            this.footerHint.textContent = uiText(
                'footer.hintComplete', null,
                '🌟 ¡Has reunido todos los fragmentos! La Llave Maestra protege Torredembarra.');
        }
    }

    // ========================================
    // EVENTOS DEL MOTOR
    // ========================================

    onCharacterSelected(character) {
        this.startElements.startBtn.disabled = false;
    }

    onLocationUnlocked(locationId) {
        const location = GAME_DATA.locations.find(l => l.id === locationId);
        if (location) {
            const name = uiLocalized(location, 'name', location.name || '');
            this.showToast(
                uiText('toast.locationUnlocked', { name }, `¡Nuevo lugar desbloqueado: ${name}!`),
                'success', '🗝️');
        }
        this.renderMap();
    }

    onLocationComplete(locationId) {
        const location = GAME_DATA.locations.find(l => l.id === locationId);
        if (location) {
            const name = uiLocalized(location, 'name', location.name || '');
            this.showToast(
                uiText('toast.locationComplete', { name }, `¡Has completado ${name}!`),
                'success', '✨');
        }
        this.renderMap();
    }

    onActivityStart(data) {
        // El modal se maneja en startMiniGame
    }

    onActivityComplete(data) {
        // Se maneja en onMiniGameComplete
    }

    onFragmentCollected(fragment) {
        const name = uiLocalized(fragment, 'name', fragment.name || '');
        this.showToast(
            uiText('toast.fragment', { name }, `¡Fragmento conseguido: ${name}!`),
            'success', fragment.icon);
        this.renderHeader();
    }

    onItemObtained(item) {
        const name = uiLocalized(item, 'name', item.name || '');
        this.showToast(
            uiText('toast.item', { name }, `Objeto obtenido: ${name}`),
            'info', item.icon);
        this.renderHeader();
    }

    onAchievementUnlocked(achievement) {
        const name = uiLocalized(achievement, 'name', achievement.name || '');
        this.showToast(
            uiText('toast.achievement', { name }, `¡Logro desbloqueado: ${name}!`),
            'success', achievement.icon);
        this.renderHeader();
        if (this.currentView === 'achievements') this.renderAchievements();
    }

    onGameLoad() {
        // Aplicar ajustes/idioma antes de pintar la cabecera: applyTranslations
        // sobrescribe los nodos data-i18n (incluido #player-name) con su texto
        // por defecto, así que renderHeader debe ejecutarse después.
        this.applySettings();
        if (this.hasSelectedCharacter()) {
            this.showScreen('game');
            this.switchView('map');
            this.renderHeader();
        } else {
            this.showScreen('start');
            this.renderCharacterSelection();
        }
    }

    onGameReset() {
        this.showScreen('start');
        this.renderCharacterSelection();
        this.applySettings();
    }

    applySettings() {
        const s = this.engine.getState().settings;
        document.body.classList.toggle('high-contrast', s.highContrast);
        document.body.classList.toggle('reduced-motion', s.reducedMotion);
        document.body.classList.toggle('dyslexic-font', s.dyslexicFont);
        this.applyLanguage();
        this.applyVoiceSetting();
    }

    // ========================================
    // TECLADO
    // ========================================

    handleKeydown(e) {
        // Escape cierra modal
        if (e.key === 'Escape' && this.modalOverlay.classList.contains('active') && !this.activeModal) {
            this.closeModal();
            return;
        }

        // Atajos en juego
        if (this.screens.game.classList.contains('active')) {
            switch (e.key.toLowerCase()) {
                case 'm': this.switchView('map'); break;
                case 'i': this.switchView('inventory'); break;
                case 'l': this.switchView('achievements'); break;
                case 'escape': this.switchView('map'); break;
            }
        }
    }
}

// Instancia global
window.ui = null;