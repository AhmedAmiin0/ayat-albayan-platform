import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byWorkspace, isLogic } from '../logic-files.ts';

const LOGIC = [
  'packages/core/src/schemas/error/api-error.ts',
  'packages/money/src/pricing/quote/quote.ts',
  'apps/api/src/modules/finance/payouts/payouts.plan.ts',
  'apps/staff-web/src/features/finance/payouts/Payouts/use-payouts.ts',
];

const NOT_LOGIC = [
  'packages/money/src/pricing/quote/quote.test.ts',
  'packages/money/src/pricing/quote/quote.types.ts',
  'packages/money/src/pricing/quote/quote.schemas.ts',
  'packages/money/src/pricing/quote/index.ts',
  'packages/money/src/ledger/schemas.ts',
  'packages/money/src/ledger/expense-schemas.ts',
  'packages/money/src/testing/a-lesson.ts',
  'packages/money/src/pricing/tests/rows.ts',
  'apps/api/src/modules/finance/payouts/payouts.module.ts',
  'apps/staff-web/src/routeTree.gen.ts',
  'apps/staff-web/src/features/finance/payouts/Payouts/Payouts.tsx',
  'packages/money/vitest.config.mts',
  'tools/scripts/units/scan/tree.ts',
  'docs/57-code-quality-rules.md',
];

for (const file of LOGIC) test(`${file} holds logic`, () => assert.equal(isLogic(file), true));
for (const file of NOT_LOGIC) test(`${file} is left out`, () => assert.equal(isLogic(file), false));

test('files are grouped by workspace, named from its folder', () => {
  const groups = byWorkspace([
    'packages/money/src/a.ts',
    'apps/api/src/b.ts',
    'packages/money/src/c/d.ts',
  ]);
  assert.deepEqual(groups, [
    { workspace: 'packages/money', files: ['src/a.ts', 'src/c/d.ts'] },
    { workspace: 'apps/api', files: ['src/b.ts'] },
  ]);
});

test('no files, no workspaces', () => assert.deepEqual(byWorkspace([]), []));
