import { lessonWhenAt } from '@ab/shared';
import type { RoomContext } from '@ab/web-kit/classroom/flow/room-kit';
import { useClock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { teacherLabel } from '@ab/web-kit/lib/i18n/teacher-label';
import { RoomCountdown } from '@ab/web-kit/portal/lessons/room/RoomCountdown';
import { RoomPresence } from '@ab/web-kit/portal/lessons/room/RoomPresence';
import type { RoomLesson } from './room-context.types';

/** Context from the card that opened the room, on the family's clock. */
export function useRoomContext(about: RoomLesson | null): RoomContext | undefined {
  const clock = useClock();
  if (!about) return undefined;
  const { lesson, student } = about;
  const title = t.roomFlow.title
    .replace('{student}', student.name)
    .replace('{teacher}', teacherLabel(lesson.teacher));
  return {
    title,
    subtitle: lessonWhenAt(new Date(lesson.starts_at), { tz: student.tz, ...clock }),
    waiting: <RoomCountdown lesson={lesson} />,
    presence: <RoomPresence lesson={lesson} />,
  };
}
