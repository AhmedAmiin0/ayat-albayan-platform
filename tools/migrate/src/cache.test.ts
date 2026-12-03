import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { z } from 'zod';
import { readJson } from './cache.ts';
import { cacheSchemas } from './cache-schemas/cache.schemas.ts';
import type { ReviewPlan } from './report/review.ts';
import type { IssueCode, SourceAlias, TargetName } from './types.ts';

const dir = mkdtempSync(join(tmpdir(), 'migrate-cache-'));
const file = (name: string, text: string) => {
  const path = join(dir, name);
  writeFileSync(path, text);
  return path;
};

const plan = {
  target: 'local',
  createdAt: '2026-01-01T00:00:00Z',
  items: [
    {
      key: { entity: 'teachers', key: 't1' },
      action: 'create',
      targetId: null,
      hash: 'h',
      record: { columns: { name: 'x', tags: ['a', 1], meta: { a: 1 } }, refs: {} },
      ref: { source: 'HUB', tab: 'tab', row: 2 },
    },
  ],
  issues: [
    {
      code: 'bad_phone',
      severity: 'review',
      entity: 'guardians',
      ref: { source: 'CRM', tab: 'leads', row: 0, id: 'l1' },
    },
  ],
  counts: { teachers: { create: 1, update: 0, skip: 0, adopt: 0, reject: 0, review: 0 } },
};

describe('readJson', () => {
  it('returns the fallback when the file does not exist', () => {
    expect(readJson(join(dir, 'missing.json'), [], cacheSchemas.approvedPdfs)).toEqual([]);
  });

  it('reads a file through its schema', () => {
    const path = file('approved.json', '["a.pdf","b.pdf"]');
    expect(readJson(path, [], cacheSchemas.approvedPdfs)).toEqual(['a.pdf', 'b.pdf']);
  });

  it('rejects a file whose shape does not match', () => {
    const path = file('cursor.json', '{"leads": 3}');
    expect(() => readJson(path, {}, cacheSchemas.crmCursor)).toThrow();
  });

  it('rejects a file that is not JSON', () => {
    const path = file('broken.json', '{');
    expect(() => readJson(path, {}, cacheSchemas.crmCursor)).toThrow();
  });

  it('reads a plan back whole, with or without field changes', () => {
    const path = file('plan.json', JSON.stringify(plan));
    expect(readJson(path, undefined, cacheSchemas.plan)).toEqual(plan);
  });

  it('rejects a plan with an unknown issue code', () => {
    const bad = { ...plan, issues: [{ ...plan.issues[0], code: 'nope' }] };
    const path = file('bad-plan.json', JSON.stringify(bad));
    expect(() => readJson(path, undefined, cacheSchemas.plan)).toThrow();
  });
});

describe('cacheSchemas', () => {
  it('cover every value of the plan types', () => {
    type Plan = z.infer<typeof cacheSchemas.plan>;
    expectTypeOf<Plan['target']>().toEqualTypeOf<TargetName>();
    expectTypeOf<Plan['issues'][number]['code']>().toEqualTypeOf<IssueCode>();
    expectTypeOf<Plan['items'][number]['ref']['source']>().toEqualTypeOf<SourceAlias>();
    expectTypeOf<Plan>().toExtend<ReviewPlan>();
  });
});
