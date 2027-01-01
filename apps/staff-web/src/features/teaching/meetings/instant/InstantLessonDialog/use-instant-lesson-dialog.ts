import { isGenderRefusal } from '@ab/client-core';
import { t, useClock, useViewerTz } from '@ab/web-kit';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { startInstant } from '@/features/teaching/classroom';
import {
  DEFAULT_DURATION,
  draftProblem,
  instantBody,
  type InstantDraft,
} from '@/features/teaching/meetings/instant/instant-form';
import { useInstantTeachers } from '@/features/teaching/meetings/instant/use-instant-teachers';
import { conflictsOf, conflictText } from '@/features/teaching/schedule';
import type { InstantLessonDialogProps } from './InstantLessonDialog.types';

const EMPTY: InstantDraft = {
  students: [],
  teacherId: '',
  durationMin: DEFAULT_DURATION,
  reason: '',
};

/** A clash is no failure: it is listed, with a way on. */
function failureOf(error: Error | null): string | undefined {
  if (error === null || conflictsOf(error) !== null) return undefined;
  return isGenderRefusal(error) ? t.genderRule.refused : t.meetings.error;
}

export function useInstantLessonDialog({ onStarted }: InstantLessonDialogProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const [typed, setTyped] = useState(EMPTY);
  const [requestId] = useState(() => crypto.randomUUID());
  const [isTried, setIsTried] = useState(false);
  const { teacherId, ...listed } = useInstantTeachers(typed);
  const draft = { ...typed, teacherId };
  // From what was typed, not from the draft: its teacher is empty while a list loads.
  const change = (part: Partial<InstantDraft>) => setTyped((old) => ({ ...old, ...part }));
  const start = useMutation({ mutationFn: startInstant, onSuccess: (r) => onStarted(r.lessonId) });
  const conflicts = conflictsOf(start.error);
  const clashed = conflicts !== null;
  const problem = draftProblem(draft, clashed);
  const submit = () => {
    setIsTried(true);
    if (!problem) start.mutate(instantBody(draft, { clashed, requestId }));
  };
  return {
    draft,
    change,
    pickStudents: (students: InstantDraft['students']) => change({ students }),
    ...listed,
    clashes: conflicts?.map((c) => ({
      key: `${c.kind}-${c.startsAt}-${c.lessonId ?? ''}`,
      text: conflictText(c, clock),
    })),
    /** What stands in the way, once «start» was pressed. */
    missing: isTried ? problem : null,
    failure: failureOf(start.error),
    isStarting: start.isPending,
    submit,
  };
}
