// The committed file with the owner's public keys, asked of the real age: a typing error has the
// right length and the right letters, and only age finds it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { NO_AGE } from '../testing/age.ts';
import { OWNER_KEYS } from '../testing/secrets.ts';

test('the real age takes each key of the file: none has a typing error', { skip: NO_AGE }, () => {
  const lines = readFileSync(OWNER_KEYS, 'utf8').split(/\r?\n/);
  const refused = lines.flatMap((line, index) => {
    const isKey = line !== '' && !line.startsWith('#');
    return isKey && spawnSync('age', ['-r', line], { input: '' }).status !== 0 ? [index + 1] : [];
  });
  assert.deepEqual(refused, [], 'the numbers of the lines that age refuses');
});
