/**
 * Servidor estático mínimo para las pruebas E2E.
 * Sirve la raíz del proyecto (index.html, JS, CSS, manifest, sw...) sin caché
 * y sin dependencias externas. Playwright lo arranca automáticamente desde
 * playwright.config.js mediante la opción `webServer`.
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzip as gzipCallback } from 'node:zlib';
import { promisify } from 'node:util';

const gzip = promisify(gzipCallback);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = process.env.E2E_HOST || '127.0.0.1';
const PORT = Number(process.env.E2E_PORT || 4173);

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain; charset=utf-8'
};

// Tipos de texto que se comprimen con gzip si el cliente lo acepta
const COMPRESSIBLE_EXTENSIONS = new Set([
    '.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt'
]);

function sendText(res, status, text) {
    res.writeHead(status, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    res.end(text);
}

const server = http.createServer(async (req, res) => {
    try {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
            res.end('Method Not Allowed');
            return;
        }

        const requestUrl = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
        let pathname;
        try {
            pathname = decodeURIComponent(requestUrl.pathname);
        } catch {
            sendText(res, 400, 'Bad Request');
            return;
        }

        if (pathname === '/' || pathname === '') pathname = '/index.html';

        const filePath = path.resolve(ROOT, `.${pathname}`);
        const relativeToRoot = path.relative(ROOT, filePath);
        if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) {
            sendText(res, 403, 'Forbidden');
            return;
        }

        let fileInfo;
        try {
            fileInfo = await stat(filePath);
        } catch {
            fileInfo = null;
        }
        if (!fileInfo || !fileInfo.isFile()) {
            sendText(res, 404, `Not Found: ${pathname}`);
            return;
        }

        const body = await readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        const acceptsGzip = /\bgzip\b/i.test(req.headers['accept-encoding'] || '');
        const headers = {
            'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
            'Cache-Control': 'no-cache',
            'Service-Worker-Allowed': '/'
        };

        let payload = body;
        if (COMPRESSIBLE_EXTENSIONS.has(ext) && acceptsGzip && body.length > 256) {
            payload = await gzip(body);
            headers['Content-Encoding'] = 'gzip';
            headers['Vary'] = 'Accept-Encoding';
        }
        headers['Content-Length'] = payload.length;

        res.writeHead(200, headers);
        res.end(req.method === 'HEAD' ? undefined : payload);
    } catch (error) {
        console.error('[e2e-static] Error:', error);
        if (!res.headersSent) sendText(res, 500, 'Internal Server Error');
        else res.end();
    }
});

server.on('error', (error) => {
    console.error(`[e2e-static] No se pudo iniciar el servidor en http://${HOST}:${PORT}:`, error.message);
    process.exit(1);
});

server.listen(PORT, HOST, () => {
    console.log(`[e2e-static] Sirviendo ${ROOT} en http://${HOST}:${PORT}`);
});

const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
