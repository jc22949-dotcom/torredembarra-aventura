/**
 * TORREDEMBARRA ADVENTURE - PUNTO DE ENTRADA PRINCIPAL
 * Inicialización del juego y coordinación global
 */

// Esperar a que el DOM esté listo
document.addEventListener('DOMContentLoaded', async () => {
    // Ocultar la pantalla de carga de inmediato, sin retardos artificiales:
    // el contenido principal queda pintado en el primer frame (mejor LCP).
    await simulateLoading();
    
    // Inicializar motor y UI (reutilizar la instancia singleton existente)
    window.gameEngine = GameEngine.getInstance();
    window.engine = window.gameEngine;
    window.ui = new UIController(window.gameEngine);
    // Aplicar ajustes e idioma guardados (Fase 4B) antes de mostrar la pantalla
    window.ui.applySettings();
    
    // Cargar partida guardada o mostrar inicio
    const loaded = window.gameEngine.load();
    const loadedState = window.gameEngine.getState();
    const selectedCharacterId = loadedState?.player?.characterId;
    const characters = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.characters))
        ? GAME_DATA.characters
        : [];
    const hasValidCharacter = Boolean(selectedCharacterId) &&
        (characters.length === 0 || characters.some(c => c.id === selectedCharacterId));

    // Sin personaje seleccionado (o con un personaje ya inexistente) SIEMPRE se
    // muestra la pantalla inicial de bienvenida y selección antes del mapa.
    if (loaded && hasValidCharacter) {
        window.ui.showScreen('game');
        window.ui.switchView('map');
    } else {
        window.ui.showScreen('start');
        window.ui.renderCharacterSelection();
    }
    
    // Registrar service worker si está disponible (para PWA)
    if ('serviceWorker' in navigator) {
        try {
            await navigator.serviceWorker.register('sw.js');
            console.log('Service Worker registrado');
        } catch (e) {
            console.log('SW no disponible:', e.message);
        }
    }
    
    console.log('🏰 Torredembarra Adventure iniciado');
});

// Pantalla de carga instantánea: se completa y se oculta en el mismo frame
// en el que el DOM está listo (antes se esperaban ~2,4 s artificiales).
async function simulateLoading() {
    const loadingScreen = document.getElementById('loading-screen');
    const progressBar = document.getElementById('loading-progress');
    const loadingText = document.getElementById('loading-text');

    if (progressBar) progressBar.style.width = '100%';
    if (loadingText) {
        loadingText.textContent = typeof t === 'function'
            ? t('loading.stepReady', null, '¡Todo listo para explorar!')
            : '¡Todo listo para explorar!';
    }

    if (loadingScreen) {
        loadingScreen.classList.remove('active');
        loadingScreen.style.display = 'none';
        loadingScreen.setAttribute('aria-hidden', 'true');
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ========================================
// MANEJO DE ERRORES GLOBAL
// ========================================

window.addEventListener('error', (e) => {
    console.error('Error global:', e.error);
    // En producción, enviar a servicio de logging
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Promesa rechazada:', e.reason);
    e.preventDefault();
});

// ========================================
// FUNCIONES GLOBALES DE UTILIDAD
// ========================================

// Para debugging en consola
window.TORREDEMBARRA_DEBUG = {
    getState: () => window.gameEngine?.getState(),
    giveAllFragments: () => {
        GAME_DATA.locations.forEach(loc => {
            if (loc.fragment) window.gameEngine.collectFragment(loc.fragment);
        });
        window.ui.render();
    },
    unlockAll: () => {
        GAME_DATA.locations.forEach(loc => window.engine.unlockLocation(loc.id));
        window.ui.render();
    },
    resetGame: () => window.gameEngine.reset()
};

// Acceso directo a los datos para consola (window.engine se asigna al iniciar)
window.GAME_DATA = GAME_DATA;

// ========================================
// DETECCIÓN DE DISPOSITIVO MÓVIL
// ========================================

const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
if (isMobile) {
    document.body.classList.add('mobile-device');
}

// ========================================
// OPTIMIZACIÓN: REQUESTIDLECALLBACK PARA RENDER DIFERIDO
// ========================================

if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => {
        // Precargar recursos no críticos
        preloadAssets();
    });
}

function preloadAssets() {
    // Precargar sonidos si se añaden en el futuro
    // Precargar imágenes de fondo
    const bgImages = [
        'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23e0f7fa" width="100" height="100"/></svg>'
    ];
    bgImages.forEach(src => {
        const img = new Image();
        img.src = src;
    });
}

// ========================================
// MANEJO DE VISIBILIDAD (PAUSA/AUTO-GUARDADO)
// ========================================

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        window.gameEngine?.save();
    }
});

// ========================================
// EXPORTACIÓN PARA MÓDULOS
// ========================================

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { simulateLoading, sleep };
}