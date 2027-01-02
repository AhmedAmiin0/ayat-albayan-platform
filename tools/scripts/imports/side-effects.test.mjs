// Nine packages declare `"sideEffects": false`, so a web build keeps what the first page does not
// use out of its first load. That is true only while none of them imports a module for its effect.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PACKAGES = join(fileURLToPath(new URL('../../../', import.meta.url)), 'packages');
const NAMES = 'catalog client-core core i18n money schedule settings shared time'.split(' ');
const sourcesOf = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith('.ts'))
    .map((file) => join(dir, file));

for (const name of NAMES)
  test(`@ab/${name} only defines things`, () => {
    const pkg = JSON.parse(readFileSync(join(PACKAGES, name, 'package.json'), 'utf8'));
    assert.equal(pkg.sideEffects, false);
    const forEffect = sourcesOf(join(PACKAGES, name, 'src')).filter((file) =>
      /^import ['"]/m.test(readFileSync(file, 'utf8')),
    );
    assert.deepEqual(forEffect, []);
  });
