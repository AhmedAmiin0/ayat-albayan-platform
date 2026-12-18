import { useRoomContext } from '@ab/web-kit/portal/lessons/room/use-room-context';
import { useRoomChat } from '@ab/web-kit/portal/lessons/room/use-room-chat';
import { useRoomRejoin } from '@ab/web-kit/portal/lessons/room/use-room-rejoin';
import { usePublicConfig } from '@ab/web-kit/lib/settings/public-config';
import type { Props } from './RoomOverlay.types';

export function useRoomOverlay({ join, about }: Pick<Props, 'join' | 'about'>) {
  const lesson = about ?? null;
  const ids = lesson && { lessonId: lesson.lesson.id, studentId: lesson.student.id };
  const entry = useRoomRejoin({ first: join, ids });
  const context = useRoomContext(lesson);
  const chat = useRoomChat(lesson?.student ?? null, entry.join);
  const video = { enabled: usePublicConfig().classroom_video_enabled };
  return { entry, context, chat, video };
}
