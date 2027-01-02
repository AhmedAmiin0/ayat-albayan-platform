import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Attendance, LessonStatus } from '@ab/catalog';
import { CORRECT_TO, type CorrectTo } from '@ab/schedule';
import { readerOf } from '@/common/settings/settings.fakes';
import { ADMIN, appliedChange, fakeStore, halfToldLesson, LESSON_ID, lessonRow, OTHER_CHILD } from '@/modules/teaching/lessons/lessons.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import type { AutoHeldRepo } from '@/modules/teaching/lessons/auto-held/auto-held.repo';
import { OutcomeCorrection } from '@/modules/teaching/lessons/auto-held/outcome-correction';

// The fixture lesson ran 14:00-14:45Z on 2026-10-04.
const AFTER = new Date('2026-10-04T16:00:00Z');

interface Setup {
  status?: LessonStatus;
  settled?: boolean;
  paid?: boolean;
  late?: number | null;
  countedOn?: 'package' | 'seat';
  /** The report of one of two families was sent and says this. */
  said?: Attendance;
}

function setup(o: Setup = {}) {
  const rule = { byday: [0], counted_on: o.countedOn ?? 'package' };
  const lesson = o.said ? halfToldLesson(o.said) : lessonRow();
  const deps = fakeStore({ ...lesson, status: o.status ?? 'scheduled', rule });
  const repo = {
    correctable: vi.fn(async (ids: readonly string[]) => new Set(o.settled ? ids : [])),
    paid: vi.fn(async () => o.paid ?? false),
  };
  const settings = readerOf(LessonsSettings, { late_cancel_hours: o.late ?? null });
  const service = new OutcomeCorrection(repo as unknown as AutoHeldRepo, deps.store, settings);
  const correct = (to: CorrectTo) => service.correct({ lessonId: LESSON_ID, to, actor: ADMIN });
  return { ...deps, repo, correct };
}

describe('OutcomeCorrection', () => {
  beforeEach(() => vi.useFakeTimers({ now: AFTER }));
  afterEach(() => vi.useRealTimers());

  it('an ended «يحتاج تأكيد» lesson → each target, with its attendance and charge', async () => {
    const cases = [
      ['completed', { attendance: 'on_time', chargeable: true }],
      ['no_show', { attendance: 'absent', chargeable: true }],
      ['excused', { attendance: 'excused', chargeable: false }],
      ['cancelled_by_teacher', { chargeable: false }],
    ] as const;
    for (const [to, fields] of cases) {
      const { correct, writer, record } = setup();
      expect(await correct(to)).toBe(LESSON_ID);
      expect(appliedChange(writer)?.changes[0]).toMatchObject({ from_status: 'scheduled', to_status: to, ...fields });
      expect(record).toHaveBeenCalledWith(expect.objectContaining({
        actorId: ADMIN.id, action: 'status_change',
        after: expect.objectContaining({ status: to, reason: 'outcome_correction' }),
      }));
    }
  });

  it('a lesson of a group course → each target, what a report said of one child stays', async () => {
    for (const to of CORRECT_TO) {
      const { correct, writer } = setup({ countedOn: 'seat' });
      await correct(to);
      const [change] = appliedChange(writer)?.changes ?? [];
      expect(change).toMatchObject({ to_status: to });
      expect(change).not.toHaveProperty('attendance');
      expect(change).not.toHaveProperty('students');
    }
  });

  it('beside a sent report of another family: only the other child, the lesson follows both', async () => {
    const cases = [
      ['completed', 'completed', 'on_time'],
      ['no_show', 'late', 'absent'],
      ['excused', 'late', 'excused'],
    ] as const;
    for (const [to, status, attendance] of cases) {
      const { correct, writer } = setup({ said: 'late' });
      await correct(to);
      const [change] = appliedChange(writer)?.changes ?? [];
      const students = [{ student_id: OTHER_CHILD, attendance }];
      expect(change).toMatchObject({ to_status: status, students });
      expect(change).not.toHaveProperty('attendance');
    }
  });

  it('beside a sent report it is not «cancelled by the teacher»: 409 not_auto_held', async () => {
    const { correct, writer } = setup({ said: 'absent' });
    await expect(correct('cancelled_by_teacher')).rejects.toMatchObject({
      response: { code: 'not_auto_held' },
    });
    expect(writer.apply).not.toHaveBeenCalled();
  });

  it('an excuse after the start is counted when late_cancel_hours is set (the cancel rule)', async () => {
    const { correct, writer } = setup({ late: 24 });
    await correct('excused');
    expect(appliedChange(writer)?.changes[0]).toMatchObject({ chargeable: true });
  });

  it('a lesson the job settled: absent → held, held → absent', async () => {
    for (const [from, to] of [['no_show', 'completed'], ['completed', 'no_show']] as const) {
      const { correct, writer } = setup({ status: from, settled: true });
      await correct(to);
      expect(appliedChange(writer)?.changes[0]).toMatchObject({ from_status: from, to_status: to });
    }
  });

  it('recorded by hand or reported (not settled by the job): 409 not_auto_held', async () => {
    const { correct, writer } = setup({ status: 'completed' });
    await expect(correct('no_show')).rejects.toMatchObject({ response: { code: 'not_auto_held' } });
    expect(writer.apply).not.toHaveBeenCalled();
  });

  it('settled over 14 days ago, or an open lesson before its end: 409 not_auto_held', async () => {
    vi.setSystemTime(new Date('2026-10-19T00:00:00Z'));
    await expect(setup({ status: 'no_show', settled: true }).correct('completed')).rejects.toMatchObject({
      response: { code: 'not_auto_held' },
    });
    vi.setSystemTime(new Date('2026-10-04T14:30:00Z'));
    await expect(setup().correct('no_show')).rejects.toMatchObject({ response: { code: 'not_auto_held' } });
  });

  it('the same status: 409 invalid_transition; a paid earning: 409 earning_paid', async () => {
    await expect(setup({ status: 'no_show', settled: true }).correct('no_show')).rejects.toMatchObject({
      response: { code: 'invalid_transition' },
    });
    await expect(setup({ status: 'completed', settled: true, paid: true }).correct('no_show')).rejects.toMatchObject({
      response: { code: 'earning_paid' },
    });
  });
});
