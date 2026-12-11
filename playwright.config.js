import { defineConfig } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

const port = process.env.KATE_PORT || '4321';
const url = 'http://127.0.0.1:' + port + '/katetattooer/';

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  timeout: 30000,
  outputDir: path.join(os.tmpdir(), 'kate-playwright-results'),
  use: { baseURL: url, headless: true, browserName: 'chromium' },
  webServer: {
    command: 'node scripts/server.mjs --dist',
    env: { KATE_PORT: port },
    url,
    reuseExistingServer: false,
  },
});
