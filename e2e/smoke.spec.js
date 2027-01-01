/**
 * Smoke test E2E de Torredembarra Adventure.
 *
 * Ejecuta el flujo inicial completo en escritorio (1280x800) y móvil (390x844):
 *   1. Carga inicial -> bienvenida y selección de explorador.
 *   2. Selección de Marina -> mapa.
 *   3. Apertura del Castillo de Torredembarra.
 *   4. Mini-juego de memoria "Símbolos del Castillo" completado de verdad.
 *   5. Cambio de idioma ES -> CA -> ES comprobando textos del mapa.
 *
 * Durante todo el recorrido captura console.error/assert, pageerror,
 * respuestas HTTP >= 400 y peticiones fallidas. El informe consolidado se
 * escribe en e2e/report/error-report.{md,json} mediante error-reporter.mjs.
 */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPORTS_DATA_DIR = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    'report',
    'data'
);

/**
 * Registra todos los errores/fallos observables de la página.
 * Cada entrada guarda el paso del flujo en el que ocurrió para facilitar el diagnóstico.
 */
function createIssueCollector(page) {
    const errors = [];
    const warnings = [];
    let currentStep = 'inicio';

    const record = (list, type, message, details = {}) => {
        list.push({
            type,
            message,
            step: currentStep,
            timestamp: new Date().toISOString(),
            ...details
        });
    };

    page.on('console', (message) => {
        const type = message.type();
        const location = message.location();
        const details = location?.url
            ? { location: `${location.url}:${location.lineNumber}:${location.columnNumber}` }
            : {};
        if (type === 'error' || type === 'assert') {
            record(errors, `console.${type}`, message.text(), details);
        } else if (type === 'warning') {
            record(warnings, 'console.warning', message.text(), details);
        }
    });

    page.on('pageerror', (error) => {
        record(errors, 'pageerror', error.message, { stack: error.stack });
    });

    page.on('response', (response) => {
        const status = response.status();
        if (status >= 400) {
            const url = response.url();
            record(errors, 'http', `HTTP ${status} ${response.request().method()} ${url}`, {
                status,
                statusText: response.statusText(),
                url
            });
        }
    });

    page.on('requestfailed', (request) => {
        const failure = request.failure();
        const url = request.url();
        record(
            errors,
            'requestfailed',
            `${request.method()} ${url} — ${failure?.errorText || 'fallo de red'}`,
            { url, failure: failure?.errorText || null }
        );
    });

    return {
        errors,
        warnings,
        setStep: (step) => { currentStep = step; },
        getStep: () => currentStep
    };
}

/**
 * Salvaguarda de determinismo: la app ya no carga fuentes externas, pero si en
 * el futuro se añadiera Google Fonts se sustituye por CSS vacío para no depender
 * de Internet.
 */
async function stubExternalFonts(page) {
    await page.route('https://fonts.googleapis.com/**', (route) => route.fulfill({
        status: 200,
        contentType: 'text/css; charset=utf-8',
        body: '/* Fuentes externas deshabilitadas en la prueba E2E */'
    }));
    await page.route('https://fonts.gstatic.com/**', (route) => route.fulfill({
        status: 200,
        contentType: 'font/woff2',
        body: ''
    }));
}

/** Ejecuta un paso, lo cronometra y lo deja registrado tanto si pasa como si falla. */
async function runStep(steps, collector, name, fn) {
    collector.setStep(name);
    const startedAt = Date.now();
    try {
        await fn();
        steps.push({ name, status: 'ok', durationMs: Date.now() - startedAt });
    } catch (error) {
        steps.push({
            name,
            status: 'failed',
            durationMs: Date.now() - startedAt,
            error: error.message
        });
        throw error;
    }
}

test('flujo inicial completo en escritorio y móvil, capturando errores de consola y red', async ({ page, baseURL }, testInfo) => {
    const startedAt = new Date();
    const collector = createIssueCollector(page);
    const steps = [];
    let flowError = null;

    await stubExternalFonts(page);

    try {
        await runStep(steps, collector, 'Recursos PWA: manifest, iconos y metadatos', async () => {
            const manifestResponse = await page.request.get('/manifest.json');
            expect(manifestResponse.status()).toBe(200);
            const manifest = await manifestResponse.json();
            expect(manifest.name).toContain('Torredembarra');
            expect(manifest.display).toBe('standalone');

            const manifestIconSources = (manifest.icons || []).map((icon) => icon.src);
            expect(manifestIconSources).toEqual(expect.arrayContaining([
                'icon-192.png',
                'icon-512.png',
                'icon-maskable-192.png',
                'icon-maskable-512.png',
                'favicon.svg'
            ]));

            const expectedPngSizes = {
                '/favicon-32x32.png': 32,
                '/apple-touch-icon.png': 180,
                '/icon-192.png': 192,
                '/icon-512.png': 512,
                '/icon-maskable-192.png': 192,
                '/icon-maskable-512.png': 512
            };

            for (const [url, size] of Object.entries(expectedPngSizes)) {
                const response = await page.request.get(url);
                expect(response.status(), `${url} debe responder 200`).toBe(200);
                expect(response.headers()['content-type'], `${url} debe ser PNG`).toContain('image/png');
                const body = await response.body();
                expect(body.length, `${url} no debe estar vacío`).toBeGreaterThan(100);
                expect(body.subarray(0, 8).toString('hex'), `${url} debe tener firma PNG`).toBe('89504e470d0a1a0a');
                expect(body.readUInt32BE(16), `${url}: ancho`).toBe(size);
                expect(body.readUInt32BE(20), `${url}: alto`).toBe(size);
            }

            const iconIco = await page.request.get('/favicon.ico');
            expect(iconIco.status()).toBe(200);
            const icoBody = await iconIco.body();
            expect(icoBody.length).toBeGreaterThan(100);
            expect(icoBody.readUInt16LE(0)).toBe(0);
            expect(icoBody.readUInt16LE(2)).toBe(1);

            const faviconSvg = await page.request.get('/favicon.svg');
            expect(faviconSvg.status()).toBe(200);
            expect(faviconSvg.headers()['content-type']).toContain('image/svg+xml');
            expect(await faviconSvg.text()).toContain('<svg');

            const htmlResponse = await page.request.get('/index.html');
            expect(htmlResponse.status()).toBe(200);
            const html = await htmlResponse.text();
            expect(html).toContain('Aventura educativa interactiva para descubrir el patrimonio histórico y natural de Torredembarra.');
            expect(html).toContain('rel="manifest"');
            expect(html).not.toContain('fonts.googleapis.com');
            expect(html).not.toContain('fonts.gstatic.com');
        });

        await runStep(steps, collector, 'Carga inicial: bienvenida y selección de explorador', async () => {
            await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
            await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 20_000 });
            await expect(page.locator('#start-screen')).toHaveClass(/active/);
            await expect(page.locator('#game-screen')).not.toHaveClass(/active/);
            await expect(page.locator('#characters-container .character-card')).toHaveCount(4);
            await expect(page.locator('#start-btn')).toBeDisabled();
        });

        await runStep(steps, collector, 'Selección de explorador (Marina) y entrada al mapa', async () => {
            await page.locator('.character-card[data-character-id="marina"]').click();
            await expect(page.locator('.character-card[data-character-id="marina"]')).toHaveClass(/selected/);
            await expect(page.locator('#start-btn')).toBeEnabled();

            await page.locator('#start-btn').click();
            await expect(page.locator('#game-screen')).toHaveClass(/active/);
            await expect(page.locator('#map-view')).toHaveClass(/active/);
            await expect(page.locator('#player-name')).toHaveText('Marina');
            await expect(page.locator('#map-locations .location-group')).toHaveCount(8);
            await expect(page.locator('#loc-castell')).toHaveClass(/available/);
            await expect(page.locator('#loc-iglesia')).toHaveClass(/available/);
            await expect(page.locator('#loc-casco')).toHaveClass(/locked/);
            await expect(page.locator('#loc-castell .location-label')).toHaveText('Castillo');
        });

        await runStep(steps, collector, 'Apertura de la localización Castillo de Torredembarra', async () => {
            await page.locator('#loc-castell .location-pin').click();
            await expect(page.locator('#location-view')).toHaveClass(/active/);
            await expect(page.locator('#map-view')).not.toHaveClass(/active/);
            await expect(page.locator('#location-title')).toHaveText('Castillo de Torredembarra');
            await expect(page.locator('#location-view .activity-card')).toHaveCount(2);
            await expect(page.locator('.activity-card[data-activity-id="castell-heraldry"] .activity-btn')).toBeVisible();
        });

        await runStep(steps, collector, 'Mini-juego de memoria "Símbolos del Castillo" completado', async () => {
            await page.locator('.activity-card[data-activity-id="castell-heraldry"] .activity-btn').click();
            await expect(page.locator('#modal-overlay')).toHaveClass(/active/);
            await expect(page.locator('#modal-content .mini-game-modal')).toBeVisible();
            await expect(page.locator('#memory-grid .memory-card')).toHaveCount(12);

            const cards = page.locator('#memory-grid .memory-card');
            const symbols = await cards.evaluateAll((elements) =>
                elements.map((el) => el.dataset.symbol)
            );
            const groups = new Map();
            symbols.forEach((symbol, index) => {
                if (!groups.has(symbol)) groups.set(symbol, []);
                groups.get(symbol).push(index);
            });
            const pairs = [...groups.values()];
            expect(pairs).toHaveLength(6);
            expect(pairs.every((indices) => indices.length === 2)).toBeTruthy();

            for (const [firstIndex, secondIndex] of pairs) {
                await cards.nth(firstIndex).click();
                await cards.nth(secondIndex).click();
                await expect(cards.nth(firstIndex)).toHaveClass(/matched/);
                await expect(cards.nth(secondIndex)).toHaveClass(/matched/);
            }

            await expect(page.locator('#modal-content .completion-modal')).toBeVisible({ timeout: 10_000 });
            await expect(page.locator('#modal-content .completion-modal h2')).toContainText('Actividad Completada');
            await expect(page.locator('#modal-content .reward-value')).toContainText('Fragmento de la Torre');

            const progress = await page.evaluate(() => {
                const state = window.gameEngine.getState();
                return {
                    activityCompleted: state.locations?.castell?.activities?.['castell-heraldry']?.completed === true,
                    fragmentCollected: Boolean(state.fragments?.castell),
                    fragmentsText: document.getElementById('fragments-count')?.textContent?.trim()
                };
            });
            expect(progress.activityCompleted).toBe(true);
            expect(progress.fragmentCollected).toBe(true);
            expect(progress.fragmentsText).toBe('1/8');

            await page.locator('#modal-content .completion-modal button.btn-primary').click();
            await expect(page.locator('#modal-overlay')).not.toHaveClass(/active/);
            await expect(page.locator('#location-view')).toHaveClass(/active/);
            await expect(page.locator('.activity-card[data-activity-id="castell-heraldry"]')).toHaveClass(/completed/);
        });

        await runStep(steps, collector, 'Vuelta al mapa y cambio de idioma ES -> CA -> ES', async () => {
            await page.locator('#back-to-map').click();
            await expect(page.locator('#map-view')).toHaveClass(/active/);

            // ES -> CA
            await page.locator('#settings-btn').click();
            await expect(page.locator('#settings-view')).toHaveClass(/active/);
            await expect(page.locator('#settings-view h2')).toContainText('Ajustes');
            await expect(page.locator('#change-explorer')).toHaveText('Cambiar explorador');

            await page.locator('#language-select').selectOption('ca');
            await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
            await expect(page.locator('#settings-view h2')).toContainText('Configuració');
            await expect(page.locator('#change-explorer')).toHaveText('Canviar explorador');

            await page.locator('#map-btn').click();
            await expect(page.locator('#map-view')).toHaveClass(/active/);
            await expect(page.locator('#loc-castell .location-label')).toHaveText('Castell');
            await expect(page.locator('#loc-castell')).toHaveAttribute(
                'title',
                /Castell de Torredembarra \(Disponible per explorar\)/
            );

            // CA -> ES
            await page.locator('#settings-btn').click();
            await expect(page.locator('#settings-view')).toHaveClass(/active/);
            await page.locator('#language-select').selectOption('es');
            await expect(page.locator('html')).toHaveAttribute('lang', 'es');
            await expect(page.locator('#settings-view h2')).toContainText('Ajustes');
            await expect(page.locator('#change-explorer')).toHaveText('Cambiar explorador');

            await page.locator('#map-btn').click();
            await expect(page.locator('#map-view')).toHaveClass(/active/);
            await expect(page.locator('#loc-castell .location-label')).toHaveText('Castillo');
            await expect(page.locator('#loc-castell')).toHaveAttribute(
                'title',
                /Castillo de Torredembarra \(Disponible para explorar\)/
            );
        });
    } catch (error) {
        flowError = error;
    }

    const finishedAt = new Date();
    const viewport = page.viewportSize();
    const userAgent = await page.evaluate(() => navigator.userAgent).catch(() => '');
    const projectName = testInfo.project.name;
    const safeProjectName = projectName.replace(/[^a-z0-9_-]+/gi, '-');

    const report = {
        project: projectName,
        test: testInfo.title,
        baseURL,
        viewport,
        userAgent,
        startedAt: startedAt.toISOString(),
        finishedAt: finishedAt.toISOString(),
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        flowStatus: flowError ? 'failed' : 'ok',
        flowError: flowError ? `${collector.getStep()}: ${flowError.message}` : null,
        steps,
        errors: collector.errors,
        warnings: collector.warnings,
        counts: {
            consoleErrors: collector.errors.filter((entry) => entry.type.startsWith('console.')).length,
            pageErrors: collector.errors.filter((entry) => entry.type === 'pageerror').length,
            httpErrors: collector.errors.filter((entry) => entry.type === 'http').length,
            failedRequests: collector.errors.filter((entry) => entry.type === 'requestfailed').length,
            warnings: collector.warnings.length
        }
    };

    // Informe por proyecto (lo consolida e2e/error-reporter.mjs al terminar)
    fs.mkdirSync(REPORTS_DATA_DIR, { recursive: true });
    fs.writeFileSync(
        path.join(REPORTS_DATA_DIR, `${safeProjectName}-smoke.json`),
        JSON.stringify(report, null, 2),
        'utf8'
    );

    // Adjuntar el informe al resultado de Playwright para verlo en el HTML report
    await testInfo.attach('informe-errores-e2e.json', {
        body: Buffer.from(JSON.stringify(report, null, 2)),
        contentType: 'application/json'
    });

    console.log(
        `\n[e2e][${projectName}] flujo=${report.flowStatus} errores=${report.errors.length} advertencias=${report.warnings.length}`
    );
    if (report.errors.length) {
        for (const issue of report.errors) {
            console.log(`[e2e][${projectName}] ERROR [${issue.type}] (${issue.step}) ${issue.message}`);
        }
    }

    expect(flowError, `El flujo E2E falló: ${report.flowError || flowError?.message}`).toBeNull();

    const errorDetails = report.errors
        .map((issue) => `- [${issue.type}] (${issue.step}) ${issue.message}`)
        .join('\n');
    expect(
        report.errors,
        `Se encontraron ${report.errors.length} errores de consola/red:\n${errorDetails}`
    ).toEqual([]);
});
