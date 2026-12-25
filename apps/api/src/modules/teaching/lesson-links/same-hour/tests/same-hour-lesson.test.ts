import type { LessonStatus } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';
import { SameHourLesson, SameHourRepo } from '@/modules/teaching/lesson-links/same-hour';

const RPC = 'rpc:lesson_at_same_hour';
const MOVED = { id: 'l1', status: 'rescheduled' } as const;

function rig(on: boolean, answer: FakeResult = { data: 'l2' }) {
  const f = fakeDb({ [RPC]: [answer] });
  const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: on }));
  return { calls: f.calls, sameHour: new SameHourLesson(gate, new SameHourRepo(f.db)) };
}

describe('SameHourLesson: the lesson a link sent before a stand-in opens (docs/81 §5.7)', () => {
  it('the part on: a lesson that moved answers the one at the same hour', async () => {
    const { sameHour, calls } = rig(true);
    await expect(sameHour.after(MOVED)).resolves.toBe('l2');
    expect(calls).toEqual([{ table: RPC, method: 'rpc', args: [{ p_lesson: 'l1' }] }]);
  });

  it('another hour: none', async () => {
    await expect(rig(true, { data: null }).sameHour.after(MOVED)).resolves.toBeNull();
  });

  it.each<LessonStatus>(['scheduled', 'confirmed', 'completed', 'cancelled_by_admin'])(
    'a lesson that is %s stands for itself and nothing is asked',
    async (status) => {
      const { sameHour, calls } = rig(true);
      await expect(sameHour.after({ id: 'l1', status })).resolves.toBeNull();
      expect(calls).toEqual([]);
    },
  );

  it('the part off: none, and nothing is asked', async () => {
    const { sameHour, calls } = rig(false);
    await expect(sameHour.after(MOVED)).resolves.toBeNull();
    expect(calls).toEqual([]);
  });

  it('a failed read is an error', async () => {
    const { sameHour } = rig(true, { error: { message: 'down' } });
    await expect(sameHour.after(MOVED)).rejects.toThrow();
  });
});
