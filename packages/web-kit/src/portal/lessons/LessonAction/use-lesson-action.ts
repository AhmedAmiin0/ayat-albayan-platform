import { useMutation } from '@tanstack/react-query';
import { useClock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { portalApi } from '@ab/web-kit/portal/api';
import { warmRoomEngine } from '@ab/web-kit/classroom/room/engine';
import type { Props } from './LessonAction.types';
import { waitText } from './lesson-action.helpers';

export function useLessonAction(props: Props) {
  const { lesson, studentId, onJoined, label = t.portal.join } = props;
  const clock = useClock();
  const join = useMutation({
    onMutate: () => warmRoomEngine(),
    mutationFn: () => portalApi.join({ studentId, lessonId: lesson.id }),
    onSuccess: (room) => onJoined(room),
  });
  return { join, label, wait: waitText({ props, clock }) };
}
