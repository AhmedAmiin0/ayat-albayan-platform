import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BusyRepo } from './busy.repo';

const SPAN = { from: new Date('2026-10-01T00:00:00Z'), to: new Date('2026-12-01T00:00:00Z') };
const INPUT = { subscriptionId: 'sub1', studentIds: ['s1'], span: SPAN };
const ref = (rule_id: string, over: object = {}) => ({
  rule_id,
  linked: false,
  clean: true,
  from_on: null,
  until_on: null,
  ...over,
});
const lesson = (id: string, rule_id: string | null, local_date: string | null) => ({
  id,
  rule_id,
  local_date,
  lesson_students: [{ student_id: 's1' }],
});

describe('BusyRepo.courseLessons: what a course change moves (excludeCourse)', () => {
  it('a linked rule moves whole; an unlinked one only inside [from_on, until_on)', async () => {
    const t = fakeDb({
      'rpc:course_rules_of': [
        {
          data: [
            ref('linked', { linked: true, until_on: '2026-10-05' }),
            ref('spans', { from_on: '2026-10-10', until_on: '2026-11-10' }),
            ref('open', { from_on: '2026-10-10' }),
            ref('other'),
          ],
        },
      ],
      schedule_rule_students: [{ data: ['linked', 'spans', 'open'].map((rule_id) => ({ rule_id })) }],
      lessons: [
        {
          data: [
            lesson('l1', 'linked', '2026-11-20'),
            lesson('l2', 'spans', '2026-10-10'),
            lesson('l3', 'spans', '2026-11-10'),
            lesson('l4', 'open', '2026-10-09'),
            lesson('l5', 'open', '2027-01-01'),
            lesson('l6', 'spans', null),
            lesson('l7', null, '2026-10-20'),
          ],
        },
      ],
    });
    const course = await new BusyRepo(t.db).courseLessons(INPUT);
    expect(course).toEqual({ ruleIds: ['linked', 'open'], lessonIds: ['l1', 'l2', 'l5'] });
    expect(t.argsOf('rpc:course_rules_of', 'rpc')).toEqual([{ p_subscription: 'sub1' }]);
    const all = ['linked', 'spans', 'open', 'other'];
    expect(t.argsOf('schedule_rule_students', 'in')).toEqual(['rule_id', all]);
    const filtered = new Set(['in', 'lt', 'gt']);
    const filters = t.calls.filter((c) => c.table === 'lessons' && filtered.has(c.method));
    expect(filters.map((c) => c.args)).toEqual([
      ['rule_id', all],
      ['lesson_students.student_id', ['s1']],
      ['starts_at', '2026-12-01T00:00:00.000Z'],
      ['ends_at', '2026-10-01T00:00:00.000Z'],
    ]);
  });

  it('a rule none of these students holds stays busy in the projection', async () => {
    const t = fakeDb({
      'rpc:course_rules_of': [{ data: [ref('theirs', { linked: true })] }],
      schedule_rule_students: [{ data: [] }],
      lessons: [{ data: [] }],
    });
    expect(await new BusyRepo(t.db).courseLessons(INPUT)).toEqual({ ruleIds: [], lessonIds: [] });
  });

  it('no students: nothing moves and nothing is read', async () => {
    const t = fakeDb({});
    const course = await new BusyRepo(t.db).courseLessons({ ...INPUT, studentIds: [] });
    expect([course, t.trips]).toEqual([{ ruleIds: [], lessonIds: [] }, []]);
  });

  it('a failed course read or rule read throws', async () => {
    const down = { error: { message: 'down' } };
    const rpc = fakeDb({ 'rpc:course_rules_of': [down] });
    await expect(new BusyRepo(rpc.db).courseLessons(INPUT)).rejects.toThrow();
    const held = fakeDb({
      'rpc:course_rules_of': [{ data: [ref('r1')] }],
      schedule_rule_students: [down],
      lessons: [{ data: [] }],
    });
    await expect(new BusyRepo(held.db).courseLessons(INPUT)).rejects.toThrow();
  });
});
