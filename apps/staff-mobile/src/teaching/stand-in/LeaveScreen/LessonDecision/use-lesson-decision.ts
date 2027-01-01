import { type DecisionResult, invalidateKeys, type LeaveDecision, saveDecisions } from '@ab/client-core';
import type { CoverRow, LeaveChoice } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { type FilterPill, t } from '@ab/mobile-kit';
import { useViewerClock } from '@/core/lib/clock';
import { familyTz } from '@/teaching/reschedule/reschedule-body';
import {
  decisionOf,
  firstDraft,
  isClosed,
  offeredChoices,
  openDraft,
} from '@/teaching/stand-in/decision';
import { decisionFailure, isAnswerLost } from '@/teaching/stand-in/decision-failure';
import type { DecisionDraft } from '@/teaching/stand-in/decision.types';
import { decidingKey, leaveWrites } from '@/teaching/stand-in/leave-api';
import { lessonNotes, studentNames } from '@/teaching/stand-in/leave-words';
import { toldWords } from '@/teaching/stand-in/told-words';
import type { LessonDecisionProps, LessonDecisionView } from './LessonDecision.types';
import { useCandidates } from './use-candidates';

type Saved = Extract<DecisionResult, { saved: true }>;
const untoldOf = ({ told, choice }: Saved): string | null =>
  told ? null : t.hr.standIn.untold[choice];

/** What the server refused; a retry on its way has not been refused. */
const refusalOf = ({ data, isPending }: ReturnType<typeof useSave>): unknown =>
  data?.saved === false && !isPending ? data.error : null;

type SaveProps = Pick<LessonDecisionProps, 'timeOffId' | 'onSaved' | 'onLost'>;

/** One decision through the same queue as the web's list of them; it answers, never throws. */
function useSave({ timeOffId, onSaved, onLost }: SaveProps) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: decidingKey(timeOffId),
    mutationFn: async (decision: LeaveDecision) => {
      const [result] = await saveDecisions({ writes: leaveWrites, decisions: [decision] });
      return result;
    },
    onSuccess: (result) => {
      if (result?.saved === true) onSaved(untoldOf(result));
      if (result?.saved === false && isAnswerLost(result.error)) onLost();
    },
    // After a refusal too: somebody else may have decided, and the list tells. Not awaited, or a
    // slow read of it would hold back the refusal, and the page, after the answer came.
    onSettled: (_result, _error, { choice }) =>
      void invalidateKeys(client, leaveWrites[choice].staleKeys()),
  });
}

const choicesFor = (row: CoverRow): FilterPill<LeaveChoice>[] =>
  offeredChoices(row).map((value) => ({
    value,
    label: t.hr.standIn.choices[value],
    disabled: isClosed(row, value),
  }));

/** Today, where families are answered; a stand-in needs no answer once the hour has come. */
const requestOf = ({ asked_time, started }: CoverRow): (() => void) | null =>
  asked_time === null || started ? null : () => router.navigate('/');

/** A decision on its way is not changed: a second one could follow it for the same lesson. */
const keepDraft = (): void => undefined;

/** The draft and the names it may choose from; a teacher who left the list is chosen no more. */
function useDraft(row: CoverRow) {
  const [held, setDraft] = useState(() => firstDraft(row));
  const draft = openDraft(row, held);
  const candidates = useCandidates(row, draft.choice === 'stand_in');
  const chosen = candidates.list.find((teacher) => teacher.id === draft.teacherId);
  const checked: DecisionDraft = { ...draft, teacherId: chosen?.id ?? null };
  return { draft: checked, setDraft, candidates, teacher: chosen ?? null };
}

export function useLessonDecision(props: LessonDecisionProps): LessonDecisionView {
  const { row, timeOffId } = props;
  const viewer = useViewerClock();
  const { draft, setDraft, candidates, teacher } = useDraft(row);
  const saving = useSave(props);
  const decision = decisionOf({ row, timeOffId, draft });
  const refused = refusalOf(saving);
  const { choice } = draft;
  const edit = (patch: Partial<DecisionDraft>) => {
    saving.reset();
    // What the screen shows is what goes on, also when it is no longer what was held.
    setDraft((before) => ({ ...openDraft(row, before), ...patch }));
  };
  const change = saving.isPending ? keepDraft : edit;
  return {
    names: studentNames(row),
    tz: familyTz(row.lesson),
    notes: lessonNotes(row, viewer),
    answerRequest: requestOf(row),
    choices: choicesFor(row),
    draft,
    choice: choice ?? '',
    choose: (next) => (next === '' ? undefined : change({ choice: next })),
    change,
    candidates,
    told: choice && toldWords({ row, choice, teacher, viewerTz: viewer.tz }),
    failure: refused === null ? null : decisionFailure(refused, viewer),
    ready: decision !== null,
    saving: saving.isPending,
    save: () => (decision ? saving.mutate(decision) : undefined),
  };
}
