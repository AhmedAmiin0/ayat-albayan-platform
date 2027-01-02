import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { ruleRow } from '@/modules/teaching/scheduling/scheduling.fakes';
import type { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import { fakeCorrection } from '@/modules/teaching/lessons/auto-held/auto-held.fakes';
import {
  ADMIN,
  appliedChange,
  fakeStore,
  halfToldLesson,
  LESSON_ID,
  OTHER_CHILD,
  STUDENT_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { toLessonView } from '@/modules/teaching/lessons/lessons.mapper';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { LessonCancelService } from '@/modules/teaching/lessons/status/lesson-cancel.service';
import { LessonStatusService } from '@/modules/teaching/lessons/status/lesson-status.service';
import type { LessonAccess } from '@/modules/teaching/lessons/store/lesson-access';

// A lesson of two families: the report of the first child was sent, the second has none yet.
const settings = readerOf(LessonsSettings, { late_cancel_hours: null });
const access = { assertCanTouch: vi.fn() } as unknown as LessonAccess;

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-04T15:00:00Z') }));
afterEach(() => vi.useRealTimers());

describe('the outcome buttons write only the child without a sent report', () => {
  const press = async (row = halfToldLesson(), students?: { studentId: string; event: 'excuse' }[]) => {
    const deps = fakeStore(row);
    const service = new LessonStatusService(deps.store, access, settings);
    await service.changeStatus({
      lessonId: LESSON_ID,
      event: students ? 'complete' : 'mark_no_show',
      students,
      actor: ADMIN,
    });
    return { change: appliedChange(deps.writer)?.changes[0], record: deps.record };
  };

  it('names that child alone, says nothing of everybody', async () => {
    const { change } = await press();
    expect(change).toEqual({
      id: LESSON_ID,
      from_status: 'scheduled',
      to_status: 'no_show',
      students: [{ student_id: OTHER_CHILD, attendance: 'absent', chargeable: true }],
    });
  });

  it('the first came late: «absent» for the other leaves the lesson late, in the audit too', async () => {
    const { change, record } = await press(halfToldLesson('late'));
    expect(change?.to_status).toBe('late');
    const after = expect.objectContaining({ status: 'late' });
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ after }));
  });

  it('an outcome asked for the child of the sent report is left out', async () => {
    const { change } = await press(halfToldLesson(), [
      { studentId: STUDENT_ID, event: 'excuse' },
      { studentId: OTHER_CHILD, event: 'excuse' },
    ]);
    expect(change?.students).toEqual([
      { student_id: OTHER_CHILD, attendance: 'excused', chargeable: false },
    ]);
  });
});

describe('cancelling it is refused as when its first report closed it', () => {
  it.each([
    ['teacher', 'one', 'cancel_by_teacher'],
    ['admin', 'one', 'cancel_by_admin'],
    ['student', 'one', 'excuse'],
    ['admin', 'rule', 'cancel_by_admin'],
  ] as const)('by the %s, scope %s: 409 invalid_transition', async (by, scope, event) => {
    const deps = fakeStore(halfToldLesson());
    const rules = { rule: vi.fn(async () => ruleRow()) } as unknown as ScheduleRepo;
    const { correction } = fakeCorrection(deps.store, settings);
    const service = new LessonCancelService(deps.store, rules, settings, correction);
    const body = { by, scope, reason: 'ظرف طارئ' };
    await expect(
      service.cancel({ lessonId: LESSON_ID, body, actor: ADMIN }),
    ).rejects.toMatchObject({ status: 409, response: { code: 'invalid_transition', event } });
    expect(deps.writer.apply).not.toHaveBeenCalled();
  });
});

describe('the lesson row of the staff', () => {
  it('offers the outcomes, neither a cancellation nor a move nor another time', () => {
    const view = toLessonView(halfToldLesson(), { role: 'admin', seq: new Map() });
    expect(view.allowed_events).toEqual(['confirm', 'complete', 'mark_late', 'excuse', 'mark_no_show']);
    expect(view.time_edit_mode).toBeNull();
  });
});
