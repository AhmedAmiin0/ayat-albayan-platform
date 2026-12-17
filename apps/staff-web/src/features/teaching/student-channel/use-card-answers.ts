import {
  lessonLiveKeys,
  teacherLessonProblem,
  teacherLessonWrites,
  type ChannelCardActions,
} from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { call, t } from '@ab/web-kit';

/**
 * The teacher's «accept» / «decline» on a family's reschedule request card (docs/72 Part 7 item
 * 2): accept runs the reschedule; either answer posts a card back, which refreshes the thread.
 */
export function useCardAnswers(): { cards: ChannelCardActions; error: string | null } {
  const client = useQueryClient();
  const invalidate = (queryKey: readonly unknown[]) => client.invalidateQueries({ queryKey });
  const writes = teacherLessonWrites({ call, invalidate });
  const settled = () => Promise.all(lessonLiveKeys.windows().map(invalidate));
  const accept = useMutation({ ...writes.acceptRequest, onSuccess: settled });
  const decline = useMutation({ ...writes.declineRequest, onSuccess: settled });
  const waiting = [accept, decline].find((m) => m.isPending)?.variables.requestId ?? null;
  const failed = accept.error ?? decline.error;
  return {
    cards: {
      onAccept: (card) => accept.mutate({ requestId: card.request_id }),
      onDecline: (card) => decline.mutate({ requestId: card.request_id }),
      pendingRequestId: waiting,
    },
    error: failed ? t.teacherLessonPanel.errors[teacherLessonProblem(failed)] : null,
  };
}
