// A decided lesson of a leave, and what each person reads of it (test-only).
import { vi } from 'vitest';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import { eventText } from '@/common/push/dispatch/event-text';
import {
  AT,
  harness,
  lessonRow,
  NOW,
  teacher,
} from '@/modules/teaching/schedule-notices/schedule-notices.fakes';

export const NEW = teacher({ id: 'T2', profile_id: 'pT2', display_name_ar: 'هدى سمير' });
const FIRST = { profile_id: 'pT1', tz: 'Africa/Cairo' };
export const STAND_IN: ScheduleChange = {
  kind: 'lesson_rescheduled',
  lessonId: 'L2',
  fromStartsAt: AT.toISOString(),
  standInFrom: 'T1',
  actorId: 'pADMIN',
};
export const kept = (timeOffId: string, answeredAt = '2026-10-30T09:00:00Z'): ScheduleChange => ({
  kind: 'lesson_kept',
  lessonId: 'L1',
  timeOffId,
  answeredAt,
  actorId: 'pADMIN',
});
export const row = (over: Parameters<typeof lessonRow>[0] = {}) =>
  lessonRow({ id: 'L2', teacher: NEW, stand_in_for: 'T1', ...over });

/** What each profile reads: its kind, title and body. */
export async function told(change: ScheduleChange, lesson = row(), now = NOW) {
  const h = harness();
  h.repo.lesson.mockResolvedValue(lesson);
  h.repo.teacher.mockResolvedValue(FIRST);
  vi.useFakeTimers({ toFake: ['Date'], now });
  await h.events.scheduleChanged(change);
  vi.useRealTimers();
  const pushes = h.push.notifyProfiles.mock.calls.map(([target]) => target);
  const words = Object.fromEntries(
    pushes.map((p) => [p.profileIds.join(), [p.kind, eventText(p).title, eventText(p).body]]),
  );
  return { ...h, pushes, words };
}
