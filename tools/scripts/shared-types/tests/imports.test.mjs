import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listImports } from '../imports.mjs';
import { targetOf, workspaceOf } from '../workspaces.mjs';

const packages = new Map([
  ['@ab/shared', 'packages/shared'],
  ['@ab/client-core', 'packages/client-core'],
]);

test('imports: named, type-only and inline type imports, and re-exports, with their names', () => {
  const text = [
    "import type { A, B as C } from '@ab/shared/x';",
    "import { type D, e } from './d';",
    "import f from 'f';",
    "export type { G } from '@ab/client-core';",
    'export const h = 1;',
  ].join('\n');
  const found = listImports({ path: 'apps/w/src/i.ts', text });
  assert.deepEqual(
    found.map(({ specifier, names }) => `${specifier} ${names.join(',')}`),
    ['@ab/shared/x A,B', './d D,e', '@ab/client-core G'],
  );
});

test('workspaces: a path belongs to its apps/ or packages/ folder', () => {
  assert.equal(workspaceOf('apps/staff-web/src/a/b.ts'), 'apps/staff-web');
  assert.equal(workspaceOf('packages/shared/src/x.ts'), 'packages/shared');
});

test('workspaces: @/ and relative specifiers stay in the importing workspace', () => {
  const path = 'apps/staff-web/src/a/b.ts';
  assert.equal(targetOf({ path, specifier: '@/features/x', packages }), 'apps/staff-web');
  assert.equal(targetOf({ path, specifier: '../x', packages }), 'apps/staff-web');
});

test('workspaces: a package name or subpath maps to its folder; others map to nothing', () => {
  const path = 'apps/staff-web/src/a/b.ts';
  assert.equal(targetOf({ path, specifier: '@ab/shared/lessons', packages }), 'packages/shared');
  assert.equal(targetOf({ path, specifier: '@ab/client-core', packages }), 'packages/client-core');
  assert.equal(targetOf({ path, specifier: 'zod', packages }), undefined);
});
