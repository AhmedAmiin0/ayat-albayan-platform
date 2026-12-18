import { useRoomBookMarksSave } from '@ab/client-core/books';
import { studentsOf } from '@ab/client-core/mushaf';
import { useQuery } from '@tanstack/react-query';
import { call, publicConfigQuery, usePermissions, usePublicConfig } from '@ab/web-kit';
import type { BookRoomOptions } from '@ab/web-kit/room';
import { reportFormQuery } from '@/features/reporting/reports';
import type { ClassroomMushafInput } from '@/features/teaching/classroom/mushaf';

const savesToReport = (input: ClassroomMushafInput): boolean =>
  input.lesson && input.role === 'teacher';

const newKey = () => crypto.randomUUID();

/**
 * The lesson's books in a staff room (docs/74): the admin switch, the lesson whose pages it
 * reads, the teacher's own upload with books.upload_own, and for the lesson's teacher the save
 * of the rings to one student's report.
 */
export function useClassroomBooks(input: ClassroomMushafInput): BookRoomOptions {
  const config = usePublicConfig();
  const known = useQuery(publicConfigQuery).isSuccess;
  const canUpload = usePermissions().can('books.upload_own');
  const saves = savesToReport(input);
  const form = useQuery({ ...reportFormQuery(input.lessonId), enabled: saves });
  const onSaveMarks = useRoomBookMarksSave({ call, lessonId: input.lessonId, make: newKey });
  const base = {
    enabled: config.classroom_books_enabled,
    known,
    lessonId: input.lesson ? input.lessonId : null,
    canUpload,
    maxMb: config.books_max_mb,
  };
  return saves ? { ...base, onSaveMarks, students: studentsOf(form.data) } : base;
}
