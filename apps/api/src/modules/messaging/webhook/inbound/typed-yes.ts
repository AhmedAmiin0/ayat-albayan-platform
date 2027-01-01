import type { WebhookRepo } from '@/modules/messaging/webhook/shared/webhook.repo';
import type { ReplyWindow } from '@/modules/messaging/webhook/shared/webhook.types';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';

interface Reads {
  queries: WebhookRepo;
  sameHour: SameHourLesson;
}

interface TypedYes extends ReplyWindow {
  guardianId: string;
}

/**
 * The lesson a typed yes is for: that of our latest message whose lesson still takes place. While
 * the leave lessons part is on, a lesson that a stand-in took at the same hour still does, as the
 * new one: its own reminder is left out, so nobody would ask again (docs/83-hr.md §5.7).
 */
export async function typedYesLesson(
  { queries, sameHour }: Reads,
  { guardianId, ...window }: TypedYes,
): Promise<string | null> {
  if (!(await sameHour.follows())) return queries.recentLessonOutbound(window);
  const [asked, later] = await Promise.all([
    queries.recentLessons(window),
    queries.tookAPlace({ guardianId, since: window.since }),
  ]);
  const before = await sameHour.before(later);
  const now = new Map([...before].flatMap(([id, earlier]) => earlier.map((old) => [old, id])));
  const lessons = asked.map(({ lesson_id: id, open }) => (open ? id : now.get(id)));
  return lessons.find((id) => id !== undefined) ?? null;
}
