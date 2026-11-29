import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteClientTests } from '../client-test-file.ts';

const PATH = 'packages/client-core/src/x/tests/x-api.test.ts';
const HTTP = "import { ApiError, type ApiClient } from '../../../core/http';\n";

const rewrite = (text: string) => rewriteClientTests(PATH, text);

test('a hand-built pair client becomes call() over one request mock', () => {
  const out = rewrite(
    `${HTTP}const answering = (answer: unknown) => {\n` +
      '  const apiFetch = vi.fn(async () => answer);\n' +
      '  const apiSend = vi.fn(async () => answer);\n' +
      '  const client: ApiClient = { apiFetch, apiSend };\n' +
      '  return { client, apiFetch, apiSend };\n};\n',
  );
  assert.equal(
    out.text,
    "import { ApiError, callWith } from '../../../core/http';\n" +
      'const answering = (answer: unknown) => {\n' +
      '  const request = vi.fn(async () => answer);\n' +
      '  const client = callWith({ request });\n' +
      '  return { client, request };\n};\n',
  );
  assert.deepEqual(out.found, [{ line: 5, result: 'rewritten', reason: 'client' }]);
});

test('a read assertion asks for the path, a send one for method, path and body', () => {
  const out = rewrite(
    "import type { ApiClient } from '../../../core/http';\n" +
      'const apiFetch = vi.fn(async () => 1);\n' +
      'const client: ApiClient = { apiFetch, apiSend: vi.fn() };\n' +
      'const { apiFetch: f } = { apiFetch };\n' +
      "expect(apiFetch).toHaveBeenCalledWith('/a');\n",
  );
  assert.equal(out.text.includes('apiFetch'), true);
  assert.equal(out.found[0]?.result, 'left');
  const sent = rewrite(
    "import type { ApiClient } from '../../../core/http';\n" +
      'const apiSend = vi.fn(async () => 1);\n' +
      'const client: ApiClient = { apiFetch: vi.fn(), apiSend };\n' +
      "expect(apiSend).toHaveBeenCalledWith('POST', `/a/${id}`, body);\n" +
      "expect(apiSend).toHaveBeenLastCalledWith('DELETE', '/b', undefined);\n",
  );
  assert.equal(
    sent.text,
    "import { callWith } from '../../../core/http';\n" +
      'const request = vi.fn(async () => 1);\n' +
      'const client = callWith({ request });\n' +
      "expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', " +
      'path: `/a/${id}`, body }));\n' +
      "expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ method: 'DELETE', " +
      "path: '/b' }));\n",
  );
});

test('a destructured pair keeps one request name', () => {
  const out = rewrite(
    `${HTTP}const apiFetch = vi.fn(async () => 1);\n` +
      'const client: ApiClient = { apiFetch, apiSend: vi.fn() };\n' +
      'const { client: c, apiFetch: _f } = x;\n' +
      'const { client: d, apiFetch } = y();\n' +
      "expect(apiFetch).toHaveBeenCalledWith('/p');\n",
  );
  assert.equal(out.found[0]?.result, 'left');
  const ok = rewrite(
    `${HTTP}const apiFetch = vi.fn(async () => 1);\n` +
      'const client: ApiClient = { apiFetch, apiSend: vi.fn() };\n' +
      'const { client: d, apiFetch } = y();\n' +
      "expect(apiFetch).toHaveBeenCalledWith('/p');\n",
  );
  assert.equal(
    ok.text.split('\n').slice(3, 5).join('\n'),
    'const { client: d, request } = y();\n' +
      "expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/p' }));",
  );
});
