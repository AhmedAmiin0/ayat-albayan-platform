import assert from 'node:assert/strict';
import { test } from 'node:test';
import { easCore, variantOf } from './eas-core.mjs';
import { jsOnly } from './js-only.mjs';
import { easOf, expoOf, packageOf } from './native-text.mjs';

test('an empty app.json or package.json reads as an empty object', () => {
  assert.deepEqual(expoOf(''), {});
  assert.deepEqual(expoOf(undefined), {});
  assert.deepEqual(packageOf(''), { dependencies: {}, expo: undefined });
});

test('app.json gives its expo object; package.json its dependencies and expo field', () => {
  assert.deepEqual(expoOf('{"expo":{"name":"n"}}'), { name: 'n' });
  const pkg = packageOf('{"dependencies":{"a":"1"},"expo":{"autolinking":{}}}');
  assert.deepEqual(pkg, { dependencies: { a: '1' }, expo: { autolinking: {} } });
});

test('eas.json that is not JSON throws, and compares as its own text', () => {
  assert.throws(() => easOf('nope'));
  assert.equal(easCore('nope', 'preview'), 'unparsed:nope');
  assert.equal(variantOf('nope', 'preview'), undefined);
});

test('a lookup name such as constructor is not a JS-only package', () => {
  assert.equal(jsOnly('constructor', '1.0.0'), false);
  assert.equal(jsOnly('@shopify/flash-list', '^2.0.2'), true);
  assert.equal(jsOnly('@shopify/flash-list', '1.7.0'), false);
  assert.equal(jsOnly('anything', 'workspace:*'), true);
});
