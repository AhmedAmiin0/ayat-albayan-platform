import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveDeclaration } from '../move.mjs';

const FILES = new Map(
  Object.entries({
    'apps/staff-web/src/features/x/x.types.ts':
      'export interface Row {\n  id: string;\n}\nexport type Keep = number;\n',
    'apps/staff-web/src/features/x/index.ts': "export type { Row, Keep } from './x.types';\n",
    'apps/staff-web/src/features/y/a.ts': "import type { Row } from '@/features/x';\n",
    'packages/client-core/src/x/x.types.ts': 'export type Old = string;\n',
  }),
);

const spec = {
  from: 'apps/staff-web/src/features/x/x.types.ts',
  name: 'Row',
  to: 'packages/client-core/src/x/x.types.ts',
  specifier: '@ab/client-core',
};

test('moves the declaration, drops the re-export and rewrites importers', () => {
  const changed = moveDeclaration(FILES, spec);
  assert.deepEqual([...changed.keys()].toSorted(), [
    'apps/staff-web/src/features/x/index.ts',
    'apps/staff-web/src/features/x/x.types.ts',
    'apps/staff-web/src/features/y/a.ts',
    'packages/client-core/src/x/x.types.ts',
  ]);
  assert.equal(
    changed.get('packages/client-core/src/x/x.types.ts'),
    'export type Old = string;\n\nexport interface Row {\n  id: string;\n}\n',
  );
  assert.equal(
    changed.get('apps/staff-web/src/features/x/x.types.ts'),
    'export type Keep = number;\n',
  );
  assert.equal(
    changed.get('apps/staff-web/src/features/y/a.ts'),
    "import type { Row } from '@ab/client-core';\n",
  );
});

test('creates the target file when it is new', () => {
  const changed = moveDeclaration(FILES, {
    ...spec,
    to: 'packages/client-core/src/x/row.types.ts',
  });
  assert.equal(
    changed.get('packages/client-core/src/x/row.types.ts'),
    'export interface Row {\n  id: string;\n}\n',
  );
});

test('imports the moved name back into its old file when that file still uses it', () => {
  const from = 'apps/staff-web/src/features/x/Actions.tsx';
  const files = new Map([
    ...FILES,
    [from, "import { t } from '@ab/web-kit';\n\nexport type Mode = 'a' | 'b';\n\nexport const pick = (m: Mode) => m;\n"],
  ]);
  const changed = moveDeclaration(files, { ...spec, from, name: 'Mode' });
  assert.equal(
    changed.get(from),
    "import { t } from '@ab/web-kit';\nimport type { Mode } from '@ab/client-core';\n\nexport const pick = (m: Mode) => m;\n",
  );
});
