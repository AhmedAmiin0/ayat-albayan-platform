import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runtimeImports } from '../runtime-imports.ts';

const cases: { name: string; text: string; specs: string[] }[] = [
  { name: 'a value import', text: "import { a } from './a';", specs: ['./a'] },
  { name: 'a side-effect import', text: "import './a';", specs: ['./a'] },
  { name: 'a namespace import', text: "import * as a from './a';", specs: ['./a'] },
  {
    name: 'a default import beside type names',
    text: "import a, { type B } from './a';",
    specs: ['./a'],
  },
  { name: 'one value among type names', text: "import { type A, b } from './a';", specs: ['./a'] },
  { name: 'a re-export', text: "export { a } from './a';", specs: ['./a'] },
  { name: 'a star re-export', text: "export * from './a';", specs: ['./a'] },
  {
    name: 'several lines',
    text: "import {\n  a,\n  b,\n} from './a';\nimport { c } from './c';",
    specs: ['./a', './c'],
  },
  { name: 'import type', text: "import type { A } from './a';", specs: [] },
  { name: 'only type names', text: "import { type A, type B } from './a';", specs: [] },
  { name: 'export type', text: "export type { A } from './a';", specs: [] },
  { name: 'only type names in a re-export', text: "export { type A } from './a';", specs: [] },
  { name: 'a local export', text: 'const a = 1;\nexport { a };', specs: [] },
  { name: 'a comment', text: "// import { a } from './a';", specs: [] },
  {
    name: 'a lazy import, which runs after start',
    text: "const a = () => import('./a');",
    specs: [],
  },
];

for (const { name, text, specs } of cases) {
  test(`runtimeImports: ${name}`, () => {
    assert.deepEqual(runtimeImports(text), specs);
  });
}
