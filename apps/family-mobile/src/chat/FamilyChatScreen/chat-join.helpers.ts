import { backToRunningRoom } from '@ab/mobile-kit/room';
import type { PortalLesson } from '@ab/shared';
import type { QueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { childHref } from '@/nav';
import { freshLesson } from '@/portal';

interface ChatJoin {
  client: QueryClient;
  studentId: string;
  lessonId: string;
  enter: (lesson: PortalLesson) => Promise<void>;
  /** False once the chat is no longer the screen in front. */
  here: () => boolean;
}

/** A lesson that can be entered now: our room, or a link that is already there. */
const canEnter = (lesson: PortalLesson): boolean =>
  lesson.way_in === 'classroom' || (lesson.way_in === 'external' && lesson.meeting_url !== null);

/**
 * Back to a running room first. Then the lesson's real way in; one that is not listed or has no
 * way in yet opens the child's page, which says when it will. Nothing opens once the chat was left
 * while the lesson was read, and a room that opened meanwhile wins.
 */
export async function joinFromChat(p: ChatJoin): Promise<void> {
  if (backToRunningRoom()) return;
  const lesson = await freshLesson(p.client, p);
  if (!p.here() || backToRunningRoom()) return;
  if (lesson && canEnter(lesson)) return p.enter(lesson);
  router.push(childHref(p.studentId));
}
