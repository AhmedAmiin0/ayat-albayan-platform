import { useMarksSave } from '@ab/client-core/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import { mushafNumber } from '../../look';
import { rowOf, SAVE_NOTE } from './marks-list.helpers';
import type { MarksListProps } from './MarksList.types';

/** The lesson's marks with their words, and the teacher's save to one report. */
export function useMarksList({ room, page }: MarksListProps) {
  const save = useMarksSave(room);
  return {
    title: t.mushaf.marks.title.replace('{count}', mushafNumber(save.marks.length)),
    rows: save.marks.map((m) => rowOf(m, page)),
    canSave: save.canSave,
    pick: save.choices,
    studentId: save.studentId ?? '',
    setStudent: save.setStudent,
    busy: save.busy,
    disabled: save.empty,
    note: SAVE_NOTE[save.status],
    save: save.save,
  };
}
