import { describe, expect, it } from 'vitest';
import { jobWith, L1, L2, M1, NOW, roomLesson, TEACHER } from './max-duration.fakes';

const NEXT_RUN = new Date(NOW.getTime() + 5 * 60_000);
const due = (name: string) => ({ name, minutesAgo: 121 });

describe('MeetingMaxDurationJob: a lesson room with its teacher and a student inside', () => {
  it('stays open past the limit, then closes on the first run after one side leaves', async () => {
    const t = jobWith({ rooms: [due(`lesson-${L1}`)], lessons: [roomLesson(L1)] });
    expect(await t.job.runOnce(NOW)).toEqual({ ended: 0, closed: 0, failed: 0 });
    expect(t.lk.deleted).toEqual([]);
    t.repo.roomLessons.mockResolvedValueOnce([roomLesson(L1, { inside: [TEACHER] })]);
    expect(await t.job.runOnce(NEXT_RUN)).toEqual({ ended: 0, closed: 1, failed: 0 });
    expect(t.lk.deleted).toEqual([`lesson-${L1}`]);
  });

  it('reads presence once per run, for the due lesson rooms only', async () => {
    const fresh = { name: `lesson-${L2}`, minutesAgo: 20 };
    const t = jobWith({ rooms: [due(`lesson-${L1}`), fresh, due(`meeting-${M1}`)] });
    await t.job.runOnce(NOW);
    expect(t.repo.roomLessons).toHaveBeenCalledTimes(1);
    expect(t.repo.roomLessons).toHaveBeenCalledWith([L1]);
    expect(t.lk.deleted.sort()).toEqual([`lesson-${L1}`, `meeting-${M1}`]);
  });

  it('closes it once the classroom window has closed, even with both still inside', async () => {
    const rooms = [due(`lesson-${L1}`)];
    const t = jobWith({ closesAfterMin: 5, rooms, lessons: [roomLesson(L1)] });
    expect(await t.job.runOnce(NOW)).toEqual({ ended: 0, closed: 1, failed: 0 });
  });

  it('a failed presence read closes no room this run; the next run tries again', async () => {
    const t = jobWith({ rooms: [due(`lesson-${L1}`)] });
    t.repo.roomLessons.mockRejectedValueOnce(new Error('db down'));
    expect(await t.job.runOnce(NOW)).toEqual({ ended: 0, closed: 0, failed: 0 });
    expect(t.lk.deleted).toEqual([]);
    expect(await t.job.runOnce(NEXT_RUN)).toEqual({ ended: 0, closed: 1, failed: 0 });
  });
});
