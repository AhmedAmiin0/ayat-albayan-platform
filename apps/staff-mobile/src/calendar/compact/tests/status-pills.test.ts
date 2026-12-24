import { lessonStatusStyle } from '@ab/money';
import { UPCOMING_LESSON_STYLE } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { lessonStatusText } from '@/core/ui/feedback/lesson-status';
import { statusPill, statusPills } from '@/calendar/compact/status-pills';

test('the pills: «للتأكيد» while required, «قادمة» in the neutral look otherwise; «الكل» has no dot', () => {
  const s = t.sales.academySchedule.status;
  expect(statusPill('scheduled', lessonStatusText(true))).toEqual({
    label: s.scheduled,
    ...lessonStatusStyle.scheduled,
  });
  const off = lessonStatusText(false);
  expect(statusPill('scheduled', off)).toEqual({
    label: t.lessons.noConfirm.scheduledShort,
    ...UPCOMING_LESSON_STYLE,
  });
  expect(statusPill('cancelled', off)).toEqual({
    label: s.cancelled,
    ...lessonStatusStyle.cancelled_by_admin,
  });
  expect(statusPill('all', off)).toEqual({ label: s.all });
});

test('the pills count the day once it is read, and say no number before', () => {
  const text = lessonStatusText(true);
  const day = [{ status: 'scheduled' as const }, { status: 'cancelled_by_teacher' as const }];
  const counts = statusPills(day, { loaded: true, text }).map((p) => [p.value, p.count]);
  expect(counts).toEqual([
    ['all', 2],
    ['scheduled', 1],
    ['confirmed', 0],
    ['cancelled', 1],
  ]);
  expect(statusPills([], { loaded: false, text }).every((p) => p.count === undefined)).toBe(true);
});
