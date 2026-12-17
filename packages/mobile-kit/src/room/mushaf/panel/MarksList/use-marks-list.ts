import { useMushafMarks, type SaveMarksInput } from '@ab/client-core/mushaf';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '../../../../lib/i18n/i18n';
import { mushafNumber } from '../../look';
import {
  canSave,
  noteOf,
  nothingToSave,
  pickable,
  reportOf,
  rowOf,
} from './marks-list.helpers';
import type { MarksListProps } from './MarksList.types';

/**
 * The lesson's marks in mushaf order and, for the lesson teacher, the save to one report: the
 * only student's, or in a group lesson the student the teacher picks (marks are not per student).
 */
export function useMarksList({ room, page }: MarksListProps) {
  const marks = useMushafMarks(room.mushaf);
  const { onSaveMarks, students } = room;
  const [picked, setPicked] = useState<string | null>(null);
  const studentId = reportOf(students, picked);
  const save = useMutation({ mutationFn: async (input: SaveMarksInput) => onSaveMarks?.(input) });
  const now = { studentId: studentId ?? '', marks };
  return {
    title: t.mushaf.marks.title.replace('{count}', mushafNumber(marks.length)),
    rows: marks.map((m) => rowOf(m, page)),
    canSave: canSave(onSaveMarks, students),
    pick: pickable(students),
    studentId: now.studentId,
    setStudent: setPicked,
    busy: save.isPending,
    disabled: nothingToSave(marks, studentId),
    note: noteOf(save.status, { last: save.variables, now }),
    save: () => (studentId === null ? undefined : save.mutate(now)),
  };
}
