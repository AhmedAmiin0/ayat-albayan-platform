import { cardAnswerActions, requestAnswerOptions, type ChannelCardActions } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { call, t } from '@ab/mobile-kit';

/** The teacher's answers to a family's reschedule request card, and the last refusal in words. */
export function useCardAnswers(): { cards: ChannelCardActions; error: string | null } {
  const client = useQueryClient();
  const invalidate = (queryKey: readonly unknown[]) => client.invalidateQueries({ queryKey });
  const options = requestAnswerOptions({ call, invalidate });
  const accept = useMutation(options.accept);
  const decline = useMutation(options.decline);
  const { cards, problem } = cardAnswerActions({ accept, decline });
  return { cards, error: problem ? t.teacherLessonPanel.errors[problem] : null };
}
