import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { problemsOf, ringsIn } from '../rings.ts';

const SRC = 'apps/api/src';

function tree(t: TestContext, files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'rings-'));
  t.after(() => rmSync(root, { recursive: true }));
  const all = {
    'tsconfig.base.json': '{"compilerOptions":{"paths":{"@/*":["${configDir}/src/*"]}}}',
    'apps/api/tsconfig.json': '{"extends":"../../tsconfig.base.json"}',
    ...Object.fromEntries(Object.entries(files).map(([f, text]) => [`${SRC}/${f}`, text])),
  };
  for (const [file, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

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

test('more files in rings than the base branch is a problem; as many or fewer is not', () => {
  const ring = (n: number): string[] => Array.from({ length: n }, (_, i) => `f${i}.ts`);
  assert.deepEqual(problemsOf([ring(3)], [ring(3)]), []);
  assert.deepEqual(problemsOf([ring(2)], [ring(3)]), []);
  assert.deepEqual(problemsOf([ring(4)], [ring(3)]), [
    '4 files in import loops, the base branch has 3',
    '4 files in the largest loop, the base branch has 3',
  ]);
  assert.equal(problemsOf([ring(3), ring(2)], [ring(3)]).length, 1);
});

test('two rings that grow together into one are a problem even with as many files', () => {
  assert.equal(
    problemsOf(
      [['a', 'b', 'c', 'd']],
      [
        ['a', 'b'],
        ['c', 'd'],
      ],
    ).length,
    1,
  );
});
