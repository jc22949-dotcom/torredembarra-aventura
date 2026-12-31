import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT || 4173);
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
    testDir: './e2e',
    testMatch: /.*\.spec\.js/,
    outputDir: 'e2e/report/artifacts',
    timeout: 90_000,
    expect: { timeout: 10_000 },
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: [
        ['list'],
        ['html', { outputFolder: 'e2e/report/html', open: 'never' }],
        ['json', { outputFile: 'e2e/report/playwright-results.json' }],
        ['./e2e/error-reporter.mjs', { outputDir: 'e2e/report' }]
    ],
    use: {
        baseURL: BASE_URL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'off',
        locale: 'es-ES',
        actionTimeout: 15_000,
        navigationTimeout: 20_000
    },
    projects: [
        {
            name: 'escritorio',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 1280, height: 800 }
            }
        },
        {
            name: 'movil',
            use: {
                ...devices['Pixel 7'],
                viewport: { width: 390, height: 844 }
            }
        }
    ],
    webServer: {
        command: 'node e2e/static-server.mjs',
        url: `${BASE_URL}/index.html`,
        env: { E2E_PORT: String(PORT) },
        reuseExistingServer: !process.env.CI,
        timeout: 30_000
    }
});
