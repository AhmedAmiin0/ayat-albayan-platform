import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MarksCardProps } from './MarksCard.types';

const M = t.mushaf.marks;
const NOTE = { idle: '', pending: M.saving, success: M.saved, error: M.failed } as const;

export function useMarksCard({ save }: MarksCardProps) {
  return {
    titleId: useId(),
    pickName: useId(),
    picks: save.canSave && save.choices.length > 0,
    choices: save.choices,
    studentId: save.studentId,
    setStudent: save.setStudent,
    canSave: save.canSave,
    disabled: save.empty || save.busy,
    note: NOTE[save.status],
    save: save.save,
  };
}
