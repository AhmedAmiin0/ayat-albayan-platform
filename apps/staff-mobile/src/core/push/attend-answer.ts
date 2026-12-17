import { teacherLessonCalls } from '@ab/client-core';
import { attendYes, call, pathKey } from '@ab/mobile-kit';
import type { QueryClient } from '@tanstack/react-query';
import type * as Notifications from 'expo-notifications';
import type { PushTree } from '@/core/push/notification-route';

const lessons = teacherLessonCalls(call);

interface AttendTap {
  tree: PushTree;
  response: Notifications.NotificationResponse | null;
  client: QueryClient;
}

const yesOf = (r: Notifications.NotificationResponse | null) =>
  attendYes(r?.actionIdentifier ?? '', r?.notification.request.content.data);

/**
 * The attend button on the ask or a ring (docs/76 §5) is the teacher's own confirm; the tap still
 * opens Today. A refusal (the lesson started or moved) stays silent: Today shows it as it is.
 */
export function answerAttend({ tree, response, client }: AttendTap): void {
  const yes = yesOf(response);
  if (!yes || tree !== 'teacher') return;
  const refresh = () => client.invalidateQueries({ queryKey: pathKey('/lessons') });
  void lessons.confirm({ id: yes.lessonId }).then(refresh, () => undefined);
}
