import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteClientTests } from '../client-test-file.ts';

const PATH = 'packages/client-core/src/x/tests/x-api.test.ts';
const HEAD =
  "import type { ApiClient } from '../../../core/http';\n" +
  'const apiFetch = vi.fn(async () => 1);\n';

const left = (body: string) => {
  const text = `${HEAD}${body}`;
  const out = rewriteClientTests(PATH, text);
  assert.equal(out.text, text);
  return out.found.map((f) => f.reason);
};

test('reads and sends that answer differently are left as they are', () => {
  const reasons = left(
    'const apiSend = vi.fn(async () => 2);\nconst client: ApiClient = { apiFetch, apiSend };\n',
  );
  assert.deepEqual(reasons, ['reads and sends answer differently']);
});

test('a use the pass cannot place leaves the whole file', () => {
  assert.deepEqual(
    left(
      'const client: ApiClient = { apiFetch, apiSend: vi.fn() };\n' +
        'expect(apiFetch.mock.calls).toEqual([]);\n',
    ),
    ['apiFetch at line 4'],
  );
  assert.deepEqual(
    left(
      'const client: ApiClient = { apiFetch, apiSend: vi.fn() };\n' +
        'expect(apiFetch).not.toHaveBeenCalled();\n',
    ),
    ['apiFetch at line 4'],
  );
});

test('a read asserted with an init and a file with no client are left', () => {
  assert.deepEqual(
    left(
      'const client: ApiClient = { apiFetch, apiSend: vi.fn() };\n' +
        "expect(apiFetch).toHaveBeenCalledWith('/a', { signal });\n",
    ),
    ['apiFetch at line 4'],
  );
  assert.deepEqual(rewriteClientTests(PATH, 'const a = 1;\n').found, []);
});
