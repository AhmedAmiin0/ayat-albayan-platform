import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyPlan, planSchema } from '../plan.mjs';

const FILES = new Map(
  Object.entries({
    'apps/staff-web/src/features/x/x.ts': "export type Mode = 'a' | 'b';\nexport type Keep = 1;\n",
    'apps/staff-web/src/features/y/y.ts': "import type { Mode } from '@/features/x/x';\n",
    'apps/staff-mobile/src/x/x.ts': "export type Mode = 'a' | 'b';\n",
    'packages/client-core/src/x/x.types.ts': 'export type Old = 0;\n',
  }),
);

const PLAN = [
  {
    op: 'move',
    from: 'apps/staff-web/src/features/x/x.ts',
    name: 'Mode',
    to: 'packages/client-core/src/x/x.types.ts',
    specifier: '@ab/client-core',
  },
  {
    op: 'replace',
    from: 'apps/staff-mobile/src/x/x.ts',
    name: 'Mode',
    specifier: '@ab/client-core',
  },
];

test('applies the steps in order, each one on the result of the last', () => {
  const changed = applyPlan(FILES, PLAN);
  assert.equal(
    changed.get('packages/client-core/src/x/x.types.ts'),
    "export type Old = 0;\n\nexport type Mode = 'a' | 'b';\n",
  );
  assert.equal(changed.get('apps/staff-web/src/features/x/x.ts'), 'export type Keep = 1;\n');
  assert.equal(
    changed.get('apps/staff-web/src/features/y/y.ts'),
    "import type { Mode } from '@ab/client-core';\n",
  );
  assert.equal(changed.get('apps/staff-mobile/src/x/x.ts'), '');
});

test('rejects a step it does not know before changing anything', () => {
  assert.throws(() => applyPlan(FILES, [{ op: 'rename', from: 'a', name: 'b' }]), /step 1/);
});

test('names the step whose declaration is missing', () => {
  const step = { ...PLAN[1], name: 'Gone' };
  assert.throws(() => applyPlan(FILES, [PLAN[0], step]), /step 2: Gone is not declared/);
});

test('the plan schema reads a plan file and refuses a step with a missing field', () => {
  assert.deepEqual(planSchema.parse(PLAN), PLAN);
  assert.equal(planSchema.safeParse([{ op: 'replace', from: 'a', name: 'b' }]).success, false);
});
