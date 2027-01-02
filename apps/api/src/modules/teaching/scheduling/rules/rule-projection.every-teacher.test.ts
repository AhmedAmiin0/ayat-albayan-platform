import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { RuleProjectionRepo } from './rule-projection.repo';

const NOW = new Date('2026-10-02T10:00:00Z');
/** Saturday 3 to Friday 9 October 2026 in Riyadh. */
const WEEK = { from: new Date('2026-10-02T21:00:00Z'), to: new Date('2026-10-09T21:00:00Z') };

const rule = (id: string, teacher_id: string, byday: number[]) => ({
  id,
  teacher_id,
  byday,
  start_time_local: '17:00',
  duration_min: 45,
  tz: 'Asia/Riyadh',
  starts_on: '2026-09-01',
  ends_on: null,
  schedule_rule_students: [{ student_id: 's1' }],
  counted_on: 'package',
  written: [] as { id: string }[],
});
const RULES = [rule('sundays', 't1', [0]), rule('mondays', 't1', [1]), rule('other', 't2', [0])];
const HELD = { id: 'l1', rule_id: 'sundays', local_date: '2026-10-04' };

async function starts(rules: FakeResult[], lessons: FakeResult[] = []) {
  const fake = fakeDb({ schedule_rules: rules, lessons });
  const pending = await new RuleProjectionRepo(fake.db).everyTeacher(WEEK, NOW);
  const times = [...pending].map(([teacher, busy]) => [
    teacher,
    busy.map((b) => [b.id, b.starts_at.toISOString()]),
  ]);
  return { ...fake, times: Object.fromEntries(times) };
}

describe('RuleProjectionRepo.everyTeacher: the hours of each teacher no lesson holds yet', () => {
  it('gives each teacher the pending hours of their own rules, without the ones that exist', async () => {
    const { times } = await starts([{ data: RULES }], [{ data: [HELD] }]);
    expect(times).toEqual({
      t1: [['mondays', '2026-10-05T14:00:00.000Z']],
      t2: [['other', '2026-10-04T14:00:00.000Z']],
    });
  });

  it('reads the active rules and the dates they hold once, however many teachers there are', async () => {
    const { trips, argsOf } = await starts([{ data: RULES }]);
    expect(trips).toEqual(['schedule_rules', 'lessons']);
    expect(argsOf('schedule_rules', 'eq')).toEqual(['status', 'active']);
    expect(argsOf('lessons', 'gte')).toEqual(['local_date', '2026-09-30']);
    expect(argsOf('lessons', 'lte')).toEqual(['local_date', '2026-10-11']);
  });

  it('a group whose lessons are written takes no other hour, a private rule goes on', async () => {
    const written = [{ id: 'l9' }];
    const group = { ...rule('group', 't1', [0]), counted_on: 'seat', written };
    const { times } = await starts([{ data: [group, { ...rule('own', 't2', [0]), written }] }]);
    expect(times).toEqual({ t2: [['own', '2026-10-04T14:00:00.000Z']] });
  });

  it('asks each rule for one lesson of its own making, never for all of them', async () => {
    const { argsOf } = await starts([{ data: RULES }]);
    expect(argsOf('schedule_rules', 'is')).toEqual(['written.rescheduled_from_id', null]);
    expect(argsOf('schedule_rules', 'limit')).toEqual([1, { referencedTable: 'written' }]);
  });

  it('no rule at all: nobody has a pending hour', async () => {
    const { times } = await starts([{ data: [] }]);
    expect(times).toEqual({});
  });

  it('a failed read fails the answer: a missing rule would offer a busy teacher', async () => {
    const { db } = fakeDb({ schedule_rules: [{ error: PG_ERRORS.other }] });
    const answer = await answerOfRejection(new RuleProjectionRepo(db).everyTeacher(WEEK, NOW));
    expect(answer).toMatchObject({ status: 500 });
  });
});
