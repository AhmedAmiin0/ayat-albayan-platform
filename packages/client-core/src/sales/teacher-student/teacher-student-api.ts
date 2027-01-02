import { teacherStudentFileRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import { WITH_STAND_IN } from '../student-file/with-stand-in';
import type { TeacherStudentFileCalls } from './teacher-student-api.types';

/** A teacher's own student file (head and attendance log), on one api client. */
export function teacherStudentFileCalls(call: Call): TeacherStudentFileCalls {
  return {
    head: (id) =>
      call({ route: teacherStudentFileRoutes.head, params: { id }, query: WITH_STAND_IN }),
    attendance: ({ studentId, month }) =>
      call({
        route: teacherStudentFileRoutes.attendance,
        params: { id: studentId },
        query: { month, with: 'given_to_stand_in,reports_left' },
      }),
  };
}
