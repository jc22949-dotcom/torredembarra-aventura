/**
 * Reporter de Playwright que consolida los informes por proyecto escritos por
 * `e2e/smoke.spec.js` (e2e/report/data/*.json) en:
 *   - e2e/report/error-report.json
 *   - e2e/report/error-report.md
 *
 * Así el informe de errores encontrados está disponible aunque alguna prueba
 * falle (Playwright siempre ejecuta onEnd tras la ejecución de los tests).
 */
import fs from 'node:fs';
import path from 'node:path';

function listReportFiles(dataDir) {
    if (!fs.existsSync(dataDir)) return [];
    return fs.readdirSync(dataDir)
        .filter(name => name.endsWith('.json'))
        .map(name => path.join(dataDir, name));
}

function readRuns(dataDir) {
    const runs = [];
    for (const file of listReportFiles(dataDir)) {
        try {
            runs.push(JSON.parse(fs.readFileSync(file, 'utf8')));
        } catch (error) {
            runs.push({
                project: path.basename(file, '.json'),
                errors: [{
                    type: 'reporter',
                    message: `No se pudo leer ${file}: ${error.message}`,
                    step: 'informe'
                }],
                warnings: [],
                steps: []
            });
        }
    }
    return runs.sort((a, b) => String(a.project).localeCompare(String(b.project)));
}

function escapeMarkdown(value) {
    return String(value ?? '')
        .replace(/\|/g, '\\|')
        .replace(/\r?\n/g, ' ');
}

function formatIssue(issue) {
    const parts = [`[${issue.type}]`, `(${issue.step || 'sin paso'})`, issue.message];
    if (issue.url) parts.push(`— ${issue.url}`);
    if (issue.location) parts.push(`— ${issue.location}`);
    return parts.join(' ');
}

function buildMarkdown(finalReport) {
    const lines = [];
    lines.push('# Informe E2E — Torredembarra Adventure');
    lines.push('');
    lines.push(`- **Fecha:** ${finalReport.generatedAt}`);
    lines.push(`- **Estado global:** ${finalReport.ok ? '✅ APTO — sin errores' : '❌ CON ERRORES'}`);
    lines.push(`- **Runs analizados:** ${finalReport.runs.length}`);
    lines.push(`- **Errores totales:** ${finalReport.totals.errors}`);
    lines.push(`- **Advertencias totales:** ${finalReport.totals.warnings}`);
    lines.push('');

    lines.push('## Resumen por dispositivo');
    lines.push('');
    lines.push('| Run | Viewport | Flujo | Pasos OK | Errores | Advertencias | Duración |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const run of finalReport.runs) {
        const viewport = run.viewport ? `${run.viewport.width}x${run.viewport.height}` : '—';
        const stepsOk = (run.steps || []).filter(step => step.status === 'ok').length;
        const totalSteps = (run.steps || []).length;
        lines.push(`| ${escapeMarkdown(run.project)} | ${viewport} | ${run.flowStatus === 'ok' ? '✅ OK' : '❌ FALLÓ'} | ${stepsOk}/${totalSteps} | ${run.errors?.length || 0} | ${run.warnings?.length || 0} | ${run.durationMs ?? '—'} ms |`);
    }
    lines.push('');

    lines.push('## Errores encontrados');
    lines.push('');
    if (finalReport.totals.errors === 0) {
        lines.push('No se encontraron errores de consola, excepciones de página ni fallos de red (HTTP 4xx/5xx o peticiones fallidas).');
        lines.push('');
    } else {
        for (const run of finalReport.runs) {
            if (!run.errors?.length && !run.flowError) continue;
            lines.push(`### ${run.project}`);
            lines.push('');
            if (run.flowError) {
                lines.push(`- **Fallo de flujo:** ${run.flowError}`);
            }
            for (const issue of run.errors || []) {
                lines.push(`- ${formatIssue(issue)}`);
            }
            lines.push('');
        }
    }

    if (finalReport.totals.warnings > 0) {
        lines.push('## Advertencias (no bloqueantes)');
        lines.push('');
        for (const run of finalReport.runs) {
            if (!run.warnings?.length) continue;
            for (const warning of run.warnings) {
                lines.push(`- **${run.project}** — ${formatIssue(warning)}`);
            }
        }
        lines.push('');
    }

    lines.push('## Pasos ejecutados');
    lines.push('');
    for (const run of finalReport.runs) {
        lines.push(`### ${run.project} (${run.viewport ? `${run.viewport.width}x${run.viewport.height}` : 'sin viewport'})`);
        lines.push('');
        for (const step of run.steps || []) {
            const icon = step.status === 'ok' ? '✅' : '❌';
            const failed = step.error ? ` — ${escapeMarkdown(step.error)}` : '';
            lines.push(`- ${icon} ${escapeMarkdown(step.name)} (${step.durationMs} ms)${failed}`);
        }
        lines.push('');
    }

    lines.push('## Notas de la prueba');
    lines.push('');
    lines.push('- La aplicación usa fuentes del sistema y no carga recursos externos; las rutas de Google Fonts se sustituyen por respuestas locales por si se añadieran en el futuro.');
    lines.push('- Se capturan: `console.error`/`console.assert`, `pageerror`, respuestas HTTP con estado >= 400 y `requestfailed`.');
    lines.push('- Las advertencias de consola (`console.warn`) se registran en el informe pero no hacen fallar la prueba.');
    lines.push('- Informe completo de Playwright: `e2e/report/html/index.html` y `e2e/report/playwright-results.json`.');
    lines.push('');
    return lines.join('\n');
}

export default class ErrorReportReporter {
    constructor(options = {}) {
        this.outputDir = path.resolve(process.cwd(), options.outputDir || 'e2e/report');
        this.dataDir = path.join(this.outputDir, 'data');
    }

    onBegin() {
        fs.rmSync(this.dataDir, { recursive: true, force: true });
        fs.mkdirSync(this.dataDir, { recursive: true });
    }

    async onEnd(result) {
        try {
            const runs = readRuns(this.dataDir);
            const totals = runs.reduce((acc, run) => {
                acc.errors += (run.errors?.length || 0) + (run.flowError ? 1 : 0);
                acc.warnings += run.warnings?.length || 0;
                return acc;
            }, { errors: 0, warnings: 0 });

            const finalReport = {
                generatedAt: new Date().toISOString(),
                playwrightStatus: result?.status || 'unknown',
                ok: totals.errors === 0 && runs.every(run => run.flowStatus === 'ok'),
                totals,
                runs
            };

            fs.mkdirSync(this.outputDir, { recursive: true });
            const jsonPath = path.join(this.outputDir, 'error-report.json');
            const mdPath = path.join(this.outputDir, 'error-report.md');
            fs.writeFileSync(jsonPath, JSON.stringify(finalReport, null, 2), 'utf8');
            fs.writeFileSync(mdPath, buildMarkdown(finalReport), 'utf8');
            console.log(`\n[e2e] Informe de errores: ${mdPath}`);
            console.log(`[e2e] Estado: ${finalReport.ok ? 'APTO (0 errores)' : `CON ERRORES (${totals.errors})`}`);
        } catch (error) {
            console.error('[e2e] No se pudo generar el informe consolidado:', error);
        }
    }
}
