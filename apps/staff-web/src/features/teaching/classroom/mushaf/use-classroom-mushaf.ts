import { studentsOf, useRoomMarksSave } from '@ab/client-core/mushaf';
import { useQuery } from '@tanstack/react-query';
import { call, usePublicConfig } from '@ab/web-kit';
import type { MushafRoomOptions } from '@ab/web-kit/room';
import { reportFormQuery } from '@/features/reporting/reports';
import type { ClassroomMushafInput } from './classroom-mushaf.types';

const savesToReport = (input: ClassroomMushafInput): boolean =>
  input.lesson && input.role === 'teacher';

const newKey = () => crypto.randomUUID();

/**
 * The shared mushaf page of a staff room: the admin switch, and for the lesson's teacher the
 * lesson's students and the save to one student's report (the panel asks which in a group).
 */
export function useClassroomMushaf(input: ClassroomMushafInput): MushafRoomOptions {
  const enabled = usePublicConfig().classroom_mushaf_enabled;
  const saves = savesToReport(input);
  const form = useQuery({ ...reportFormQuery(input.lessonId), enabled: saves });
  const onSaveMarks = useRoomMarksSave({ call, lessonId: input.lessonId, make: newKey });
  return saves ? { enabled, onSaveMarks, students: studentsOf(form.data) } : { enabled };
}
