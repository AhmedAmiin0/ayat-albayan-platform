import { useState } from 'react';
import { batchKey, marksBody } from './room-marks-save';
import { useSaveWordMarks } from './use-word-marks';
import type { RoomMarksSaveInput, SaveMarks, SaveMarksInput } from './word-marks.types';

/**
 * The room's save of its marks to one student's report: one batch, and the same student with the
 * same marks keeps its idempotency key, so a second press replays it (docs/73 «one batch»).
 */
export function useRoomMarksSave({ call, lessonId, make }: RoomMarksSaveInput): SaveMarks {
  const save = useSaveWordMarks(call);
  const [keys] = useState(() => new Map<string, string>());
  return async ({ marks, studentId }: SaveMarksInput) => {
    const body = {
      idempotency_key: batchKey(keys, { student: studentId, marks, make }),
      student_id: studentId,
      marks: marksBody(marks),
    };
    return save.mutateAsync({ lessonId, body });
  };
}
