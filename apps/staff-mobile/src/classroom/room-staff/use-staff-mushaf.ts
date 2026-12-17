import { newClientId } from '@ab/client-core';
import {
  batchKey,
  marksBody,
  studentsOf,
  useSaveWordMarks,
  type SaveMarksInput,
} from '@ab/client-core/mushaf';
import { call, usePublicConfig, useRootGate } from '@ab/mobile-kit';
import type { MushafRoomOptions } from '@ab/mobile-kit/room';
import type { RoomTarget } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { reportFormQuery } from '@/core/lib/query/report-form';

/** Only the lesson's teacher saves to its report (a meeting has none; the API checks again). */
const savesToReport = (target: RoomTarget | null, gate: string): boolean =>
  target?.kind === 'lesson' && gate === 'teacher';

/**
 * The shared mushaf page of a staff room: the admin switch and, for the lesson's teacher, the
 * lesson's students and the save to one student's report (the panel asks which in a group).
 */
export function useStaffMushaf(target: RoomTarget | null): MushafRoomOptions {
  const enabled = usePublicConfig().classroom_mushaf_enabled;
  const saves = savesToReport(target, useRootGate());
  const lessonId = target?.id ?? '';
  const form = useQuery({ ...reportFormQuery(lessonId), enabled: saves });
  const save = useSaveWordMarks(call);
  const [keys] = useState(() => new Map<string, string>());
  const onSaveMarks = async ({ marks, studentId }: SaveMarksInput) => {
    const body = {
      idempotency_key: batchKey(keys, { student: studentId, marks, make: newClientId }),
      student_id: studentId,
      marks: marksBody(marks),
    };
    await save.mutateAsync({ lessonId, body });
  };
  return saves ? { enabled, onSaveMarks, students: studentsOf(form.data) } : { enabled };
}
