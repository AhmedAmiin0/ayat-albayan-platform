import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteMocks } from '../mock-file.ts';

const head = `const mockApiFetch = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: (mockPath: string) => mockApiFetch(mockPath),
}));
`;

test('clearAllMocks also forgets the requests mockCall saw', () => {
  const text = `${head}beforeEach(() => {
  jest.clearAllMocks();
});
`;
  const out = rewriteMocks('a.test.tsx', text).text;
  assert.match(
    out,
    /beforeEach\(\(\) => \{\n {2}jest\.clearAllMocks\(\);\n {2}mockApi\.clear\(\);\n\}\);/,
  );
});

test('resetAllMocks as an arrow body also resets mockCall', () => {
  const out = rewriteMocks('a.test.tsx', `${head}afterEach(() => vi.resetAllMocks());\n`).text;
  assert.match(out, /afterEach\(\(\) => \{ vi\.resetAllMocks\(\); mockApi\.reset\(\); \}\);/);
});

test('a clearAllMocks used as a value keeps the mocks, and call() forwards to them', () => {
  const out = rewriteMocks('a.test.tsx', `${head}const x = [jest.clearAllMocks()];\n`);
  assert.equal(out.found[0]?.reason, 'mocks: forwarded');
  assert.ok(out.text.endsWith('const x = [jest.clearAllMocks()];\n'));
});
