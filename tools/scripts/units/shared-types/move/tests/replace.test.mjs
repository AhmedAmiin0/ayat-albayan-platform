import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replaceDeclaration } from '../replace.mjs';

const FROM = 'apps/staff-mobile/src/inbox/shared/format.ts';

const FILES = new Map(
  Object.entries({
    [FROM]: [
      "import { a } from './a';",
      '',
      "export type PluralForm = 'one' | 'other';",
      '',
      'export const pick = (f: PluralForm) => a(f);',
      '',
    ].join('\n'),
    'apps/staff-mobile/src/inbox/shared/index.ts':
      "export { pick, type PluralForm } from './format';\n",
    'apps/staff-mobile/src/inbox/list/row.ts':
      "import { type PluralForm, pick } from '@/inbox/shared';\n",
    'packages/core/src/text/plural.ts': "export type PluralForm = 'one' | 'other';\n",
  }),
);

const spec = { from: FROM, name: 'PluralForm', specifier: '@ab/core' };

test('deletes the duplicate and imports the package one where it is still used', () => {
  const changed = replaceDeclaration(FILES, spec);
  assert.equal(
    changed.get(FROM),
    [
      "import { a } from './a';",
      "import type { PluralForm } from '@ab/core';",
      '',
      'export const pick = (f: PluralForm) => a(f);',
      '',
    ].join('\n'),
  );
  assert.equal(
    changed.get('apps/staff-mobile/src/inbox/shared/index.ts'),
    "export { pick } from './format';\n",
  );
  assert.equal(
    changed.get('apps/staff-mobile/src/inbox/list/row.ts'),
    "import { pick } from '@/inbox/shared';\nimport type { PluralForm } from '@ab/core';\n",
  );
  assert.equal(changed.has('packages/core/src/text/plural.ts'), false);
});

test('aliases a package name that differs from the local one', () => {
  const changed = replaceDeclaration(FILES, { ...spec, exported: 'Form' });
  assert.equal(
    changed.get('apps/staff-mobile/src/inbox/list/row.ts'),
    "import { pick } from '@/inbox/shared';\nimport type { Form as PluralForm } from '@ab/core';\n",
  );
  assert.match(changed.get(FROM) ?? '', /import type \{ Form as PluralForm \} from '@ab\/core';/);
});

test('adds no import to the old file when nothing there uses the name', () => {
  const only = new Map([[FROM, "export type PluralForm = 'one';\nexport const n = 1;\n"]]);
  assert.equal(replaceDeclaration(only, spec).get(FROM), 'export const n = 1;\n');
});

test('reaches importers through a barrel above the declaring folder', () => {
  const files = new Map([
    ...FILES,
    ['apps/staff-mobile/src/inbox/index.ts', "export * from './shared';\n"],
    ['apps/staff-mobile/src/calendar/x.ts', "import type { PluralForm } from '@/inbox';\n"],
  ]);
  assert.equal(
    replaceDeclaration(files, spec).get('apps/staff-mobile/src/calendar/x.ts'),
    "import type { PluralForm } from '@ab/core';\n",
  );
});

test('leaves a sibling module that exports the same name alone', () => {
  const files = new Map([
    ...FILES,
    [
      'apps/staff-mobile/src/inbox/shared/PluralForm/index.ts',
      "export { PluralForm } from './Pf';\n",
    ],
    ['apps/staff-mobile/src/inbox/shared/Pick.tsx', "import { PluralForm } from './PluralForm';\n"],
  ]);
  const changed = replaceDeclaration(files, spec);
  assert.equal(changed.has('apps/staff-mobile/src/inbox/shared/PluralForm/index.ts'), false);
  assert.equal(changed.has('apps/staff-mobile/src/inbox/shared/Pick.tsx'), false);
});
