import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteSource } from '../source-file.ts';
import { expectLeft, expectRewrite, rewritten } from './fixture.test-util.ts';

test('the imported pair handed on as one object becomes call', () => {
  expectRewrite(
    'export const portal = portalQueries({ apiFetch, apiSend });\n',
    'export const portal = portalQueries(call);\n',
  );
});

test('a read-only pair object and a stored client become call too', () => {
  expectRewrite(
    'const me = useQuery(meQueryOptions({ apiFetch }));\nconst client = { apiFetch, apiSend };\n',
    'const me = useQuery(meQueryOptions(call));\nconst client = call;\n',
  );
});

test('the import keeps the names a pair object leaves in use', () => {
  const out = rewritten('const o = { apiFetch, onNote };\nx({ apiSend });\n');
  assert.equal(
    out,
    "import { apiFetch, call } from '@ab/web-kit';\nconst o = { apiFetch, onNote };\nx(call);\n",
  );
});

test('an object mixing the pair with other keys is left as a reference', () => {
  expectLeft('x({ apiFetch, onNote });\n', /apiFetch: a reference/);
});

test('the public pair object becomes publicCall', () => {
  const head = "import { publicApiFetch, publicApiSend } from '@ab/web-kit';\n";
  const out = rewritten(
    'export const p = publicQueries({ publicApiFetch, publicApiSend });\n',
    head,
  );
  assert.equal(
    out,
    "import { publicCall } from '@ab/web-kit';\nexport const p = publicQueries(publicCall);\n",
  );
});

test('local mocks named like the pair are not the kit import and stay', () => {
  const text = 'const apiFetch = vi.fn();\nconst apiSend = vi.fn();\nx({ apiFetch, apiSend });\n';
  assert.equal(rewriteSource('apps/x/src/a.test.ts', text).text, text);
});
