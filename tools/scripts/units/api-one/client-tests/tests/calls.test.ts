import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteClientTests } from '../client-test-file.ts';

const PATH = 'packages/client-core/src/x/tests/x-api.test.ts';
const HTTP = "import type { ApiClient } from '../../../core/http';\n";
const OUT = "import { callWith } from '../../../core/http';\n";

const rewrite = (text: string) => rewriteClientTests(PATH, text);

test('the calls a mock saw are matched one request each', () => {
  const out = rewrite(
    `${HTTP}const apiSend = vi.fn(async () => 1);\n` +
      'const client: ApiClient = { apiFetch: vi.fn(), apiSend };\n' +
      "expect(apiSend.mock.calls).toEqual([['POST', '/a', body], ['DELETE', '/b', undefined]]);\n",
  );
  assert.equal(
    out.text,
    `${OUT}const request = vi.fn(async () => 1);\n` +
      'const client = callWith({ request });\n' +
      'expect(request.mock.calls).toEqual([' +
      "[expect.objectContaining({ method: 'POST', path: '/a', body })], " +
      "[expect.objectContaining({ method: 'DELETE', path: '/b' })]]);\n",
  );
});

test('calls not written as argument lists leave the file', () => {
  const text =
    `${HTTP}const apiFetch = vi.fn(async () => 1);\n` +
    'const client: ApiClient = { apiFetch, apiSend: vi.fn() };\n' +
    'expect(apiFetch.mock.calls).toEqual(expected);\n';
  assert.equal(rewrite(text).text, text);
});

test('mocks that differ only in unused typed parameters answer alike', () => {
  const out = rewrite(
    `${HTTP}const apiFetch = vi.fn(async (_path: string) => answer);\n` +
      'const apiSend = vi.fn(async (_m: string, _path: string, _body?: unknown) => answer);\n' +
      'const client: ApiClient = { apiFetch, apiSend };\n',
  );
  assert.equal(
    out.text,
    `${OUT}const request = vi.fn(async () => answer);\n` +
      'const client = callWith({ request });\n',
  );
});

test('the calls of one kind beside assertions on the other kind leave the file', () => {
  const text =
    `${HTTP}const apiFetch = vi.fn(async () => 1);\n` +
    'const apiSend = vi.fn(async () => 1);\n' +
    'const client: ApiClient = { apiFetch, apiSend };\n' +
    "expect(apiFetch).toHaveBeenCalledWith('/a');\n" +
    "expect(apiSend.mock.calls).toEqual([['POST', '/a', body]]);\n";
  const out = rewrite(text);
  assert.equal(out.text, text);
  assert.deepEqual(
    out.found.map((f) => f.reason),
    ['apiSend.mock.calls beside reads'],
  );
});

test('calls of one kind in a test that asserts only that kind are rewritten', () => {
  const out = rewrite(
    `${HTTP}const apiFetch = vi.fn(async () => 1);\n` +
      'const apiSend = vi.fn(async () => 1);\n' +
      'const client: ApiClient = { apiFetch, apiSend };\n' +
      "it('reads', () => {\n  expect(apiFetch).toHaveBeenCalledWith('/a');\n});\n" +
      "it('sends', () => {\n  expect(apiSend.mock.calls).toEqual([['POST', '/a', body]]);\n});\n",
  );
  assert.deepEqual(out.found, [{ line: 4, result: 'rewritten', reason: 'client' }]);
});
