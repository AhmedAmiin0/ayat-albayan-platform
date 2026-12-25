import type { TouchedLessons } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import { t, viewerZone } from '@ab/web-kit';
import {
  isCounting,
  useLeaveWrite,
  useMayDecide,
  useTouchedRead,
} from '@/features/people/teachers/time-off/leave-lessons';
import { useDayZone } from '@/features/people/teachers/time-off/use-day-zone';
import { entryOf } from './dialog-entry';
import type { DraftPatch, TimeOffDialogProps } from './TimeOffDialog.types';

const hasLessons = (touched: TouchedLessons | undefined): boolean =>
  touched !== undefined && touched.lessons.length > 0;

const problemOf = (typed: string | null, failed: boolean): string | null =>
  typed ?? (failed ? t.common.error : null);

/** After days off with lessons in them were saved, the way to those lessons stays on screen. */
export function useTimeOffDialog({ teacherId, tz, off, onClose }: TimeOffDialogProps) {
  const zone = useDayZone(tz);
  const entry = entryOf(off, teacherId, zone.tz ?? viewerZone());
  const mayDecide = useMayDecide();
  const [draft, setDraft] = useState(entry.draft);
  const [error, setError] = useState<string | null>(null);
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
    setError(typed.ok ? null : typed.error);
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
    error: problemOf(error, save.isError),
    touched,
    counting: isCounting(touched),
    savedId,
  };
}
