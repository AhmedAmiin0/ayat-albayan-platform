import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useMushafMarks } from '../store';
import type { SaveMarksInput } from '../word-marks';
import {
  canSaveMarks,
  chosenStudent,
  nothingToSave,
  shownStatus,
  studentChoices,
} from './marks-save';
import type { MarksSave, SaveRoom } from './view.types';

/**
 * The lesson's marks in mushaf order and, for the lesson teacher, the save to one report: the
 * only student's, or in a group lesson the student the teacher picks (marks are not per student).
 */
export function useMarksSave(room: SaveRoom): MarksSave {
  const marks = useMushafMarks(room.mushaf);
  const { onSaveMarks, students } = room;
  const [picked, setPicked] = useState<string | null>(null);
  const studentId = chosenStudent(students, picked);
  const save = useMutation({ mutationFn: async (input: SaveMarksInput) => onSaveMarks?.(input) });
  const now = { studentId: studentId ?? '', marks };
  return {
    marks,
    studentId,
    setStudent: setPicked,
    choices: studentChoices(students),
    canSave: canSaveMarks(onSaveMarks, students),
    busy: save.isPending,
    empty: nothingToSave(marks, studentId),
    status: shownStatus(save.status, { last: save.variables, now }),
    save: () => {
      if (studentId !== null) save.mutate(now);
    },
  };
}
