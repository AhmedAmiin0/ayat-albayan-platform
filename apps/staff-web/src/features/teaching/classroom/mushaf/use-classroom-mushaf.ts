import { useSaveWordMarks } from '@ab/client-core/mushaf';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { call, usePublicConfig } from '@ab/web-kit';
import type { MushafRoomOptions, SaveMarksInput } from '@ab/web-kit/room';
import { reportFormQuery } from '@/features/reporting/reports';
import { batchKey, marksBody, studentsOf } from './classroom-mushaf';
import type { ClassroomMushafInput } from './classroom-mushaf.types';

const savesToReport = (input: ClassroomMushafInput): boolean =>
  input.lesson && input.role === 'teacher';

/**
 * The shared mushaf page of a staff room: the admin switch, and for the lesson's teacher the
 * lesson's students and the save to one student's report (the panel asks which in a group).
 */
export function useClassroomMushaf(input: ClassroomMushafInput): MushafRoomOptions {
  const enabled = usePublicConfig().classroom_mushaf_enabled;
  const saves = savesToReport(input);
  const form = useQuery({ ...reportFormQuery(input.lessonId), enabled: saves });
  const save = useSaveWordMarks(call);
  const [keys] = useState(() => new Map<string, string>());
  const { lessonId } = input;
  const onSaveMarks = async ({ marks, studentId }: SaveMarksInput) => {
    const make = () => crypto.randomUUID();
    const body = {
      idempotency_key: batchKey(keys, { student: studentId, marks, make }),
      student_id: studentId,
      marks: marksBody(marks),
    };
    await save.mutateAsync({ lessonId, body });
  };
  return saves ? { enabled, onSaveMarks, students: studentsOf(form.data) } : { enabled };
}
