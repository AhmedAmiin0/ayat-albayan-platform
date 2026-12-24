import { testConfig } from '@ab/testing/vitest';
import { fileURLToPath } from 'node:url';
import swc from 'unplugin-swc';
import { configDefaults, mergeConfig } from 'vitest/config';

/** Tests that need a real queue store: vitest.queue.config.mts runs them. */
export const REAL_STORE = '**/*.valkey.test.ts';

/** What every API vitest run adds to the shared config (vitest.mutation.config.mts too). */
export const API_TEST = {
  // swc keeps Nest decorator metadata that esbuild/oxc would drop.
  plugins: [swc.vite({ module: { type: 'es6' } })],
  // `@/x` → src/x, as the root tsconfig.base.json `paths`.
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    // Dummy values so AppModule boots in tests; createClient makes no network call on construction.
    env: {
      SUPABASE_URL: 'http://127.0.0.1:54321',
      SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
      // No database at boot: the integration-config load is tested on its own (integration-config tests).
      INTEGRATION_CONFIG_FROM_DB: 'false',
      // ResponseCheckInterceptor.fromEnv() in a test app checks every declared answer.
      API_CHECK_RESPONSES: '1',
    },
  },
};

export default mergeConfig(testConfig(), {
  ...API_TEST,
  test: {
    ...API_TEST.test,
    include: ['bundle/**/*.test.mjs', '*.test.mjs'],
    exclude: [...configDefaults.exclude, REAL_STORE],
  },
});
