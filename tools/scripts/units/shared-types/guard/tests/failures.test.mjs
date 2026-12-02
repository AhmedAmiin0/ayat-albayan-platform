import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildReport } from '../../build.mjs';
import { failureLines, guardFailures } from '../failures.mjs';

const tree = (entries) => buildReport(new Map(Object.entries(entries)));
const ids = (report) => guardFailures(report).map((f) => `${f.id} ${f.mark}`);

const API_ROW = 'apps/api/src/modules/sales/leads/lead.types.ts';
const SHARED_TOTAL = 'packages/shared/src/finance/total.ts';

test('fails an app declaration that another workspace imports', () => {
  const report = tree({
    [API_ROW]: 'export interface LeadRow { id: string; seen: boolean }\n',
    'packages/client-core/src/sales/lead.ts':
      "import type { LeadRow } from '../../../../apps/api/src/modules/sales/leads/lead.types';\n",
  });
  assert.deepEqual(ids(report), [`${API_ROW}::LeadRow imported-across`]);
});

test('fails an app declaration with the shape of a package one', () => {
  const report = tree({
    [SHARED_TOTAL]: 'export interface Total { amount: number; currency: string }\n',
    'apps/staff-web/src/features/finance/total.ts':
      'export type Sum = { currency: string; amount: number };\n',
  });
  assert.deepEqual(ids(report), ['apps/staff-web/src/features/finance/total.ts::Sum same-shape']);
});

test('fails both app copies of one enum and leaves the package alone', () => {
  const report = tree({
    [API_ROW]: "export type LeadStage = 'new' | 'won';\n",
    'apps/staff-web/src/features/sales/leads/stage.ts':
      "export const leadStage = z.enum(['won', 'new']);\n",
  });
  assert.deepEqual(ids(report), [
    `${API_ROW}::LeadStage same-shape`,
    'apps/staff-web/src/features/sales/leads/stage.ts::leadStage same-shape',
  ]);
});

test('passes component props of the same shape, which stay with their component', () => {
  const report = tree({
    'apps/family-web/src/features/account/Hero/Hero.types.ts':
      'export interface HeroProps { name: string; line: string }\n',
    'apps/family-mobile/src/account/Hero/Hero.types.ts':
      'export interface HeroCardProps { line: string; name: string }\n',
  });
  assert.deepEqual(ids(report), []);
});

test('passes a tree where each shared shape lives once in a package', () => {
  const report = tree({
    [SHARED_TOTAL]: 'export interface Total { amount: number; currency: string }\n',
    'apps/staff-web/src/features/finance/total.ts': "import type { Total } from '@ab/shared';\n",
  });
  assert.deepEqual(ids(report), []);
});

test('prints one line per failure with the home the plan gives it', () => {
  const report = tree({
    [SHARED_TOTAL]: 'export interface Total { amount: number; currency: string }\n',
    'apps/staff-web/src/features/finance/total.ts':
      'export type Sum = { currency: string; amount: number };\n',
  });
  const [line] = failureLines(guardFailures(report));
  assert.match(
    line ?? '',
    /^ {2}apps\/staff-web\/src\/features\/finance\/total\.ts::Sum: same-shape/,
  );
  assert.match(line ?? '', /packages\/shared\/src\/finance\/total\.ts/);
});
