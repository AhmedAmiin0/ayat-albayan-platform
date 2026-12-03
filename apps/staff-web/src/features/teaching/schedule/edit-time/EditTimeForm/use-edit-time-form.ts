import { apiErrorCode, useServerNow } from '@ab/client-core';
import { useState } from 'react';
import { conflictsOf } from '@/features/teaching/schedule/api';
import { changeOf } from '@/features/teaching/schedule/edit-time/edit-time';
import { timeEditMode } from '@/features/teaching/schedule/edit-time/edit-time.contract';
import type { FieldState } from '@/features/teaching/schedule/edit-time/EditTimeFields';
import {
  formView,
  hasChange,
  initialFields,
  lacksReason,
  lockNotice,
  storedTime,
  submitBlocked,
} from './edit-time-form';
import type { EditTimeFormProps } from './EditTimeForm.types';
import { useEditTimeSave } from './use-edit-time-save';

export function useEditTimeForm({ lesson, onDone }: EditTimeFormProps) {
  const mode = timeEditMode(lesson) ?? 'move';
  const tz = lesson.teacher.tz;
  const was = storedTime(lesson);
  const now = useServerNow();
  const [value, setValue] = useState<FieldState>(() => initialFields(lesson));
  const [notify, setNotify] = useState(true);
  const [missing, setMissing] = useState(false);
  const choice = { ...value, tz };
  const change = changeOf(was, choice);
  const { save, done, lock } = useEditTimeSave({ lesson, mode, choice, notify, onDone });
  const stale = apiErrorCode(save.error) === 'stale_time';
  const lockText = lockNotice(lock, change);
  const changed = hasChange(change);
  const patch = (p: Partial<FieldState>) => {
    if (!stale) save.reset();
    setMissing(false);
    setValue((v) => ({ ...v, ...p }));
  };
  const submit = () => {
    if (lacksReason(mode, value.reason)) setMissing(true);
    else save.mutate(undefined);
  };
  const state = { changed, durationMin: value.durationMin, stale, locked: lockText !== null };
  return {
    mode,
    tz,
    was,
    value,
    notify,
    setNotify,
    missing,
    done,
    change,
    changed,
    save,
    lockText,
    patch,
    submit,
    restoreLength: () => patch({ durationMin: was.durationMin }),
    conflicts: conflictsOf(save.error),
    ...formView(lesson, { mode, choice, change, now }),
    blocked: submitBlocked({ ...state, pending: save.isPending }),
  };
}
