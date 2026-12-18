import { PORTAL_KEY } from '@ab/client-core';
import { attendYes, dismissAttendTap } from '@ab/mobile-kit';
import type { QueryClient } from '@tanstack/react-query';
import type * as Notifications from 'expo-notifications';
import { portalLessonSend } from '@/portal';

/**
 * The attend button on the ask or a ring (docs/76 §5) is the family's own confirm of that
 * student's lesson at the time it asked about; the tap still opens the child's page. A refusal
 * (started, moved since, a group lesson) stays silent.
 */
export function answerAttend(
  response: Notifications.NotificationResponse | null,
  client: QueryClient,
): void {
  void dismissAttendTap(response);
  const yes = attendYes(response);
  if (!yes?.studentId) return;
  const refresh = () => client.invalidateQueries({ queryKey: PORTAL_KEY });
  const input = {
    studentId: yes.studentId,
    lessonId: yes.lessonId,
    expectedStartsAt: yes.startsAt,
  };
  void portalLessonSend.confirm(input).then(refresh, () => undefined);
}
