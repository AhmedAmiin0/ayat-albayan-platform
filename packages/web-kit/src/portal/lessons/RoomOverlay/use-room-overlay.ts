import { usePublicConfig } from '@ab/web-kit/lib/settings/public-config';
import { useRoomContext } from '@ab/web-kit/portal/lessons/room/use-room-context';
import { useKeptPresses } from '@ab/web-kit/classroom/room/livekit/use-room';
import { useRoomChat } from '@ab/web-kit/portal/lessons/room/use-room-chat';
import { useRoomRejoin } from '@ab/web-kit/portal/lessons/room/use-room-rejoin';
import type { Props } from './RoomOverlay.types';

export function useRoomOverlay({ join, about, presses }: Omit<Props, 'onRejoin'>) {
  const lesson = about ?? null;
  const ids = lesson && { lessonId: lesson.lesson.id, studentId: lesson.student.id };
  const entry = useRoomRejoin({ first: join, ids });
  const own = useKeptPresses();
  const context = useRoomContext(lesson);
  const chat = useRoomChat(lesson?.student ?? null, entry.join);
  const books = { enabled: usePublicConfig().classroom_books_enabled };
  const video = { enabled: usePublicConfig().classroom_video_enabled };
  return { entry, presses: presses ?? own, context, chat, books, video };
}
