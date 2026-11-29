import assert from 'node:assert/strict';
import { test } from 'node:test';
import { snapshot } from '../../../../ci-checks/move-module/fixture.test-util.ts';
import { repo, run } from './repo.test-util.ts';

const FACTORY = 'packages/client-core/src/x/x-api.ts';
const CLIENT = 'packages/client-core/src/core/http/call/ask.ts';
const FILES: Record<string, string> = {
  [FACTORY]:
    "import { callWith, type ApiClient } from '../core/http';\n" +
    'export function xCalls(client: ApiClient) {\n  const call = callWith(client);\n' +
    "  return { a: () => call({ path: '/a' }) };\n}\n",
  [CLIENT]:
    "import type { ApiClient } from '../api-client';\nexport const ask = (api: ApiClient) => api;\n",
  'packages/web-kit/src/y.ts': 'export function y(client: ApiClient) {\n  return client;\n}\n',
};

test('a client-core factory is counted and rewritten to take the call', () => {
  const root = repo(FILES);
  const out = run(root, ['--write']);
  assert.ok(out.includes('packages/client-core\t1\t0\t0\t0\t0'), out.join('\n'));
  assert.equal(out.at(-1), 'api:one: 1 files written');
  const snap = snapshot(root);
  assert.match(snap[FACTORY] ?? '', /export function xCalls\(call: Call\)/);
  assert.equal(snap[CLIENT], FILES[CLIENT]);
  assert.equal(snap['packages/web-kit/src/y.ts'], FILES['packages/web-kit/src/y.ts']);
  assert.equal(run(root, ['--write']).at(-1), 'api:one: 0 files written');
});
