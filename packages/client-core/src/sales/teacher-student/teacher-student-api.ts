import { teacherStudentFileRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { TeacherStudentFileCalls } from './teacher-student-api.types';

/** A teacher's own student file (head and attendance log), on one api client. */
export function teacherStudentFileCalls(call: Call): TeacherStudentFileCalls {
  return {
    head: (id) => call({ route: teacherStudentFileRoutes.head, params: { id } }),
    attendance: ({ studentId, month }) =>
      call({
        route: teacherStudentFileRoutes.attendance,
        params: { id: studentId },
        query: { month, with: 'reports_left' },
      }),
  };
}
