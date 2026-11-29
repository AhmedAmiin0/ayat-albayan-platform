import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteFactories } from '../factory-file.ts';

const PATH = 'packages/client-core/src/x/x-api.ts';
const HTTP = "import { callWith, type ApiClient } from '../../core/http';\n";

const rewrite = (text: string) => rewriteFactories(PATH, text);

test('a factory binding call from its client takes the bound call instead', () => {
  const out = rewrite(
    `${HTTP}export function xCalls(client: ApiClient): XCalls {\n` +
      '  const call = callWith(client);\n' +
      '  return { list: () => call({ route: r.list }) };\n}\n',
  );
  assert.equal(
    out.text,
    "import type { Call } from '../../core/http';\n" +
      'export function xCalls(call: Call): XCalls {\n' +
      '  return { list: () => call({ route: r.list }) };\n}\n',
  );
  assert.deepEqual(out.found, [{ line: 2, result: 'rewritten', reason: 'xCalls' }]);
});

test('an inline callWith(client) becomes call, and the client handed on is the call', () => {
  const out = rewrite(
    `${HTTP}export function yQueries(client: ApiClient, id: string) {\n` +
      '  return { a: () => callWith(client)({ path: id }), b: zCalls(client) };\n}\n',
  );
  assert.equal(
    out.text,
    "import type { Call } from '../../core/http';\n" +
      'export function yQueries(call: Call, id: string) {\n' +
      '  return { a: () => call({ path: id }), b: zCalls(call) };\n}\n',
  );
});

test('callWith stays imported while another use is left', () => {
  const out = rewrite(
    `${HTTP}export function a(client: ApiClient) {\n  return callWith(client);\n}\n` +
      'export const b = callWith(other);\n',
  );
  assert.match(out.text, /^import \{ callWith, type Call \} from '\.\.\/\.\.\/core\/http';\n/);
  assert.match(out.text, /export function a\(call: Call\) \{\n {2}return call;\n\}/);
});

test('an arrow factory is rewritten like a function one', () => {
  const out = rewrite(
    `${HTTP}export const opts = (client: ApiClient, id: string) => ({\n` +
      '  queryFn: () => callWith(client)({ path: id }),\n});\n',
  );
  assert.equal(
    out.text,
    "import type { Call } from '../../core/http';\n" +
      'export const opts = (call: Call, id: string) => ({\n' +
      '  queryFn: () => call({ path: id }),\n});\n',
  );
});

test('a client typed other than plain ApiClient is left for the hand pass', () => {
  const text =
    "import { callWith, type ApiClient, type Requester } from '../http';\n" +
    'export function a(client: ApiClient | Requester) {\n  return callWith(client);\n}\n' +
    "export const b = (client: Pick<ApiClient, 'apiFetch'>) => client.apiFetch('/m');\n";
  const out = rewrite(text);
  assert.equal(out.text, text);
  assert.deepEqual(
    out.found.map((f) => f.result),
    ['left', 'left'],
  );
});

test('a client used other than through callWith or as an argument is left', () => {
  const text = `${HTTP}export function a(client: ApiClient) {\n  return client.apiBlob('/f');\n}\n`;
  const out = rewrite(text);
  assert.equal(out.text, text);
  assert.match(out.found[0]?.reason ?? '', /client\.apiBlob/);
});

test('a file with no ApiClient factory is untouched and reports nothing', () => {
  const text = "import { callWith } from '../http';\nexport const c = callWith(api);\n";
  assert.deepEqual(rewrite(text), { text, found: [] });
});

test('running it twice changes nothing more', () => {
  const once = rewrite(
    `${HTTP}export function xCalls(client: ApiClient) {\n  const call = callWith(client);\n` +
      '  return call;\n}\n',
  ).text;
  assert.deepEqual(rewrite(once), { text: once, found: [] });
});

test('a type-only import gets a plain Call name', () => {
  const out = rewrite(
    "import type { ApiClient } from '../http';\n" +
      'export const a = (client: ApiClient) => callWith(client);\n',
  );
  assert.equal(
    out.text,
    "import type { Call } from '../http';\nexport const a = (call: Call) => call;\n",
  );
});
