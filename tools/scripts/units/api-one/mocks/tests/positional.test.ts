import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteMocks } from '../mock-file.ts';

const BEFORE = `import { it, vi } from 'vitest';
import { answer, portalApi } from './fixture';

const { apiFetch, apiSend } = vi.hoisted(() => ({ apiFetch: vi.fn(), apiSend: vi.fn() }));
vi.mock('@ab/web-kit', async (o) => ({ ...(await o<object>()), apiFetch, apiSend }));

it('reads', () => {
  apiFetch.mockImplementation(portalApi({ rows: [] }));
  apiSend.mockImplementation(answer);
});
`;

test('a pair answer passed by reference becomes a byPath or bySend handler', () => {
  const out = rewriteMocks('a.test.ts', BEFORE);
  assert.deepEqual(out.found, [{ line: 5, result: 'rewritten', reason: 'mocks' }]);
  assert.match(out.text, /mockApi\.onRead\(byPath\(portalApi\(\{ rows: \[\] \}\)\)\);/);
  assert.match(out.text, /mockApi\.onWrite\(bySend\(answer\)\);/);
  assert.match(out.text, /import \{ byPath, bySend, mockCall \} from '@ab\/testing\/mock-call';/);
});

test('an arrow answer still becomes a request handler with the plain import', () => {
  const text = BEFORE.replace('portalApi({ rows: [] })', '(path) => path').replace(
    '  apiSend.mockImplementation(answer);\n',
    '',
  );
  const out = rewriteMocks('a.test.ts', text).text;
  assert.match(out, /mockApi\.onRead\(\(\{ path \}\) => path\);/);
  assert.match(out, /import \{ mockCall \} from '@ab\/testing\/mock-call';/);
});

test('an arrow that reads more than the pair passed stays', () => {
  const text = BEFORE.replace('portalApi({ rows: [] })', '(path, init, extra) => init');
  assert.equal(rewriteMocks('a.test.ts', text).found[0]?.result, 'left');
});
