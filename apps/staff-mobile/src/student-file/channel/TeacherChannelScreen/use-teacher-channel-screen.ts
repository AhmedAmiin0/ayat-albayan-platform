import { useLocalSearchParams } from 'expo-router';
import { useViewerTz } from '@/core/lib/clock';
import { useCardAnswers, useOpenLessonRoom } from '@/student-file/channel/lesson-live';
import { useStaffChannelMedia } from '@/student-file/channel/media/use-staff-channel-media';

/**
 * The teacher's chat (/teacher/messages/:studentId): the staff phone's media, the lesson bar's
 * way into the room, and her answers to the family's request cards.
 */
export function useTeacherChannelScreen() {
  const params = useLocalSearchParams<{ id?: string; studentId?: string }>();
  const studentId = params.studentId ?? params.id ?? '';
  const room = useOpenLessonRoom(() => studentId);
  const answers = useCardAnswers();
  return {
    refs: { audience: 'teacher', studentId } as const,
    media: useStaffChannelMedia(),
    tz: useViewerTz(),
    room,
    cards: answers.cards,
    error: room.error ?? answers.error,
  };
}
