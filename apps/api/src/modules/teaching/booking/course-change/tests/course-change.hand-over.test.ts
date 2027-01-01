import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN,
  BODY,
  RULE_A,
  setup,
} from '@/modules/teaching/booking/course-change/course-change.fakes';

/** Teacher «x» has the course up to 31 Oct, teacher «y» has the same days after it. */
const SUN = { ...RULE_A, byday: [0], start_time_local: '17:00:00' };
const TUE = { ...RULE_A, byday: [2], start_time_local: '19:30:00' };
const X = { teacher_id: 'x', ends_on: '2026-10-31' };
const Y = { teacher_id: 'y', starts_on: '2026-11-01', ends_on: '2026-11-17' };
const RULES = [
  { ...SUN, ...X, id: 'x-sun' },
  { ...TUE, ...X, id: 'x-tue', first_rule_id: 'x-sun' },
  { ...SUN, ...Y, id: 'y-sun' },
  { ...TUE, ...Y, id: 'y-tue', first_rule_id: 'y-sun' },
];
const LESSON = {
  status: 'scheduled',
  starts_at: '2026-10-25T14:00:00.000Z',
  student_ids: [] as string[],
};
const HIS = { ...LESSON, id: 'x-lesson', rule_id: 'x-sun' };
const AFTER = {
  ...LESSON,
  id: 'y-lesson',
  rule_id: 'y-sun',
  starts_at: '2026-11-01T14:00:00.000Z',
};
const OTHER_DAYS = { ...BODY, byday: [0, 4], dayTimes: [] };

const handOver = (open = [HIS, AFTER]) => {
  const t = setup({ rules: RULES });
  t.lessons.openFrom.mockResolvedValue(open);
  return t;
};
const toldBy = (t: ReturnType<typeof setup>) => t.writer.apply.mock.calls[0]?.[0].told;

describe('new days that start before a planned hand-over to another teacher', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z') }));
  afterEach(() => vi.useRealTimers());

  it('the same days without a teacher are no change: nobody gets the lessons early', async () => {
    const t = handOver();
    await expect(t.service.change(BODY, ADMIN)).rejects.toMatchObject({
      response: { code: 'no_change' },
    });
    expect(t.writer.apply).not.toHaveBeenCalled();
  });

  it('with other days the teacher who loses lessons is told, as in a change of teacher', async () => {
    const t = handOver();
    await t.service.change(OTHER_DAYS, ADMIN);
    expect(toldBy(t)).toMatchObject({ teacherChanged: true });
  });

  it('the coming teacher named for the same days is a change, and the other is told', async () => {
    const t = handOver();
    await t.service.change({ ...BODY, teacherId: 'y' }, ADMIN);
    expect(toldBy(t)).toMatchObject({ teacherChanged: true });
  });

  it('where only the coming teacher’s lessons move, nobody loses one', async () => {
    const t = handOver([AFTER]);
    const startsAt = '2026-11-01T14:00:00.000Z';
    await t.service.change({ ...OTHER_DAYS, startsOn: '2026-11-01', startsAt }, ADMIN);
    expect(toldBy(t)).toMatchObject({ teacherChanged: false });
  });
});
