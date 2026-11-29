import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteClientTests } from '../client-test-file.ts';

const PATH = 'packages/client-core/src/x/tests/x-api.test.ts';
const HTTP = "import type { ApiClient } from '../../../core/http';\n";

test('a pair mock read off the helper result is asserted as its request', () => {
  const out = rewriteClientTests(
    PATH,
    `${HTTP}const answering = () => {\n` +
      '  const apiSend = vi.fn(async () => 1);\n' +
      '  const client: ApiClient = { apiFetch: vi.fn(), apiSend };\n' +
      '  return { client, apiSend };\n};\n' +
      'const saved = answering();\n' +
      "expect(saved.apiSend).toHaveBeenCalledWith('PUT', '/a', body);\n" +
      "expect(saved.apiSend.mock.calls).toEqual([['PUT', '/a', body]]);\n",
  );
  assert.equal(
    out.text.split('\n').slice(7, 9).join('\n'),
    "expect(saved.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'PUT', " +
      "path: '/a', body }));\n" +
      'expect(saved.request.mock.calls).toEqual([' +
      "[expect.objectContaining({ method: 'PUT', path: '/a', body })]]);",
  );
});

test('a pair mock read off anything else leaves the file', () => {
  const text =
    `${HTTP}const apiFetch = vi.fn(async () => 1);\n` +
    'const client: ApiClient = { apiFetch, apiSend: vi.fn() };\n' +
    'apiFetch.mockResolvedValueOnce(2);\n' +
    "expect(a.b.apiFetch).toHaveBeenCalledWith('/a');\n";
  assert.equal(rewriteClientTests(PATH, text).found.length, 2);
});
