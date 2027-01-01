// Nine packages declare `"sideEffects": false`, so a web build keeps what the first page does not
// use out of its first load. That is true only while none of them imports a module for its effect.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('../../../', import.meta.url).pathname;
const NAMES = 'catalog client-core core i18n money schedule settings shared time'.split(' ');

for (const name of NAMES)
  test(`@ab/${name} only defines things`, () => {
    const pkg = JSON.parse(readFileSync(`${ROOT}packages/${name}/package.json`, 'utf8'));
    assert.equal(pkg.sideEffects, false);
    const files = globSync(`packages/${name}/src/**/*.ts`, { cwd: ROOT });
    const forEffect = files.filter((file) =>
      /^import ['"]/m.test(readFileSync(`${ROOT}${file}`, 'utf8')),
    );
    assert.deepEqual(forEffect, []);
  });
