import { touchedLessonsSchema } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { LESSON_ID, STUDENT_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { RuleProjectionRepo } from '@/modules/teaching/scheduling';
import {
  TouchedLessons,
  TouchedLessonsRepo,
} from '@/modules/teaching/lessons/reschedule/stand-in/touched';

const NOW = new Date('2026-10-02T10:00:00Z');
/** Sunday 4 October 2026, the whole day in Riyadh. */
const SUNDAY = { from: '2026-10-04T00:00:00+03:00', to: '2026-10-05T00:00:00+03:00' };
const BOOKED = {
  id: LESSON_ID,
  starts_at: '2026-10-04T14:00:00+00:00',
  ends_at: '2026-10-04T14:45:00+00:00',
  lesson_students: [{ student: { id: STUDENT_ID, name: 'سهيلة' } }],
};
const rule = (start_time_local: string) => ({
  ...{ id: `r${start_time_local}`, teacher_id: TEACHER_ID, byday: [0], duration_min: 45 },
  ...{ start_time_local, tz: 'Asia/Riyadh', starts_on: '2026-09-01', ends_on: null },
  schedule_rule_students: [],
});

interface World {
  booked?: FakeResult;
  standIns?: number;
  rules?: ReturnType<typeof rule>[];
}

function setup({ booked = { data: [BOOKED] }, standIns = 0, rules = [] }: World = {}) {
  const lessons = fakeDb({ lessons: [booked, { count: standIns }] });
  const projection = fakeDb({ schedule_rules: [{ data: rules }], lessons: [{ data: [] }] });
  const service = new TouchedLessons(
    new TouchedLessonsRepo(lessons.db),
    new RuleProjectionRepo(projection.db),
  );
  const touched = (days = SUNDAY, now = NOW) => service.of(TEACHER_ID, days, now);
  return { ...lessons, projection, touched };
}

describe('TouchedLessons.of: what a day off would touch, before it is saved', () => {
  it('the booked lessons with their students, by start', async () => {
    const answer = await setup({ standIns: 2 }).touched();
    expect(answer).toEqual({
      server_now: '2026-10-02T10:00:00.000Z',
      lessons: [
        {
          id: LESSON_ID,
          starts_at: '2026-10-04T14:00:00.000Z',
          ends_at: '2026-10-04T14:45:00.000Z',
          students: [{ id: STUDENT_ID, name: 'سهيلة' }],
        },
      ],
      later: 0,
      stand_ins: 2,
    });
    expect(touchedLessonsSchema.safeParse(answer).success).toBe(true);
  });

  it('asks for open lessons not started that overlap the days, theirs and given away', async () => {
    const { touched, calls } = setup();
    await touched();
    const asked = (method: string) => calls.filter((c) => c.method === method).map((c) => c.args);
    const twice = (args: unknown[]) => [args, args];
    expect(asked('gt')).toEqual([
      ...[
        ['starts_at', NOW.toISOString()],
        ['ends_at', '2026-10-03T21:00:00.000Z'],
      ],
      ...[
        ['starts_at', NOW.toISOString()],
        ['ends_at', '2026-10-03T21:00:00.000Z'],
      ],
    ]);
    expect(asked('lt')).toEqual(twice(['starts_at', '2026-10-04T21:00:00.000Z']));
    expect(asked('in')).toEqual(twice(['status', ['scheduled', 'confirmed']]));
    expect(asked('eq')).toEqual([
      ['teacher_id', TEACHER_ID],
      ['stand_in_for', TEACHER_ID],
    ]);
  });

  it('counts the hours the weekly rules will still make inside the days only', async () => {
    const inside = [rule('00:00'), rule('17:00'), rule('23:30')];
    expect((await setup({ rules: inside }).touched()).later).toBe(3);
    const saturday = { from: '2026-10-03T00:00:00+03:00', to: '2026-10-04T00:00:00+03:00' };
    expect((await setup({ rules: inside }).touched(saturday)).later).toBe(0);
    const evening = { ...SUNDAY, from: '2026-10-04T17:45:00+03:00' };
    expect((await setup({ rules: inside }).touched(evening)).later).toBe(1);
  });

  it('days without an end near do not count for ever', async () => {
    const forever = { ...SUNDAY, to: '2126-10-05T00:00:00+03:00' };
    expect((await setup({ rules: [rule('17:00')] }).touched(forever)).later).toBe(53);
  });

  it('a failed read is an error, never «nothing touched»', async () => {
    const { touched } = setup({ booked: { error: PG_ERRORS.other } });
    expect(await answerOfRejection(touched())).toMatchObject({ status: 500 });
  });
});
