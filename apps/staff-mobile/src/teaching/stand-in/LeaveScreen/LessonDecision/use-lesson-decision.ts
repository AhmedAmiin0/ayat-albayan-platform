import { invalidateKeys, type LeaveDecision, saveDecisions } from '@ab/client-core';
import { type CoverRow, LEAVE_CHOICES, type LeaveChoice } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { type FilterPill, t, type ViewerClock, whenText } from '@ab/mobile-kit';
import { useViewerClock } from '@/core/lib/clock';
import { familyTz } from '@/teaching/reschedule/reschedule-body';
import { decisionOf, firstDraft } from '@/teaching/stand-in/decision';
import { decisionFailure } from '@/teaching/stand-in/decision-failure';
import type { DecisionDraft } from '@/teaching/stand-in/decision.types';
import { leaveWrites } from '@/teaching/stand-in/leave-api';
import { studentNames } from '@/teaching/stand-in/leave-words';
import type { LessonDecisionProps, LessonDecisionView } from './LessonDecision.types';
import { useCandidates } from './use-candidates';

/** What the server refused; a retry on its way has not been refused. */
const refusalOf = ({ data, isPending }: ReturnType<typeof useSave>): unknown =>
  data?.saved === false && !isPending ? data.error : null;

/** One decision through the same queue as the web's list of them; it answers, never throws. */
function useSave(onSaved: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (decision: LeaveDecision) => {
      const [result] = await saveDecisions({ writes: leaveWrites, decisions: [decision] });
      return result;
    },
    onSuccess: (result) => (result?.saved === true ? onSaved() : undefined),
    // After a refusal too: somebody else may have decided, and the list tells.
    onSettled: (_result, _error, { choice }) =>
      invalidateKeys(client, leaveWrites[choice].staleKeys()),
  });
}

const choicesFor = ({ proposed }: CoverRow): FilterPill<LeaveChoice>[] =>
  LEAVE_CHOICES.map((value) => ({
    value,
    label: t.hr.standIn.choices[value],
    disabled: value === 'stand_in' && proposed === null,
  }));

const askedWords = ({ asked_time, lesson }: CoverRow, viewer: ViewerClock): string | null =>
  asked_time &&
  t.hr.phone.lessons.asked.replace('{when}', whenText(asked_time, familyTz(lesson), viewer));

/** A decision on its way is not changed: a second one could follow it for the same lesson. */
const keepDraft = (): void => undefined;

/** The draft and the names it may choose from; a teacher who left the list is chosen no more. */
function useDraft(row: CoverRow) {
  const [draft, setDraft] = useState(() => firstDraft(row));
  const candidates = useCandidates(row, draft.choice === 'stand_in');
  const chosen = candidates.list.find((teacher) => teacher.id === draft.teacherId);
  const checked: DecisionDraft = { ...draft, teacherId: chosen?.id ?? null };
  return { draft: checked, setDraft, candidates, teacher: chosen?.name ?? null };
}

export function useLessonDecision(props: LessonDecisionProps): LessonDecisionView {
  const { row, timeOffId } = props;
  const viewer = useViewerClock();
  const { draft, setDraft, candidates, teacher } = useDraft(row);
  const saving = useSave(props.onSaved);
  const decision = decisionOf({ lesson: row.lesson, timeOffId, draft });
  const refused = refusalOf(saving);
  const change = (patch: Partial<DecisionDraft>) => {
    saving.reset();
    setDraft((before) => ({ ...before, ...patch }));
  };
  return {
    names: studentNames(row),
    tz: familyTz(row.lesson),
    asked: askedWords(row, viewer),
    choices: choicesFor(row),
    draft,
    change: saving.isPending ? keepDraft : change,
    candidates,
    teacher,
    failure: refused === null ? null : decisionFailure(refused, viewer),
    ready: decision !== null,
    saving: saving.isPending,
    save: () => (decision ? saving.mutate(decision) : undefined),
  };
}
