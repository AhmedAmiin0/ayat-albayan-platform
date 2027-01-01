import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReportsRepo } from '@/modules/reporting/reports/shared/reports.repo';

describe('ReportsRepo.lesson', () => {
  it('is read with the mark of its rule: a submit counts nothing of a group on the package', async () => {
    const f = fakeDb({ lessons: [{ data: { id: 'l1' } }] });
    expect(await new ReportsRepo(f.db).lesson('l1')).toEqual({ id: 'l1' });
    expect(f.argsOf('lessons', 'eq')).toEqual(['id', 'l1']);
    const select = String(f.argsOf('lessons', 'select')?.[0]);
    expect(select).toContain('rule:schedule_rules!lessons_rule_id_fkey(counted_on, series_id)');
  });
});

describe('ReportsRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ lesson_reports: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new ReportsRepo(db).get('r1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ lesson_reports: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new ReportsRepo(db).get('r1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});
