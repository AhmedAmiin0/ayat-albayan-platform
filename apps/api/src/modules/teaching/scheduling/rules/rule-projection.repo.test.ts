import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RuleProjectionRepo } from './rule-projection.repo';

const RULE = {
  id: 'r1',
  teacher_id: 't1',
  byday: [0, 1, 2, 3, 4, 5, 6],
  start_time_local: '17:00',
  duration_min: 45,
  tz: 'Asia/Riyadh',
  starts_on: '2026-10-01',
  ends_on: null,
  schedule_rule_students: [{ student_id: 's1' }],
  counted_on: 'package',
  written: [],
};
const SPAN = { from: new Date('2026-10-04T14:00:00Z'), to: new Date('2026-10-04T14:45:00Z') };
const QUERY = { teacherId: 't1', studentIds: [], span: SPAN, excludeRuleIds: [] };
const DUPLICATE = { status: 409, body: { message: 'duplicate' } };
const FAILED = { status: 500, body: 'db error XX000: boom' };

describe('RuleProjectionQueries — generated dates are keyed on local_date (R-SCH-11, migration 174)', () => {
  it('looks up the held dates by local_date (±2 days), not by starts_at', async () => {
    const { db, calls } = fakeDb({ schedule_rules: [{ data: [RULE] }], lessons: [{ data: [] }] });
    await new RuleProjectionRepo(db).busy(
      { teacherId: 't1', studentIds: [], span: SPAN, excludeRuleIds: [] },
      new Date('2026-10-02T10:00:00Z'),
    );
    expect(calls).toContainEqual({
      table: 'lessons',
      method: 'gte',
      args: ['local_date', '2026-10-02'],
    });
    expect(calls).toContainEqual({
      table: 'lessons',
      method: 'lte',
      args: ['local_date', '2026-10-06'],
    });
    expect(calls.filter((c) => c.table === 'lessons' && c.args[0] === 'starts_at')).toEqual([]);
  });

  it('a lesson edited to another day still holds its original date: that slot is not projected as busy', async () => {
    // The 4th at 17:00 Riyadh was moved away in place; its row keeps local_date 2026-10-04.
    const { db } = fakeDb({
      schedule_rules: [{ data: [RULE] }],
      lessons: [{ data: [{ id: 'moved', rule_id: 'r1', local_date: '2026-10-04' }] }],
    });
    const busy = await new RuleProjectionRepo(db).busy(
      { teacherId: 't1', studentIds: [], span: SPAN, excludeRuleIds: [] },
      new Date('2026-10-02T10:00:00Z'),
    );
    expect(busy.teacher).toEqual([]);
  });

  it('an empty held list projects the occurrence (control)', async () => {
    const { db } = fakeDb({ schedule_rules: [{ data: [RULE] }], lessons: [{ data: [] }] });
    const busy = await new RuleProjectionRepo(db).busy(
      { teacherId: 't1', studentIds: [], span: SPAN, excludeRuleIds: [] },
      new Date('2026-10-02T10:00:00Z'),
    );
    expect(busy.teacher).toHaveLength(1);
  });
});

describe('RuleProjectionRepo.busy with seatsOnly: the hours a group course holds before its lessons exist', () => {
  const seats = { ...QUERY, studentIds: ['s1'], seatsOnly: true };
  const noon = new Date('2026-10-02T10:00:00Z');
  const seat = { ...RULE, schedule_rule_students: [], counted_on: 'seat' };
  const written = [{ id: 'l1' }];

  it('once its lessons are written they alone say which hours are taken', async () => {
    const f = fakeDb({ schedule_rules: [{ data: [{ ...seat, written }] }] });
    expect((await new RuleProjectionRepo(f.db).busy(seats, noon)).teacher).toEqual([]);
    expect(f.trips).toEqual(['schedule_rules']);
    const args = (m: string) => f.calls.filter((c) => c.method === m).map((c) => c.args);
    expect(args('is')).toEqual([['written.rescheduled_from_id', null]]);
    expect(args('limit')).toEqual([[1, { referencedTable: 'written' }]]);
  });

  it('a private rule goes on past its written lessons', async () => {
    const own = { ...RULE, written };
    const f = fakeDb({ schedule_rules: [{ data: [own] }], lessons: [{ data: [] }] });
    expect((await new RuleProjectionRepo(f.db).busy(QUERY, noon)).teacher).toHaveLength(1);
  });

  it('reads only rules not counted on the package, and no rule of a child', async () => {
    const f = fakeDb({ schedule_rules: [{ data: [seat] }], lessons: [{ data: [] }] });
    expect((await new RuleProjectionRepo(f.db).busy(seats, noon)).teacher).toHaveLength(1);
    const neq = f.calls.filter((c) => c.method === 'neq').map((c) => c.args);
    expect(neq).toEqual([['counted_on', 'package']]);
    expect(f.trips).toEqual(['schedule_rules', 'lessons']);
  });

  it('without it every active rule counts, as before', async () => {
    const f = fakeDb({ schedule_rules: [{ data: [] }], schedule_rule_students: [{ data: [] }] });
    await new RuleProjectionRepo(f.db).busy({ ...QUERY, studentIds: ['s1'] }, noon);
    expect(f.calls.filter((c) => c.method === 'neq')).toEqual([]);
    expect(f.trips).toEqual(['schedule_rule_students', 'schedule_rules']);
  });
});

describe('RuleProjectionRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ schedule_rules: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new RuleProjectionRepo(db).busy(QUERY))).toEqual(DUPLICATE);
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ schedule_rules: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new RuleProjectionRepo(db).busy(QUERY))).toEqual(FAILED);
  });
});
