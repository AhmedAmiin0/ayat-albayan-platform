import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byWorkspace, isLogic } from '../logic-files.ts';

const LOGIC = [
  'packages/core/src/schemas/error/api-error.ts',
  'packages/money/src/pricing/price-table/price-table.schemas.ts',
  'packages/schedule/src/groups/times/times.schemas.ts',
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
  'apps/staff-web/src/test/render.ts',
  'apps/api/src/modules/finance/payouts/payouts.fixtures.ts',
  'apps/api/src/modules/finance/payouts/db.fake.ts',
  'apps/api/src/modules/finance/payouts/rows.probe.ts',
  'apps/api/src/modules/finance/payouts/payouts.module.ts',
  'apps/staff-web/src/routeTree.gen.ts',
  'apps/staff-web/src/features/finance/payouts/Payouts/Payouts.tsx',
  'packages/money/vitest.config.mts',
  'packages/db/src/types.ts',
  'apps/staff-web/src/features/finance/price-versions/price-versions-fixture.ts',
  'packages/testing/src/vitest.ts',
  'apps/staff-web/src/features/sales/leads/types.ts',
  'packages/mobile-kit/src/room/model/room-types.ts',
  'tools/scripts/units/scan/tree.ts',
  'docs/57-code-quality-rules.md',
];

for (const file of LOGIC) test(`${file} holds logic`, () => assert.equal(isLogic(file), true));
for (const file of NOT_LOGIC) test(`${file} is left out`, () => assert.equal(isLogic(file), false));

const change = (file: string) => ({ file, added: true, whole: true, changed: [] });

test('changes are grouped by workspace, named from its folder', () => {
  const groups = byWorkspace(
    ['packages/money/src/a.ts', 'apps/api/src/b.ts', 'packages/money/src/c/d.ts'].map(change),
  );
  assert.deepEqual(groups, [
    { workspace: 'packages/money', changes: ['src/a.ts', 'src/c/d.ts'].map(change) },
    { workspace: 'apps/api', changes: ['src/b.ts'].map(change) },
  ]);
});

test('no files, no workspaces', () => assert.deepEqual(byWorkspace([]), []));
