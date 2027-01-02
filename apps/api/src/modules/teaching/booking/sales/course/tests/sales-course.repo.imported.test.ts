import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';

// PR #642 review: only a weekly course with no package makes a student «imported».
const SUB = { id: 'sub1', package: '8', duration: 45, lessons_total: 8, starts_on: '2026-10-10' };
const TWO = [{ ...SUB, rules: [{ id: 'r1' }] }, { ...SUB, id: 'sub0', rules: [] }];
const trial = { starts_on: '2026-10-01', ends_on: '2026-10-01', package: 'trial' };
const makeup = { starts_on: '2026-10-05', ends_on: '2026-10-05', package: '8' };

describe('SalesCourseRepo.subscription (imported)', () => {
  it('a trial and a makeup without a package: the older unbooked package is booked', async () => {
    const t = fakeDb({
      ...{ subscriptions: [{ data: TWO }], lesson_students: [{ data: [] }] },
      schedule_rule_students: [{ data: [{ rule: trial }, { rule: makeup }] }],
    });
    expect(await new SalesCourseRepo(t.db).subscription('s1')).toEqual({ ...SUB, id: 'sub0' });
    expect(t.argsOf('schedule_rule_students', 'is')).toEqual(['rule.subscription_id', null]);
  });

  it('an imported weekly course (paused or ended too): the newest package only', async () => {
    const weekly = { starts_on: '2026-01-01', ends_on: null, package: null };
    const t = fakeDb({
      ...{ subscriptions: [{ data: TWO }], lesson_students: [{ data: [] }] },
      schedule_rule_students: [{ data: [{ rule: trial }, { rule: weekly }] }],
    });
    expect(await new SalesCourseRepo(t.db).subscription('s1')).toEqual(SUB);
  });
});

describe('SalesCourseRepo.hasCourse: does course_rules_of give the package a rule?', () => {
  const ref = { rule_id: 'r1', linked: false, clean: true, from_on: null, until_on: null };

  it('an untied imported rule in its period counts; none: free to tie', async () => {
    const t = fakeDb({ 'rpc:course_rules_of': [{ data: [ref] }, { data: [] }] });
    const repo = new SalesCourseRepo(t.db);
    expect([await repo.hasCourse('sub1'), await repo.hasCourse('sub2')]).toEqual([true, false]);
    expect(t.argsOf('rpc:course_rules_of', 'rpc')).toEqual([{ p_subscription: 'sub1' }]);
  });

  it('a database error is thrown', async () => {
    const t = fakeDb({ 'rpc:course_rules_of': [{ error: { code: 'XX000', message: 'boom' } }] });
    await expect(new SalesCourseRepo(t.db).hasCourse('sub1')).rejects.toThrow('db error XX000');
  });
});
