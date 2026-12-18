import { teacherLessonCalls } from '@ab/client-core';
import { attendYes, call, dismissAttendTap, pathKey } from '@ab/mobile-kit';
import type { QueryClient } from '@tanstack/react-query';
import type * as Notifications from 'expo-notifications';
import type { PushTree } from '@/core/push/notification-route';

const lessons = teacherLessonCalls(call);

interface AttendTap {
  tree: PushTree;
  response: Notifications.NotificationResponse | null;
  client: QueryClient;
}

/**
 * The attend button on the ask or a ring (docs/76 §5) is the teacher's own confirm of the time it
 * asked about; the tap still opens Today. A refusal (the lesson started or moved since) stays
 * silent: Today shows the lesson as it is.
 */
export function answerAttend({ tree, response, client }: AttendTap): void {
  void dismissAttendTap(response);
  const yes = attendYes(response);
  if (!yes || tree !== 'teacher') return;
  const refresh = () => client.invalidateQueries({ queryKey: pathKey('/lessons') });
  const body = { expectedStartsAt: yes.startsAt };
  void lessons.confirm({ id: yes.lessonId }, body).then(refresh, () => undefined);
}
