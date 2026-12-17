import { PORTAL_KEY } from '@ab/client-core';
import { attendYes } from '@ab/mobile-kit';
import type { QueryClient } from '@tanstack/react-query';
import type * as Notifications from 'expo-notifications';
import { portalLessonSend } from '@/portal';

/**
 * The attend button on the ask or a ring (docs/76 §5) is the family's own confirm of that
 * student's lesson; the tap still opens the child's page. A refusal (started, moved, a group
 * lesson) stays silent.
 */
export function answerAttend(
  response: Notifications.NotificationResponse | null,
  client: QueryClient,
): void {
  const data = response?.notification.request.content.data;
  const yes = attendYes(response?.actionIdentifier ?? '', data);
  if (!yes?.studentId) return;
  const refresh = () => client.invalidateQueries({ queryKey: PORTAL_KEY });
  void portalLessonSend
    .confirm({ studentId: yes.studentId, lessonId: yes.lessonId })
    .then(refresh, () => undefined);
}
