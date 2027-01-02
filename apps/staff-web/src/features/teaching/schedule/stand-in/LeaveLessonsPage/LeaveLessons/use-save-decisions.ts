import {
  coverListQuery,
  leaveLessonMutations,
  saveDecisions,
  type DecisionResult,
} from '@ab/client-core';
import type { CoverRow } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, t } from '@ab/web-kit';
import { answerOf, type RowState } from '@/features/teaching/schedule/stand-in/decisions';
import type { RowOutcome, RowOutcomes } from './LeaveLessons.types';
import { useReaderClock } from '@/features/teaching/schedule/stand-in/use-reader-clock';

const UNTOLD = t.hr.standIn.untold;
const writes = leaveLessonMutations(call);
const decisionsOf = (rows: readonly RowState[]) => rows.flatMap((s) => s.decision ?? []);
type Saved = Extract<DecisionResult, { saved: true }>;
const savingAll = (rows: readonly RowState[]): RowOutcomes =>
  Object.fromEntries(rows.map((s) => [s.row.lesson.id, { state: 'saving' }]));

/** The row of a lesson that had begun said already that «as usual» tells nobody: nothing to do. */
const untoldOf = ({ choice, told }: Saved, row: CoverRow): string | null =>
  told || (choice === 'keep' && row.started) ? null : UNTOLD[choice];

/** How each sent row went. A saved one stays saved also when the list could not be read again. */
function useOutcomes(listAt: () => number) {
  const clock = useReaderClock();
  const [outcomes, setOutcomes] = useState<RowOutcomes>({});
  const put = (more: RowOutcomes) => setOutcomes((all) => ({ ...all, ...more }));
  const saved = (untold: string | null): RowOutcome => ({
    state: 'saved',
    listAt: listAt(),
    untold,
  });
  const outcomeOf = (result: DecisionResult, row: CoverRow): RowOutcome =>
    result.saved ? saved(untoldOf(result, row)) : answerOf(result.error, clock);
  return {
    outcomes,
    put,
    answer: (row: CoverRow, result: DecisionResult) =>
      put({ [row.lesson.id]: outcomeOf(result, row) }),
    movedUntold: (row: CoverRow) => put({ [row.lesson.id]: saved(UNTOLD.move) }),
    /** A row chosen again has no answer yet. */
    clear: (lessonId: string) => setOutcomes(({ [lessonId]: _, ...others }) => others),
  };
}

interface SaveInput {
  timeOffId: string;
  onSaved: (lessonIds: string[]) => void;
}

/** Sends the ready rows one by one, each with its own answer (docs/83 §5.3). */
export function useSaveDecisions({ timeOffId, onSaved }: SaveInput) {
  const queryClient = useQueryClient();
  const { queryKey: list } = coverListQuery(call, { kind: 'leave', timeOffId });
  const listAt = () => queryClient.getQueryState(list)?.dataUpdatedAt ?? 0;
  const { outcomes, put, answer, clear, movedUntold } = useOutcomes(listAt);
  const [sent, setSent] = useState<readonly CoverRow[]>([]);
  const also = (row: CoverRow) =>
    setSent((rows) => [...rows.filter(({ lesson }) => lesson.id !== row.lesson.id), row]);
  const readAgain = () =>
    Promise.all(
      writes.stand_in.staleKeys().map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
  const save = useMutation({
    onMutate: (rows: readonly RowState[]) => {
      setSent(rows.map((s) => s.row));
      put(savingAll(rows));
    },
    mutationFn: (rows) =>
      saveDecisions({
        ...{ writes, decisions: decisionsOf(rows) },
        onResult: (result) => {
          const sentRow = rows.find(({ row }) => row.lesson.id === result.lessonId);
          if (sentRow) answer(sentRow.row, result);
        },
      }),
    onSuccess: async (results) => {
      await readAgain();
      onSaved(results.filter((r) => r.saved).map((r) => r.lessonId));
    },
  });
  return {
    outcomes,
    clear,
    send: save.mutate,
    busy: save.isPending,
    /** The rows of the last save, and which save it was: 0 while there is none or it runs. */
    sent: save.isPending ? [] : sent,
    round: save.isPending ? 0 : save.submittedAt,
    /** The move sheet books by itself; its refusal is told in the row as any other. */
    refuse: (row: CoverRow, error: unknown) => {
      also(row);
      answer(row, { lessonId: row.lesson.id, saved: false, error });
      void readAgain();
    },
    /** The move sheet has read the list again itself. */
    movedUntold: (row: CoverRow) => {
      also(row);
      movedUntold(row);
    },
  };
}
