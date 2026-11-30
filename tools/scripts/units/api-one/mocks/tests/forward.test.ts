import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteMocks } from '../mock-file.ts';

const HEAD = `import { it, vi } from 'vitest';
import { routeFetch } from './test-utils';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({ ...(await orig<object>()), apiFetch, apiSend }));
`;
const BODY = `
it('reads', () => {
  routeFetch(apiFetch, [['/settings', {}]]);
  apiSend.mockResolvedValueOnce(1);
});
`;

test('mocks used where mockCall has no twin stay, and call() forwards to them', () => {
  const out = rewriteMocks('a.test.ts', `${HEAD}${BODY}`);
  assert.deepEqual(out.found, [{ line: 6, result: 'rewritten', reason: 'mocks: forwarded' }]);
  assert.ok(out.text.endsWith(BODY));
  assert.match(out.text, /const apiFetch = vi\.hoisted\(\(\) => vi\.fn\(\)\);/);
  assert.match(out.text, /call: \(request: unknown\) => mockApi\.call\(request\),/);
  assert.doesNotMatch(out.text, /\(\{ \.\.\.\(await orig<object>\(\)\), apiFetch/);
  assert.match(
    out.text,
    /const apiSend = vi\.hoisted\(\(\) => vi\.fn\(\)\);\nconst mockApi = mockCall\(\);\n/,
  );
  assert.match(out.text, /mockApi\.onRead\(byPath\(\(path: string\) => apiFetch\(path\)\)\);/);
  assert.match(
    out.text,
    /mockApi\.onWrite\(bySend\(\(\.\.\.args: unknown\[\]\) => apiSend\(\.\.\.args\)\)\);/,
  );
  assert.match(out.text, /import \{ byPath, bySend, mockCall \} from '@ab\/testing\/mock-call';/);
});

test('only the pair half a file mocks is forwarded', () => {
  const head = HEAD.replace('const apiSend = vi.hoisted(() => vi.fn());\n', '').replace(
    ', apiFetch, apiSend }',
    ', apiFetch }',
  );
  const out = rewriteMocks('a.test.ts', `${head}routeFetch(apiFetch, []);\n`).text;
  assert.match(out, /mockApi\.onRead\(byPath/);
  assert.doesNotMatch(out, /onWrite/);
  assert.match(out, /import \{ byPath, mockCall \} from '@ab\/testing\/mock-call';/);
});

test('a forwarding factory keeps its mock function and forwards to it', () => {
  const head = `const mockApiSend = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiSend: (...a: unknown[]) => mockApiSend(...a),
}));
`;
  const out = rewriteMocks('a.test.ts', `${head}mockApiSend.mockResolvedValueOnce(1);\n`).text;
  assert.match(out, /\nconst mockApiSend = jest\.fn\(\);\nconst mockApi = mockCall\(\);\n/);
  assert.match(out, /bySend\(\(\.\.\.args: unknown\[\]\) => mockApiSend\(\.\.\.args\)\)/);
  assert.ok(out.endsWith('mockApiSend.mockResolvedValueOnce(1);\n'));
});

test('a mock set inside another mock’s answer is forwarded, never edited twice', () => {
  const body = `it('takes', () => {
  apiSend.mockImplementation(async () => {
    apiFetch.mockImplementation(async (path: string) => path);
    return 1;
  });
});
`;
  const out = rewriteMocks('a.test.ts', `${HEAD}${body}`);
  assert.equal(out.found[0]?.reason, 'mocks: forwarded');
  assert.ok(out.text.endsWith(body));
});
