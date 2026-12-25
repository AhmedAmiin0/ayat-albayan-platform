import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const E2E = join(import.meta.dirname, '..');
if (existsSync(join(E2E, '.env'))) process.loadEnvFile(join(E2E, '.env'));

// The database cases alone: no server, no browser, no sign-in.
export default defineConfig({
  testDir: join(E2E, 'tests/platform'),
  testMatch: /work-items.*\.sql\.spec\.ts$/,
  workers: 1,
  retries: 0,
  reporter: [['json', { outputFile: process.env.BREAK_OUT ?? 'out.json' }]],
  globalSetup: process.env.BREAK_SETUP === '1' ? join(E2E, 'support/global-setup.ts') : undefined,
  projects: [{ name: 'desktop' }],
});
