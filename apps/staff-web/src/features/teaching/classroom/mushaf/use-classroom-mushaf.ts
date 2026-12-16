import { useSaveWordMarks, type MarkedWord } from '@ab/client-core';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, usePublicConfig } from '@ab/web-kit';
import type { MushafRoomOptions } from '@ab/web-kit/room';
import { reportFormQuery } from '@/features/reporting/reports';
import { batchKey, marksBody } from './classroom-mushaf';
import type { ClassroomMushafInput } from './classroom-mushaf.types';

const savesToReport = (input: ClassroomMushafInput): boolean =>
  input.lesson && input.role === 'teacher';

/**
 * The shared mushaf page of a staff room: the admin switch, and for the lesson's teacher the
 * save to the report, one batch per student of the lesson (their report form lists them).
 */
export function useClassroomMushaf(input: ClassroomMushafInput): MushafRoomOptions {
  const enabled = usePublicConfig().classroom_mushaf_enabled;
  const client = useQueryClient();
  const save = useSaveWordMarks(call);
  const [keys] = useState(() => new Map<string, string>());
  const { lessonId } = input;
  const onSaveMarks = async (marks: MarkedWord[]) => {
    const form = await client.query(reportFormQuery(lessonId));
    const make = () => crypto.randomUUID();
    const body = (student: string) => ({
      idempotency_key: batchKey(keys, { student, marks, make }),
      student_id: student,
      marks: marksBody(marks),
    });
    await Promise.all(
      form.entries.map((e) => save.mutateAsync({ lessonId, body: body(e.student.id) })),
    );
  };
  return savesToReport(input) ? { enabled, onSaveMarks } : { enabled };
}
