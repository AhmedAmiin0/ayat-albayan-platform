import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildInventory } from '../build.mjs';
import { formatReport } from '../report.mjs';
import { readRepo } from '../repo.mjs';

const root = new URL('./fixtures/repo/', import.meta.url).pathname;
const repo = () => readRepo({ root, suffix: '.fixture' });
const placesOf = (group) => group.places.map(({ path, name }) => `${name} ${path}`);

test('inventory: reads every workspace and its package name', () => {
  const { files, packages } = repo();
  assert.equal(files.length, 6);
  assert.equal(packages.get('@ab/shared'), 'packages/shared');
  assert.ok(files.every(({ path }) => path.endsWith('.ts')));
});

test('inventory: groups declarations that share a name across files', () => {
  const { byName } = buildInventory(repo());
  assert.deepEqual(
    byName.map(({ name }) => name),
    ['LESSON_TONE', 'LessonRow'],
  );
});

test('inventory: groups declarations that share a shape, a z.enum with a union', () => {
  const { byShape } = buildInventory(repo());
  const union = byShape.find(({ shape }) => shape === "union:'held'|'missed'|'planned'");
  assert.deepEqual(placesOf(union), [
    'LessonState apps/staff-web/src/features/lessons/lesson.types.ts',
    'lessonStatus packages/shared/src/lessons/lesson.schemas.ts',
  ]);
  assert.ok(byShape.some(({ shape }) => shape === 'fields{id:string;title?:string}'));
  assert.ok(byShape.some(({ shape }) => shape === 'object{held:string;missed:string}'));
});

test('inventory: counts importing files per workspace, one file once', () => {
  const { declarations } = buildInventory(repo());
  const status = declarations.find(({ name }) => name === 'LessonStatus');
  assert.deepEqual(status.importers, { 'packages/client-core': 1, 'apps/family-web': 1 });
  const row = declarations.find(
    ({ name, path }) => name === 'LessonRow' && path.startsWith('apps/staff-web'),
  );
  assert.deepEqual(row.importers, { 'apps/staff-web': 1 });
});

test('report: lists duplicates, shared ones and app declarations used elsewhere', () => {
  const text = formatReport(buildInventory(repo()));
  assert.match(text, /^# Shared types inventory$/m);
  assert.match(text, /9 declarations in 6 files/);
  assert.match(text, /^\| `LessonStatus` \| shared \| client-core 1, family-web 1 \|$/m);
  assert.match(text, /^- `LessonRow`: family-web \(type\), staff-web \(interface\)$/m);
  assert.match(text, /## Declared in an app, imported by another workspace\n\nNone\./);
});

test('report: names an app declaration that another workspace imports', () => {
  const files = [
    { path: 'apps/staff-web/src/x.types.ts', text: "export type Tone = 'a' | 'b';" },
    { path: 'apps/family-web/src/y.ts', text: "import type { Tone } from 'staff-web/x';" },
  ];
  const packages = new Map([['staff-web', 'apps/staff-web']]);
  const text = formatReport(buildInventory({ files, packages }));
  assert.match(
    text,
    /## Declared in an app, imported by another workspace\n\n- `Tone` in staff-web/,
  );
});
