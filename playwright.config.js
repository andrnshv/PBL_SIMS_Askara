// Konfigurasi Playwright — pengujian E2E SIMS Askara.
// Dijalankan terhadap server lokal APP_ENV=e2e + SQLite (lihat docs/01 §7).
// E2E_RUN menentukan folder bukti: test-1 (pengujian awal) atau test-2 (retest).
import { defineConfig } from '@playwright/test';

const RUN = process.env.E2E_RUN || 'test-1';

export default defineConfig({
    testDir: './tests/e2e',
    testMatch: /\d\d-.*\.spec\.js$/,
    fullyParallel: false,
    workers: 1,
    retries: 0,
    timeout: 120_000,
    expect: { timeout: 10_000 },
    globalSetup: './tests/e2e/global-setup.js',
    outputDir: `docs/evidence/${RUN}/artifacts`,
    reporter: [
        ['list'],
        ['json', { outputFile: `docs/evidence/${RUN}/results.json` }],
        ['html', { outputFolder: `docs/evidence/${RUN}/report`, open: 'never' }],
    ],
    use: {
        baseURL: 'http://127.0.0.1:8010',
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
        viewport: { width: 1440, height: 900 },
        actionTimeout: 15_000,
        navigationTimeout: 30_000,
    },
});
