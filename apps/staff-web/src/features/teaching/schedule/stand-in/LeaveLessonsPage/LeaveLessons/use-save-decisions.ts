import { leaveLessonMutations, saveDecisions, type DecisionResult } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call } from '@ab/web-kit';
import { decisionErrorText, type RowState } from '@/features/teaching/schedule/stand-in/decisions';
import type { RowOutcome, RowOutcomes } from './LeaveLessons.types';
import { useReaderClock } from './use-reader-clock';

const writes = leaveLessonMutations(call);
const decisionsOf = (sent: readonly RowState[]) => sent.flatMap((s) => s.decision ?? []);

/** Sends the ready rows one by one, each with its own answer (docs/81 §5.3). */
export function useSaveDecisions(onSaved: (lessonIds: string[]) => void) {
  const queryClient = useQueryClient();
  const clock = useReaderClock();
  const [outcomes, setOutcomes] = useState<RowOutcomes>({});
  const outcomeOf = (result: DecisionResult): RowOutcome =>
    result.saved
      ? { state: 'saved' }
      : { state: 'failed', reason: decisionErrorText(result.error, clock) };
  const save = useMutation({
    onMutate: (sent: readonly RowState[]) =>
      setOutcomes(Object.fromEntries(sent.map((s) => [s.row.lesson.id, { state: 'saving' }]))),
    mutationFn: (sent) =>
      saveDecisions({
        writes,
        decisions: decisionsOf(sent),
        onResult: (result) =>
          setOutcomes((all) => ({ ...all, [result.lessonId]: outcomeOf(result) })),
      }),
    onSuccess: async (results) => {
      const stale = writes.stand_in.staleKeys();
      await Promise.all(stale.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      onSaved(results.filter((r) => r.saved).map((r) => r.lessonId));
    },
  });
  return {
    outcomes,
    /** A row chosen again has no answer yet. */
    clear: (lessonId: string) => setOutcomes(({ [lessonId]: _, ...others }) => others),
    send: save.mutate,
    busy: save.isPending,
    sent: save.isSuccess ? save.variables : [],
  };
}
