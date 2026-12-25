import { leavesWithLessonsSchema } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LESSON_ID, OTHER_TEACHER_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { LeavesRepo, StandInLeaves } from '@/modules/teaching/lessons/reschedule/stand-in/leaves';

const NOW = new Date('2026-10-02T10:00:00Z');
const FIRST = 'e1000000-0000-4000-8000-000000000001';
const SECOND = 'e1000000-0000-4000-8000-000000000002';
const open = (time_off_id: string, teacher_id: string, lesson_ids: string[]) => ({
  time_off_id,
  teacher_id,
  lesson_ids,
  starts_at: '2026-10-03T21:00:00+00:00',
  ends_at: '2026-10-05T21:00:00+00:00',
  next_at: '2026-10-04T14:00:00+00:00',
});
const OPEN = [open(FIRST, TEACHER_ID, [LESSON_ID, 'l2']), open(SECOND, OTHER_TEACHER_ID, ['l3'])];
const TEACHERS = [
  { id: TEACHER_ID, display_name_ar: 'أبرار', tz: 'Asia/Riyadh' },
  { id: OTHER_TEACHER_ID, display_name_ar: 'هدى', tz: 'Africa/Cairo' },
];
const RPC = 'rpc:leaves_with_open_lessons';

function setup(results: Parameters<typeof fakeDb>[0]) {
  const fake = fakeDb(results);
  return { ...fake, service: new StandInLeaves(new LeavesRepo(fake.db)) };
}

describe('StandInLeaves.list: the leaves that still need an answer', () => {
  it('one row a leave with its teacher, days, next lesson and how many are left', async () => {
    const { service, trips } = setup({ [RPC]: [{ data: OPEN }], teachers: [{ data: TEACHERS }] });
    const list = await service.list(NOW);
    expect(list).toMatchObject({ server_now: '2026-10-02T10:00:00.000Z', left: 3 });
    expect(list.leaves[0]).toEqual({
      time_off_id: FIRST,
      teacher: { id: TEACHER_ID, name: 'أبرار', tz: 'Asia/Riyadh' },
      starts_at: '2026-10-03T21:00:00.000Z',
      ends_at: '2026-10-05T21:00:00.000Z',
      left: 2,
      next: '2026-10-04T14:00:00.000Z',
    });
    expect(list.leaves[1]).toMatchObject({ teacher: { name: 'هدى', tz: 'Africa/Cairo' }, left: 1 });
    expect(trips).toEqual([RPC, 'teachers']);
    expect(leavesWithLessonsSchema.safeParse(list).success).toBe(true);
  });

  it('a teacher deleted between the two reads leaves the row, without a name or a zone', async () => {
    const { service } = setup({ [RPC]: [{ data: OPEN }], teachers: [{ data: [] }] });
    const list = await service.list(NOW);
    expect(list.leaves[0]?.teacher).toEqual({ id: TEACHER_ID, name: '' });
    expect(leavesWithLessonsSchema.safeParse(list).success).toBe(true);
  });

  it('nothing left: an empty list, and no teacher is asked for', async () => {
    const { service, trips } = setup({ [RPC]: [{ data: [] }] });
    expect(await service.list(NOW)).toMatchObject({ left: 0, leaves: [] });
    expect(trips).toEqual([RPC]);
  });

  it('a failed read is an error, never «nothing left»', async () => {
    const { service } = setup({ [RPC]: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(service.list(NOW))).toMatchObject({ status: 500 });
  });
});
