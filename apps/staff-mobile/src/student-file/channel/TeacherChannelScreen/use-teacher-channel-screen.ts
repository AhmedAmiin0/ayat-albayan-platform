import { cardAnswerActions, requestAnswerOptions } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { call, t } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { useOpenLessonRoom } from '@/student-file/channel/lesson-live';
import { useStaffChannelMedia } from '@/student-file/channel/media/use-staff-channel-media';

/**
 * The teacher's chat (/teacher/messages/:studentId): the staff phone's media, the lesson bar's
 * way into the room, her answers to the family's request cards (a refusal under the bar), and a
 * lesson resource card that opens the student file holding the lesson's materials.
 */
export function useTeacherChannelScreen() {
  const params = useLocalSearchParams<{ id?: string; studentId?: string }>();
  const studentId = params.studentId ?? params.id ?? '';
  const client = useQueryClient();
  const room = useOpenLessonRoom(() => studentId);
  const invalidate = (queryKey: readonly unknown[]) => client.invalidateQueries({ queryKey });
  const { accept, decline } = requestAnswerOptions({ call, invalidate });
  const answers = cardAnswerActions({ accept: useMutation(accept), decline: useMutation(decline) });
  const refused = answers.problem ? t.teacherLessonPanel.errors[answers.problem] : null;
  return {
    refs: { audience: 'teacher', studentId } as const,
    media: useStaffChannelMedia(),
    tz: useViewerTz(),
    room,
    cards: {
      ...answers.cards,
      onOpenResource: () => router.push(`/teacher/students/${studentId}`),
    },
    error: room.error ?? refused,
  };
}
