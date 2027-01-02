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

describe('SameHourLesson: the lesson a link sent before a stand-in opens (docs/83 §5.7)', () => {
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

  it('the way back: what each lesson took the place of, and nothing while the part is off', async () => {
    const data = [
      { lesson_id: 'l3', earlier_id: 'l2', hour_kept: true },
      { lesson_id: 'l3', earlier_id: 'l1', hour_kept: true },
    ];
    const f = fakeDb({ 'rpc:lessons_before_at_same_hour': [{ data }] });
    const sameHourOf = (on: boolean) => {
      const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: on }));
      return new SameHourLesson(gate, new SameHourRepo(f.db));
    };
    await expect(sameHourOf(false).before(['l3'])).resolves.toEqual(new Map());
    await expect(sameHourOf(true).before([])).resolves.toEqual(new Map());
    expect(f.calls).toEqual([]);
    await expect(sameHourOf(true).before(['l3', 'l4'])).resolves.toEqual(
      new Map([['l3', ['l2', 'l1']]]),
    );
    expect(f.calls[0]?.args).toEqual([{ p_lessons: ['l3', 'l4'] }]);
  });

  it('an hour edited there and back: what was told counts no more, old links still lead here', async () => {
    const data = [
      { lesson_id: 'l3', earlier_id: 'l2', hour_kept: true },
      { lesson_id: 'l3', earlier_id: 'l1', hour_kept: false },
      { lesson_id: 'l5', earlier_id: 'l4', hour_kept: false },
    ];
    const sameHourOf = (on: boolean, rows = data) => {
      const { db, calls } = fakeDb({ 'rpc:lessons_before_at_same_hour': [{ data: rows }] });
      const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: on }));
      return { calls, sameHour: new SameHourLesson(gate, new SameHourRepo(db)) };
    };
    const told = await sameHourOf(true).sameHour.before(['l3', 'l5']);
    expect(told).toEqual(new Map([['l3', ['l2']]]));
    expect(await sameHourOf(true, data.slice(0, 2)).sameHour.linkedBefore('l3')).toEqual([
      'l2',
      'l1',
    ]);
    const off = sameHourOf(false);
    expect([await off.sameHour.linkedBefore('l3'), off.calls]).toEqual([[], []]);
  });

  it('says whether an answer follows a lesson at all', async () => {
    await expect(rig(true).sameHour.follows()).resolves.toBe(true);
    await expect(rig(false).sameHour.follows()).resolves.toBe(false);
  });

  it('a failed read is an error', async () => {
    const { sameHour } = rig(true, { error: { message: 'down' } });
    await expect(sameHour.after(MOVED)).rejects.toThrow();
  });
});
