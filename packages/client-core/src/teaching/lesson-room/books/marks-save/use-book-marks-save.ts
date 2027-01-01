import { pageMarksRoutes } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { chosenStudent, studentChoices } from '../../mushaf';
import { bookBatchKey, bookSaveStatus, pageMarksBody, saveBookMarks } from './book-marks-save';
import type {
  BookMarksInput,
  BookMarksSave,
  BookSaveRoom,
  RoomBookMarksSaveInput,
  SaveBookMarks,
} from './book-marks-save.types';

/**
 * The room's save of its rings to one student's report: one batch, and the same student with
 * the same rings keeps its idempotency key; the report form then reads the marks fresh.
 */
export function useRoomBookMarksSave({
  call,
  lessonId,
  make,
}: RoomBookMarksSaveInput): SaveBookMarks {
  const client = useQueryClient();
  const [keys] = useState(() => new Map<string, string>());
  const save = useMutation({
    mutationFn: (input: BookMarksInput) => {
      const marks = pageMarksBody(input.rings, input.bands, input.words);
      const idempotency_key = bookBatchKey(keys, { student: input.studentId, marks, make });
      const body = { idempotency_key, student_id: input.studentId, marks };
      return saveBookMarks(call, { lessonId, body });
    },
    onSuccess: () => client.invalidateQueries({ queryKey: pageMarksRoutes.list.key.all }),
  });
  return async (input) => save.mutateAsync(input);
}

/** The «add the marks to the lesson report» button: whose report, and the save's state. */
export function useBookMarksSave(room: BookSaveRoom): BookMarksSave {
  const [picked, setPicked] = useState<string | null>(null);
  const { onSaveMarks, students, rings, bands, words = [] } = room;
  const studentId = chosenStudent(students, picked);
  const save = useMutation({ mutationFn: async (input: BookMarksInput) => onSaveMarks?.(input) });
  const now = { studentId: studentId ?? '', rings, bands, words };
  return {
    studentId,
    setStudent: setPicked,
    choices: studentChoices(students),
    canSave: onSaveMarks !== null && students.length > 0,
    busy: save.isPending,
    empty: rings.length + bands.length + words.length === 0 || studentId === null,
    status: bookSaveStatus(save.status, { last: save.variables, now }),
    save: () => {
      if (studentId !== null) save.mutate(now);
    },
  };
}
