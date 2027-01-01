import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { webConfig } from './vite.js';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const base = {
  dir: `${REPO}apps/staff-web`,
  port: 5173,
  routes: false,
  kitDir: `${REPO}packages/web-kit`,
  brandDir: `${REPO}packages/catalog/brand`,
};

test('the e2e mode serves without the dev socket, so a lost socket cannot reload a page', () => {
  assert.equal(webConfig({ ...base, mode: 'e2e' }).server.ws, false);
});

test('every other mode keeps the dev socket for hot reload', () => {
  for (const mode of [undefined, 'development', 'test', 'production']) {
    assert.equal(webConfig({ ...base, mode }).server.ws, undefined);
  }
});

test('the dev server keeps its port in every mode', () => {
  assert.equal(webConfig({ ...base, mode: 'e2e' }).server.port, 5173);
  assert.equal(webConfig(base).server.port, 5173);
});

test('every web app serves the mushaf files with the immutable cache header', () => {
  const names = webConfig(base)
    .plugins.flat()
    .map((p) => p && p.name);
  assert.ok(names.includes('ab:mushaf-cache'));
});

const withCompiler = async (mode) => {
  const plugins = (await Promise.all(webConfig({ ...base, mode }).plugins)).flat();
  return plugins.some((plugin) => plugin?.name === '@rolldown/plugin-babel');
};

test('only a coverage run leaves the React Compiler out', async () => {
  assert.equal(await withCompiler('coverage'), false);
  for (const mode of [undefined, 'development', 'test', 'e2e', 'production']) {
    assert.equal(await withCompiler(mode), true, mode);
  }
});
