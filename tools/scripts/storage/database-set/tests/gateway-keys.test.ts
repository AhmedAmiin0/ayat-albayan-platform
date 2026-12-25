import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEYS, runGateway } from '../testing/gateway/index.ts';

test('no key stands in the list of running programs while the rules are written', () => {
  const { seen, text } = runGateway();
  assert.ok(seen.length > 0);
  for (const key of Object.values(KEYS)) {
    assert.ok(text.includes(key));
    assert.ok(!seen.includes(key));
  }
});
