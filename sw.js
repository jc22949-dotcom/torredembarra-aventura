/**
 * TORREDEMBARRA ADVENTURE - SERVICE WORKER
 * Soporte PWA para instalación y uso 100 % offline (Fase 3B)
 *
 * Estrategias:
 * - Navegación HTML: Network-First con fallback a caché (./index.html)
 * - Estáticos (CSS, JS, JSON, imágenes, fuentes, audio): Cache-First con
 *   revalidación en segundo plano (Stale-While-Revalidate)
 * - Resto de peticiones same-origin: Network-First con fallback a caché
 * - Recursos externos: no se interceptan; la app usa fuentes y recursos
 *   locales, por lo que funciona igual sin conexión.
 */

const CACHE_NAME = 'torredembarra-v8';

// Todos los archivos JS/CSS/HTML/JSON de la aplicación para funcionar offline
const STATIC_ASSETS = [
    './',
    './index.html',
    './styles.css',
    './manifest.json',
    './favicon.ico',
    './favicon.svg',
    './favicon-32x32.png',
    './apple-touch-icon.png',
    './icon-192.png',
    './icon-512.png',
    './icon-maskable-192.png',
    './icon-maskable-512.png',
    './portada-sant-pere.jpg',
    './game-data.js',
    './i18n.js',
    './game-engine.js',
    './ui-controller.js',
    './mini-games.js',
    './tts-service.js',
    './main.js',
    './sw.js'
];

// ========================================
// INSTALACIÓN: precachear todos los estáticos
// ========================================
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[SW] Cacheando assets estáticos de la app');
                return cache.addAll(
                    STATIC_ASSETS.map((url) => new Request(url, { cache: 'reload' }))
                );
            })
            .then(() => self.skipWaiting())
    );
});

// ========================================
// ACTIVACIÓN: limpiar cachés antiguas y tomar el control
// ========================================
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => {
                        console.log('[SW] Eliminando caché antigua:', name);
                        return caches.delete(name);
                    })
            ))
            .then(() => self.clients.claim())
    );
});

// ========================================
// FETCH: estrategias por tipo de recurso
// ========================================
self.addEventListener('fetch', (event) => {
    const { request } = event;

    // Solo peticiones GET (las escrituras nunca se cachean)
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    // Solo same-origin: los recursos externos van directos a la red
    if (url.origin !== self.location.origin) return;

    // Navegación HTML: Network-First con fallback a caché (funciona offline)
    if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
        event.respondWith(networkFirst(request, { fallbackUrl: './index.html' }));
        return;
    }

    // Estáticos: Cache-First + revalidación en segundo plano (Stale-While-Revalidate)
    const isStaticDestination = ['style', 'script', 'image', 'font', 'manifest', 'audio']
        .includes(request.destination);
    const isStaticFile = /\.(?:css|js|json|png|jpe?g|gif|svg|ico|webp|woff2?|ttf|otf|mp3|ogg|wav)$/i
        .test(url.pathname);

    if (isStaticDestination || isStaticFile) {
        event.respondWith(cacheFirst(request));
        return;
    }

    // Resto de peticiones same-origin: Network-First con fallback a caché
    event.respondWith(networkFirst(request));
});

/**
 * Network-First: intenta la red y actualiza la caché; si falla (offline),
 * devuelve la copia cacheada o, para navegación, ./index.html.
 */
async function networkFirst(request, options = {}) {
    const cache = await caches.open(CACHE_NAME);

    try {
        const response = await fetch(request);
        if (response && response.ok) {
            // Si falla el guardado en caché (p. ej. cuota), la respuesta de red sigue siendo válida
            await cache.put(request, response.clone()).catch(() => {});
        }
        return response;
    } catch (error) {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;

        if (options.fallbackUrl) {
            const fallback = await cache.match(options.fallbackUrl);
            if (fallback) return fallback;
        }

        if (request.mode === 'navigate') {
            const fallback = await cache.match('./index.html');
            if (fallback) return fallback;
        }

        // Último recurso: respuesta controlada para no romper la app
        return new Response('Sin conexión', {
            status: 503,
            statusText: 'Offline',
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
    }
}

/**
 * Cache-First con Stale-While-Revalidate: responde al instante desde caché
 * y actualiza en segundo plano; si no hay caché, va a la red y la guarda.
 */
async function cacheFirst(request) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request, { ignoreSearch: true });

    const networkFetch = fetch(request)
        .then((response) => {
            if (response && response.ok) {
                cache.put(request, response.clone()).catch(() => {});
            }
            return response;
        })
        .catch(() => null);

    if (cached) {
        // Revalidar en segundo plano sin bloquear la respuesta
        networkFetch.catch(() => {});
        return cached;
    }

    const response = await networkFetch;
    if (response) return response;

    // Sin caché y sin red: fallback de navegación o respuesta controlada
    if (request.mode === 'navigate') {
        const fallback = await cache.match('./index.html');
        if (fallback) return fallback;
    }

    return new Response('Recurso no disponible sin conexión', {
        status: 503,
        statusText: 'Offline',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
}

// ========================================
// MENSAJES DEL CLIENTE
// ========================================
self.addEventListener('message', (event) => {
    if (event.data === 'skipWaiting' || event.data?.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
