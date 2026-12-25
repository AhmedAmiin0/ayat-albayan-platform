import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problemsOf, ringsIn } from '../rings.ts';
import { SRC, tree } from './tree.ts';

test('two features that reach each other through their index files are one ring', (t) => {
  const root = tree(t, {
    'modules/a/index.ts': "export { a } from './a';",
    'modules/a/a.ts': "import { b } from '@/modules/b';\nexport const a = b;",
    'modules/b/index.ts': "export { b } from './b';",
    'modules/b/b.ts': "import { a } from '@/modules/a';\nexport const b = a;",
    'main.ts': "import { a } from './modules/a';\nconsole.log(a);",
  });
  assert.deepEqual(ringsIn(root), [
    ['a/a.ts', 'a/index.ts', 'b/b.ts', 'b/index.ts'].map((f) => `${SRC}/modules/${f}`),
  ]);
});

test('a way back that only carries types, or only a test takes, makes no ring', (t) => {
  const root = tree(t, {
    'a.ts': "import { b } from './b';\nexport const a = b;",
    'b.ts': "import type { A } from './a';\nexport const b = 1;",
    'b.test.ts': "import { a } from './a';\nimport './b';",
    'testing/b.ts': "import { a } from '../a';",
  });
  assert.deepEqual(ringsIn(root), []);
});

test('a ring through a test folder counts when the code itself imports it', (t) => {
  const root = tree(t, {
    'b.ts': "import './testing/b';",
    'testing/b.ts': "import '../b';",
  });
  assert.deepEqual(ringsIn(root), [['b.ts', 'testing/b.ts'].map((f) => `${SRC}/${f}`)]);
});

test('the largest ring comes first', (t) => {
  const root = tree(t, {
    'a.ts': "import './b';",
    'b.ts': "import './a';",
    'x.ts': "import './y';",
    'y.ts': "import './z';",
    'z.ts': "import './x';",
  });
  assert.deepEqual(
    ringsIn(root).map((r) => r.length),
    [3, 2],
  );
});

const rings = (...sizes: number[]): string[][] =>
  sizes.map((size, r) => Array.from({ length: size }, (_, i) => `${r}-${i}.ts`));

const allowed: { name: string; now: number[]; base: number[] }[] = [
  { name: 'the same rings', now: [16, 11, 6], base: [16, 11, 6] },
  { name: 'a smaller ring', now: [2], base: [3] },
  { name: 'no ring left', now: [], base: [3] },
  { name: 'a ring that splits', now: [3, 2], base: [5] },
];
for (const { name, now, base } of allowed) {
  test(`problemsOf allows ${name}`, () => {
    assert.deepEqual(problemsOf(rings(...now), rings(...base)), []);
  });
}

const refused: { name: string; now: number[]; base: number[]; problem: string }[] = [
  { name: 'the first ring', now: [2], base: [], problem: 'largest loop: 2 files' },
  { name: 'a ring that grows', now: [4], base: [3], problem: 'largest loop: 4 files' },
  { name: 'one ring more', now: [3, 2], base: [3], problem: '2 largest loops: 5 files' },
  { name: 'two rings that join', now: [4], base: [2, 2], problem: 'largest loop: 4 files' },
  {
    name: 'a ring that grows while a smaller one goes',
    now: [16, 12],
    base: [16, 11, 6],
    problem: '2 largest loops: 28 files',
  },
];
for (const { name, now, base, problem } of refused) {
  test(`problemsOf refuses ${name}`, () => {
    const [first = ''] = problemsOf(rings(...now), rings(...base));
    assert.ok(first.startsWith(`${problem}, the base branch has `), first);
  });
}
