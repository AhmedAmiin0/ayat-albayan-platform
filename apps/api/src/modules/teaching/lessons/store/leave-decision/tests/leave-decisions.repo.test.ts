import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LESSON_ID, OTHER_TEACHER_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { LeaveDecisionsRepo } from '@/modules/teaching/lessons/store/leave-decision';

const RPC = 'rpc:lessons_undecided_in_leave';
const LEAVE = '00000000-0000-4000-8000-0000000000f1';
const OTHER_LEAVE = '00000000-0000-4000-8000-0000000000f2';
/** Sunday 4 October 2026, 17:00 to 17:45 in Riyadh. */
const LESSON = {
  teacher_id: TEACHER_ID,
  starts_at: '2026-10-04T14:00:00+00:00',
  ends_at: '2026-10-04T14:45:00+00:00',
};
const days = (starts_at: string, ends_at: string, teacher_id = TEACHER_ID) => ({
  ...{ teacher_id, starts_at, ends_at },
});
const SUNDAY = days('2026-10-03T21:00:00+00:00', '2026-10-04T21:00:00+00:00');

interface World {
  undecided: string[];
  leave: typeof LESSON | null;
  timeOffId?: string;
}
async function ask({ undecided, leave, timeOffId = LEAVE }: World) {
  const f = fakeDb({
    [RPC]: [{ data: undecided }],
    lessons: [{ data: LESSON }],
    teacher_time_off: [{ data: leave }],
  });
  const waits = await new LeaveDecisionsRepo(f.db).waits({ lessonId: LESSON_ID, timeOffId });
  return { waits, asked: f.argsOf(RPC, 'rpc'), leave: f.argsOf('teacher_time_off', 'eq') };
}

describe('LeaveDecisionsRepo: does a lesson still wait for an answer in this leave', () => {
  it('yes: open, inside it and answered by nobody', async () => {
    expect(await ask({ undecided: [LESSON_ID], leave: SUNDAY })).toEqual({
      waits: true,
      asked: [{ p_lessons: [LESSON_ID] }],
      leave: ['id', LEAVE],
    });
  });

  it('no: somebody answered «as usual», or gave, moved or cancelled it', async () => {
    expect((await ask({ undecided: [], leave: SUNDAY })).waits).toBe(false);
  });

  it('a lesson of two leaves waits on the page of either', async () => {
    const morning = days('2026-10-04T05:00:00+00:00', '2026-10-04T14:15:00+00:00');
    const undecided = [LESSON_ID];
    const either = [
      await ask({ undecided, leave: SUNDAY }),
      await ask({ undecided, leave: morning, timeOffId: OTHER_LEAVE }),
    ];
    expect(either.map(({ waits, leave }) => [waits, leave])).toEqual([
      [true, ['id', LEAVE]],
      [true, ['id', OTHER_LEAVE]],
    ]);
  });

  it.each([
    ['was deleted', null],
    ['ends before the lesson by now', days('2026-10-03T21:00:00+00:00', LESSON.starts_at)],
    ['begins after the lesson by now', days(LESSON.ends_at, '2026-10-05T21:00:00+00:00')],
    ['is another teacher’s', { ...SUNDAY, teacher_id: OTHER_TEACHER_ID }],
  ])('no: this leave %s, though the lesson waits in another one', async (_what, leave) => {
    expect((await ask({ undecided: [LESSON_ID], leave })).waits).toBe(false);
  });
});
