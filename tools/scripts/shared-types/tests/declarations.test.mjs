import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listDeclarations } from '../declarations.mjs';

const declare = (text) =>
  listDeclarations({ path: 'apps/a/src/x.ts', text }).map(({ name, kind, shape }) => ({
    name,
    kind,
    shape,
  }));

test('declarations: a literal union and a z.enum with the same values share one shape', () => {
  const text = [
    "export type State = 'planned' | 'held';",
    "export const state = z.enum(['held', 'planned']);",
  ].join('\n');
  assert.deepEqual(declare(text), [
    { name: 'State', kind: 'union', shape: "union:'held'|'planned'" },
    { name: 'state', kind: 'enum', shape: "union:'held'|'planned'" },
  ]);
});

test('declarations: an interface and a type literal with the same fields share one shape', () => {
  const text = [
    'export interface Row { id: string; title?: string }',
    'export type Other = { title?: string;   id: string };',
  ].join('\n');
  const shapes = declare(text).map(({ kind, shape }) => `${kind} ${shape}`);
  assert.deepEqual(shapes, [
    'interface fields{id:string;title?:string}',
    'type fields{id:string;title?:string}',
  ]);
});

test('declarations: an as const object, with or without satisfies, keeps keys and value kinds', () => {
  const text = [
    "export const TONE = { held: 'success', count: 2 } as const;",
    "export const TONE2 = { count: 3, held: 'ok' } as const satisfies Record<string, unknown>;",
  ].join('\n');
  assert.deepEqual(
    declare(text).map(({ kind, shape }) => `${kind} ${shape}`),
    ['object object{count:number;held:string}', 'object object{count:number;held:string}'],
  );
});

test('declarations: an as const tuple is a literal set like a union', () => {
  assert.deepEqual(declare("export const SORTS = ['newest', 'oldest'] as const;"), [
    { name: 'SORTS', kind: 'tuple', shape: "union:'newest'|'oldest'" },
  ]);
});

test('declarations: other aliases keep their text; local and runtime-only code is skipped', () => {
  const text = [
    'type Local = { only: string };',
    'export type Exposed = Local;',
    'export const run = () => 1;',
    'const hidden = { a: 1 } as const;',
    'export const plain = { a: 1 };',
  ].join('\n');
  assert.deepEqual(declare(text), [{ name: 'Exposed', kind: 'type', shape: 'alias:Local' }]);
});

test('declarations: each one carries its path', () => {
  const [one] = listDeclarations({ path: 'packages/p/src/y.ts', text: "export type A = 'a';" });
  assert.equal(one.path, 'packages/p/src/y.ts');
});
