import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rewriteImports } from '../imports.mjs';

const spec = { name: 'Row', source: 'apps/staff-web/src/features/x', to: '@ab/client-core' };

test('moves the name from an app import to the package import', () => {
  const text = "import type { Row, Keep } from '@/features/x';\n\nexport const a = 1;\n";
  const out = rewriteImports('apps/staff-web/src/features/y/a.ts', text, spec);
  assert.equal(
    out,
    "import type { Keep } from '@/features/x';\nimport type { Row } from '@ab/client-core';\n\n" +
      'export const a = 1;\n',
  );
});

test('drops an emptied import and joins an existing package import', () => {
  const text =
    "import { call } from '@ab/client-core';\nimport type { Row } from '../x';\n\ncall(1);\n";
  const out = rewriteImports('apps/staff-web/src/features/y/a.ts', text, spec);
  assert.equal(out, "import { call, type Row } from '@ab/client-core';\n\ncall(1);\n");
});

test('keeps an alias and leaves files that do not import the source', () => {
  const text = "import type { Row as R } from '@/features/x';\n";
  const out = rewriteImports('apps/staff-web/src/features/y/a.ts', text, spec);
  assert.equal(out, "import type { Row as R } from '@ab/client-core';\n");
  const other = "import type { Row } from '@/features/z';\n";
  assert.equal(rewriteImports('apps/staff-web/src/a.ts', other, spec), other);
  const elsewhere = "import type { Row } from '@/features/x';\n";
  assert.equal(rewriteImports('apps/staff-mobile/src/a.ts', elsewhere, spec), elsewhere);
});

test('removes a re-export of the name from the source index', () => {
  const text = "export type { Row, Keep } from './x.types';\nexport { Row as Line } from './y';\n";
  const out = rewriteImports('apps/staff-web/src/features/x/index.ts', text, spec);
  assert.equal(out, "export type { Keep } from './x.types';\n");
});
