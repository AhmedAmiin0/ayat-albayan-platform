import type { TouchedLessons } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import {
  isCounting,
  useLeaveLessonsOn,
  useLeaveWrite,
  useMayDecide,
  useTouchedRead,
} from '@/features/people/teachers/time-off/leave-lessons';
import type { DaysProblem } from '@/features/people/teachers/time-off/time-off.types';
import { useDayZone } from '@/features/people/teachers/time-off/use-day-zone';
import { problemWords } from './days-problem';
import { entryOf } from './dialog-entry';
import type { DraftPatch, TimeOffDialogProps } from './TimeOffDialog.types';

const hasLessons = (touched: TouchedLessons | undefined): boolean =>
  touched !== undefined && touched.lessons.length > 0;

const problemOf = (said: string | null, failed: boolean): string | null =>
  said ?? (failed ? t.common.error : null);

/** After days off with lessons in them were saved, the way to those lessons stays on screen. */
export function useTimeOffDialog({ teacherId, tz, off, onClose }: TimeOffDialogProps) {
  const zone = useDayZone(tz);
  const entry = entryOf(off, teacherId, zone);
  const problems = problemWords(useLeaveLessonsOn());
  const mayDecide = useMayDecide();
  const [draft, setDraft] = useState(entry.draft);
  const [problem, setProblem] = useState<DaysProblem | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const typed = entry.body(draft);
  const touched = useTouchedRead(teacherId, typed.ok ? typed.body : null);
  const toDecide = mayDecide && hasLessons(touched?.data);
  const save = useLeaveWrite({
    teacherId,
    send: entry.send,
    onSaved: (saved) => (toDecide ? setSavedId(saved.id) : onClose()),
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    setProblem(typed.ok ? null : typed.problem);
    if (typed.ok) save.mutate(typed.body);
  };
  return {
    formId: useId(),
    words: entry.words,
    hint: zone.hint,
    draft,
    change: (patch: DraftPatch) => setDraft((d) => ({ ...d, ...patch })),
    submit,
    saving: save.isPending,
    error: problemOf(problem && problems[problem], save.isError),
    touched,
    counting: isCounting(touched),
    savedId,
  };
}
