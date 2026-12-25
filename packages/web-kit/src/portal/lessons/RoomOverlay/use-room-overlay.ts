import { usePublicConfig } from '@ab/web-kit/lib/settings/public-config';
import { useRoomContext } from '@ab/web-kit/portal/lessons/room/use-room-context';
import { useRoomChat } from '@ab/web-kit/portal/lessons/room/use-room-chat';
import { useRoomRejoin } from '@ab/web-kit/portal/lessons/room/use-room-rejoin';
import type { Props } from './RoomOverlay.types';

export function useRoomOverlay({ join, joinAgain, about }: Omit<Props, 'onRejoin'>) {
  const lesson = about ?? null;
  const ids = lesson && { lessonId: lesson.lesson.id, studentId: lesson.student.id };
  const entry = useRoomRejoin({ first: join, ids, joinAgain });
  const context = useRoomContext(lesson);
  const chat = useRoomChat(lesson?.student ?? null, entry.join);
  // The family only follows a shared book: the switch rides along, the pages need the lesson.
  const books = { enabled: usePublicConfig().classroom_books_enabled, lessonId: ids?.lessonId };
  const video = { enabled: usePublicConfig().classroom_video_enabled };
  return { entry, context, chat, books, video };
}
