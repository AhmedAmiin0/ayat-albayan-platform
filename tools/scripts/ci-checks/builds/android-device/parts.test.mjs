import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { matrices, PARTS } from './parts.mjs';

const SPECS = join(import.meta.dirname, '../../../../../e2e/tests/device');

test('no name means every part and both apps', () => {
  assert.deepEqual(matrices(''), { apps: ['staff', 'family'], device: PARTS });
});

test('only the named parts run, and only their apps are built', () => {
  assert.deepEqual(matrices('meeting-link'), {
    apps: ['family'],
    device: [{ app: 'family', part: 'meeting-link' }],
  });
  assert.deepEqual(matrices(' staff, meeting-link ').apps, ['staff', 'family']);
});

test('a part of both apps runs on both', () => {
  assert.deepEqual(
    matrices('link-after-closed').device.map(({ app }) => app),
    ['staff', 'family'],
  );
});

test('a misspelt name stops the run instead of testing nothing', () => {
  assert.throws(() => matrices('meeting-lnk'), /meeting-lnk/);
});

test('every part has its spec', () => {
  for (const { part } of PARTS) assert.ok(existsSync(join(SPECS, `${part}.spec.ts`)), part);
});
