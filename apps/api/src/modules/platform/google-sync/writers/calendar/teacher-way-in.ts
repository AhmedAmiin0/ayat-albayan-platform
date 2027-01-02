import { firstOrigin } from '@/common/http/public-origin';
import { loadEnv } from '@/config/env/env';
import { classroomUrl } from '@/modules/messaging/reminders';
import type { LessonSource } from '@/modules/platform/google-sync/sync/google-sync.source';
import type { TeacherLessonLinks } from '@/modules/teaching/lesson-links';
import type { EventCopy, EventLesson } from './event-format';

const inOurRoom = ({ id, link }: EventLesson): boolean =>
  link === classroomUrl(firstOrigin(loadEnv().WEB_ORIGIN), id);

/**
 * The lesson as this copy names it. On the teacher's own calendar our classroom goes as the signed
 * link the installed staff app opens (docs/72 Part 6). The academy's main calendar keeps the page:
 * the signed link is the teacher's alone.
 */
export async function copyOf(
  { lesson, teacherId }: LessonSource,
  copy: EventCopy,
  links: TeacherLessonLinks,
): Promise<EventLesson> {
  if (copy !== 'teacher' || !inOurRoom(lesson)) return lesson;
  const signed = await links.forLesson({ id: lesson.id, teacherId, ends_at: lesson.endsAt });
  return { ...lesson, link: signed?.joinUrl ?? lesson.link };
}
