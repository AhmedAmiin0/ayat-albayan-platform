import type { TouchedLessons } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import {
  isCounting,
  useLeaveLessonsOn,
  useLeaveWrite,
  useMayDecide,
  useReopenedStandIns,
  useTouchedRead,
} from '@/features/people/teachers/time-off/leave-lessons';
import { useDayZone } from '@/features/people/teachers/time-off/use-day-zone';
import { useFirstProblem } from '@/lib/dom/first-problem';
import { dayErrors } from './days-problem';
import { entryOf } from './dialog-entry';
import type { DraftPatch, TimeOffDialogProps } from './TimeOffDialog.types';

const hasLessons = (touched: TouchedLessons | undefined): boolean =>
  touched !== undefined && touched.lessons.length > 0;

/** What the typed days touch, and what opens again when they are fewer than before. */
function useDays(teacherId: string, days: Parameters<typeof useReopenedStandIns>[1]) {
  const touched = useTouchedRead(teacherId, days.typed);
  const { count: reopened, reading } = useReopenedStandIns(teacherId, days);
  return { touched, reopened, counting: isCounting(touched) || reading };
}

/** After days off with lessons in them were saved, the way to those lessons stays on screen. */
export function useTimeOffDialog({ teacherId, tz, off, onClose }: TimeOffDialogProps) {
  const zone = useDayZone(tz);
  const entry = entryOf(off, teacherId, zone);
  const formId = useId();
  const on = useLeaveLessonsOn();
  const mayDecide = useMayDecide();
  const [draft, setDraft] = useState(entry.draft);
  /** How often it was sent with days that cannot be saved; what is wrong is said from then on. */
  const [refused, setRefused] = useState(0);
  const [savedId, setSavedId] = useState<string | null>(null);
  const typed = entry.body(draft);
  const { touched, reopened, counting } = useDays(teacherId, {
    off,
    typed: typed.ok ? typed.body : null,
  });
  const toDecide = mayDecide && hasLessons(touched?.data);
  const save = useLeaveWrite({
    teacherId,
    send: entry.send,
    onSaved: (saved) => (toDecide ? setSavedId(saved.id) : onClose()),
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    if (typed.ok) save.mutate(typed.body);
    else setRefused(refused + 1);
  };
  useFirstProblem(formId, refused + (save.isError ? save.submittedAt : 0));
  return {
    formId,
    words: entry.words,
    hint: zone.hint,
    draft,
    change: (patch: DraftPatch) => setDraft((d) => ({ ...d, ...patch })),
    submit,
    saving: save.isPending,
    dayErrors: refused === 0 ? {} : dayErrors(typed, draft, on),
    failed: save.isError,
    touched,
    reopened,
    counting,
    savedId,
  };
}
