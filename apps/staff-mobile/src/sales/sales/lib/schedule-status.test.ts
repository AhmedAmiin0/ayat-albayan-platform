import { lessonStatusStyle } from '@ab/money';
import { UPCOMING_LESSON_STYLE } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { lessonStatusText } from '@/core/ui/feedback/lesson-status';
import { statusPill } from './schedule-status';

test('the pills: «للتأكيد» while required, «قادمة» in the neutral look otherwise; «الكل» has no dot', () => {
  const s = t.sales.academySchedule.status;
  expect(statusPill('scheduled', lessonStatusText(true))).toEqual({ label: s.scheduled, ...lessonStatusStyle.scheduled });
  const off = lessonStatusText(false);
  expect(statusPill('scheduled', off)).toEqual({ label: t.lessons.noConfirm.scheduledShort, ...UPCOMING_LESSON_STYLE });
  expect(statusPill('cancelled', off)).toEqual({ label: s.cancelled, ...lessonStatusStyle.cancelled_by_admin });
  expect(statusPill('all', off)).toEqual({ label: s.all });
});
