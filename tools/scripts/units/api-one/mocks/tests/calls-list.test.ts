import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteMocks } from '../mock-file.ts';

const HEAD = `const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: (...a: unknown[]) => mockApiFetch(...a),
  apiSend: (...a: unknown[]) => mockApiSend(...a),
}));
`;

const READS = 'mockApi.reads().map((r): [string] => [r.path])';
const WRITES = 'mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])';

const bodyOf = (body: string): string => {
  const out = rewriteMocks('a.test.ts', `${HEAD}${body}`);
  assert.deepEqual(
    out.found.map((f) => f.result),
    ['rewritten'],
  );
  return out.text.slice(out.text.indexOf('}));\n') + 5);
};

test('a read mock call list becomes the path tuples of the reads seen', () => {
  assert.equal(
    bodyOf('const paths = mockApiFetch.mock.calls.map(([p]) => String(p));\n'),
    `const paths = ${READS}.map(([p]) => String(p));\n`,
  );
});

test('a write mock call list keeps method, path and body at their places', () => {
  assert.equal(
    bodyOf('const [m] = mockApiSend.mock.calls[0] ?? [];\n'),
    `const [m] = ${WRITES}[0] ?? [];\n`,
  );
  assert.equal(
    bodyOf('expect(mockApiSend.mock.calls.length).toBe(1);\n'),
    `expect(${WRITES}.length).toBe(1);\n`,
  );
});

test('the mock object itself, not its call list, keeps the mock and forwards to it', () => {
  const out = rewriteMocks('a.test.ts', `${HEAD}const m = mockApiSend.mock;\n`);
  assert.deepEqual(
    out.found.map((f) => f.reason),
    ['mocks: forwarded'],
  );
  assert.ok(out.text.endsWith('const m = mockApiSend.mock;\n'));
});
